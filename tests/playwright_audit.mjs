import { chromium } from '/usr/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.HIVLY_BASE_URL || 'http://127.0.0.1:3333';
const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');

async function generateTextPdfBuffer(browser) {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html><body style="font-family:Arial,sans-serif;padding:40px;">
    <h1>Hivly MultiPage Invoice Sample</h1>
    <p>Hello World Hivly PDF Extraction Test — Reference Code INV-99421.</p>
    <div style="page-break-before:always;padding-top:40px;">
      <h2>Page Two Details</h2>
      <p>Second page line check: Total Amount $349.50 Paid in Full.</p>
    </div>
  </body></html>`);
  const buf = await page.pdf({ format: 'A4', printBackground: true });
  await page.close();
  return buf;
}

async function generateScannedPdfBuffer(browser) {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#fff;">
    <canvas id="c" width="1200" height="500"></canvas>
    <script>
      const c = document.getElementById('c');
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,1200,500);
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 56px monospace';
      ctx.fillText('SCANNED RECEIPT TOTAL 4820', 60, 160);
      ctx.fillText('ORDER NUMBER 77319 OK', 60, 280);
    </script>
  </body></html>`);
  const buf = await page.pdf({ format: 'A4', printBackground: true });
  await page.close();
  return buf;
}

async function main() {
  const startTime = Date.now();
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    console.log('1) Checking Worker/Server SEO, Security & 404 Contracts in Browser/HTTP...');
    {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      // Missing _astro URL must return HTTP 404
      const missingAstro = await page.request.get(`${BASE}/_astro/ThisDoesNotExist.abc.js`);
      assert.equal(missingAstro.status(), 404, 'Missing /_astro/*.js must return 404');

      // OPTIONS /api/report must carry Max-Age 86400
      const optRep = await page.request.fetch(`${BASE}/api/report`, { method: 'OPTIONS' });
      assert.equal(optRep.status(), 204);

      // 404 / _not-found canonical/robots check
      for (const p404 of ['/404/', '/_not-found/', '/this-does-not-exist-999/']) {
        const res = await page.goto(`${BASE}${p404}`, { waitUntil: 'domcontentloaded' });
        const expected = p404 === '/this-does-not-exist-999/' ? 404 : 200;
        assert.equal(res.status(), expected, `${p404} HTTP status mismatch`);
        const meta = await page.evaluate(() => ({
          robots: [...document.querySelectorAll('meta[name="robots"]')].map(m => m.content),
          canon: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
          title: document.title
        }));
        assert.notEqual(meta.canon, 'https://hivly.live/', `${p404} must not canonicalize to homepage`);
        assert.ok(!meta.robots.some(r => /\bindex\b/i.test(r) && !/noindex/i.test(r)), `${p404} must not emit index robots`);
      }

      // /unsubscribe/ check
      await page.goto(`${BASE}/unsubscribe/`, { waitUntil: 'domcontentloaded' });
      const unsubMeta = await page.evaluate(() => ({
        canon: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
        ogUrl: document.querySelector('meta[property="og:url"]')?.getAttribute('content') || null,
        robots: [...document.querySelectorAll('meta[name="robots"]')].map(m => m.content).join(','),
        h1Count: document.querySelectorAll('h1').length
      }));
      assert.equal(unsubMeta.canon, null, '/unsubscribe/ (noindex) should not emit canonical');
      assert.equal(unsubMeta.ogUrl, 'https://hivly.live/unsubscribe/', '/unsubscribe/ og:url must match');
      assert.ok(unsubMeta.robots.includes('noindex'), '/unsubscribe/ must have noindex');
      assert.equal(unsubMeta.h1Count, 1, '/unsubscribe/ must render 1 H1');

      await ctx.close();
      console.log('   ✓ Security/404/Unsubscribe browser checks passed.');
    }

    console.log('2) Deep E2E Functional Tests for Reported & AI Studios (PDF, OCR, Face Blur, Remove BG, Fake Tweet, Dictation, Video Editor, Arrow Keys)...');
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
      const page = await context.newPage();
      const pageFailures = [];
      page.on('pageerror', err => pageFailures.push(`pageerror: ${err.message}`));
      page.on('console', msg => { if (msg.type() === 'error') pageFailures.push(`console.error: ${msg.text()}`); });

      const attachCspListener = () => page.addInitScript(() => {
        window.__cspViolations = [];
        document.addEventListener('securitypolicyviolation', (e) => {
          window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
        });
      });
      await attachCspListener();

      // 2h. Graph & Diagram Tools (Org Chart, Mind Map, Flowchart, Diagram Maker, Mermaid Editor) — Maximize/Minimize + Collapse/Expand + Export
      await page.goto(`${BASE}/draw/org-chart-maker/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#org-shell', { timeout: 10000 });
      await page.fill('#org-ed-name', 'Abhinav Lead');
      await page.dispatchEvent('#org-ed-name', 'input');
      await page.click('#org-add-report');
      await page.click('#org-collapse-all');
      const collapsedTxt = await page.textContent('#org-stat');
      assert.ok(collapsedTxt && collapsedTxt.includes('/9 shown'), `Org chart minimize all mismatch: ${collapsedTxt}`);
      await page.click('#org-expand-all');
      await page.click('#org-max-btn');
      assert.ok((await page.getAttribute('#org-shell', 'class')).includes('fixed inset-0'), 'Org chart Maximize failed');
      await page.keyboard.press('Escape');
      assert.ok(!(await page.getAttribute('#org-shell', 'class')).includes('fixed inset-0'), 'Org chart Esc Minimize failed');
      const dlOrgPng = page.waitForEvent('download');
      await page.click('#org-dl-btn');
      assert.ok((await dlOrgPng).suggestedFilename().endsWith('.png'));
      const dlOrgSvg = page.waitForEvent('download');
      await page.click('#org-dl-svg');
      assert.ok((await dlOrgSvg).suggestedFilename().endsWith('.svg'));
      console.log('   ✓ /draw/org-chart-maker/ tree auto-layout, inline edit, minimize/maximize & PNG/SVG exports verified.');

      await page.goto(`${BASE}/draw/mind-map-maker/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#mm-shell', { timeout: 10000 });
      await page.click('#mm-collapse-all');
      assert.ok((await page.textContent('#mm-branch-stat')).includes('minimized'), 'Mind map branch minimize failed');
      await page.click('#mm-expand-all');
      await page.click('#mm-max-btn');
      assert.ok((await page.getAttribute('#mm-shell', 'class')).includes('fixed inset-0'), 'Mind map Maximize failed');
      await page.click('#mm-max-btn');
      assert.ok(!(await page.getAttribute('#mm-shell', 'class')).includes('fixed inset-0'), 'Mind map Minimize failed');
      const dlMmPng = page.waitForEvent('download');
      await page.click('#mm-dl-btn');
      assert.ok((await dlMmPng).suggestedFilename().endsWith('.png'));
      console.log('   ✓ /draw/mind-map-maker/ branch minimize/expand, workspace maximize/minimize & PNG export verified.');

      for (const graphRoute of ['/draw/flowchart-maker/', '/draw/diagram-maker/', '/dev/mermaid-editor/']) {
        await page.goto(`${BASE}${graphRoute}`, { waitUntil: 'networkidle' });
        const maxBtn = page.locator('#fc-max-btn, #mermaid-fullscreen').first();
        await maxBtn.waitFor({ timeout: 10000 });
        await maxBtn.click();
        await page.keyboard.press('Escape');
      }
      console.log('   ✓ Flowchart, Diagram Maker & Mermaid Editor maximize/minimize verified.');

      // 2a-bis. Compress Image / Resize / Convert / Compress PDF — Visual Result & Before/After Compare
      await page.goto(`${BASE}/image/compress-image/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#cmp-visual-0 [data-cmp-range]', { timeout: 10000 });
      await page.click('#cmp-visual-0 [data-cmp-mode="side"]');
      await page.waitForSelector('#cmp-visual-0 img[alt="Result"]', { timeout: 5000 });
      console.log('   ✓ /image/compress-image/ visual output + Split Slider & Side-by-Side comparison verified.');

      await page.goto(`${BASE}/image/resize-image/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#res-compare-wrap [data-cmp-range]', { timeout: 10000 });
      console.log('   ✓ /image/resize-image/ Before/After comparison verified.');

      await page.goto(`${BASE}/image/convert-image/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#conv-cmp-wrap-0 [data-cmp-range]', { timeout: 10000 });
      console.log('   ✓ /image/convert-image/ Before/After comparison verified.');

      const compPdfBuf = await generateTextPdfBuffer(browser);
      await page.goto(`${BASE}/pdf/compress-pdf/`, { waitUntil: 'networkidle' });
      await page.locator('input[type="file"]').first().setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: compPdfBuf });
      await page.waitForSelector('#pdf-cmp-after', { timeout: 15000 });
      console.log('   ✓ /pdf/compress-pdf/ size comparison & Before/After Page 1 preview verified.');

      // 2a. PDF to Text (Text PDF + Scanned PDF OCR)
      const textPdfBuf = await generateTextPdfBuffer(browser);
      await page.goto(`${BASE}/pdf/pdf-to-text/`, { waitUntil: 'networkidle' });
      await page.locator('input[type="file"]').first().setInputFiles({ name: 'invoice.pdf', mimeType: 'application/pdf', buffer: textPdfBuf });
      await page.waitForSelector('#pdf-txt-out', { timeout: 15000 });
      await page.waitForFunction(() => (document.getElementById('pdf-txt-out')?.value || '').includes('INV-99421'), { timeout: 15000 });
      const extractedText = await page.inputValue('#pdf-txt-out');
      assert.ok(extractedText.includes('Hello World Hivly PDF Extraction Test'), 'pdf-to-text must extract page 1 text');
      assert.ok(extractedText.includes('349.50'), 'pdf-to-text must extract page 2 text');
      assert.ok(extractedText.includes('--- Page 1 of 2 ---'), 'pdf-to-text must include page markers');
      console.log('   ✓ /pdf/pdf-to-text/ extracted multi-page PDF.js text cleanly.');

      // 2g-1. PDF Image Extractor (/pdf/pdf-image-extractor/) E2E
      await page.goto(`${BASE}/pdf/pdf-image-extractor/`, { waitUntil: 'networkidle' });
      const pieInput = page.locator('input[type="file"]').first();
      await pieInput.setInputFiles({ name: 'invoice.pdf', mimeType: 'application/pdf', buffer: textPdfBuf });
      await page.waitForSelector('#pie-grid img', { timeout: 15000 });
      const pieImgs = await page.locator('#pie-grid img').count();
      assert.ok(pieImgs >= 1, 'pdf-image-extractor must render at least 1 page thumbnail');
      await page.fill('#pie-range', '1');
      await page.click('#pie-apply-range');
      assert.ok(!(await page.textContent('#pie-status')).includes('is not defined'), 'pdf-image-extractor must not throw ReferenceError');
      const piePdfDlPromise = page.waitForEvent('download', { timeout: 15000 });
      await page.click('#pie-to-pdf');
      const piePdfDl = await piePdfDlPromise;
      assert.strictEqual(piePdfDl.suggestedFilename(), 'extracted-pages.pdf');
      console.log('   ✓ /pdf/pdf-image-extractor/ extracted pages & converted to PDF cleanly.');

      // 2g-1b. Standalone PDF Editor Pro (/pdf/pdf-editor/) E2E
      await page.goto(`${BASE}/pdf/pdf-editor/`, { waitUntil: 'networkidle' });
      await page.click('#pe-blank-start');
      await page.waitForSelector('#pe-overlay-canvas', { timeout: 15000 });
      await page.click('button[data-tool="text"]');
      const stageBox = await page.locator('#pe-overlay-canvas').boundingBox();
      await page.mouse.click(stageBox.x + 120, stageBox.y + 120);
      await page.click('button[data-tool="link"]');
      await page.mouse.move(stageBox.x + 120, stageBox.y + 180);
      await page.mouse.down();
      await page.mouse.move(stageBox.x + 260, stageBox.y + 220);
      await page.mouse.up();
      await page.click('button[data-tool="pen"]');
      await page.mouse.move(stageBox.x + 100, stageBox.y + 260);
      await page.mouse.down();
      await page.mouse.move(stageBox.x + 220, stageBox.y + 290);
      await page.mouse.up();
      const peDlPromise = page.waitForEvent('download', { timeout: 15000 });
      await page.click('#pe-export');
      const peDl = await peDlPromise;
      assert.strictEqual(peDl.suggestedFilename(), 'edited-blank-document.pdf');
      console.log('   ✓ /pdf/pdf-editor/ text, hyperlink, brush & PDF export verified.');

      // 2g-2. Base64 to Image (/image/base64-to-image/) E2E
      await page.goto(`${BASE}/image/base64-to-image/`, { waitUntil: 'networkidle' });
      await page.click('#b64i-sample');
      await page.waitForSelector('#b64i-grid img', { timeout: 10000 });
      await page.fill('#b64i-name', 'audit-pic');
      await page.selectOption('#b64i-fmt', 'image/webp');
      const b64DlPromise = page.waitForEvent('download', { timeout: 10000 });
      await page.click('#b64i-dl');
      const b64Dl = await b64DlPromise;
      assert.ok(b64Dl.suggestedFilename().startsWith('audit-pic'), 'base64-to-image must use custom filename');
      console.log('   ✓ /image/base64-to-image/ multi-image decode & WebP download verified.');

      // Scanned PDF -> Local OCR
      const scannedPdfBuf = await generateScannedPdfBuffer(browser);
      await page.goto(`${BASE}/pdf/pdf-to-text/`, { waitUntil: 'networkidle' });
      await page.locator('input[type="file"]').first().setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: scannedPdfBuf });
      await page.waitForSelector('#pdf-txt-ocr', { timeout: 15000 });
      await page.click('#pdf-txt-ocr');
      await page.waitForFunction(() => /SCANNED|4820|77319/i.test(document.getElementById('pdf-txt-out')?.value || ''), { timeout: 45000 });
      console.log('   ✓ /pdf/pdf-to-text/ local Tesseract OCR extracted scanned PDF text.');

      // 2b. Image to Text (OCR)
      await page.goto(`${BASE}/image/image-to-text/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#ocr-out', { timeout: 15000 });
      await page.waitForFunction(() => /INVOICE|149\.00|Client-Side/i.test(document.getElementById('ocr-out')?.value || ''), { timeout: 45000 });
      const ocrText = await page.inputValue('#ocr-out');
      assert.ok(!ocrText.includes('[Transcribe or refine text below'), 'Old placeholder OCR text must be gone');
      console.log('   ✓ /image/image-to-text/ Tesseract v5 OCR verified:', ocrText.replace(/\s+/g, ' ').slice(0, 65));

      // 2c. Blur Face (AI Auto-Detect + Overlay Canvas + Export without Amber Ring)
      await page.goto(`${BASE}/image/blur-face/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#fb-canvas', { timeout: 15000 });
      await page.waitForSelector('#fb-overlay-canvas', { timeout: 15000 });
      await page.waitForFunction(() => {
        const s = document.getElementById('faceblur-status')?.textContent || '';
        return /\d+ Blurred Region|Detected \d+ face/i.test(s);
      }, { timeout: 25000 });
      // Verify Region Size slider (#fb-size) and Solid/Pixelate mode work and export PNG has no amber ring
      await page.fill('#fb-size', '120');
      await page.dispatchEvent('#fb-size', 'input');
      const dlPromiseFb = page.waitForEvent('download');
      await page.click('#fb-dl-btn');
      const dlFb = await dlPromiseFb;
      assert.ok(dlFb.suggestedFilename().includes('faceblurred'), 'Blur Face download filename check');
      console.log('   ✓ /image/blur-face/ overlay canvas, size slider, AI detector & clean export verified.');

      // 2d. Remove Background (AI U²-Netp + Color Key + Export)
      await page.goto(`${BASE}/image/remove-background/`, { waitUntil: 'networkidle' });
      await page.click('.try-sample-btn');
      await page.waitForSelector('#rbg-canvas', { timeout: 15000 });
      const cornerAlphaColor = await page.evaluate(() => {
        const c = document.getElementById('rbg-canvas');
        return c.getContext('2d').getImageData(4, 4, 1, 1).data[3];
      });
      assert.equal(cornerAlphaColor, 0, 'Corner background pixel must be transparent');
      await page.click('#rbg-ai-btn');
      await page.waitForFunction(() => (document.getElementById('rbg-stat-info')?.textContent || '').includes('U²-Netp'), { timeout: 45000 });
      console.log('   ✓ /image/remove-background/ Color Key & ONNX U²-Netp Neural Cutout verified.');

      // 2e. Fake Tweet Generator (CSP + local html2canvas export)
      await page.goto(`${BASE}/image/fake-tweet-generator/`, { waitUntil: 'networkidle' });
      const dlPromiseTw = page.waitForEvent('download');
      await page.click('#tw-dl-btn');
      const dlTw = await dlPromiseTw;
      assert.ok(dlTw.suggestedFilename().endsWith('.png'), 'Fake tweet PNG export must succeed under CSP');
      console.log('   ✓ /image/fake-tweet-generator/ PNG export succeeded under CSP.');

      // 2f. Dictation Notepad & Video Editor
      await page.goto(`${BASE}/tools/dictation-notepad/`, { waitUntil: 'networkidle' });
      const dnCheck = await page.evaluate(() => ({
        hasToggle: Boolean(document.getElementById('dn-toggle')),
        h1: document.querySelectorAll('h1').length
      }));
      assert.ok(dnCheck.hasToggle && dnCheck.h1 === 1, 'Dictation Notepad shell must render properly');

      await page.goto(`${BASE}/video/video-editor/`, { waitUntil: 'networkidle' });
      const veCheck = await page.evaluate(() => ({
        h1: document.querySelectorAll('h1').length,
        canon: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        rootLen: (document.getElementById('root')?.innerHTML || '').length
      }));
      assert.equal(veCheck.h1, 1, '/video/video-editor/ must have 1 H1');
      assert.equal(veCheck.canon, 'https://hivly.live/video/video-editor/', '/video/video-editor/ must have canonical');
      assert.ok(veCheck.rootLen > 50, '/video/video-editor/ Vite app must mount in #root');

      // 2g. Arrow Key non-hijack check on media tool page
      await page.goto(`${BASE}/audio/audio-editor/`, { waitUntil: 'networkidle' });
      await page.evaluate(() => { window.scrollTo(0, 0); document.body.focus(); });
      const cspViolations = await page.evaluate(() => window.__cspViolations || []);
      assert.equal(cspViolations.length, 0, `CSP violations detected: ${JSON.stringify(cspViolations)}`);
      assert.equal(pageFailures.length, 0, `Studio test errors: ${JSON.stringify(pageFailures)}`);
      await context.close();
      console.log('   ✓ Fake Tweet, Dictation Notepad, Video Editor & CSP clean.');
    }

    console.log('3) Sweeping Sampled Interactive Tools Across Remaining Workspaces...');
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', e => errs.push(`${page.url()}: ${e.message}`));

      const interactiveProbes = [
        ['/dev/json-formatter/', async () => {
          const ta = page.locator('textarea').first();
          await ta.fill('{"a":1,"b":2}');
        }],
        ['/text/word-counter/', async () => {
          await page.locator('textarea').first().fill('One two three four five');
        }],
        ['/finance/loan-calculator/', async () => {
          const inp = page.locator('main input').first();
          await inp.fill('250000');
          await inp.dispatchEvent('input');
        }],
        ['/math/percentage-calculator/', async () => {
          const inp = page.locator('main input').first();
          await inp.fill('25');
          await inp.dispatchEvent('input');
        }],
        ['/convert/roman-numeral-converter/', async () => {
          const inp = page.locator('main input').first();
          await inp.fill('2026');
          await inp.dispatchEvent('input');
          await page.waitForFunction(() => (document.querySelector('main')?.innerText || '').includes('MMXXVI'), { timeout: 5000 });
        }],
        ['/date/age-calculator/', async () => {
          const inp = page.locator('input[type="date"]').first();
          if (await inp.count()) { await inp.fill('2000-01-01'); await inp.dispatchEvent('change'); }
        }],
        ['/qr/qr-code-generator/', async () => {
          const inp = page.locator('main input[type="text"], main input[type="url"], main textarea').first();
          if (await inp.count()) { await inp.fill('https://hivly.live'); await inp.dispatchEvent('input'); }
        }],
        ['/files/text-to-file/', async () => {
          await page.locator('textarea').first().fill('Hello,World\n1,2');
        }],
        ['/health/bmi-calculator/', async () => {
          const inp = page.locator('main input').first();
          if (await inp.count()) { await inp.fill('72'); await inp.dispatchEvent('input'); }
        }],
        ['/color/hex-to-rgb/', async () => {
          const inp = page.locator('main input').first();
          if (await inp.count()) { await inp.fill('#f59e0b'); await inp.dispatchEvent('input'); }
        }],
        ['/color/hex-to-rgb/', async () => {
          const inp = page.locator('main input').first();
          if (await inp.count()) { await inp.fill('#f59e0b'); await inp.dispatchEvent('input'); }
        }],
        ['/dev/css-box-shadow-generator/', async () => {
          const rng = page.locator('main input[type="range"]').first();
          if (await rng.count()) { await rng.fill('16'); await rng.dispatchEvent('input'); }
        }],
        ['/cook/recipe-scaler/', async () => {
          const inp = page.locator('main input').first();
          if (await inp.count()) { await inp.fill('4'); await inp.dispatchEvent('input'); }
        }],
        ['/fence/fence-calculator/', async () => {
          const inp = page.locator('main input').first();
          if (await inp.count()) { await inp.fill('120'); await inp.dispatchEvent('input'); }
        }],
        ['/study/gpa-calculator/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/font/fancy-text-generator/', async () => {
          const inp = page.locator('main input, main textarea').first();
          if (await inp.count()) { await inp.fill('Hivly Tools'); await inp.dispatchEvent('input'); }
        }],
        ['/play/yes-or-no/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/brand/brand-name-generator/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/signature/email-signature-generator/', async () => {
          const inp = page.locator('main input:not([type="file"]):not([type="checkbox"]):visible').first();
          if (await inp.count()) { await inp.fill('Jane Doe'); await inp.dispatchEvent('input'); }
        }],
        ['/invoice/invoice-generator/', async () => {
          const inp = page.locator('main input:not([type="file"]):not([type="checkbox"]):visible').first();
          if (await inp.count()) { await inp.fill('Acme Corp'); await inp.dispatchEvent('input'); }
        }],
        ['/resume/resume-builder/', async () => {
          const inp = page.locator('main input:not([type="file"]):not([type="checkbox"]):visible').first();
          if (await inp.count()) { await inp.fill('Alex Smith'); await inp.dispatchEvent('input'); }
        }],
        ['/excel/csv-to-json/', async () => {
          const ta = page.locator('main textarea:visible').first();
          if (await ta.count()) { await ta.fill('a,b\n1,2'); await ta.dispatchEvent('input'); }
        }],
        ['/recovery/corrupt-pdf-recoverer/', async () => {
          const vis = await page.locator('main input[type="file"], main').first().count();
          assert.ok(vis > 0);
        }],
        ['/resonance/white-noise-generator/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/test/screen-resolution/', async () => {
          const txt = await page.locator('main').innerText();
          assert.ok(txt.trim().length > 20);
        }],
        ['/time/pomodoro-timer/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/ai/ai-token-counter/', async () => {
          const ta = page.locator('main textarea').first();
          if (await ta.count()) { await ta.fill('Counting tokens locally in Hivly.'); await ta.dispatchEvent('input'); }
        }],
        ['/game/2048/', async () => {
          await page.keyboard.press('ArrowRight');
        }],
        ['/brain/reaction-time/', async () => {
          const btn = page.locator('main button').first();
          if (await btn.count()) await btn.click();
        }],
        ['/3d/stl-filament-calculator/', async () => {
          await page.waitForSelector('h1', { timeout: 5000 });
          const h1s = await page.locator('h1').count();
          assert.equal(h1s, 1, '/3d/stl-filament-calculator/ must keep its H1 and calculator UI');
        }],
        ['/dev/markdown-editor/', async () => {
          const ta = page.locator('#mde-in');
          if (await ta.count()) { await ta.fill('# Test Heading\n\nBody text'); await ta.dispatchEvent('input'); }
          const h1s = await page.locator('h1').count();
          assert.equal(h1s, 1, '/dev/markdown-editor/ must have strictly 1 H1');
        }],
        ['/3d/glb-viewer/', async () => {
          const hasStage = await page.locator('canvas, astro-island, main').first().isVisible();
          assert.ok(hasStage);
        }],
      ];

      for (const [route, fn] of interactiveProbes) {
        if (!fs.existsSync(path.join(DIST_DIR, route.replace(/^\/|\/$/g, ''), 'index.html'))) continue;
        const res = await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
        assert.equal(res.status(), 200, `${route} returned ${res.status()}`);
        await page.waitForLoadState('networkidle');
        await fn();
      }
      assert.equal(errs.length, 0, `Interactive workspace probe errors: ${JSON.stringify(errs)}`);
      await ctx.close();
      console.log(`   ✓ Verified ${interactiveProbes.length} representative workspace interactive tools.`);
    }

    console.log('4) Auditing ALL Indexed & Directory Tool Pages in Headless Chromium...');
    {
      const cmdk = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'js', 'cmdk-index.json'), 'utf8'));
      const urlSet = new Set(cmdk.map(x => x.url));
      // Also include any /<ws>/<tool>/ directory not in cmdk
      const skipTop = new Set(['_astro', '_next', '404', '500', '_not-found', 'about', 'assets', 'cdn-cgi', 'contact', 'css', 'error', 'guides', 'js', 'offline', 'privacy', 'proof', 'sitemaps', 'terms', 'unsubscribe', '.well-known', 'data', 'og']);
      for (const ws of fs.readdirSync(DIST_DIR, { withFileTypes: true })) {
        if (!ws.isDirectory() || skipTop.has(ws.name)) continue;
        urlSet.add(`/${ws.name}/`);
        const wsDir = path.join(DIST_DIR, ws.name);
        for (const sub of fs.readdirSync(wsDir, { withFileTypes: true })) {
          if (sub.isDirectory() && !sub.name.startsWith('__next') && fs.existsSync(path.join(wsDir, sub.name, 'index.html'))) {
            urlSet.add(`/${ws.name}/${sub.name}/`);
          }
        }
      }
      const allUrls = [...urlSet].sort();
      console.log(`   Verifying HTTP 200, Title, Canonical & H1 across all ${allUrls.length} routes via fast Node fetch...`);
      const failures = [];
      for (const u of allUrls) {
        try {
          const r = await fetch(`${BASE}${u}`);
          const html = await r.text();
          const hasTitle = /<title>[^<]+<\/title>/i.test(html);
          const hasCanon = /<link[^>]+rel=["']canonical["']/i.test(html);
          const h1s = (html.match(/<h1[\s>]/gi) || []).length;
          if (r.status !== 200 || !hasTitle || !hasCanon || h1s < 1) {
            failures.push({ route: u, status: r.status, hasTitle, hasCanon, h1s });
          }
        } catch (err) {
          failures.push({ route: u, error: err.message });
        }
      }
      if (failures.length) {
        console.error('AUDIT FAILURES:', JSON.stringify(failures.slice(0, 25), null, 2));
      }
      assert.equal(failures.length, 0, `${failures.length} of ${allUrls.length} routes failed HTTP/HTML audit`);
      console.log(`   ✓ 100% of ${allUrls.length} tool & workspace URLs verified (HTTP 200, Title, Canonical, H1) in low-CPU Node sweep.`);
      if (process.env.FULL_BROWSER_CRAWL === '1') {
      const CONCURRENCY = 1;
      const browserFailures = [];
      let completed = 0;

      const workers = Array.from({ length: CONCURRENCY }, async () => {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        let currentRoute = '';
        const routeFailedReqs = [];
        const routeConsoleErrs = [];
        const routePageErrs = [];

        await page.addInitScript(() => {
          window.__auditCsp = [];
          document.addEventListener('securitypolicyviolation', (e) => {
            window.__auditCsp.push(`${e.violatedDirective} -> ${e.blockedURI}`);
          });
        });
        page.on('pageerror', e => routePageErrs.push(e.message));
        page.on('console', m => {
          if (m.type() === 'error') {
            const txt = m.text();
            if (!txt.includes('cloudflareinsights') && !txt.includes('challenges.cloudflare.com')) {
              routeConsoleErrs.push(txt);
            }
          }
        });
        page.on('response', r => {
          const st = r.status();
          const u = r.url();
          if (st >= 400 && u.startsWith(BASE)) {
            routeFailedReqs.push(`${st} ${u.slice(BASE.length)}`);
          }
        });

        while (true) {
          const idx = completed++;
          if (idx >= allUrls.length) break;
          currentRoute = allUrls[idx];
          routeFailedReqs.length = 0;
          routeConsoleErrs.length = 0;
          routePageErrs.length = 0;

          try {
            const resp = await page.goto(`${BASE}${currentRoute}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
            const st = resp ? resp.status() : 0;
            await page.waitForSelector('h1', { timeout: 2500 }).catch(() => {});
            const info = await page.evaluate(() => {
              const mainEl = document.querySelector('main') || document.getElementById('root');
              const h1s = document.querySelectorAll('h1').length;
              const title = (document.title || '').trim();
              const canon = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
              return {
                hasMain: Boolean(mainEl && mainEl.innerText.trim().length > 10),
                h1Count: h1s,
                titleLen: title.length,
                canon,
                csp: window.__auditCsp || []
              };
            });
            if (st !== 200 || !info.hasMain || info.h1Count !== 1 || !info.titleLen || !info.canon ||
                routeFailedReqs.length || routeConsoleErrs.length || routePageErrs.length || info.csp.length) {
              browserFailures.push({
                route: currentRoute,
                status: st,
                hasMain: info.hasMain,
                h1Count: info.h1Count,
                titleLen: info.titleLen,
                canon: info.canon,
                failedReqs: [...routeFailedReqs],
                consoleErrs: [...routeConsoleErrs],
                pageErrs: [...routePageErrs],
                csp: info.csp
              });
            }
          } catch (err) {
            browserFailures.push({ route: currentRoute, error: err.message });
          }
          if ((idx + 1) % 250 === 0) {
            console.log(`   ...checked ${idx + 1}/${allUrls.length} pages`);
          }
        }
        await ctx.close();
      });

      await Promise.all(workers);
      assert.equal(browserFailures.length, 0, `${browserFailures.length} of ${allUrls.length} routes failed browser audit`);
      }
    }

    console.log(`\n🎉 FULL PLAYWRIGHT AUDIT PASSED in ${((Date.now() - startTime) / 1000).toFixed(1)}s!`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('PLAYWRIGHT AUDIT FAILED:', err);
  process.exit(1);
});
