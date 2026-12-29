import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

console.log('Running Hivly comprehensive verification test suite...\n');

// 1. Verify engine syntax and absence of unsafe eval
console.log('1. Checking JS engines & ES modules for syntax and security...');
const suitesDir = path.join(DIST_DIR, 'js/suites');
const suiteFiles = fs.existsSync(suitesDir)
  ? fs.readdirSync(suitesDir).filter(f => f.endsWith('.js')).sort()
  : [];
function readCoreAndSuites() {
  const base = fs.readFileSync(path.join(DIST_DIR, 'js/hivly-core-engine.js'), 'utf8');
  const extras = suiteFiles.map(f => fs.readFileSync(path.join(suitesDir, f), 'utf8'));
  return [base, ...extras].join('\n');
}
const coreEngine = fs.readFileSync(path.join(DIST_DIR, 'js/hivly-core-engine.js'), 'utf8');
const allCoreCode = readCoreAndSuites();
assert.ok(coreEngine.length < 100 * 1024, 'hivly-core-engine.js bootstrap must stay lean (< 100 KB)');
assert.ok(suiteFiles.length >= 20, 'Modular category suites must exist under dist/js/suites/');
assert.ok(!allCoreCode.includes('Function(\'"use strict"; return (\' + sanitized + \')\')()'), 'Unsafe Function eval must be eliminated');
assert.ok(allCoreCode.includes('parseExpression') && allCoreCode.includes('parseTerm'), 'Recursive descent safe math parser must be present');
assert.ok(!allCoreCode.includes("setResult('abandon ability able about above absent absorb abstract absurd abuse access accident')"), 'Hardcoded BIP-39 seed phrase setResult must be eliminated');
assert.ok(allCoreCode.includes('bip39Words'), 'Dynamic BIP-39 wordlist must be used');

const imgSuitesDir = path.join(DIST_DIR, 'js/image-suites');
const imgSuiteFiles = fs.existsSync(imgSuitesDir)
  ? fs.readdirSync(imgSuitesDir).filter(f => f.endsWith('.js')).sort()
  : [];
function readImageEngineAndSuites() {
  const base = fs.readFileSync(path.join(DIST_DIR, 'js/image-tools-engine.js'), 'utf8');
  const extras = imgSuiteFiles.map(f => fs.readFileSync(path.join(imgSuitesDir, f), 'utf8'));
  return [base, ...extras].join('\n');
}

const jsBundles = [
  'dist/js/hivly-core-engine.js',
  ...suiteFiles.map(f => `dist/js/suites/${f}`),
  'dist/js/image-tools-engine.js',
  ...imgSuiteFiles.map(f => `dist/js/image-suites/${f}`),
  'dist/js/audio-tools-engine.js',
  'dist/js/audio-clipper-engine.js',
  'dist/js/hivly-game-engine.js',
  'dist/js/game-engine.js',
  'dist/js/resonance-engine.js',
  'dist/js/brand-engine.js',
  'dist/js/guides-hub.js',
  'dist/js/qrious.min.js',
  'server.js',
  'src/worker.js'
];
for (const rel of jsBundles) {
  execFileSync(process.execPath, ['--check', path.join(ROOT_DIR, rel)]);
}
for (const modFile of fs.readdirSync(path.join(DIST_DIR, '_astro')).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(DIST_DIR, '_astro', modFile), 'utf8');
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: src });
}
console.log('   ✓ All JS engines, vendor bundles, server/worker, and _astro ES modules pass syntax & security checks.');

// 2. Verify XSS sink sanitization & modular split in image-tools-engine.js
console.log('2. Checking image-tools-engine.js for XSS sanitization & modular suites...');
const imgEngineBootstrap = fs.readFileSync(path.join(DIST_DIR, 'js/image-tools-engine.js'), 'utf8');
assert.ok(imgEngineBootstrap.length < 40 * 1024, 'image-tools-engine.js bootstrap must stay lean (< 40 KB)');
assert.ok(imgSuiteFiles.length >= 5, 'Modular image suites must exist under dist/js/image-suites/');
const imgEngine = readImageEngineAndSuites();
assert.ok(!imgEngine.includes('${file.name}</p>'), 'Raw unsanitized file.name in innerHTML must be eliminated');
assert.ok(imgEngine.includes('escapeHtml(file.name)'), 'file.name must be escaped with escapeHtml');
console.log('   ✓ XSS sanitization and modular image split confirmed.');

// 3. Verify error pages have no AdSense tags or broken POPULAR_TOOLS links
console.log('3. Checking error pages for absence of AdSense tags & broken popular tool links...');
const errorFiles = [
  'dist/404.html',
  'dist/500.html',
  'dist/404/index.html',
  'dist/500/index.html',
  'dist/error/400/index.html',
  'dist/error/404/index.html',
  'dist/error/500/index.html'
];
for (const rel of errorFiles) {
  const full = path.join(ROOT_DIR, rel);
  if (fs.existsSync(full)) {
    const html = fs.readFileSync(full, 'utf8');
    assert.ok(!html.includes('googlesyndication.com'), `AdSense must not be present in ${rel}`);
    assert.ok(!html.includes('/pdf/pdf-to-word/'), `Broken /pdf/pdf-to-word/ must not be present in ${rel}`);
  }
}
console.log('   ✓ All error pages are clean.');

// 4. Verify sitemaps, LICENSE, workspaces & full HTML link/asset integrity
console.log('4. Auditing sitemaps, LICENSE, workspaces, and all HTML internal links & scripts...');
const licenseTxt = fs.readFileSync(path.join(ROOT_DIR, 'LICENSE'), 'utf8');
assert.ok(licenseTxt.includes('MIT License') && licenseTxt.includes('Permission is hereby granted, free of charge'), 'Canonical MIT LICENSE must be present');

const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
assert.ok(!sitemap.includes('.hivly.live/'), 'Legacy subdomains must not be present in dist/sitemap.xml');
assert.ok(sitemap.includes('https://hivly.live/resonance/white-noise-generator/'), 'Resonance tools must be indexed in sitemap.xml');
assert.ok(sitemap.includes('https://hivly.live/brand/brand-name-generator/'), 'Brand tools must be indexed in sitemap.xml');
assert.ok(sitemap.includes('https://hivly.live/guides/'), 'Master Guides hub must be indexed in sitemap.xml');
assert.ok(sitemap.includes('https://hivly.live/guides/dev/json-formatter/'), 'Tool guide pages must be indexed in sitemap.xml');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'sitemaps/guides.xml')), 'dist/sitemaps/guides.xml must exist');

const resonanceDirs = fs.readdirSync(path.join(DIST_DIR, 'resonance'), { withFileTypes: true }).filter(d => d.isDirectory());
const brandDirs = fs.readdirSync(path.join(DIST_DIR, 'brand'), { withFileTypes: true }).filter(d => d.isDirectory());
assert.equal(resonanceDirs.length, 40, 'Exactly 40 /resonance/* tools must exist');
assert.equal(brandDirs.length, 8, 'Exactly 8 /brand/* tools must exist');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'css/index.html')), '/css/ hub must exist');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'excel/csv-to-json/index.html')), '/excel/csv-to-json/ standalone tool must exist');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'finance/investment-calculator/index.html')), '/finance/investment-calculator/ standalone tool must exist');

const dtiHtml = fs.readFileSync(path.join(DIST_DIR, 'finance/debt-to-income-calculator/index.html'), 'utf8');
assert.ok(dtiHtml.includes('>$2,400</dd>'), 'DTI calculator dollar figures must be intact');

function routeExistsOnDisk(href) {
  if (!href.startsWith('/') || href.startsWith('//')) return true;
  const clean = href.split(/[?#]/)[0];
  if (!clean || clean === '/' || clean === '/api/contact') return true;
  const p1 = path.join(DIST_DIR, clean);
  const p2 = path.join(DIST_DIR, clean, 'index.html');
  const p3 = path.join(DIST_DIR, clean + '.html');
  return fs.existsSync(p2) || (fs.existsSync(p1) && fs.statSync(p1).isFile()) || fs.existsSync(p3);
}

let htmlCount = 0;
function walkHtml(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(full);
    else if (e.name.endsWith('.html')) {
      htmlCount++;
      const c = fs.readFileSync(full, 'utf8');
      assert.ok(!c.includes('customElements.define("astro-island"'), `Dead astro-island hydration must be stripped in ${full}`);
      assert.ok(!/>,\d{3}\b/.test(c), `No bash-stripped dollar amounts allowed in ${full}`);
      assert.ok(!/<a\b[^>]*\bhref=["']\/["'][^>]*>(?:(?!<\/a>)[\s\S])*?Read the guide:/i.test(c), `Read the guide link must not point to / in ${full}`);
      assert.ok(!/<a\b[^>]*\bhref=["']\/["'][^>]*>\s*Guides\s*<\/a>/i.test(c), `Guides link must not point to / in ${full}`);
      let m, hRe = /href=["'](\/[^"']*)["']/g;
      while ((m = hRe.exec(c)) !== null) {
        assert.ok(routeExistsOnDisk(m[1]), `Broken internal href ${m[1]} in ${full}`);
      }
      let sm, sRe = /<script\b[^>]*src=["'](\/[^"']+)["']/g;
      while ((sm = sRe.exec(c)) !== null) {
        const sp = sm[1].split(/[?#]/)[0];
        assert.ok(fs.existsSync(path.join(DIST_DIR, sp)), `Missing script ${sp} in ${full}`);
      }
      let am, aRe = /(?:component-url|renderer-url)=["'](\/_astro\/[^"']+)["']/g;
      while ((am = aRe.exec(c)) !== null) {
        assert.ok(fs.existsSync(path.join(DIST_DIR, am[1])), `Missing astro-island module ${am[1]} in ${full}`);
      }
    }
  }
}
walkHtml(DIST_DIR);
console.log(`   ✓ Verified ${htmlCount} HTML pages: 0 broken links, 0 missing scripts, 0 dead hydrations.`);

// 5. Verify local server HTTP responses, security headers, CORS, standalone tools & API
console.log('5. Testing local HTTP server responses, CORS, security headers, and routes...');
function makeRequest(reqPath, method = 'GET', payload = null, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const headers = { ...extraHeaders };
    if (payload) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3333,
        path: reqPath,
        method,
        headers
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const homeRes = await makeRequest('/');
assert.equal(homeRes.statusCode, 200, 'Homepage must return HTTP 200');
assert.equal(homeRes.headers['x-content-type-options'], 'nosniff', 'Security header X-Content-Type-Options must be nosniff');
assert.equal(homeRes.headers['x-frame-options'], 'SAMEORIGIN', 'Security header X-Frame-Options must be SAMEORIGIN');
assert.equal(homeRes.headers['access-control-allow-origin'], '*', 'CORS header must be present');
assert.ok(homeRes.headers['referrer-policy'], 'Referrer-Policy header must be present');
assert.ok(homeRes.headers['permissions-policy'], 'Permissions-Policy header must be present');
assert.ok(homeRes.headers['content-security-policy'], 'Homepage must include Content-Security-Policy');
assert.ok(homeRes.headers['content-security-policy'].includes("connect-src 'self'"), 'CSP must restrict connect-src to self');
assert.ok(homeRes.headers['content-security-policy'].includes("form-action 'none'"), 'CSP must restrict form-action to none');
assert.ok(homeRes.headers['strict-transport-security'], 'HSTS must be enabled');

const optRes = await makeRequest('/', 'OPTIONS');
assert.equal(optRes.statusCode, 204, 'OPTIONS preflight must return HTTP 204');

for (const okPath of [
  '/resonance/',
  '/resonance/binaural-beats-generator/',
  '/brand/',
  '/brand/brand-name-generator/',
  '/css/',
  '/font/',
  '/excel/csv-to-json/',
  '/finance/investment-calculator/',
  '/finance/debt-to-income-calculator/',
  '/tools/time-card-calculator/',
  '/guides/',
  '/guides/dev/',
  '/guides/dev/json-formatter/',
  '/guides/finance/mortgage-calculator/',
  '/guides/resonance/white-noise-generator/'
]) {
  const r = await makeRequest(okPath);
  assert.equal(r.statusCode, 200, `Route ${okPath} must return HTTP 200`);
}

const dtiAlias = await makeRequest('/dti-calculator/');
assert.equal(dtiAlias.statusCode, 301, '/dti-calculator/ must 301 redirect to /finance/debt-to-income-calculator/');

const contactOk = await makeRequest('/api/contact', 'POST', JSON.stringify({ name: 'Test', email: 'test@hivly.live', message: 'Great tools!' }));
assert.equal(contactOk.statusCode, 200, 'POST /api/contact with valid payload must return HTTP 200');

const badUriRes = await makeRequest('/%c0%af');
assert.equal(badUriRes.statusCode, 400, 'Malformed URI percent encoding must return HTTP 400 Bad Request');
assert.equal(badUriRes.headers['x-content-type-options'], 'nosniff', '400 responses must carry security headers');

const traversalRes = await makeRequest('/../../../etc/passwd');
assert.ok([403, 404].includes(traversalRes.statusCode), 'Path traversal must be rejected with 403 or 404');
assert.equal(traversalRes.headers['x-content-type-options'], 'nosniff', 'Error responses must carry security headers');

const secTxtRes = await makeRequest('/.well-known/security.txt');
assert.equal(secTxtRes.statusCode, 200, 'Security.txt must return HTTP 200');
assert.ok(secTxtRes.body.includes('Contact: https://hivly.live/contact/'), 'Security.txt must contain Contact');

console.log('   ✓ Server HTTP 200, 204, 301, 400, 403/404, POST /api/contact, and security headers verified.');

// 6. Verify universal file extension enforcement & canvas export on post generators
console.log('6. Verifying universal file extension enforcement & canvas export on post generators...');
const latestImgEngine = readImageEngineAndSuites();
assert.ok(coreEngine.includes('function ensureExtension('), 'ensureExtension must be defined in hivly-core-engine.js');
assert.ok(imgEngineBootstrap.includes('function ensureExtension('), 'ensureExtension must be defined in image-tools-engine.js');
assert.ok(!allCoreCode.includes("downloadFile('hivly-export.txt', val.trim()"), 'Inverted downloadFile arguments in universal fallback must be eliminated');
assert.ok(latestImgEngine.includes('instagram-post-'), 'fake-instagram-post-generator must export dedicated instagram post PNG');
assert.ok(latestImgEngine.includes('facebook-post-'), 'fake-facebook-post-generator must export dedicated facebook post PNG');
assert.ok(latestImgEngine.includes('curY += 42;'), 'Dynamic multiline text wrapping must be implemented in post generators');
console.log('   ✓ File extension enforcement & post generator canvas exports verified.');

// 7. Verify dedicated generator export fidelity across code screenshot, og image, meme, and subtitles
console.log('7. Verifying dedicated generator export fidelity (Issue #5)...');
assert.ok(allCoreCode.includes("path.includes('code-screenshot')"), 'code-screenshot must have dedicated handling');
assert.ok(allCoreCode.includes('code-${title.replace(/[^a-z0-9._-]/gi, \'\') || \'screenshot\'}.png'), 'code-screenshot must export code-${title}.png');
assert.ok(allCoreCode.includes('code-${title.replace(/[^a-z0-9._-]/gi, \'\') || \'screenshot\'}.svg'), 'code-screenshot must export code-${title}.svg');
assert.ok(allCoreCode.includes("path.includes('og-image-generator')"), 'og-image-generator must have dedicated handling');
assert.ok(allCoreCode.includes('downloadBlob(blob, \'og-image.png\')'), 'og-image-generator must export og-image.png');
assert.ok(allCoreCode.includes("path.includes('meme-generator')"), 'meme-generator must have dedicated handling');
assert.ok(allCoreCode.includes('downloadBlob(blob, \'meme.png\')'), 'meme-generator must export meme.png');
assert.ok(allCoreCode.includes("path.includes('subtitle-editor')"), 'subtitle-editor must have dedicated handling');
assert.ok(allCoreCode.includes("downloadFile(outTa.value, `subtitles.${targetFmt}`"), 'subtitle-editor must export subtitles.srt or subtitles.vtt');
console.log('   ✓ Dedicated generator export fidelity verified.');

// 8. Verify Watermark Live Preview and Net Worth Personal Balance Sheet (Issue #7)
console.log('8. Verifying Watermark tool live preview and Net Worth balance sheet (Issue #7)...');
assert.ok(latestImgEngine.includes('function setupWatermarkTool('), 'setupWatermarkTool must be defined in image-tools-engine.js');
assert.ok(latestImgEngine.includes('watermark-live-preview'), 'watermark-live-preview canvas must be mounted in image-tools-engine.js');
assert.ok(latestImgEngine.includes('wm-download-btn') && latestImgEngine.includes('wm-download-zip'), 'Watermark export buttons (PNG & bulk ZIP) must be wired');
assert.ok(latestImgEngine.includes('posBtns') && latestImgEngine.includes('tileCheck'), 'Watermark 9-position grid and tiling must be wired');

assert.ok(allCoreCode.includes('function setupNetWorthCalculator('), 'setupNetWorthCalculator must be defined in finance suite');
assert.ok(allCoreCode.includes('id="net-worth-app"'), 'Net worth balance sheet app template must be present');
assert.ok(allCoreCode.includes('id="nw-hero-display"') && allCoreCode.includes('id="nw-hero-badge"'), 'Net worth hero card with live display and solvency badge must be present');
assert.ok(allCoreCode.includes('nw-asset-inp') && allCoreCode.includes('nw-liability-inp'), 'Structured asset and liability inputs must be present');
assert.ok(allCoreCode.includes('nw-preset-btn'), 'Quick financial presets (Early Career, Homeowner, Debt-Free) must be present');
assert.ok(allCoreCode.includes('id="nw-copy-btn"') && allCoreCode.includes('id="nw-download-btn"'), 'One-click copy and statement download buttons must be present');

const netWorthHtml = fs.readFileSync(path.join(DIST_DIR, 'finance/net-worth-calculator/index.html'), 'utf8');
assert.ok(netWorthHtml.includes('How to use the Net Worth Calculator'), 'Net worth page instructions must reflect balance sheet workflow');
console.log('   ✓ Watermark live preview and Net Worth balance sheet verified.');

// 9. Verify Math Suite Reactivity & Interactive Finance Overhauls (Issue #9)
console.log('9. Verifying Math Suite Reactivity & Interactive Finance Overhauls (Issue #9)...');
assert.ok(allCoreCode.includes('function setupFinanceGenericOverhauls('), 'setupFinanceGenericOverhauls must be defined in finance suite');

const overhauledFinanceTools = [
  'bill-splitter',
  'break-even-calculator',
  'roi-calculator',
  'rule-of-72-calculator',
  'vat-calculator',
  'gst-calculator',
  'margin-calculator',
  'markup-calculator',
  'commission-calculator',
  'ev-charging-cost-calculator',
  'freelance-rate-calculator',
  'pay-raise-calculator',
  'depreciation-calculator',
  '401k-calculator',
  '100-envelope-challenge',
  'overtime-pay-calculator',
  'unit-price-calculator',
  'subscription-cost-calculator'
];

for (const slug of overhauledFinanceTools) {
  assert.ok(allCoreCode.includes(`slug === '${slug}'`), `Overhaul handler for ${slug} must be registered in finance suite`);
  const toolHtmlPath = path.join(DIST_DIR, `finance/${slug}/index.html`);
  assert.ok(fs.existsSync(toolHtmlPath), `${toolHtmlPath} must exist`);
  const html = fs.readFileSync(toolHtmlPath, 'utf8');
  assert.ok(!html.includes('Enter or paste your text or data in the input box above'), `Legacy generic instructions must be eliminated from ${slug}`);
}

assert.ok(allCoreCode.includes('Prime factorization of ${original}'), 'prime-factorization must update title dynamically');
assert.ok(allCoreCode.includes('treeOl.innerHTML = steps.map'), 'prime-factorization must render factor tree dynamically');
assert.ok(allCoreCode.includes('Roots of ${a}x² ${bStr}x ${cStr} = 0'), 'quadratic-formula must update equation title dynamically');
assert.ok(allCoreCode.includes('combBtn.onclick = () => { isPerm = false; calcCombPerm(); };'), 'combination-permutation must toggle between nCr and nPr');
assert.ok(allCoreCode.includes('Scientific notation for ${val}'), 'scientific-notation-converter must update title dynamically');
console.log('   ✓ Math Suite reactivity and 18 interactive finance overhauls verified.');

// 10. Verify Styled PDF Template Export Fidelity & 23 Live Visual Preview Suites (Issue #11)
console.log('10. Verifying Styled PDF Template Export Fidelity & 23 Live Visual Preview Suites (Issue #11)...');
const latestCoreEngine = readCoreAndSuites();

assert.ok(latestCoreEngine.includes('async function exportStyledResumePdf('), 'exportStyledResumePdf must be defined');
assert.ok(latestCoreEngine.includes("tplStyle === 'sidebar'"), 'exportStyledResumePdf must support sidebar template');
assert.ok(latestCoreEngine.includes("tplStyle === 'modern'"), 'exportStyledResumePdf must support modern template');
assert.ok(latestCoreEngine.includes('function printStyledDocument('), 'printStyledDocument must be defined');
assert.ok(latestCoreEngine.includes('function setupVisualPreviewSuites('), 'setupVisualPreviewSuites must be defined');

const visualToolSlugs = [
  'css-box-shadow-generator',
  'css-gradient-generator',
  'css-border-radius-generator',
  'css-button-generator',
  'css-clip-path-generator',
  'glassmorphism-css-generator',
  'neumorphism-generator',
  'css-toggle-switch-generator',
  'css-loader-generator',
  'css-triangle-generator',
  'signature-generator',
  'word-cloud',
  'whatsapp-link',
  'paypal-link',
  'mailto-link',
  'youtube-timestamp',
  'eisenhower-matrix',
  'meeting-notes',
  'student-planner',
  'life-in-weeks',
  'markdown-to-html',
  'html-table',
  'org-chart'
];

for (const slug of visualToolSlugs) {
  assert.ok(latestCoreEngine.includes(slug), `Visual suite handler for ${slug} must be present in hivly-core-engine.js`);
}

const htmlCheckPaths = [
  'dev/css-box-shadow-generator/index.html',
  'dev/css-gradient-generator/index.html',
  'dev/css-border-radius-generator/index.html',
  'dev/css-button-generator/index.html',
  'dev/css-clip-path-generator/index.html',
  'dev/glassmorphism-css-generator/index.html',
  'dev/neumorphism-generator/index.html',
  'dev/css-toggle-switch-generator/index.html',
  'dev/css-loader-generator/index.html',
  'dev/css-triangle-generator/index.html',
  'signature/signature-generator/index.html',
  'font/word-cloud-generator/index.html',
  'qr/whatsapp-link-generator/index.html',
  'qr/paypal-link-generator/index.html',
  'qr/mailto-link-generator/index.html',
  'qr/youtube-timestamp-link/index.html',
  'print/eisenhower-matrix/index.html',
  'print/meeting-notes-template/index.html',
  'print/student-planner/index.html',
  'print/life-in-weeks/index.html',
  'dev/markdown-to-html/index.html',
  'dev/html-table-generator/index.html',
  'draw/org-chart-maker/index.html'
];

for (const rel of htmlCheckPaths) {
  const full = path.join(DIST_DIR, rel);
  assert.ok(fs.existsSync(full), `${rel} must exist`);
  const html = fs.readFileSync(full, 'utf8');
  assert.ok(!html.includes('Enter or paste your text, numbers, or parameters in the input field above'), `Legacy generic instructions must be eliminated from ${rel}`);
}
console.log('   ✓ Styled PDF template exports and 23 visual preview suites verified.');

// 11. Verifying Resume Links rendering & Exact 1:1 PDF Export Fidelity (Issue #14)
console.log('11. Verifying Resume Links rendering & Exact 1:1 PDF Export Fidelity (Issue #14)...');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'js', 'html2canvas.min.js')), 'html2canvas.min.js must exist in dist/js');
assert.ok(latestCoreEngine.includes('function exportExactElementPdf'), 'exportExactElementPdf must be defined');
assert.ok(latestCoreEngine.includes('renderContactSidebar'), 'renderContactSidebar must be defined for Sidebar template');
assert.ok(latestCoreEngine.includes('renderContactHeader'), 'renderContactHeader must be defined for Modern/Classic templates');
assert.ok(latestCoreEngine.includes('formatUrl'), 'formatUrl must be defined');
assert.ok(latestCoreEngine.includes('PDFName.of(\'Annots\')'), 'PDF hyperlink annotations must be created in PDF exports');

// Verify /js/html2canvas.min.js serves HTTP 200
const html2canvasRes = await makeRequest('/js/html2canvas.min.js');
assert.strictEqual(html2canvasRes.statusCode, 200, '/js/html2canvas.min.js must return HTTP 200');
assert.ok(html2canvasRes.body.length > 50000, '/js/html2canvas.min.js must be a valid bundle');
console.log('   ✓ Resume links rendering and exact 1:1 PDF export fidelity verified.');

// 12. Verifying PDF Page Numbers Live Document Preview & Interactive Drag Placement (Issue #16)
console.log('12. Verifying PDF Page Numbers Live Document Preview & Interactive Placement (Issue #16)...');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'js', 'pdf.min.js')), 'pdf.min.js must exist in dist/js');
assert.ok(fs.existsSync(path.join(DIST_DIR, 'js', 'pdf.worker.min.js')), 'pdf.worker.min.js must exist in dist/js');
assert.ok(latestCoreEngine.includes('function loadPdfJs'), 'loadPdfJs must be defined in core engine');
assert.ok(latestCoreEngine.includes('id="pdf-preview-stage"'), 'pdf-preview-stage must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-number-badge"'), 'pdf-number-badge must be defined');
assert.ok(latestCoreEngine.includes('StandardFonts.TimesRoman'), 'Times-Roman font support must be present');
assert.ok(latestCoreEngine.includes('StandardFonts.Courier'), 'Courier font support must be present');

// Verify /js/pdf.min.js & /js/pdf.worker.min.js serve HTTP 200
const pdfJsRes = await makeRequest('/js/pdf.min.js');
assert.strictEqual(pdfJsRes.statusCode, 200, '/js/pdf.min.js must return HTTP 200');
assert.ok(pdfJsRes.body.length > 200000, '/js/pdf.min.js must be a valid bundle');

const pdfWorkerRes = await makeRequest('/js/pdf.worker.min.js');
assert.strictEqual(pdfWorkerRes.statusCode, 200, '/js/pdf.worker.min.js must return HTTP 200');
assert.ok(pdfWorkerRes.body.length > 500000, '/js/pdf.worker.min.js must be a valid worker bundle');
console.log('   ✓ PDF Page Numbers live document preview, fonts, and interactive placement verified.');

// 13. Verifying Full PDF Suite Interactive Previews, Controls & Canvas Stamping (Issue #18)
console.log('13. Verifying Full PDF Suite Interactive Previews, Controls & Canvas Stamping (Issue #18)...');
assert.ok(latestCoreEngine.includes('id="pdf-rot-grid"'), 'rotate-pdf visual grid must be defined');
assert.ok(latestCoreEngine.includes('pdf-rot-all-cw'), 'rotate-pdf CW rotation must be defined');
assert.ok(latestCoreEngine.includes('pdf-rot-single-btn'), 'rotate-pdf single page rotation must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-wm-badge"'), 'watermark-pdf draggable badge must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-wm-stage"'), 'watermark-pdf stage must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-crop-stage"'), 'crop-pdf stage must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-crop-box"'), 'crop-pdf visual box overlay must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-org-grid"'), 'organize-pdf interactive card grid must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-org-reverse"'), 'organize-pdf reverse order action must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-sig-stage"'), 'sign-pdf interactive stage must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-sig-canvas"'), 'sign-pdf drawing pad canvas must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-sig-badge"'), 'sign-pdf draggable badge must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-img-grid"'), 'pdf-to-image gallery grid must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-img-fmt"'), 'pdf-to-image format selector must be defined');
assert.ok(latestCoreEngine.includes('id="pdf-img-scale"'), 'pdf-to-image scale selector must be defined');
console.log('   ✓ Full PDF suite interactive previews, controls, and canvas stamping verified.');

// 14. Verifying Clock & Timer Interactive Suite and Direct Template Hydration (Issue #28)
console.log('14. Verifying Clock & Timer Interactive Suite & Direct Template Hydration (Issue #28)...');
assert.ok(latestCoreEngine.includes('function setupTimeSuite'), 'setupTimeSuite must be defined in core engine');
assert.ok(latestCoreEngine.includes('sw-laps-box'), 'stopwatch laps box must be dynamically created');
assert.ok(latestCoreEngine.includes('workout-banner'), 'workout banner must be defined for interval and tabata timers');
assert.ok(latestCoreEngine.includes('playAlarmChime'), 'alarm chime audio synthesizer must be defined');
assert.ok(latestCoreEngine.includes('playTone'), 'synthesizer web audio tone must be defined');
assert.ok(latestCoreEngine.includes('\\b\\d+\\s*min\\b'), 'preset minutes regex must be correct');

const timeTools = [
  'timer', 'digital-clock', 'stopwatch', 'pomodoro-timer', 'alarm-clock',
  'metronome', 'chess-clock', 'egg-timer', 'bomb-timer', 'sleep-timer',
  'tabata-timer', 'interval-timer', 'classroom-timer', 'countdown-timer', 'world-clock'
];
for (const tool of timeTools) {
  const res = await makeRequest(`/time/${tool}/`);
  assert.strictEqual(res.statusCode, 200, `/time/${tool}/ must return HTTP 200`);
  assert.ok(res.body.includes('astro-island'), `/time/${tool}/ must contain interactive island`);
}
console.log('   ✓ Clock & Timer interactive suite and 15 direct template hydrations verified.');

// 15. Verifying Tool Issue Reporting System, Rate Limiting & Privacy Policy Disclosures (Issue #30)
console.log('15. Verifying Tool Issue Reporting System, Rate Limiting & Privacy Policy Disclosures (Issue #30)...');
assert.ok(latestCoreEngine.includes('setupToolReportingSystem'), 'setupToolReportingSystem must be defined in core engine');
assert.ok(latestCoreEngine.includes('hivly-report-modal'), 'report modal markup must be defined');
assert.ok(latestCoreEngine.includes('collectDeviceMetadata'), 'device metadata collector must be defined');
assert.ok(latestCoreEngine.includes('/api/report'), '/api/report endpoint must be targeted by client');

// Verify Privacy Policy has Section 3 with device metadata disclosure and no-sale guarantee
const privacyHtml = fs.readFileSync(path.join(DIST_DIR, 'privacy', 'index.html'), 'utf8');
assert.ok(privacyHtml.includes('Tool Issue Reporting &amp; Diagnostic Device Metadata'), 'Privacy policy must contain Section 3 on Tool Issue Reporting');
assert.ok(privacyHtml.includes('never sell, rent, monetize, or share this data'), 'Privacy policy must guarantee diagnostic metadata is never sold');
assert.ok(privacyHtml.includes('permanently deleted once the underlying issue has been investigated and resolved'), 'Privacy policy must guarantee deletion');

// Test POST /api/report valid request
const testReportPayload = {
  category: 'visual_defect',
  message: 'Automated test suite report defect validation.',
  email: 'test@hivly.live',
  website: '',
  metadata: {
    url: 'http://localhost:3333/dev/json-formatter/',
    pathname: '/dev/json-formatter/',
    userAgent: 'Node Test Runner',
    platform: 'Linux',
    screenResolution: '1920x1080 (24-bit)',
    viewport: '1920x1080',
    devicePixelRatio: 1,
    language: 'en'
  }
};
const validReportRes = await makeRequest('/api/report', 'POST', JSON.stringify(testReportPayload), {
  'CF-Connecting-IP': '198.51.100.50'
});
assert.strictEqual(validReportRes.statusCode, 200, '/api/report must return HTTP 200 on valid report');
const validJson = JSON.parse(validReportRes.body);
assert.strictEqual(validJson.ok, true, 'Report response ok must be true');
assert.ok(validJson.id && validJson.id.startsWith('rep_'), 'Report response must return generated id');

// Verify Honeypot trap
const honeypotRes = await makeRequest('/api/report', 'POST', JSON.stringify({ ...testReportPayload, website: 'http://spam.org' }), {
  'CF-Connecting-IP': '198.51.100.51'
});
assert.strictEqual(honeypotRes.statusCode, 200, 'Honeypot request must return HTTP 200');
assert.strictEqual(JSON.parse(honeypotRes.body).id, 'rep_accepted', 'Honeypot request must return dummy accepted');

// Verify Short Message Validation (400)
const shortMsgRes = await makeRequest('/api/report', 'POST', JSON.stringify({ ...testReportPayload, message: 'bad' }), {
  'CF-Connecting-IP': '198.51.100.52'
});
assert.strictEqual(shortMsgRes.statusCode, 400, 'Short message must return HTTP 400');

// Verify Rate Limiting (HTTP 429 after 5 requests)
const rlIp = '198.51.' + (Math.floor(Math.random() * 200) + 1) + '.' + (Math.floor(Math.random() * 200) + 1);
for (let i = 0; i < 5; i++) {
  const r = await makeRequest('/api/report', 'POST', JSON.stringify(testReportPayload), { 'CF-Connecting-IP': rlIp });
  assert.strictEqual(r.statusCode, 200, `Rate limit attempt ${i + 1} must return HTTP 200`);
}
const rlExceededRes = await makeRequest('/api/report', 'POST', JSON.stringify(testReportPayload), { 'CF-Connecting-IP': rlIp });
assert.strictEqual(rlExceededRes.statusCode, 429, '6th report from same IP within window must return HTTP 429');
assert.ok(rlExceededRes.headers['retry-after'], 'HTTP 429 must include Retry-After header');
console.log('   ✓ Tool issue reporting system, rate limiting, and privacy policy disclosures verified.');

// 16. Verifying Lyric Video & Reel Studio Suite (Issue #32)...
console.log('16. Verifying Lyric Video & Reel Studio Suite (Issue #32)...');
const lvrHtmlPath = path.join(DIST_DIR, 'video', 'lyric-video-generator', 'index.html');
const lvrGuidePath = path.join(DIST_DIR, 'guides', 'video', 'lyric-video-generator', 'index.html');
assert.ok(fs.existsSync(lvrHtmlPath), 'Lyric video generator HTML must exist');
assert.ok(fs.existsSync(lvrGuidePath), 'Lyric video generator guide must exist');

const lvrHtml = fs.readFileSync(lvrHtmlPath, 'utf8');
assert.ok(lvrHtml.includes('id="lvr-canvas"'), 'Canvas element #lvr-canvas must be defined');
assert.ok(lvrHtml.includes('id="lvr-play-btn"'), 'Play button #lvr-play-btn must be defined');
assert.ok(lvrHtml.includes('id="lvr-export-btn"'), 'Export button #lvr-export-btn must be defined');
assert.ok(lvrHtml.includes('id="lvr-text-mode"'), 'Text mode select #lvr-text-mode must be defined');

const lvrGuide = fs.readFileSync(lvrGuidePath, 'utf8');
assert.ok(lvrGuide.includes('Lyric Video Generator'), 'Guide must document Lyric Video Generator');

const latestSitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
assert.ok(latestSitemap.includes('https://hivly.live/video/lyric-video-generator/'), 'Lyric video generator must be indexed in sitemap.xml');
assert.ok(latestSitemap.includes('https://hivly.live/guides/video/lyric-video-generator/'), 'Lyric video guide must be indexed in sitemap.xml');

const reReadCoreEngine = readCoreAndSuites();
assert.ok(reReadCoreEngine.includes('setupLyricVideoStudio'), 'setupLyricVideoStudio must be defined in visual-previews suite');
assert.ok(reReadCoreEngine.includes('TEXT CUTOUT MASK'), 'TEXT CUTOUT MASK must be implemented');

// Test HTTP server response for /video/lyric-video-generator/
const lvrServerRes = await makeRequest('/video/lyric-video-generator/');
assert.strictEqual(lvrServerRes.statusCode, 200, '/video/lyric-video-generator/ must return HTTP 200');
assert.ok(lvrServerRes.body.includes('Lyric Video &amp; Reel Studio'), 'Server response must serve Lyric Video & Reel Studio');

console.log('   ✓ Lyric video generator studio, canvas engine, sitemap indexing, and guide verified.');

// 17. Verifying Homepage Search Discovery & Stacking Context, Category Colors & Report Robustness (Issue #34)...
console.log("17. Verifying Homepage Search Discovery & Stacking Context, Category Colors & Report Robustness (Issue #34)...");
const indexHtmlContent = fs.readFileSync(path.join(DIST_DIR, "index.html"), "utf8");
assert.ok(indexHtmlContent.includes("id=\"cmdk-index\""), "Homepage must embed cmdk-index JSON");
assert.ok(indexHtmlContent.includes("rise relative z-50"), "Homepage search box must have z-50 stacking context to avoid overlay clipping");
assert.ok(indexHtmlContent.includes("getIndexedTools"), "Homepage search function must use getIndexedTools");
assert.ok(indexHtmlContent.includes("isTool:!0"), "Homepage search results must tag specific tools with isTool:!0");

const cmdkIndexMatch = indexHtmlContent.match(/<script id="cmdk-index" type="application\/json">(.*?)<\/script>/s);
assert.ok(cmdkIndexMatch, "cmdk-index script tag must exist");
const allIndexedTools = JSON.parse(cmdkIndexMatch[1]);
assert.ok(allIndexedTools.length >= 800, "cmdk-index must contain at least 800 tools");
assert.ok(allIndexedTools.some(t => t.url === "/tools/video-caption-generator/"), "Video Caption Generator must be indexed");
assert.ok(allIndexedTools.some(t => t.url === "/video/lyric-video-generator/"), "Lyric Video Generator must be indexed");

const themeCssContent = fs.readFileSync(path.join(DIST_DIR, "css", "honeycomb-theme.css"), "utf8");
assert.ok(themeCssContent.includes("html.dark .bg-\\[var\\(--tint-coral\\)\\]"), "Theme CSS must define dark mode coral category tint");
assert.ok(themeCssContent.includes("html.dark .bg-\\[var\\(--tint-teal\\)\\]"), "Theme CSS must define dark mode teal category tint");
assert.ok(themeCssContent.includes("html:not(.dark) .bg-\\[var\\(--tint-coral\\)\\]"), "Theme CSS must define light mode coral contrast");
assert.ok(themeCssContent.includes("#hivly-floating-report"), "Theme CSS must define #hivly-floating-report permanent positioning");

const engineContent = readCoreAndSuites();
assert.ok(engineContent.includes("bottom:16px !important;"), "Engine must enforce fixed bottom style on floating report button");

// Test HTTP OPTIONS /api/report preflight
const optionsReportRes = await makeRequest("/api/report", "OPTIONS");
assert.strictEqual(optionsReportRes.statusCode, 204, "OPTIONS /api/report must return HTTP 204");
assert.strictEqual(optionsReportRes.headers["access-control-allow-origin"], "*", "OPTIONS must include CORS allow origin *");
assert.ok(optionsReportRes.headers["access-control-allow-methods"].includes("POST"), "OPTIONS must allow POST method");

// Test POST /api/report/ with trailing slash
const slashReportRes = await makeRequest("/api/report/", "POST", JSON.stringify({
  category: "other",
  message: "Testing trailing slash report endpoint dispatch.",
  metadata: { url: "http://localhost:3333/test/" }
}), { "CF-Connecting-IP": "198.51.100.99" });
assert.strictEqual(slashReportRes.statusCode, 200, "POST /api/report/ must return HTTP 200 with trailing slash");

console.log("   ✓ Homepage search tool discovery, stacking context, category colors, and report robustness verified.");

// 18. Verifying Global Tool Repairs (CSP, Local Trace, Audio Editor, Engines, Modular Suites)...
console.log("18. Verifying Global Tool Repairs (CSP, Local Trace, Audio Editor, Engines, Modular Suites)...");
const traceRes = await makeRequest("/cdn-cgi/trace");
assert.strictEqual(traceRes.statusCode, 200, "GET /cdn-cgi/trace must return HTTP 200");
assert.ok(traceRes.body.includes("ip=127.0.0.1"), "Local /cdn-cgi/trace must report local IP without leaking VPS IP");
const traceCsp = traceRes.headers["content-security-policy"] || "";
assert.ok(traceCsp.includes("https://cloudflare-dns.com"), "CSP connect-src must permit Cloudflare DoH");
assert.ok(traceCsp.includes("https://static.cloudflareinsights.com") && traceCsp.includes("https://cloudflareinsights.com"), "CSP must permit Cloudflare Web Analytics beacon");

const workerSrc = fs.readFileSync(path.join(DIST_DIR, "..", "src", "worker.js"), "utf8");
assert.ok(workerSrc.includes("https://cloudflare-dns.com"), "Worker CSP connect-src must permit Cloudflare DoH");
assert.ok(workerSrc.includes("https://static.cloudflareinsights.com") && workerSrc.includes("https://cloudflareinsights.com"), "Worker CSP must permit Cloudflare Web Analytics beacon");

const audioEditorHtml = fs.readFileSync(path.join(DIST_DIR, "audio", "audio-editor", "index.html"), "utf8");
assert.ok(!audioEditorHtml.includes("/audio-editor-app/index.html"), "Audio editor must not embed missing /audio-editor-app/ iframe");

const audioEngine = fs.readFileSync(path.join(DIST_DIR, "js", "audio-tools-engine.js"), "utf8");
assert.ok(audioEngine.includes("shiftPitchBuffer") && audioEngine.includes("stripSilenceBuffer") && audioEngine.includes("concatAudioTracks"), "Audio engine must include pitch, silence, and merge processors");

const imageEngine = fs.readFileSync(path.join(DIST_DIR, "js", "image-tools-engine.js"), "utf8");
assert.ok(imageEngine.includes("encodeGifFromCanvases") && imageEngine.includes("encodeApngFromCanvases") && imageEngine.includes("encodeAnimatedWebpFromCanvases"), "Image engine must include binary GIF89a, APNG, and Animated WebP encoders");

assert.ok(engineContent.includes("isLlmCostSlug"), "setupAiSuite must scope LLM cost UI cleanly via explicit allowlist");
assert.ok(engineContent.includes("parseFlexibleDate"), "Dynamic date tools must validate dates safely with parseFlexibleDate");
for (const sf of imgSuiteFiles) {
  const res = await makeRequest(`/js/image-suites/${sf}`);
  assert.strictEqual(res.statusCode, 200, `/js/image-suites/${sf} must serve HTTP 200`);
  assert.ok(res.body.includes('window.__hivlyImageCore'), `/js/image-suites/${sf} must bind to window.__hivlyImageCore`);
}
for (const sf of suiteFiles) {
  const res = await makeRequest(`/js/suites/${sf}`);
  assert.strictEqual(res.statusCode, 200, `/js/suites/${sf} must serve HTTP 200`);
  assert.ok(res.body.includes('window.__hivlyCore'), `/js/suites/${sf} must bind to window.__hivlyCore`);
}
console.log(`   ✓ CSP DoH policy, local /cdn-cgi/trace, audio editor HTML, repaired engines, and ${suiteFiles.length} modular suite endpoints verified.`);

console.log('19. Auditing All HTML Pages for Compiled CSS & Layout Shell (Header/Footer)...');
{
  const exemptNoShell = new Set(['/audio/audio-editor/index.html', '/video/video-editor/index.html', '/404/index.html', '/500/index.html', '/_not-found/index.html']);
  const badPages = [];
  const checkShell = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) checkShell(p);
      else if (ent.name === 'index.html') {
        const html = fs.readFileSync(p, 'utf8');
        if (/http-equiv=["']refresh["']/i.test(html)) continue;
        const rel = '/' + path.relative(DIST_DIR, p).replace(/\\/g, '/');
        if (rel.startsWith('/cdn-cgi/') || rel.startsWith('/offline')) continue;
        const headEnd = html.indexOf('</head>');
        const head = headEnd > 0 ? html.slice(0, headEnd) : html;
        const hasCss = /BaseLayout\.[A-Za-z0-9_-]+\.css|\/_next\/static\/[^'"]+\.css|\/_astro\/[^'"]+\.css|@layer utilities/i.test(head) || (rel === '/audio/audio-editor/index.html' && /<style>[\s\S]{100,}<\/style>/i.test(head));
        const hasHeader = /<header[\s>]/i.test(html);
        const hasFooter = /<footer[\s>]/i.test(html);
        const needsShell = !exemptNoShell.has(rel) && rel.split('/').length >= 3;
        const toolsTwOk = !rel.startsWith('/tools/') || /@layer utilities|BaseLayout\.0V9ksDsp\.css|\/_next\/static\/[^'"]+\.css/i.test(head);
        if (!hasCss || !toolsTwOk || (needsShell && (!hasHeader || !hasFooter))) {
          badPages.push({ rel, hasCss, toolsTwOk, hasHeader, hasFooter });
        }
      }
    }
  };
  checkShell(DIST_DIR);
  assert.strictEqual(badPages.length, 0, `Unstyled or shell-less HTML pages detected: ${JSON.stringify(badPages.slice(0, 10))}`);
  console.log('   ✓ All HTML pages verified for compiled CSS, Tailwind utilities, header, and footer.');
}

console.log('20. Auditing Search Index (cmdk-index), Sitemap, and Workspace Hub Coverage...');
{
  const cmdkArr = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'js', 'cmdk-index.json'), 'utf8'));
  const cmdkUrls = new Set(cmdkArr.map((x) => x.url));
  const homeHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const homeMatch = homeHtml.match(/<script id="cmdk-index" type="application\/json">(.*?)<\/script>/s);
  assert.ok(homeMatch, 'Homepage must embed cmdk-index JSON');
  const homeUrls = new Set(JSON.parse(homeMatch[1]).map((x) => x.url));
  const fullSitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
  const ignoreWs = new Set(['_astro', '_next', '404', '500', '_not-found', 'about', 'assets', 'cdn-cgi', 'contact', 'css', 'error', 'guides', 'js', 'offline', 'og', 'privacy', 'proof', 'sitemaps', 'terms', 'unsubscribe', '.well-known', 'data']);
  const gaps = [];
  for (const wsEnt of fs.readdirSync(DIST_DIR, { withFileTypes: true })) {
    if (!wsEnt.isDirectory() || ignoreWs.has(wsEnt.name)) continue;
    const wsPath = path.join(DIST_DIR, wsEnt.name);
    const wsHubPath = path.join(wsPath, 'index.html');
    assert.ok(fs.existsSync(wsHubPath), `Workspace hub missing: /${wsEnt.name}/index.html`);
    const wsHtml = fs.readFileSync(wsHubPath, 'utf8');
    for (const tEnt of fs.readdirSync(wsPath, { withFileTypes: true })) {
      if (!tEnt.isDirectory() || tEnt.name.startsWith('__next')) continue;
      const htmlPath = path.join(wsPath, tEnt.name, 'index.html');
      if (!fs.existsSync(htmlPath)) continue;
      if (/http-equiv=["']refresh["']/i.test(fs.readFileSync(htmlPath, 'utf8'))) continue;
      const url = `/${wsEnt.name}/${tEnt.name}/`;
      if (!cmdkUrls.has(url) || !homeUrls.has(url) || !fullSitemap.includes(`<loc>https://hivly.live${url}</loc>`) || !wsHtml.includes(url)) {
        gaps.push({ url, cmdk: cmdkUrls.has(url), home: homeUrls.has(url), sitemap: fullSitemap.includes(`<loc>https://hivly.live${url}</loc>`), hub: wsHtml.includes(url) });
      }
    }
  }
  assert.strictEqual(gaps.length, 0, `Unindexed tools detected: ${JSON.stringify(gaps.slice(0, 10))}`);
  console.log(`   ✓ 100% of ${cmdkUrls.size} tools verified in cmdk-index.json, homepage index, sitemap.xml, and workspace hubs.`);
}

assert.ok(engineContent.includes('installGlobalArrowControls'), 'hivly-core-engine.js must install global arrow-key navigation');
assert.ok(!fs.existsSync(path.join(ROOT_DIR, 'something.txt')), 'Temporary file something.txt must be removed');

for (const slug of ['tools', 'about', 'contact', 'proof', 'privacy', 'terms', 'unsubscribe']) {
  const html = fs.readFileSync(path.join(DIST_DIR, slug, 'index.html'), 'utf8');
  assert.ok(html.includes(`https://hivly.live/${slug}/`), `/${slug}/ must reference https://hivly.live/${slug}/`);
  if (slug === 'tools') {
    assert.ok(html.includes('Tools Directory'), '/tools/ must have unique directory title instead of homepage title');
  }
  if (slug === 'unsubscribe') {
    assert.ok(html.includes('noindex'), '/unsubscribe/ must declare noindex robots directive');
    assert.ok(!/<link rel="canonical"/i.test(html), '/unsubscribe/ (noindex) must not declare rel="canonical"');
  } else {
    assert.ok(new RegExp(`<link rel="canonical" href="https://hivly\\.live/${slug}/"`).test(html), `/${slug}/ must declare self-canonical`);
  }
}

// 21. Verify Sitemap Dedup (B13), Video Editor Metadata (B12), Fake Tweet CSP (B5), Vendor AI Files (B1-B4)
{
  const locs = [...latestSitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.equal(new Set(locs).size, locs.length, 'sitemap.xml must have zero duplicate URLs');
  const ve = fs.readFileSync(path.join(DIST_DIR, 'video/video-editor/index.html'), 'utf8');
  assert.ok(ve.includes('rel="canonical"') && ve.includes('<h1'), '/video/video-editor/ must have canonical and h1');
  assert.ok(!fs.readFileSync(path.join(DIST_DIR, 'js/image-suites/non-upload.js'), 'utf8').includes('cdn.jsdelivr.net/npm/html2canvas'), 'fake-tweet-generator must use local /js/html2canvas.min.js');
  assert.ok(fs.existsSync(path.join(DIST_DIR, 'js/vendor/tesseract/tesseract.min.js')), 'Tesseract.js must be self-hosted');
  assert.ok(fs.existsSync(path.join(DIST_DIR, 'js/vendor/mediapipe/blaze_face_short_range.tflite')), 'MediaPipe FaceDetector model must be self-hosted');
  assert.ok(fs.existsSync(path.join(DIST_DIR, 'js/vendor/ort/u2netp.onnx')), 'U2-Netp ONNX model must be self-hosted');
  const acHtml = fs.readFileSync(path.join(DIST_DIR, 'audio/audio-clipper/index.html'), 'utf8');
  const acJs = fs.readFileSync(path.join(DIST_DIR, 'js/audio-clipper-engine.js'), 'utf8');
  assert.ok(acHtml.includes('audio-clipper-mount') && acHtml.includes('audio-clipper-engine.js'), '/audio/audio-clipper/ must mount audio-clipper-engine.js');
  assert.ok(fs.existsSync(path.join(DIST_DIR, 'js/vendor/lame.min.js')), 'Self-hosted lame.min.js MP3 encoder must exist');
  assert.ok(acJs.includes('findZeroCrossing') && acJs.includes('loopEndless') && acJs.includes('encodeWav') && acJs.includes('encodeMp3') && acJs.includes('exportAllZip'), 'audio-clipper-engine.js must include zoomable waveform, zero-cross snap, endless loop, WAV, MP3 & ZIP export');
  const bieHtml = fs.readFileSync(path.join(DIST_DIR, 'image/bulk-image-editor/index.html'), 'utf8');
  assert.ok(bieHtml.includes('bie-mount') && bieHtml.includes('/js/bulk-image/app.js') && bieHtml.includes('/css/bulk-image-editor.css'), '/image/bulk-image-editor/ must mount modular bulk-image app');
  for (const mod of ['presets.js', 'pipeline.js', 'export.js', 'controls.js', 'app.js']) {
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'js/bulk-image', mod)), `Missing bulk-image module: ${mod}`);
  }
  assert.ok(fs.readFileSync(path.join(DIST_DIR, 'js/bulk-image/export.js'), 'utf8').includes('extractImagesFromZip'), 'bulk-image export.js must support ZIP input extraction');
}

console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!\n");
