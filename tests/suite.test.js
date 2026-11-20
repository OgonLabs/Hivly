import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

console.log('Running Hivly verification test suite...\n');

// 1. Verify engine syntax and absence of unsafe eval
console.log('1. Checking hivly-core-engine.js for security and safe math evaluator...');
const coreEngine = fs.readFileSync(path.join(ROOT_DIR, 'dist/js/hivly-core-engine.js'), 'utf8');
assert.ok(!coreEngine.includes('Function(\'"use strict"; return (\' + sanitized + \')\')()'), 'Unsafe Function eval must be eliminated');
assert.ok(coreEngine.includes('parseExpression') && coreEngine.includes('parseTerm'), 'Recursive descent safe math parser must be present');
assert.ok(!coreEngine.includes("setResult('abandon ability able about above absent absorb abstract absurd abuse access accident')") && !coreEngine.includes("setResult(`abandon ability able about above absent absorb abstract absurd abuse access accident`)"), 'Hardcoded BIP-39 seed phrase setResult must be eliminated');
assert.ok(coreEngine.includes('bip39Words'), 'Dynamic BIP-39 wordlist must be used');
console.log('   ✓ Safe math evaluator and dynamic BIP-39 confirmed.');

// 2. Verify XSS sink sanitization in image-tools-engine.js
console.log('2. Checking image-tools-engine.js for XSS sanitization...');
const imgEngine = fs.readFileSync(path.join(ROOT_DIR, 'dist/js/image-tools-engine.js'), 'utf8');
assert.ok(!imgEngine.includes('${file.name}</p>'), 'Raw unsanitized file.name in innerHTML must be eliminated');
assert.ok(imgEngine.includes('escapeHtml(file.name)'), 'file.name must be escaped with escapeHtml');
console.log('   ✓ XSS sanitization confirmed.');

// 3. Verify error pages have no AdSense tags
console.log('3. Checking error pages for absence of Google AdSense tags...');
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
  }
}
console.log('   ✓ All tested error pages are clean of AdSense.');

// 4. Verify sitemaps have zero legacy subdomain URLs
console.log('4. Checking sitemaps for legacy subdomain references...');
const sitemap = fs.readFileSync(path.join(ROOT_DIR, 'dist/sitemap.xml'), 'utf8');
assert.ok(!sitemap.includes('.hivly.live/'), 'Legacy subdomains must not be present in dist/sitemap.xml');
assert.ok(sitemap.includes('https://hivly.live/'), 'Canonical URL structure must be used');
console.log('   ✓ Sitemap consolidation verified.');

// 5. Verify local server HTTP error handling and security headers
console.log('5. Testing local HTTP server responses and security headers...');
function makeRequest(reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3333,
        path: reqPath,
        method: 'GET'
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

const homeRes = await makeRequest('/');
assert.equal(homeRes.statusCode, 200, 'Homepage must return HTTP 200');
assert.equal(homeRes.headers['x-content-type-options'], 'nosniff', 'Security header X-Content-Type-Options must be nosniff');
assert.equal(homeRes.headers['x-frame-options'], 'SAMEORIGIN', 'Security header X-Frame-Options must be SAMEORIGIN');
assert.ok(homeRes.headers['referrer-policy'], 'Referrer-Policy header must be present');
assert.ok(homeRes.headers['permissions-policy'], 'Permissions-Policy header must be present');

// Test malformed URI decoding
const badUriRes = await makeRequest('/%c0%af');
assert.equal(badUriRes.statusCode, 400, 'Malformed URI percent encoding must return HTTP 400 Bad Request');

// Test path traversal containment
const traversalRes = await makeRequest('/../../../etc/passwd');
assert.ok([403, 404].includes(traversalRes.statusCode), 'Path traversal must be rejected with 403 or 404');

console.log('   ✓ Server HTTP 200, 400, 403 and security headers verified.');

console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY!');
