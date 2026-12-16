/**
 * Hivly Full SEO Audit Test Suite
 * Checks all HTML pages in dist/, sitemaps, robots.txt, canonicals, titles, descriptions,
 * H1 uniqueness, OG/Twitter tags, JSON-LD validity, and noindex rules.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');

function walkHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === '_next' || entry.name === '_astro' || entry.name === 'js' || entry.name === 'css' || entry.name === 'og') continue;
      walkHtmlFiles(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.html')) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function fileToRoute(filePath) {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html' || rel === '404/index.html' || rel === '_not-found/index.html') return null;
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

function extractTagAttr(html, regex) {
  const m = html.match(regex);
  return m ? m[1].trim() : '';
}

function decodeHtml(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(s) {
  return decodeHtml(String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

console.log('Running Hivly Full SEO & Metadata Audit...\n');

// 1. robots.txt
const robotsPath = path.join(DIST_DIR, 'robots.txt');
assert.ok(fs.existsSync(robotsPath), 'dist/robots.txt must exist');
const robots = fs.readFileSync(robotsPath, 'utf8');
assert.ok(/Sitemap:\s*https:\/\/hivly\.live\/sitemap(-index)?\.xml/i.test(robots), 'robots.txt must reference https://hivly.live/sitemap.xml or sitemap-index.xml');
assert.ok(/Allow:\s*\//i.test(robots), 'robots.txt must allow crawling');
assert.ok(/Disallow:\s*\/unsubscribe/i.test(robots) || fs.existsSync(path.join(DIST_DIR, 'unsubscribe/index.html')), 'robots/unsubscribe check');
console.log('1. robots.txt verified.');

// 2. Sitemaps & URL Existence + Uniqueness
const sitemaps = ['sitemap.xml', 'sitemap-all.xml', 'sitemap-index.xml'].filter(s => fs.existsSync(path.join(DIST_DIR, s)));
function sitemapLocations(file) {
  const xml = fs.readFileSync(path.join(DIST_DIR, file), 'utf8');
  return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1].trim());
}

const indexedPages = sitemapLocations('sitemap-index.xml').flatMap(url =>
  sitemapLocations(new URL(url).pathname)
);
assert.deepEqual(new Set(indexedPages), new Set(sitemapLocations('sitemap.xml')),
  'The sitemap index and flat sitemap must cover the same pages');

const sitemapUrls = new Set();
for (const sm of sitemaps) {
  const p = path.join(DIST_DIR, sm);
  assert.ok(fs.existsSync(p), `Missing ${sm}`);
  const xml = fs.readFileSync(p, 'utf8');
  const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1].trim());
  const seen = new Set();
  const dups = [];
  const broken = [];
  for (const loc of locs) {
    assert.ok(loc.startsWith('https://hivly.live/'), `Non-canonical origin in ${sm}: ${loc}`);
    if (seen.has(loc)) dups.push(loc);
    seen.add(loc);
    sitemapUrls.add(loc);
    const route = loc.replace('https://hivly.live', '');
    if (route.endsWith('.xml')) {
      if (!fs.existsSync(path.join(DIST_DIR, route))) broken.push(loc);
      continue;
    }
    const target = path.join(DIST_DIR, route, route.endsWith('.html') ? '' : 'index.html');
    const altTarget = path.join(DIST_DIR, route.replace(/\/$/, '') + '.html');
    if (!fs.existsSync(target) && !fs.existsSync(altTarget)) {
      broken.push(loc);
    }
  }
  assert.strictEqual(dups.length, 0, `${sm} has duplicate URLs: ${dups.slice(0, 5).join(', ')}`);
  assert.strictEqual(broken.length, 0, `${sm} has URLs missing from dist/: ${broken.slice(0, 5).join(', ')}`);
  assert.ok(!locs.some(u => u.includes('/unsubscribe')), `${sm} must NOT include /unsubscribe/`);
  console.log(`2. ${sm}: ${locs.length} unique URLs, 0 duplicates, 0 broken routes.`);
}

// 3. Audit EVERY HTML page
const htmlFiles = walkHtmlFiles(DIST_DIR);
const titleMap = new Map();
const descMap = new Map();
const canonicalMap = new Map();

const issues = {
  missingTitle: [],
  titleTooLongOrShort: [],
  missingDesc: [],
  descTooLongOrShort: [],
  missingCanonical: [],
  wrongCanonical: [],
  missingViewport: [],
  missingOgTitleOrDesc: [],
  missingOgImage: [],
  brokenOgImage: [],
  missingOrMultiH1: [],
  unsubscribeIndexable: [],
  badJsonLd: [],
  duplicateTitles: [],
  duplicateDescs: []
};

for (const file of htmlFiles) {
  const route = fileToRoute(file);
  if (!route) continue; // skip 404 / _not-found
  // Skip internal error & Cloudflare telemetry routes (not SEO landing pages)
  if (route === '/500/' || route === '/500.html' || route.startsWith('/error/') || route.startsWith('/cdn-cgi/')) {
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');

  // Unsubscribe must have noindex
  if (route === '/unsubscribe/') {
    const robotsMeta = extractTagAttr(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i)
      || extractTagAttr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']robots["']/i);
    if (!/noindex/i.test(robotsMeta)) {
      issues.unsubscribeIndexable.push(route);
    }
    continue;
  }

  // Title
  const title = stripTags(extractTagAttr(html, /<title[^>]*>([\s\S]*?)<\/title>/i));
  if (!title) {
    issues.missingTitle.push(route);
  } else {
    if (title.length < 10 || title.length > 75) {
      issues.titleTooLongOrShort.push(`${route} (${title.length}: ${title})`);
    }
    if (!titleMap.has(title)) titleMap.set(title, []);
    titleMap.get(title).push(route);
  }

  // Meta description (must be present & non-empty)
  const descRaw =
    html.match(/<meta[^>]+name=(["'])description\1[^>]+content=(["'])([\s\S]*?)\2/i)?.[3] ??
    html.match(/<meta[^>]+content=(["'])([\s\S]*?)\1[^>]+name=(["'])description\3/i)?.[2] ??
    '';
  const desc = decodeHtml(descRaw.trim());
  if (!desc) {
    issues.missingDesc.push(route);
  } else {
    if (desc.length < 30 || desc.length > 210) {
      issues.descTooLongOrShort.push(`${route} (${desc.length})`);
    }
    if (!descMap.has(desc)) descMap.set(desc, []);
    descMap.get(desc).push(route);
  }

  // Canonical
  const canon =
    extractTagAttr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
    extractTagAttr(html, /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
  const expectedCanon = `https://hivly.live${route}`;
  if (!canon) {
    issues.missingCanonical.push(route);
  } else {
    const normCanon = canon.endsWith('/') || canon.endsWith('.html') ? canon : canon + '/';
    if (normCanon !== expectedCanon) {
      issues.wrongCanonical.push(`${route} -> ${canon} (expected ${expectedCanon})`);
    }
    if (!canonicalMap.has(normCanon)) canonicalMap.set(normCanon, []);
    canonicalMap.get(normCanon).push(route);
  }

  // Viewport
  if (!/<meta[^>]+name=["']viewport["']/i.test(html)) {
    issues.missingViewport.push(route);
  }

  // OG tags
  const ogTitle = extractTagAttr(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    extractTagAttr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const ogDesc = extractTagAttr(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
    extractTagAttr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i);
  if (!ogTitle || !ogDesc) {
    issues.missingOgTitleOrDesc.push(route);
  }

  const ogImg = extractTagAttr(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    extractTagAttr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
    extractTagAttr(html, /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) ||
    extractTagAttr(html, /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
  if (!ogImg) {
    issues.missingOgImage.push(route);
  } else if (ogImg.startsWith('https://hivly.live/')) {
    const imgRel = ogImg.replace('https://hivly.live', '');
    if (!fs.existsSync(path.join(DIST_DIR, imgRel))) {
      issues.brokenOgImage.push(`${route} -> ${ogImg}`);
    }
  }

  // Exactly 1 visible <h1> per page
  const h1Matches = Array.from(html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi));
  const nonEmptyH1 = h1Matches.filter(m => stripTags(m[1]).length > 0);
  if (nonEmptyH1.length !== 1) {
    issues.missingOrMultiH1.push(`${route} (count=${nonEmptyH1.length})`);
  }

  // JSON-LD syntax check
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(m[1]);
    } catch {
      issues.badJsonLd.push(route);
    }
  }
}

for (const [t, routes] of titleMap.entries()) {
  if (routes.length > 1) issues.duplicateTitles.push(`"${t}" -> [${routes.join(', ')}]`);
}
for (const [d, routes] of descMap.entries()) {
  if (routes.length > 1) issues.duplicateDescs.push(`"${d.slice(0, 60)}..." -> [${routes.join(', ')}]`);
}

console.log(`3. Audited ${htmlFiles.length} HTML files across dist/:`);
let failCount = 0;
for (const [k, list] of Object.entries(issues)) {
  if (list.length > 0) {
    failCount++;
    console.log(`   ✗ ${k}: ${list.length}`);
    list.slice(0, 8).forEach(item => console.log(`      - ${item}`));
  } else {
    console.log(`   ✓ ${k}: 0`);
  }
}

assert.strictEqual(failCount, 0, `SEO audit found ${failCount} failing categories!`);
console.log('\n🎉 ALL SEO & METADATA CHECKS PASSED!');
