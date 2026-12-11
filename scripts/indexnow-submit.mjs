import fs from 'node:fs';
import path from 'node:path';

const KEY = '2ab78c6e3ba2402a879316f39339fbb2';
const HOST = 'hivly.live';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = '/root/hivly/dist/sitemap.xml';

const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1].trim());
console.log(`Found ${urls.length} URLs in sitemap.xml. Submitting to IndexNow...`);

// IndexNow accepts up to 10,000 URLs per POST request
for (let i = 0; i < urls.length; i += 10000) {
  const chunk = urls.slice(i, i + 10000);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: chunk
    })
  });
  const text = await res.text();
  console.log(`Chunk ${i / 10000 + 1} (${chunk.length} URLs) -> HTTP ${res.status}`, text || '(accepted)');
}
