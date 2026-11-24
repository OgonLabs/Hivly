import fs from 'node:fs';
import path from 'node:path';

const distDir = '/root/hivly/dist';
const outDir = '/root/hivly/out';

if (!fs.existsSync(outDir)) {
  console.error('Error: out directory does not exist. Run next build first.');
  process.exit(1);
}

// 1. Copy _astro and js into out/, and copy static stylesheet files from dist/css/ into out/css/
const astroSrc = path.join(distDir, '_astro');
if (fs.existsSync(astroSrc)) {
  fs.cpSync(astroSrc, path.join(outDir, '_astro'), { recursive: true });
}

const cssSrc = path.join(distDir, 'css');
if (fs.existsSync(cssSrc)) {
  const cssDest = path.join(outDir, 'css');
  if (!fs.existsSync(cssDest)) fs.mkdirSync(cssDest, { recursive: true });
  for (const f of fs.readdirSync(cssSrc)) {
    if (f.endsWith('.css')) {
      fs.copyFileSync(path.join(cssSrc, f), path.join(cssDest, f));
    }
  }
}

// Merge js directory
fs.cpSync(path.join(distDir, 'js'), path.join(outDir, 'js'), { recursive: true });

// 2. Copy all tool subdirectories into out/ (preserving Next.js workspace hubs)
const workspaces = fs
  .readdirSync(distDir, { withFileTypes: true })
  .filter(
    (d) =>
      d.isDirectory() &&
      ![
        '_astro',
        'css',
        'js',
        'assets',
        'node_modules',
        'cdn-cgi',
        '404',
        '500',
        'error',
        'sitemaps',
      ].includes(d.name),
  );

let copiedTools = 0;
for (const ws of workspaces) {
  const wsDistPath = path.join(distDir, ws.name);
  const wsOutPath = path.join(outDir, ws.name);
  if (!fs.existsSync(wsOutPath)) {
    fs.mkdirSync(wsOutPath, { recursive: true });
  }

  const entries = fs.readdirSync(wsDistPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const toolSrc = path.join(wsDistPath, entry.name);
      const toolDest = path.join(wsOutPath, entry.name);
      fs.cpSync(toolSrc, toolDest, { recursive: true });
      copiedTools++;
    }
  }
}

// 3. Verify URL integrity
const cmdk = JSON.parse(
  fs.readFileSync(path.join(distDir, 'js', 'cmdk-index.json'), 'utf8'),
);
let missing = 0;
let found = 0;

for (const item of cmdk) {
  const relPath = item.url.replace(/^\/|\/$/g, '');
  const targetHtml = path.join(outDir, relPath, 'index.html');
  if (fs.existsSync(targetHtml)) {
    found++;
  } else {
    missing++;
    console.error(`Missing URL: ${item.url} -> expected at: ${targetHtml}`);
  }
}

console.log(`[Hivly SSG Sync] Synced ${copiedTools} tools. URL Verification: ${found}/${cmdk.length} present (Missing: ${missing})`);

if (missing > 0) {
  console.error(`Link integrity check failed: ${missing} missing pages.`);
  process.exit(1);
} else {
  console.log('Link integrity check passed: 100% of canonical URLs present in out/!');
}
