import fs from 'node:fs';
import path from 'node:path';

const outDir = '/root/hivly/out';
const distDir = '/root/hivly/dist';

// 1. Copy _next directory
fs.cpSync(path.join(outDir, '_next'), path.join(distDir, '_next'), { recursive: true });

// 2. Copy root index.html
fs.copyFileSync(path.join(outDir, 'index.html'), path.join(distDir, 'index.html'));

// 3. Copy top-level static pages
['tools', 'about', 'proof', 'privacy', 'terms', 'contact'].forEach((p) => {
  const src = path.join(outDir, p, 'index.html');
  const destDir = path.join(distDir, p);
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(destDir, 'index.html'));
});

// 4. Copy workspace hubs
const cmdk = JSON.parse(
  fs.readFileSync(path.join(distDir, 'js', 'cmdk-index.json'), 'utf8'),
);
const workspaces = new Set();
for (const item of cmdk) {
  const prefix = item.url.split('/').filter(Boolean)[0];
  if (prefix) workspaces.add(prefix);
}
workspaces.add('resonance');
workspaces.add('brand');
workspaces.add('css');

for (const ws of workspaces) {
  const src = path.join(outDir, ws, 'index.html');
  const dest = path.join(distDir, ws, 'index.html');
  if (fs.existsSync(src)) fs.copyFileSync(src, dest);
}

// 5. Ensure favicon.ico exists in dist/ and dist/assets/
if (fs.existsSync(path.join(outDir, 'favicon.ico'))) {
  fs.copyFileSync(path.join(outDir, 'favicon.ico'), path.join(distDir, 'favicon.ico'));
  fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(outDir, 'favicon.ico'), path.join(distDir, 'assets', 'favicon.ico'));
}

console.log('Successfully synchronized Next.js App Router build into dist/!');
