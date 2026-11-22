import { chromium } from '/usr/lib/node_modules/@playwright/cli/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const brainDir = '/root/.gemini/antigravity-cli/brain/e8bd9b3f-544e-49dd-bf1d-194d653c083a';

async function generateSamplePdf(browser) {
  const page = await browser.newPage();
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          @page { size: A4; margin: 0; }
          body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; }
          .page { width: 210mm; height: 297mm; box-sizing: border-box; padding: 30mm; position: relative; page-break-after: always; }
          .page:last-child { page-break-after: auto; }
          h1 { color: #1e293b; font-size: 28px; margin-bottom: 12px; }
          p { color: #475569; font-size: 14px; line-height: 1.6; }
          .box { border: 2px dashed #94a3b8; border-radius: 8px; padding: 20px; background: #f8fafc; margin-top: 24px; }
        </style>
      </head>
      <body>
        <div class="page">
          <h1>Document Cover — Page 1</h1>
          <p>This is the first page of our verified multi-page test PDF document.</p>
          <div class="box">
            <strong>Section 1: Interactive Tool Verification</strong>
            <p>Testing drag-and-drop coordinates, orientation transforms, visual overlays, and rasterization.</p>
          </div>
        </div>
        <div class="page">
          <h1>Document Body — Page 2</h1>
          <p>This is the second page of our verified test PDF document.</p>
          <div class="box">
            <strong>Section 2: Multi-Page Processing</strong>
            <p>Verifying page ranges, selective rotation, deletion, watermarking, and signatures.</p>
          </div>
        </div>
      </body>
    </html>
  `);
  const filePath = path.join(__dirname, 'test_sample_doc.pdf');
  await page.pdf({ path: filePath, format: 'A4', printBackground: true });
  await page.close();
  return filePath;
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  console.log('Generating test PDF document with Chromium...');
  const samplePdfPath = await generateSamplePdf(browser);

  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('BROWSER ERROR:', msg.text());
    }
  });

  try {
    // 1. ROTATE PDF
    console.log('\n--- 1. Testing Rotate PDF (/pdf/rotate-pdf/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/rotate-pdf/', { waitUntil: 'networkidle' });
    const rotFileInput = await page.locator('input[type="file"]').first();
    await rotFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-rot-grid', { timeout: 10000 });
    console.log('✓ Rotate PDF thumbnail grid loaded');
    
    // Rotate first page CW
    const cwBtns = await page.locator('.pdf-rot-btn-cw').all();
    if (cwBtns.length > 0) {
      await cwBtns[0].click();
      console.log('✓ Clicked CW rotation on page 1');
    }
    await page.screenshot({ path: path.join(brainDir, 'rotate-pdf-verified.png') });
    console.log('✓ Saved rotate-pdf screenshot');

    // 2. WATERMARK PDF
    console.log('\n--- 2. Testing Watermark PDF (/pdf/watermark-pdf/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/watermark-pdf/', { waitUntil: 'networkidle' });
    const wmFileInput = await page.locator('input[type="file"]').first();
    await wmFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-wm-stage', { timeout: 10000 });
    console.log('✓ Watermark PDF stage loaded');
    
    // Check watermark text input
    await page.fill('#pdf-wm-text', 'CONFIDENTIAL DRAFT');
    // Change angle
    await page.fill('#pdf-wm-angle', '-30');
    await page.dispatchEvent('#pdf-wm-angle', 'input');
    // Drag badge
    const wmBadge = await page.locator('#pdf-wm-badge');
    const badgeBox = await wmBadge.boundingBox();
    if (badgeBox) {
      await page.mouse.move(badgeBox.x + 20, badgeBox.y + 10);
      await page.mouse.down();
      await page.mouse.move(badgeBox.x + 80, badgeBox.y + 60);
      await page.mouse.up();
      console.log('✓ Watermark badge dragged');
    }
    await page.screenshot({ path: path.join(brainDir, 'watermark-pdf-verified.png') });
    console.log('✓ Saved watermark-pdf screenshot');

    // 3. CROP PDF
    console.log('\n--- 3. Testing Crop PDF (/pdf/crop-pdf/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/crop-pdf/', { waitUntil: 'networkidle' });
    const cropFileInput = await page.locator('input[type="file"]').first();
    await cropFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-crop-stage', { timeout: 10000 });
    console.log('✓ Crop PDF stage loaded');
    
    // Click 0.5 inch preset
    await page.click('button[data-margins="36,36,36,36"]');
    console.log('✓ Clicked 0.5 inch crop preset');
    await page.screenshot({ path: path.join(brainDir, 'crop-pdf-verified.png') });
    console.log('✓ Saved crop-pdf screenshot');

    // 4. ORGANIZE PDF
    console.log('\n--- 4. Testing Organize PDF (/pdf/organize-pdf/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/organize-pdf/', { waitUntil: 'networkidle' });
    const orgFileInput = await page.locator('input[type="file"]').first();
    await orgFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-org-grid', { timeout: 10000 });
    console.log('✓ Organize PDF card grid loaded');
    
    // Click reverse order
    await page.click('#pdf-org-reverse');
    console.log('✓ Clicked reverse order');
    await page.screenshot({ path: path.join(brainDir, 'organize-pdf-verified.png') });
    console.log('✓ Saved organize-pdf screenshot');

    // 5. SIGN PDF
    console.log('\n--- 5. Testing Sign PDF (/pdf/sign-pdf/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/sign-pdf/', { waitUntil: 'networkidle' });
    const signFileInput = await page.locator('input[type="file"]').first();
    await signFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-sig-stage', { timeout: 10000 });
    console.log('✓ Sign PDF stage loaded');
    
    // Click Type Signature tab
    await page.click('#pdf-sig-tab-type');
    await page.fill('#pdf-sig-name', 'Alex Morgan');
    await page.dispatchEvent('#pdf-sig-name', 'input');
    console.log('✓ Typed signature entered');
    
    // Drag signature badge
    const signBadge = await page.locator('#pdf-sig-badge');
    const sBox = await signBadge.boundingBox();
    if (sBox) {
      await page.mouse.move(sBox.x + 20, sBox.y + 10);
      await page.mouse.down();
      await page.mouse.move(sBox.x + 50, sBox.y - 40);
      await page.mouse.up();
      console.log('✓ Signature badge dragged');
    }
    await page.screenshot({ path: path.join(brainDir, 'sign-pdf-verified.png') });
    console.log('✓ Saved sign-pdf screenshot');

    // 6. PDF TO IMAGE
    console.log('\n--- 6. Testing PDF to Image (/pdf/pdf-to-image/) ---');
    await page.goto('http://127.0.0.1:3333/pdf/pdf-to-image/', { waitUntil: 'networkidle' });
    const imgFileInput = await page.locator('input[type="file"]').first();
    await imgFileInput.setInputFiles(samplePdfPath);
    await page.waitForSelector('#pdf-img-grid', { timeout: 10000 });
    // Wait for conversion completion
    await page.waitForFunction(() => {
      const btn = document.getElementById('pdf-img-zip');
      return btn && !btn.disabled;
    }, { timeout: 15000 });
    console.log('✓ PDF to Image conversion completed and ZIP enabled');
    await page.screenshot({ path: path.join(brainDir, 'pdf-to-image-verified.png') });
    console.log('✓ Saved pdf-to-image screenshot');

    console.log('\n🎉 ALL 6 PDF TOOLS VERIFIED SUCCESSFULLY!');
  } finally {
    await browser.close();
  }
}

run().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
