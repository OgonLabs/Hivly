import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '3333', 10);
const HOST = process.env.HOST || '0.0.0.0';
const DIST_DIR = path.resolve(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm'
};

function getSafePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch (e) {
    return null; // Malformed percent-encoding
  }
  const safe = path.normalize(decoded).replace(/^(\.\.[\/\\])+/, '');
  const resolved = path.resolve(DIST_DIR, '.' + path.sep + safe);
  if (!resolved.startsWith(DIST_DIR + path.sep) && resolved !== DIST_DIR) {
    return false; // Path traversal attempt outside DIST_DIR
  }
  return resolved;
}

// In-memory cache for mapping /<tool-name> -> dist/<category>/<tool-name>/index.html
const routeCache = new Map();
let lastCacheBuild = 0;

function getToolIndex(toolName) {
  const now = Date.now();
  if (now - lastCacheBuild > 10000 || !routeCache.has(toolName)) {
    try {
      const entries = fs.readdirSync(DIST_DIR, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory() && !entry.name.startsWith('.') && !entry.name.startsWith('_')) {
          const cat = entry.name;
          const catDir = path.join(DIST_DIR, cat);
          try {
            const subs = fs.readdirSync(catDir, { withFileTypes: true });
            for (const sub of subs) {
              if (sub.isDirectory()) {
                const targetFile = path.join(catDir, sub.name, 'index.html');
                if (fs.existsSync(targetFile)) {
                  routeCache.set(sub.name, targetFile);
                }
              }
            }
          } catch {}
        }
      }
      lastCacheBuild = now;
    } catch {}
  }
  return routeCache.get(toolName);
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://static.cloudflareinsights.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' blob: data: https:; media-src 'self' blob: data:; worker-src 'self' blob:; connect-src 'self' blob: data: https://cloudflare-dns.com https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none';"
};

function withSecurityHeaders(extra = {}) {
  return { ...SECURITY_HEADERS, ...extra };
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, withSecurityHeaders({
      'Allow': 'GET, HEAD, POST, OPTIONS',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Range, CF-Connecting-IP, X-Forwarded-For',
      'Access-Control-Max-Age': '86400'
    }));
    res.end();
    return;
  }

  // Route /api/contact (Lightweight local/stateless contact acknowledgement)
  const reqCleanPath = (req.url || '/').split('?')[0];
  if (reqCleanPath === '/api/contact' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { if (body.length < 16384) body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        if (data.website) {
          res.writeHead(200, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
          return res.end(JSON.stringify({ ok: true }));
        }
        if (!data.name || !data.email || !data.message) {
          res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
          return res.end(JSON.stringify({ ok: false, error: 'Please fill in your name, email and message.' }));
        }
        res.writeHead(200, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }));
      }
    });
    return;
  }

  // Local /cdn-cgi/trace endpoint for what-is-my-ip without external requests or leaked IPs
  if (reqCleanPath === '/cdn-cgi/trace' && (req.method === 'GET' || req.method === 'HEAD')) {
    const rawIp = req.headers['cf-connecting-ip'] ||
                  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
                  req.socket.remoteAddress || '127.0.0.1';
    const clientIp = rawIp.replace(/^::ffff:/, '');
    const traceBody = `fl=local\nh=${req.headers.host || '127.0.0.1'}\nip=${clientIp}\nts=${(Date.now() / 1000).toFixed(3)}\nvisit_scheme=http\nloc=XX\n`;
    res.writeHead(200, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }));
    return res.end(req.method === 'HEAD' ? '' : traceBody);
  }

  // Route /api/report (Tool issue reporting with device metadata, rate limiting, and local storage)
  if ((reqCleanPath === '/api/report' || reqCleanPath === '/api/report/') && req.method === 'OPTIONS') {
    res.writeHead(204, withSecurityHeaders({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    }));
    return res.end();
  }

  if ((reqCleanPath === '/api/report' || reqCleanPath === '/api/report/') && req.method === 'POST') {
    const ip = req.headers['cf-connecting-ip'] ||
               (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
               req.socket.remoteAddress || '127.0.0.1';

    // Rate limiter: max 5 requests per 15 minutes per IP
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;
    const maxRequests = 5;

    if (!global.__reportRateLimit) global.__reportRateLimit = new Map();
    const rateLimitMap = global.__reportRateLimit;

    if (rateLimitMap.size > 1000) {
      for (const [k, v] of rateLimitMap.entries()) {
        if (now > v.resetTime) rateLimitMap.delete(k);
      }
    }

    const currentRecord = rateLimitMap.get(ip) || { count: 0, resetTime: now + windowMs };
    if (now > currentRecord.resetTime) {
      currentRecord.count = 0;
      currentRecord.resetTime = now + windowMs;
    }

    if (currentRecord.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((currentRecord.resetTime - now) / 1000));
      res.writeHead(429, withSecurityHeaders({
        'Content-Type': 'application/json; charset=utf-8',
        'Retry-After': String(retryAfterSec)
      }));
      return res.end(JSON.stringify({
        ok: false,
        error: 'Too many reports submitted. Please wait a few minutes before submitting another report.'
      }));
    }

    let body = '';
    req.on('data', chunk => {
      if (body.length < 32768) body += chunk;
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');

        // Honeypot check for spam bots
        if (payload.website) {
          res.writeHead(200, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
          return res.end(JSON.stringify({ ok: true, id: 'rep_accepted' }));
        }

        const message = typeof payload.message === 'string' ? payload.message.trim() : '';
        if (!message || message.length < 5) {
          res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
          return res.end(JSON.stringify({ ok: false, error: 'Please describe the issue with at least 5 characters.' }));
        }
        if (message.length > 5000) {
          res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
          return res.end(JSON.stringify({ ok: false, error: 'Message cannot exceed 5000 characters.' }));
        }

        // Increment rate limit counter
        currentRecord.count++;
        rateLimitMap.set(ip, currentRecord);

        const reportId = `rep_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const reportRecord = {
          id: reportId,
          createdAt: new Date().toISOString(),
          category: String(payload.category || 'other').slice(0, 100),
          message: message,
          email: typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '',
          toolUrl: typeof payload.metadata?.url === 'string' ? payload.metadata.url.slice(0, 500) : '',
          toolPath: typeof payload.metadata?.pathname === 'string' ? payload.metadata.pathname.slice(0, 200) : '',
          deviceMetadata: {
            userAgent: String(payload.metadata?.userAgent || '').slice(0, 500),
            platform: String(payload.metadata?.platform || '').slice(0, 100),
            screenResolution: String(payload.metadata?.screenResolution || '').slice(0, 50),
            viewport: String(payload.metadata?.viewport || '').slice(0, 50),
            devicePixelRatio: Number(payload.metadata?.devicePixelRatio) || 1,
            language: String(payload.metadata?.language || '').slice(0, 50),
            colorScheme: String(payload.metadata?.colorScheme || '').slice(0, 20),
            timezone: String(payload.metadata?.timezone || '').slice(0, 100),
            touchSupport: Boolean(payload.metadata?.touchSupport),
            connectionType: String(payload.metadata?.connectionType || '').slice(0, 50)
          }
        };

        // Write report to local storage
        const reportsDir = path.join(process.cwd(), 'data', 'reports');
        if (!fs.existsSync(reportsDir)) {
          fs.mkdirSync(reportsDir, { recursive: true });
        }
        fs.writeFileSync(path.join(reportsDir, `${reportId}.json`), JSON.stringify(reportRecord, null, 2), 'utf8');

        const jsonlPath = path.join(process.cwd(), 'data', 'reports.jsonl');
        fs.appendFileSync(jsonlPath, JSON.stringify(reportRecord) + '\n', 'utf8');

        res.writeHead(200, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
        res.end(JSON.stringify({ ok: true, id: reportId }));
      } catch {
        res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'application/json; charset=utf-8' }));
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }));
      }
    });
    return;
  }

  // Only handle GET and HEAD
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const custom405 = path.join(DIST_DIR, 'error', '405', 'index.html');
    if (fs.existsSync(custom405)) {
      res.writeHead(405, withSecurityHeaders({ 'Content-Type': 'text/html; charset=utf-8', 'Allow': 'GET, HEAD, OPTIONS' }));
      return fs.createReadStream(custom405).pipe(res);
    }
    res.writeHead(405, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET, HEAD, OPTIONS' }));
    res.end('Method Not Allowed');
    return;
  }

  // Extract host & redirect any legacy subdomains to root domain
  const hostHeader = (req.headers.host || '').toLowerCase();
  const hostNoPort = hostHeader.split(':')[0];
  if (hostNoPort.endsWith('.hivly.live')) {
    const prefix = hostNoPort.slice(0, -'.hivly.live'.length);
    const parts = prefix.split('.');
    if (parts.length === 1 && parts[0] !== 'www') {
      const sub = parts[0];
      const cleanPath = req.url.split('?')[0].replace(/^\/+|\/+$/g, '');
      const target = cleanPath.startsWith(sub + '/') ? '/' + cleanPath + '/' : '/' + sub + '/' + (cleanPath ? cleanPath + '/' : '');
      res.writeHead(301, withSecurityHeaders({ 'Location': 'https://hivly.live' + target }));
      res.end();
      return;
    }
  }

  const cleanUrl = req.url.split('?')[0];

  // Support real HTTP status code simulation on /error/:code/ when requested with ?status=real
  const errorMatch = cleanUrl.match(/^\/error\/(\d{3})\/?$/);
  if (errorMatch) {
    const codeNum = errorMatch[1];
    const errorFilePath = path.join(DIST_DIR, 'error', codeNum, 'index.html');
    const urlObj = new URL(req.url, 'http://localhost');
    if (urlObj.searchParams.get('status') === 'real' && fs.existsSync(errorFilePath)) {
      res.writeHead(parseInt(codeNum, 10), withSecurityHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
      return fs.createReadStream(errorFilePath).pipe(res);
    }
  }

  // Route /robots.txt
  if (cleanUrl === '/robots.txt') {
    const robotsPath = path.join(DIST_DIR, 'robots.txt');
    if (fs.existsSync(robotsPath)) {
      return serveFile(robotsPath, req, res);
    }
  }

  // Legacy DTI slug alias
  if (cleanUrl === '/dti-calculator' || cleanUrl === '/dti-calculator/' || cleanUrl === '/finance/dti-calculator' || cleanUrl === '/finance/dti-calculator/') {
    res.writeHead(301, withSecurityHeaders({ Location: '/finance/debt-to-income-calculator/' }));
    res.end();
    return;
  }

  // Route /sitemap.xml (Single Comprehensive Sitemap)
  if (cleanUrl === '/sitemap.xml' || cleanUrl === '/sitemap-all.xml') {
    const rootSitemap = path.join(DIST_DIR, 'sitemap.xml');
    if (fs.existsSync(rootSitemap)) {
      return serveFile(rootSitemap, req, res);
    }
  }

  let filePath = getSafePath(req.url);
  if (filePath === null) {
    res.writeHead(400, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end('Bad Request: Malformed URI');
    return;
  }
  if (filePath === false) {
    res.writeHead(403, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end('Forbidden');
    return;
  }

  // Check stat
  fs.stat(filePath, (err, stats) => {
    if (err) {
      // If no file found, try appending .html or /index.html
      const asHtml = filePath + '.html';
      const asIndex = path.join(filePath, 'index.html');

      if (fs.existsSync(asHtml)) {
        return serveFile(asHtml, req, res);
      }
      if (fs.existsSync(asIndex)) {
        return serveFile(asIndex, req, res);
      }

      // Check smart tool routing for /<tool-name> or /<tool-name>/
      const cleanPath = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+|\/+$/g, '');

      // Missing _astro dynamic imports return stub ES module to avoid console/hydration errors
      if (cleanPath.startsWith('_astro/') && cleanPath.endsWith('.js')) {
        res.writeHead(200, withSecurityHeaders({
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-cache, no-store',
          'Access-Control-Allow-Origin': '*'
        }));
        res.end('export default function() { return function() {}; }; export const client = {};');
        return;
      }
      if (cleanPath.startsWith('_astro/') && cleanPath.endsWith('.css')) {
        const fallbackCss = path.join(DIST_DIR, '_astro', 'BaseLayout.CZPvEZTc.css');
        if (fs.existsSync(fallbackCss)) {
          return serveFile(fallbackCss, req, res);
        }
      }

      // Redirect deleted editorial sections to homepage
      if (/^(?:blog|recipes|author)(?:\/.*)?$/i.test(cleanPath)) {
        res.writeHead(302, withSecurityHeaders({ 'Location': '/' }));
        res.end();
        return;
      }

      const parts = cleanPath.split('/');
      if (parts.length === 1 && parts[0]) {
        const candidate = getToolIndex(parts[0]);
        if (candidate && fs.existsSync(candidate)) {
          const rel = path.relative(DIST_DIR, candidate);
          const cat = rel.split(path.sep)[0];
          res.writeHead(301, withSecurityHeaders({ 'Location': '/' + cat + '/' + parts[0] + '/' }));
          res.end();
          return;
        }
      } else if (parts.length === 2 && parts[0] === 'ai') {
        // Fallback for missing AI sub-tools to /ai/ hub page
        res.writeHead(302, withSecurityHeaders({ 'Location': '/ai/' }));
        res.end();
        return;
      }

      // Check 404 page
      const custom404 = path.join(DIST_DIR, '404.html');
      if (fs.existsSync(custom404)) {
        res.writeHead(404, withSecurityHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
        return fs.createReadStream(custom404).pipe(res);
      }

      res.writeHead(404, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
      res.end('404 Not Found');
      return;
    }

    if (stats.isDirectory()) {
      const indexFile = path.join(filePath, 'index.html');
      if (fs.existsSync(indexFile)) {
        return serveFile(indexFile, req, res);
      }
      const custom404 = path.join(DIST_DIR, '404.html');
      if (fs.existsSync(custom404)) {
        res.writeHead(404, withSecurityHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
        return fs.createReadStream(custom404).pipe(res);
      }
      res.writeHead(404, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
      res.end('Directory Index Not Found');
      return;
    }

    serveFile(filePath, req, res);
  });
});

function serveFile(targetPath, req, res) {
  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const headers = withSecurityHeaders({
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*'
  });

  // Cache headers
  if (targetPath.includes('/_astro/')) {
    // Vite / Astro hashed assets can be cached aggressively
    headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  } else if (ext === '.html' || ext === '.js' || ext === '.css') {
    headers['Cache-Control'] = 'no-cache';
  } else {
    headers['Cache-Control'] = 'public, max-age=86400';
  }

  try {
    const stat = fs.statSync(targetPath);
    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(targetPath).pipe(res);
  } catch (err) {
    const custom500 = path.join(DIST_DIR, '500.html');
    if (fs.existsSync(custom500)) {
      res.writeHead(500, withSecurityHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
      return fs.createReadStream(custom500).pipe(res);
    }
    res.writeHead(500, withSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end('Internal Server Error');
  }
}

server.listen(PORT, HOST, () => {
  console.log(`[Hivly] Server running at http://${HOST === '0.0.0.0' ? '127.0.0.1' : HOST}:${PORT}`);
  console.log(`[Hivly] Serving root directory: ${DIST_DIR}`);
});
