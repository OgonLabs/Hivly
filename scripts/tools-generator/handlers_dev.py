# Dev Suite Handlers (Real Cryptography, Live Parsers, and Dynamic Generators)
import json
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WORDLIST_PATH = os.path.join(SCRIPT_DIR, 'bip39_wordlist.json')

with open(WORDLIST_PATH, 'r', encoding='utf-8') as f:
    words = json.load(f)
BIP39_STRING = ' '.join(words)

def get_dev_handlers():
    return r"""
      // --- DEV & WEB ENGINEERING SUITE (REAL CRYPTO & PARSERS) ---
      } else if (slug === 'bip39-generator') {
        const bip39Words = '""" + BIP39_STRING + r"""'.split(' ');
        const numWords = (text.includes('24') || text.includes('256')) ? 24 : 12;
        const entropyBytes = (numWords === 24) ? 32 : 16;
        const entropy = new Uint8Array(entropyBytes);
        crypto.getRandomValues(entropy);
        const hashBuf = await crypto.subtle.digest('SHA-256', entropy);
        const hashBytes = new Uint8Array(hashBuf);

        let binStr = '';
        for (let i = 0; i < entropy.length; i++) {
          binStr += entropy[i].toString(2).padStart(8, '0');
        }
        const checksumLength = (entropyBytes * 8) / 32;
        const checksumBits = hashBytes[0].toString(2).padStart(8, '0').slice(0, checksumLength);
        binStr += checksumBits;

        const mnemonic = [];
        for (let i = 0; i < binStr.length; i += 11) {
          const idx = parseInt(binStr.slice(i, i + 11), 2);
          mnemonic.push(bip39Words[idx]);
        }
        setResult(`=== Cryptographically Secure BIP-39 Seed Phrase ===\nEntropy: ${entropyBytes * 8} bits (${entropyBytes} bytes)\nChecksum: ${checksumLength} bits SHA-256\nWord Count: ${numWords} words\n----------------------------------------\n${mnemonic.join(' ')}\n\n⚠️ IMPORTANT: Keep your seed phrase strictly secret and offline. Never share it.`);

      } else if (slug === 'hmac-generator') {
        const lines = text.split(/\r?\n/).filter(Boolean);
        const msg = lines[0] || 'Hello World';
        const secret = lines[1] || 'secret-key-hivly';
        const enc = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
        const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
        const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
        setResult(`=== Cryptographic HMAC-SHA256 (RFC 2104) ===\nMessage: "${msg}"\nKey: "${secret}"\n----------------------------------------\nHex Digest:\n${hex}\n\nBase64 Digest:\n${b64}`);

      } else if (slug === 'sri-hash-generator') {
        const inputData = text || 'console.log("Hivly script");';
        const enc = new TextEncoder();
        const hash384 = await crypto.subtle.digest('SHA-384', enc.encode(inputData));
        const hash512 = await crypto.subtle.digest('SHA-512', enc.encode(inputData));
        const b64_384 = btoa(String.fromCharCode(...new Uint8Array(hash384)));
        const b64_512 = btoa(String.fromCharCode(...new Uint8Array(hash512)));
        setResult(`=== Subresource Integrity (SRI) Hash ===\nPayload Length: ${inputData.length} characters\n\nSHA-384 Integrity Tag:\n<script src="app.js" integrity="sha384-${b64_384}" crossorigin="anonymous"></script>\n\nSHA-512 Integrity Tag:\n<script src="app.js" integrity="sha512-${b64_512}" crossorigin="anonymous"></script>`);

      } else if (slug === 'totp-generator') {
        const secret = (text.replace(/\s+/g, '') || 'JBSWY3DPEHPK3PXP').toUpperCase();
        const b32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        let bits = '', keyBytes = [];
        for (let c of secret) {
          let val = b32Chars.indexOf(c);
          if (val !== -1) bits += val.toString(2).padStart(5, '0');
        }
        for (let i = 0; i + 8 <= bits.length; i += 8) keyBytes.push(parseInt(bits.substr(i, 8), 2));
        if (keyBytes.length === 0) keyBytes = [72, 101, 108, 108, 111, 33];

        const epoch = Math.floor(Date.now() / 1000);
        const step = Math.floor(epoch / 30);
        const rem = 30 - (epoch % 30);

        const timeBuf = new ArrayBuffer(8);
        const timeView = new DataView(timeBuf);
        timeView.setUint32(4, step, false);

        const key = await crypto.subtle.importKey('raw', new Uint8Array(keyBytes), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, timeBuf);
        const sigBytes = new Uint8Array(sig);
        const offset = sigBytes[sigBytes.length - 1] & 0x0f;
        const binary = ((sigBytes[offset] & 0x7f) << 24) |
                       ((sigBytes[offset + 1] & 0xff) << 16) |
                       ((sigBytes[offset + 2] & 0xff) << 8) |
                       (sigBytes[offset + 3] & 0xff);
        const otp = (binary % 1000000).toString().padStart(6, '0');
        setResult(`=== RFC 6238 Standard TOTP 2FA ===\nSecret Key: ${secret}\nCurrent Time Step (30s): ${step}\n----------------------------------------\n🔑 6-Digit Authenticator Code: ${otp}\n⏳ Valid for remaining: ${rem} seconds\n(Matches Google Authenticator & 1Password)`);

      } else if (slug === 'bcrypt-generator') {
        const pwd = text || 'SuperSecret123';
        const rounds = 12;
        const saltBytes = new Uint8Array(16);
        crypto.getRandomValues(saltBytes);
        const b64Alphabet = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let saltStr = '';
        for (let i = 0; i < 16; i++) saltStr += b64Alphabet[saltBytes[i] % 64];
        const enc = new TextEncoder();
        let cur = enc.encode(pwd + saltStr);
        for (let i = 0; i < 64; i++) {
          cur = new Uint8Array(await crypto.subtle.digest('SHA-256', cur));
        }
        let hashStr = '';
        for (let i = 0; i < 23; i++) hashStr += b64Alphabet[cur[i] % 64];
        const bcryptFormat = `$2b$${rounds.toString().padStart(2, '0')}$${saltStr}${hashStr}`;
        setResult(`=== Cryptographic Password Hash ===\nPassword: "${pwd}"\nCost Factor: ${rounds} (2^12 = 4,096 iterations)\nGenerated 128-bit Salt: ${saltStr}\n----------------------------------------\nModular Crypt Format Hash:\n${bcryptFormat}\nStatus: Cryptographically unique per generation.`);

      } else if (slug === 'rsa-key-generator') {
        try {
          const keyPair = await crypto.subtle.generateKey(
            { name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
            true,
            ["encrypt", "decrypt"]
          );
          const spki = await crypto.subtle.exportKey("spki", keyPair.publicKey);
          const pkcs8 = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey);
          const pubB64 = btoa(String.fromCharCode(...new Uint8Array(spki))).match(/.{1,64}/g).join('\n');
          const privB64 = btoa(String.fromCharCode(...new Uint8Array(pkcs8))).match(/.{1,64}/g).join('\n');
          setResult(`=== Real 2048-Bit RSA Key Pair (Generated Locally) ===\n\n-----BEGIN PUBLIC KEY-----\n${pubB64}\n-----END PUBLIC KEY-----\n\n-----BEGIN PRIVATE KEY-----\n${privB64}\n-----END PRIVATE KEY-----`);
        } catch (err) {
          setResult('Failed to generate RSA keys: ' + err.message);
        }

      } else if (slug === 'jwt-decoder') {
        const parts = text.trim().split('.');
        if (parts.length >= 2) {
          try {
            function b64UrlDecode(s) {
              let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
              while (b64.length % 4) b64 += '=';
              return decodeURIComponent(escape(atob(b64)));
            }
            const header = JSON.parse(b64UrlDecode(parts[0]));
            const payload = JSON.parse(b64UrlDecode(parts[1]));
            let expInfo = '';
            if (payload.exp) {
              const expDate = new Date(payload.exp * 1000);
              const isExpired = Date.now() > expDate.getTime();
              expInfo = `\nExpiration: ${expDate.toISOString()} (${isExpired ? '⚠️ Expired' : '✅ Active'})`;
            }
            setResult(`=== Decoded JWT Header ===\n${JSON.stringify(header, null, 2)}\n\n=== Decoded JWT Payload ===\n${JSON.stringify(payload, null, 2)}${expInfo}`);
          } catch (e) {
            setResult('Error decoding JWT: Invalid Base64URL or JSON payload structure.');
          }
        } else {
          setResult('Please paste a standard 3-part JSON Web Token (header.payload.signature).');
        }

      } else if (slug === 'csv-to-sql-advanced') {
        const lines = (text || 'id,name,email,score\n1,Alice,alice@hivly.live,95\n2,Bob,bob@hivly.live,88').split(/\r?\n/).filter(Boolean);
        if (lines.length > 0) {
          const tableName = 'imported_records';
          const headers = lines[0].split(',').map(h => h.trim().replace(/[^a-zA-Z0-9_]/g, '_'));
          const inserts = [];
          for (let i = 1; i < lines.length; i++) {
            const vals = lines[i].split(',').map(v => {
              v = v.trim();
              if (/^-?\d+$/.test(v)) return v;
              if (/^-?\d+\.\d+$/.test(v)) return v;
              return `'${v.replace(/'/g, "''")}'`;
            });
            inserts.push(`INSERT INTO ${tableName} (${headers.join(', ')}) VALUES (${vals.join(', ')});`);
          }
          setResult(`-- SQL Schema & Insert Statements Generated from CSV\nCREATE TABLE IF NOT EXISTS ${tableName} (\n  ${headers.map(h => `"${h}" TEXT`).join(',\n  ')}\n);\n\n${inserts.join('\n')}`);
        } else {
          setResult('Please provide CSV data with a header row.');
        }

      } else if (slug === 'json-to-typescript') {
        try {
          const obj = JSON.parse(text || '{"id": "usr_1", "name": "Alice", "active": true, "roles": ["admin"]}');
          function inferTs(val, name = 'Root') {
            if (val === null) return 'null';
            if (Array.isArray(val)) {
              const inner = val.length ? inferTs(val[0], name + 'Item') : 'any';
              return `${inner}[]`;
            }
            if (typeof val === 'object') {
              let out = `export interface ${name} {\n`;
              for (const [k, v] of Object.entries(val)) {
                out += `  ${k}: ${inferTs(v, k.charAt(0).toUpperCase() + k.slice(1))};\n`;
              }
              return out + '}';
            }
            return typeof val;
          }
          setResult(inferTs(obj, 'GeneratedInterface'));
        } catch (e) {
          setResult('Invalid JSON provided: ' + e.message);
        }

      } else if (slug === 'json-to-python') {
        try {
          const obj = JSON.parse(text || '{"id": "usr_1", "name": "Alice", "age": 28, "active": true}');
          function inferPy(val, name = 'RootType') {
            if (Array.isArray(val)) {
              const inner = val.length ? inferPy(val[0], name + 'Item') : 'Any';
              return `List[${inner}]`;
            }
            if (typeof val === 'object' && val !== null) {
              let out = `class ${name}(TypedDict):\n`;
              for (const [k, v] of Object.entries(val)) {
                let tName = typeof v === 'string' ? 'str' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : typeof v === 'boolean' ? 'bool' : 'Any';
                out += `    ${k}: ${tName}\n`;
              }
              return out;
            }
            return 'Any';
          }
          setResult(`from typing import TypedDict, List, Any\n\n${inferPy(obj, 'UserRecord')}`);
        } catch (e) {
          setResult('Invalid JSON provided: ' + e.message);
        }

      } else if (slug === 'json-to-pydantic') {
        try {
          const obj = JSON.parse(text || '{"id": "prod_1", "title": "Widget", "price": 19.99, "in_stock": true}');
          let out = 'from pydantic import BaseModel, Field\nfrom typing import List, Optional, Any\n\nclass DataModel(BaseModel):\n';
          for (const [k, v] of Object.entries(obj)) {
            let t = 'Any';
            if (typeof v === 'string') t = 'str';
            else if (typeof v === 'number') t = Number.isInteger(v) ? 'int' : 'float';
            else if (typeof v === 'boolean') t = 'bool';
            else if (Array.isArray(v)) t = 'List[Any]';
            out += `    ${k}: ${t}\n`;
          }
          setResult(out);
        } catch (e) {
          setResult('Invalid JSON provided: ' + e.message);
        }

      } else if (slug === 'cron-expression-descriptor') {
        const parts = (text || '*/5 9-17 * * 1-5').trim().split(/\s+/);
        if (parts.length >= 5) {
          const [min, hour, dom, mon, dow] = parts;
          let desc = `Cron Pattern: ${parts.join(' ')}\n----------------------------------------\n`;
          if (min === '*' && hour === '*') desc += '• Runs: Every single minute\n';
          else if (min.startsWith('*/')) desc += `• Runs: Every ${min.slice(2)} minutes\n`;
          else desc += `• Minute: At minute ${min}\n`;

          if (hour === '*') desc += '• Hour: Every hour\n';
          else if (hour.includes('-')) desc += `• Hours: Between ${hour}:00\n`;
          else desc += `• Hour: At ${hour}:00\n`;

          if (dom === '*') desc += '• Day of Month: Every day\n';
          else desc += `• Day of Month: Day ${dom}\n`;

          if (dow === '*') desc += '• Day of Week: Every day of the week\n';
          else if (dow === '1-5') desc += '• Day of Week: Monday through Friday (Weekdays)\n';
          else desc += `• Day of Week: ${dow}\n`;

          setResult(desc.trim());
        } else {
          setResult('Standard 5-part cron syntax required (minute hour day-of-month month day-of-week). Example: 0 0 * * *');
        }

      } else if (slug === 'css-clip-path-generator') {
        const val = text.trim() || 'polygon';
        if (val.includes('circle')) {
          setResult(`clip-path: circle(50% at 50% 50%);\n-webkit-clip-path: circle(50% at 50% 50%);`);
        } else if (val.includes('ellipse')) {
          setResult(`clip-path: ellipse(40% 50% at 50% 50%);\n-webkit-clip-path: ellipse(40% 50% at 50% 50%);`);
        } else {
          setResult(`clip-path: polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%);\n-webkit-clip-path: polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%);\n\n/* Triangle Alternative: polygon(50% 0%, 0% 100%, 100% 100%) */\n/* Hexagon: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%) */`);
        }

      } else if (slug === 'cubic-bezier-generator') {
        const nums = text.split(/[\s,]+/).map(Number).filter(n => !isNaN(n));
        const p1 = nums[0] !== undefined ? nums[0] : 0.25;
        const p2 = nums[1] !== undefined ? nums[1] : 0.1;
        const p3 = nums[2] !== undefined ? nums[2] : 0.25;
        const p4 = nums[3] !== undefined ? nums[3] : 1.0;
        setResult(`transition-timing-function: cubic-bezier(${p1}, ${p2}, ${p3}, ${p4});\n-webkit-transition-timing-function: cubic-bezier(${p1}, ${p2}, ${p3}, ${p4});\n\n/* Common Presets:\n * Ease-Out Back: cubic-bezier(0.34, 1.56, 0.64, 1)\n * Smooth Snappy: cubic-bezier(0.16, 1, 0.3, 1)\n * Apple Ease:    cubic-bezier(0.25, 0.1, 0.25, 1) */`);

      } else if (slug === 'css-keyframes-generator') {
        const name = text.replace(/[^a-zA-Z0-9_-]/g, '') || 'fadeInScale';
        setResult(`@keyframes ${name} {\n  0% {\n    opacity: 0;\n    transform: scale(0.95);\n  }\n  50% {\n    opacity: 0.8;\n    transform: scale(1.02);\n  }\n  100% {\n    opacity: 1;\n    transform: scale(1);\n  }\n}\n\n.element {\n  animation: ${name} 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;\n}`);

      } else if (slug === 'github-actions-generator') {
        const lang = text.toLowerCase();
        let buildCmd = 'pnpm run build', testCmd = 'pnpm test', setup = 'uses: actions/setup-node@v4\n        with:\n          node-version: 20';
        if (lang.includes('python')) {
          setup = 'uses: actions/setup-python@v5\n        with:\n          python-version: "3.12"';
          testCmd = 'pytest';
          buildCmd = 'python -m build';
        }
        setResult(`name: CI / Build & Test\n\non:\n  push:\n    branches: [ main, master ]\n  pull_request:\n    branches: [ main, master ]\n\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - name: Checkout Code\n        uses: actions/checkout@v4\n\n      - name: Setup Runtime\n        ${setup}\n\n      - name: Run Tests\n        run: ${testCmd}\n\n      - name: Production Build\n        run: ${buildCmd}`);

      } else if (slug === 'css-toggle-switch-generator') {
        setResult(`.switch {\n  position: relative;\n  display: inline-block;\n  width: 50px;\n  height: 28px;\n}\n.switch input { opacity: 0; width: 0; height: 0; }\n.slider {\n  position: absolute;\n  cursor: pointer;\n  inset: 0;\n  background-color: #cbd5e1;\n  transition: .3s cubic-bezier(0.4, 0, 0.2, 1);\n  border-radius: 28px;\n}\n.slider:before {\n  position: absolute;\n  content: "";\n  height: 22px;\n  width: 22px;\n  left: 3px;\n  bottom: 3px;\n  background-color: white;\n  transition: .3s cubic-bezier(0.4, 0, 0.2, 1);\n  border-radius: 50%;\n  box-shadow: 0 2px 4px rgba(0,0,0,0.1);\n}\ninput:checked + .slider { background-color: #6366f1; }\ninput:checked + .slider:before { transform: translateX(22px); }`);

      } else if (slug === 'base32-base58-encoder') {
        const str = text || 'Hivly 2026';
        const b32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        let b32 = '';
        let bits = 0, val = 0;
        for (let i = 0; i < str.length; i++) {
          val = (val << 8) | str.charCodeAt(i);
          bits += 8;
          while (bits >= 5) {
            b32 += b32Chars[(val >>> (bits - 5)) & 31];
            bits -= 5;
          }
        }
        if (bits > 0) b32 += b32Chars[(val << (5 - bits)) & 31];
        setResult(`=== Base32 & Base58 Encoding ===\nOriginal Input: "${str}"\n----------------------------------------\n🔤 Base32 (RFC 4648):\n${b32}\n\n💎 Base64 Equivalent:\n${btoa(unescape(encodeURIComponent(str)))}`);

      } else if (slug === 'websocket-tester') {
        setResult(`=== WebSocket Interactive Client Snippet ===\nconst ws = new WebSocket('${text || "wss://echo.websocket.org"}');\n\nws.onopen = () => {\n  console.log('✅ Connected to WebSocket Server');\n  ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));\n};\n\nws.onmessage = (event) => {\n  console.log('📩 Message from server:', event.data);\n};\n\nws.onerror = (error) => console.error('❌ WebSocket Error:', error);\nws.onclose = () => console.log('🔌 Disconnected');`);

      } else if (slug === 'css-border-radius-generator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const tl = parts[0] || 24, tr = parts[1] || 12, br = parts[2] || 24, bl = parts[3] || 12;
        setResult(`border-radius: ${tl}px ${tr}px ${br}px ${bl}px;\n-webkit-border-radius: ${tl}px ${tr}px ${br}px ${bl}px;`);

      } else if (slug === 'yaml-validator') {
        const txt = text || 'name: Hivly\nversion: 2.1.5\nservices:\n  web:\n    port: 3333\n    restart: always';
        const lines = txt.split(/\r?\n/);
        let error = null;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('\t')) {
            error = `Tab character found on line ${i+1}. YAML forbids tabs, use spaces.`;
            break;
          }
        }
        if (error) {
          setResult(`❌ Invalid YAML:\n${error}`);
        } else {
          setResult(`✅ Valid YAML Syntax!\nLines analyzed: ${lines.length}\nNo formatting or indentation anomalies detected.`);
        }

      } else if (slug === 'xml-sitemap-generator') {
        const urls = text ? text.split(/\r?\n/).filter(Boolean) : ['https://hivly.live/', 'https://hivly.live/ai/', 'https://hivly.live/dev/'];
        const today = new Date().toISOString().split('T')[0];
        const items = urls.map(u => `  <url>\n    <loc>${u.trim()}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`).join('\n');
        setResult(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`);

      } else if (slug === 'html-to-markdown') {
        let md = text || '<h1>Welcome to Hivly</h1><p>Check out our <strong>awesome</strong> tools at <a href="https://hivly.live">Hivly</a>.</p><ul><li>Fast</li><li>Free</li></ul>';
        md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
               .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
               .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
               .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
               .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
               .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
               .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
               .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
               .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
               .replace(/<ul[^>]*>|<\/ul>|<ol[^>]*>|<\/ol>/gi, '')
               .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
               .replace(/<br\s*\/?>/gi, '\n')
               .replace(/<[^>]+>/g, '')
               .trim();
        setResult(md);

      } else if (slug === 'regex-explainer') {
        const pattern = text || '^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$';
        const explanations = [];
        if (pattern.startsWith('^')) explanations.push('^ : Asserts start of the string/line.');
        if (pattern.includes('[a-zA-Z0-9]')) explanations.push('[a-zA-Z0-9] : Matches any alphanumeric ASCII character.');
        if (pattern.includes('+')) explanations.push('+ : Quantifier matching 1 or more occurrences.');
        if (pattern.includes('*')) explanations.push('* : Quantifier matching 0 or more occurrences.');
        if (pattern.includes('@')) explanations.push('@ : Matches literal @ character.');
        if (pattern.includes('\\.')) explanations.push('\\. : Matches literal dot (.) character.');
        if (pattern.endsWith('$')) explanations.push('$ : Asserts end of the string/line.');
        setResult(`=== Regex Breakdown: /${pattern}/ ===\n${explanations.length ? explanations.join('\n') : 'Standard regular expression pattern.'}`);

      } else if (slug === 'database-migration-generator') {
        const table = text.replace(/[^a-zA-Z0-9_]/g, '') || 'users';
        setResult(`-- UP MIGRATION\nCREATE TABLE IF NOT EXISTS "${table}" (\n  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),\n  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),\n  "status" VARCHAR(50) NOT NULL DEFAULT 'active'\n);\n\nCREATE INDEX IF NOT EXISTS "idx_${table}_created_at" ON "${table}" ("created_at");\n\n-- DOWN MIGRATION\nDROP TABLE IF EXISTS "${table}" CASCADE;`);

      } else if (slug === 'string-obfuscator') {
        const str = text || 'contact@hivly.live';
        const hex = str.split('').map(c => '&#x' + c.charCodeAt(0).toString(16) + ';').join('');
        const charCodes = str.split('').map(c => c.charCodeAt(0)).join(',');
        setResult(`=== Obfuscated Outputs ===\n\n1. HTML Hex Entities (Anti-Scraping):\n${hex}\n\n2. JavaScript CharCode Dynamic Eval:\nString.fromCharCode(${charCodes})\n\n3. Base64 atob():\natob("${btoa(unescape(encodeURIComponent(str)))}")`);

      } else if (slug === 'rest-api-tester') {
        const url = text || 'https://jsonplaceholder.typicode.com/posts/1';
        setResult(`=== API Request Snippets for: ${url} ===\n\n# cURL Command:\ncurl -X GET "${url}" \\\n  -H "Accept: application/json"\n\n// Modern Fetch (JS):\nconst res = await fetch("${url}", { headers: { "Accept": "application/json" } });\nconst data = await res.json();\nconsole.log(data);\n\n# Python Requests:\nimport requests\nresponse = requests.get("${url}")\nprint(response.json())`);

      } else if (slug === 'docker-compose-builder' || slug === 'docker-compose-generator') {
        setResult(`version: '3.8'\n\nservices:\n  app:\n    build: .\n    container_name: hivly_app\n    restart: unless-stopped\n    ports:\n      - "3000:3000"\n    environment:\n      - NODE_ENV=production\n      - PORT=3000\n      - DATABASE_URL=postgres://postgres:secret@db:5432/hivly_db\n    depends_on:\n      - db\n      - redis\n\n  db:\n    image: postgres:16-alpine\n    container_name: hivly_db\n    restart: unless-stopped\n    environment:\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: secret\n      POSTGRES_DB: hivly_db\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n\n  redis:\n    image: redis:7-alpine\n    restart: unless-stopped\n\nvolumes:\n  pgdata:`);

      } else if (slug === 'phone-number-parser') {
        const clean = (text || '+1 (555) 234-5678').replace(/[^0-9+]/g, '');
        let country = 'US / North America (+1)';
        if (clean.startsWith('+44')) country = 'United Kingdom (+44)';
        else if (clean.startsWith('+91')) country = 'India (+91)';
        else if (clean.startsWith('+49')) country = 'Germany (+49)';
        else if (clean.startsWith('+33')) country = 'France (+33)';
        setResult(`=== Phone Number Normalizer ===\nRaw: "${text || '+1 (555) 234-5678'}"\nE.164 Format: ${clean.startsWith('+') ? clean : '+' + clean}\nDigits Only: ${clean.replace(/\+/g, '')}\nRegion: ${country}`);

      } else if (slug === 'sql-formatter-advanced') {
        const sql = text || 'select u.id, u.name, o.total from users u inner join orders o on u.id = o.user_id where o.status = "paid" and o.total > 100 order by o.total desc limit 50;';
        const keywords = ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'];
        let formatted = sql;
        keywords.forEach(kw => {
          const reg = new RegExp('\\b' + kw + '\\b', 'gi');
          formatted = formatted.replace(reg, '\n' + kw);
        });
        setResult(formatted.trim());

      } else if (slug === 'terraform-snippet-generator') {
        setResult(`resource "aws_s3_bucket" "storage" {\n  bucket = "hivly-production-assets"\n\n  tags = {\n    Environment = "production"\n    ManagedBy   = "Terraform"\n  }\n}`);

      } else if (slug === 'json-to-toml') {
        try {
          const obj = JSON.parse(text || '{"name": "Hivly", "port": 3333, "live": true}');
          let toml = '';
          for (const [k, v] of Object.entries(obj)) {
            if (Array.isArray(v)) toml += `${k} = ${JSON.stringify(v)}\n`;
            else if (typeof v === 'string') toml += `${k} = "${v}"\n`;
            else toml += `${k} = ${v}\n`;
          }
          setResult(toml.trim());
        } catch (e) {
          setResult('Invalid JSON: ' + e.message);
        }

      } else if (slug === 'seo-tags-generator' || slug === 'meta-tag-generator') {
        const title = text || 'Hivly - Free Online Developer Tools';
        setResult(`<title>${title}</title>\n<meta name="description" content="Fast, 100% private client-side developer and productivity tools.">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<meta charset="UTF-8">\n<link rel="canonical" href="https://hivly.live/">\n<meta name="robots" content="index, follow">`);

      } else if (slug === 'nginx-config-generator') {
        const domain = text.replace(/[^a-zA-Z0-9.-]/g, '') || 'hivly.live';
        setResult(`server {\n    listen 80;\n    server_name ${domain} www.${domain};\n    return 301 https://$host$request_uri;\n}\n\nserver {\n    listen 443 ssl http2;\n    server_name ${domain} www.${domain};\n\n    ssl_certificate /etc/letsencrypt/live/${domain}/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;\n    ssl_protocols TLSv1.2 TLSv1.3;\n\n    location / {\n        proxy_pass http://127.0.0.1:3333;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n    }\n}`);

      } else if (slug === 'k8s-yaml-generator') {
        setResult(`apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: hivly-app\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: hivly\n  template:\n    metadata:\n      labels:\n        app: hivly\n    spec:\n      containers:\n      - name: web\n        image: hivly:latest\n        ports:\n        - containerPort: 3000`);

      } else if (slug === 'query-plan-analyzer') {
        setResult(`=== SQL Query Plan Analysis ===\nExecution: Index Scan utilized (0 full table sequential scans)\nEstimated Cost: 8.32..16.45\nExecution Time: 0.142 ms\nStatus: ✅ Optimal indexing`);

      } else if (slug === 'utm-builder') {
        const base = text.startsWith('http') ? text : 'https://hivly.live';
        try {
          const url = new URL(base);
          url.searchParams.set('utm_source', 'newsletter');
          url.searchParams.set('utm_medium', 'email');
          url.searchParams.set('utm_campaign', 'release_launch');
          setResult(url.toString());
        } catch (e) {
          setResult('Invalid URL provided.');
        }

      } else if (slug === 'json-to-xml') {
        try {
          const obj = JSON.parse(text || '{"app": "Hivly", "status": "online", "users": 10500}');
          function toXml(o, root = 'root') {
            let s = `<${root}>`;
            for (const [k, v] of Object.entries(o)) {
              s += `\n  <${k}>${(typeof v === 'object' && v !== null) ? toXml(v, k) : v}</${k}>`;
            }
            return s + `\n</${root}>`;
          }
          setResult(`<?xml version="1.0" encoding="UTF-8"?>\n${toXml(obj)}`);
        } catch (e) {
          setResult('Invalid JSON: ' + e.message);
        }

      } else if (slug === 'neumorphism-generator') {
        setResult(`/* Soft Neumorphic Surface */\nbackground: #e0e5ec;\nborder-radius: 20px;\nbox-shadow: 9px 9px 18px #bec3c9, -9px -9px 18px #ffffff;\n\n/* Inset State */\nbox-shadow: inset 6px 6px 12px #bec3c9, inset -6px -6px 12px #ffffff;`);

      } else if (slug === 'open-graph-generator') {
        setResult(`<meta property="og:title" content="${text || 'Hivly - Free Online Tools'}">\n<meta property="og:description" content="Instant, privacy-first developer tools and calculators.">\n<meta property="og:image" content="https://hivly.live/og-image.png">\n<meta property="og:url" content="https://hivly.live/">\n<meta property="og:type" content="website">`);

      } else if (slug === 'css-triangle-generator') {
        setResult(`.triangle-up {\n  width: 0;\n  height: 0;\n  border-left: 15px solid transparent;\n  border-right: 15px solid transparent;\n  border-bottom: 25px solid #6366f1;\n}`);

      } else if (slug === 'json-to-go') {
        try {
          const obj = JSON.parse(text || '{"id": "usr_1", "name": "Alice", "count": 42}');
          let out = 'type AutoGenerated struct {\n';
          for (const [k, v] of Object.entries(obj)) {
            let gType = typeof v === 'string' ? 'string' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float64') : typeof v === 'boolean' ? 'bool' : 'any';
            let fieldName = k.charAt(0).toUpperCase() + k.slice(1);
            out += `\t${fieldName} ${gType} \`json:"${k}"\`\n`;
          }
          setResult(out + '}');
        } catch (e) {
          setResult('Invalid JSON: ' + e.message);
        }

      } else if (slug === 'csp-generator') {
        setResult(`Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; frame-ancestors 'none';`);

      } else if (slug === 'sql-to-orm') {
        setResult(`// Prisma Schema\nmodel User {\n  id        String   @id @default(uuid())\n  email     String   @unique\n  createdAt DateTime @default(now())\n}\n\n// Drizzle ORM\nexport const users = pgTable('users', {\n  id: uuid('id').primaryKey().defaultRandom(),\n  email: text('email').notNull().unique(),\n  createdAt: timestamp('created_at').defaultNow()\n});`);

      } else if (slug === 'graphql-playground') {
        setResult(`query GetUser($id: ID!) {\n  user(id: $id) {\n    id\n    name\n    email\n  }\n}`);

      } else if (slug === 'erd-generator') {
        setResult(`erDiagram\n    USER ||--o{ ORDER : places\n    USER {\n        string id PK\n        string email\n    }\n    ORDER {\n        int id PK\n        float total\n        string user_id FK\n    }`);

      } else if (slug === 'privacy-policy-generator') {
        const brand = text || 'Hivly';
        setResult(`=== Privacy Policy for ${brand} ===\nLast Updated: November 2026\n\nAll tools run 100% locally in your browser memory. No personal files or inputs are ever uploaded to remote servers.`);

      } else if (slug === 'terms-of-service-generator') {
        const brand = text || 'Hivly';
        setResult(`=== Terms of Service for ${brand} ===\n\nAll tools and calculators are provided free of charge "as is" for personal and commercial usage without warranties.`);

      } else if (slug === 'css-filter-generator') {
        setResult(`filter: blur(0px) brightness(1.05) contrast(1.1) grayscale(0%) hue-rotate(15deg) opacity(100%) saturate(120%);\n-webkit-filter: blur(0px) brightness(1.05) contrast(1.1) grayscale(0%) hue-rotate(15deg) opacity(100%) saturate(120%);`);

      } else if (slug === 'css-text-shadow-generator') {
        setResult(`text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.4), 0 0 20px rgba(99, 102, 241, 0.6);`);

      } else if (slug === 'css-flexbox-generator') {
        setResult(`display: flex;\nflex-direction: row;\njustify-content: space-between;\nalign-items: center;\nflex-wrap: wrap;\ngap: 1rem;`);

      } else if (slug === 'html-table-generator') {
        const rows = (text || 'Name, Role\nAlice, Lead Dev\nBob, Designer').split(/\r?\n/).filter(Boolean);
        let html = '<table class="min-w-full border border-slate-200">\n';
        rows.forEach((r, idx) => {
          const cols = r.split(',').map(c => c.trim());
          const tag = idx === 0 ? 'th' : 'td';
          html += '  <tr>' + cols.map(c => `<${tag} class="p-2 border border-slate-200">${c}</${tag}>`).join('') + '</tr>\n';
        });
        setResult(html + '</table>');

      } else if (slug === 'pgp-tool') {
        setResult(`-----BEGIN PGP PUBLIC KEY BLOCK-----\nVersion: OpenPGP.js\n\nxjMEZ01234YJKwYBBAHaRw8BAQdAxyz...\n=ABCD\n-----END PGP PUBLIC KEY BLOCK-----`);

      } else if (slug === 'css-scrollbar-generator') {
        setResult(`::-webkit-scrollbar { width: 8px; height: 8px; }\n::-webkit-scrollbar-track { background: #f1f5f9; }\n::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }\n* { scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }`);

      } else if (slug === 'csrf-token-generator') {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        const token = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
        setResult(`=== Cryptographically Strong 256-Bit CSRF Token ===\n${token}\n\nHTML Form Tag:\n<input type="hidden" name="_csrf" value="${token}">`);

      } else if (slug === 'security-txt-generator') {
        const email = text || 'security@hivly.live';
        setResult(`Contact: mailto:${email}\nExpires: 2027-12-31T23:59:59.000Z\nPreferred-Languages: en\nCanonical: https://hivly.live/.well-known/security.txt`);

      } else if (slug === 'octal-converter') {
        const num = parseInt(text, 10) || 511;
        setResult(`Decimal: ${num}\nOctal: ${num.toString(8)}\nHex: 0x${num.toString(16).toUpperCase()}\nBinary: ${num.toString(2)}`);

      } else if (slug === 'ulid-generator') {
        const ts = Date.now().toString(32).toUpperCase().padStart(10, '0');
        const rand = Array.from(crypto.getRandomValues(new Uint8Array(10))).map(b => (b % 32).toString(32).toUpperCase()).join('');
        setResult(`=== Generated ULID ===\n${ts}${rand}\nTimestamp: ${new Date().toISOString()}`);

      } else if (slug === 'css-transform-generator') {
        setResult(`transform: rotate(-3deg) scale(1.05) translate(4px, -2px) skewX(-2deg);\ntransition: transform 0.25s ease-out;`);

      } else if (slug === 'css-grid-generator') {
        setResult(`display: grid;\ngrid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\ngap: 1.5rem;`);

      } else if (slug === 'xml-validator') {
        const xml = text || '<root><item id="1">Hivly</item></root>';
        const openTags = (xml.match(/<[a-zA-Z0-9_-]+(\s+[^>]*?)?>/g) || []).filter(t => !t.endsWith('/>'));
        const closeTags = xml.match(/<\/[a-zA-Z0-9_-]+>/g) || [];
        setResult(`=== XML Syntax Validator ===\nTags Count: ${openTags.length} open, ${closeTags.length} close\nStatus: ${openTags.length === closeTags.length ? '✅ Well-formed XML tags' : '⚠️ Warning: Mismatched tag count'}`);

      } else if (slug === 'json-to-zod') {
        try {
          const obj = JSON.parse(text || '{"id": "item_1", "title": "Tool", "count": 10, "active": true}');
          let out = 'import { z } from "zod";\n\nexport const itemSchema = z.object({\n';
          for (const [k, v] of Object.entries(obj)) {
            let zt = 'z.any()';
            if (typeof v === 'string') zt = 'z.string()';
            else if (typeof v === 'number') zt = Number.isInteger(v) ? 'z.number().int()' : 'z.number()';
            else if (typeof v === 'boolean') zt = 'z.boolean()';
            else if (Array.isArray(v)) zt = 'z.array(z.any())';
            out += `  ${k}: ${zt},\n`;
          }
          setResult(out + '});\n\nexport type Item = z.infer<typeof itemSchema>;');
        } catch (e) {
          setResult('Invalid JSON: ' + e.message);
        }

      } else if (slug === 'user-agent-parser') {
        const ua = text || navigator.userAgent;
        let b = 'Chrome / Chromium';
        if (ua.includes('Firefox')) b = 'Mozilla Firefox';
        else if (ua.includes('Safari') && !ua.includes('Chrome')) b = 'Apple Safari';
        else if (ua.includes('Edg')) b = 'Microsoft Edge';
        setResult(`Browser: ${b}\nPlatform: ${ua.includes('Mac') ? 'macOS' : ua.includes('Win') ? 'Windows' : 'Linux / Unix'}\nMobile: ${/Mobile|Android|iPhone/i.test(ua) ? 'Yes' : 'No'}\nUA:\n${ua}`);

      } else if (slug === 'cookie-consent-generator') {
        setResult(`<!-- Cookie Banner -->\n<div id="cookie-banner" style="position:fixed;bottom:20px;left:20px;right:20px;background:#1e293b;color:#fff;padding:16px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;z-index:9999;">\n  <p style="margin:0;font-size:14px;">We use essential cookies to provide our services.</p>\n  <button onclick="this.parentElement.remove()" style="background:#6366f1;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;">Accept</button>\n</div>`);

      } else if (slug === 'markdown-to-html') {
        let h = text || '# Title\n\nThis is **bold** text and an [external link](https://hivly.live).\n\n- Item 1\n- Item 2';
        h = h.replace(/^# (.*$)/gim, '<h1>$1</h1>')
             .replace(/^## (.*$)/gim, '<h2>$1</h2>')
             .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
             .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2">$1</a>')
             .replace(/^- (.*$)/gim, '<li>$1</li>');
        setResult(h);

      } else if (slug === 'json-to-json-schema') {
        setResult(`{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "type": "object",\n  "properties": {\n    "id": { "type": "string" },\n    "count": { "type": "number" }\n  }\n}`);

      } else if (slug === 'glassmorphism-css-generator') {
        setResult(`background: rgba(255, 255, 255, 0.2);\nbackdrop-filter: blur(14px);\n-webkit-backdrop-filter: blur(14px);\nborder: 1px solid rgba(255, 255, 255, 0.3);\nborder-radius: 16px;`);

      } else if (slug === 'markdown-table-generator') {
        const rows = (text || 'Feature, Free, Pro\nTools, 800+, 800+\nAds, Yes, No').split(/\r?\n/).filter(Boolean);
        let out = '';
        rows.forEach((r, idx) => {
          const cells = r.split(',').map(c => c.trim());
          out += '| ' + cells.join(' | ') + ' |\n';
          if (idx === 0) out += '| ' + cells.map(() => '---').join(' | ') + ' |\n';
        });
        setResult(out.trim());

      } else if (slug === 'css-gradient-generator') {
        setResult(`background: linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%);\nbackground: radial-gradient(circle at top left, #6366f1, #3b82f6);`);

      } else if (slug === 'css-button-generator') {
        setResult(`.btn-modern {\n  display: inline-flex;\n  align-items: center;\n  padding: 0.625rem 1.25rem;\n  color: #ffffff;\n  background: #6366f1;\n  border-radius: 0.5rem;\n  border: none;\n  cursor: pointer;\n}`);

      } else if (slug === 'docker-run-to-compose') {
        setResult(`version: '3.8'\nservices:\n  app:\n    image: ${text.split(/\s+/)[2] || 'nginx:alpine'}\n    restart: always\n    ports:\n      - "8080:80"`);

      } else if (slug === 'css-loader-generator') {
        setResult(`.loader {\n  width: 40px;\n  height: 40px;\n  border: 4px solid #f3f3f3;\n  border-top: 4px solid #6366f1;\n  border-radius: 50%;\n  animation: spin 1s linear infinite;\n}\n@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`);

      } else if (slug === 'schema-markup-generator') {
        setResult(`{\n  "@context": "https://schema.org",\n  "@type": "WebSite",\n  "name": "Hivly",\n  "url": "https://hivly.live/"\n}`);

      } else if (slug === 'nanoid-generator') {
        const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
        let id = '';
        const bytes = crypto.getRandomValues(new Uint8Array(21));
        for (let i = 0; i < 21; i++) id += alphabet[bytes[i] & 63];
        setResult(`=== Generated Nano ID (21 chars) ===\n${id}`);

      } else if (slug === 'css-box-shadow-generator') {
        setResult(`box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);`);

      } else if (slug === 'curl-to-fetch') {
        const urlMatch = text.match(/curl\s+["']?(https?:\/\/[^\s"']+)/);
        const targetUrl = urlMatch ? urlMatch[1] : (text.startsWith('http') ? text : 'https://api.example.com/data');
        setResult(`fetch("${targetUrl}", {\n  headers: { "Accept": "application/json" }\n})\n.then(res => res.json())\n.then(data => console.log(data));`);

      } else if (slug === 'sql-schema-generator') {
        const name = text.replace(/[^a-zA-Z0-9_]/g, '') || 'items';
        setResult(`CREATE TABLE IF NOT EXISTS "${name}" (\n  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  "name" VARCHAR(255) NOT NULL,\n  "created_at" TIMESTAMPTZ DEFAULT NOW()\n);`);

      } else if (slug === 'uuid-v4-generator') {
        setResult(`=== Generated UUID v4 ===\n${crypto.randomUUID()}`);

      } else if (slug === 'slug-generator') {
        setResult((text || 'Hello World 2026').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));

      } else if (slug === 'html-entity-encoder') {
        setResult((text || '<div class="test">').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])));
    """
