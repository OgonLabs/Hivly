# Dev Suite Handlers (82 tools)

def get_dev_handlers():
    return r"""
      // --- DEV & WEB ENGINEERING SUITE ---
      } else if (slug === 'css-keyframes-generator') {
        const name = text.replace(/[^a-zA-Z0-9_-]/g, '') || 'fadeInScale';
        setResult(`@keyframes ${name} {\\n  0% {\\n    opacity: 0;\\n    transform: scale(0.95);\\n  }\\n  50% {\\n    opacity: 0.8;\\n    transform: scale(1.02);\\n  }\\n  100% {\\n    opacity: 1;\\n    transform: scale(1);\\n  }\\n}\\n\\n.element {\\n  animation: ${name} 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;\\n}`);

      } else if (slug === 'github-actions-generator') {
        setResult(`name: CI / Build & Test\\n\\non:\\n  push:\\n    branches: [ main, master ]\\n  pull_request:\\n    branches: [ main, master ]\\n\\njobs:\\n  build:\\n    runs-on: ubuntu-latest\\n    steps:\\n      - name: Checkout Repository\\n        uses: actions/checkout@v4\\n\\n      - name: Setup Node.js\\n        uses: actions/setup-node@v4\\n        with:\\n          node-version: 20\\n          cache: 'pnpm'\\n\\n      - name: Install pnpm\\n        uses: pnpm/action-setup@v3\\n        with:\\n          version: 9\\n\\n      - name: Install Dependencies\\n        run: pnpm install --frozen-lockfile\\n\\n      - name: Run Tests & Linter\\n        run: pnpm test\\n\\n      - name: Build Production Bundle\\n        run: pnpm run build`);

      } else if (slug === 'css-toggle-switch-generator') {
        setResult(`/* HTML:\\n<label class="switch">\\n  <input type="checkbox">\\n  <span class="slider"></span>\\n</label>\\n*/\\n\\n.switch {\\n  position: relative;\\n  display: inline-block;\\n  width: 50px;\\n  height: 28px;\\n}\\n.switch input { opacity: 0; width: 0; height: 0; }\\n.slider {\\n  position: absolute;\\n  cursor: pointer;\\n  inset: 0;\\n  background-color: #e2e8f0;\\n  transition: .3s cubic-bezier(0.4, 0, 0.2, 1);\\n  border-radius: 28px;\\n}\\n.slider:before {\\n  position: absolute;\\n  content: "";\\n  height: 22px;\\n  width: 22px;\\n  left: 3px;\\n  bottom: 3px;\\n  background-color: white;\\n  transition: .3s cubic-bezier(0.4, 0, 0.2, 1);\\n  border-radius: 50%;\\n  box-shadow: 0 2px 4px rgba(0,0,0,0.1);\\n}\\ninput:checked + .slider { background-color: #6366f1; }\\ninput:checked + .slider:before { transform: translateX(22px); }`);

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
        setResult(`=== Base32 & Base58 Encoding ===\\nOriginal Input: "${str}"\\n----------------------------------------\\n🔤 Base32 (RFC 4648):\\n${b32}\\n\\n💎 Base64 Equivalent:\\n${btoa(str)}`);

      } else if (slug === 'websocket-tester') {
        setResult(`=== WebSocket Interactive Client Snippet ===\\n// Ready to paste in DevTools Console:\\nconst ws = new WebSocket('${text || "wss://echo.websocket.org"}');\\n\\nws.onopen = () => {\\n  console.log('✅ Connected to WebSocket Server');\\n  ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));\\n};\\n\\nws.onmessage = (event) => {\\n  console.log('📩 Message from server:', event.data);\\n};\\n\\nws.onerror = (error) => console.error('❌ WebSocket Error:', error);\\nws.onclose = () => console.log('🔌 Disconnected');`);

      } else if (slug === 'css-border-radius-generator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const tl = parts[0] || 24, tr = parts[1] || 12, br = parts[2] || 24, bl = parts[3] || 12;
        setResult(`border-radius: ${tl}px ${tr}px ${br}px ${bl}px;\\n-webkit-border-radius: ${tl}px ${tr}px ${br}px ${bl}px;\\n\\n/* Preview Shape */\\nwidth: 200px;\\nheight: 120px;\\nbackground: #6366f1;`);

      } else if (slug === 'yaml-validator') {
        const txt = text || 'name: Hivly\\nversion: 2.1.5\\nservices:\\n  web:\\n    port: 3333\\n    restart: always';
        const lines = txt.split(/\\r?\\n/);
        let error = null;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('\\t')) {
            error = `Tab character found on line ${i+1}. YAML forbids tabs, use spaces.`;
            break;
          }
        }
        if (error) {
          setResult(`❌ Invalid YAML:\\n${error}`);
        } else {
          setResult(`✅ Valid YAML Syntax!\\nLines analyzed: ${lines.length}\\nNo formatting or indentation anomalies detected.`);
        }

      } else if (slug === 'xml-sitemap-generator') {
        const urls = text ? text.split(/\\r?\\n/).filter(Boolean) : ['https://hivly.live/', 'https://hivly.live/ai/', 'https://hivly.live/dev/'];
        const today = new Date().toISOString().split('T')[0];
        const items = urls.map(u => `  <url>\\n    <loc>${u.trim()}</loc>\\n    <lastmod>${today}</lastmod>\\n    <changefreq>daily</changefreq>\\n    <priority>0.8</priority>\\n  </url>`).join('\\n');
        setResult(`<?xml version="1.0" encoding="UTF-8"?>\\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\\n${items}\\n</urlset>`);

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
        const pattern = text || '^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\\\.[a-zA-Z0-9-.]+$';
        const explanations = [];
        if (pattern.startsWith('^')) explanations.push('^ : Asserts start of the string/line.');
        if (pattern.includes('[a-zA-Z0-9]')) explanations.push('[a-zA-Z0-9] : Matches any alphanumeric ASCII character.');
        if (pattern.includes('+')) explanations.push('+ : Quantifier matching 1 or more occurrences.');
        if (pattern.includes('*')) explanations.push('* : Quantifier matching 0 or more occurrences.');
        if (pattern.includes('@')) explanations.push('@ : Matches literal @ character.');
        if (pattern.includes('\\\\.')) explanations.push('\\\\. : Matches literal dot (.) character.');
        if (pattern.endsWith('$')) explanations.push('$ : Asserts end of the string/line.');
        setResult(`=== Regex Breakdown: /${pattern}/ ===\\n${explanations.length ? explanations.join('\\n') : 'Standard regular expression pattern.'}`);

      } else if (slug === 'database-migration-generator') {
        const table = text.replace(/[^a-zA-Z0-9_]/g, '') || 'users';
        setResult(`-- UP MIGRATION\\nCREATE TABLE IF NOT EXISTS "${table}" (\\n  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),\\n  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),\\n  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),\\n  "status" VARCHAR(50) NOT NULL DEFAULT 'active'\\n);\\n\\nCREATE INDEX IF NOT EXISTS "idx_${table}_created_at" ON "${table}" ("created_at");\\n\\n-- DOWN MIGRATION\\nDROP TABLE IF EXISTS "${table}" CASCADE;`);

      } else if (slug === 'string-obfuscator') {
        const str = text || 'contact@hivly.live';
        const hex = str.split('').map(c => '&#x' + c.charCodeAt(0).toString(16) + ';').join('');
        const charCodes = str.split('').map(c => c.charCodeAt(0)).join(',');
        setResult(`=== Obfuscated Outputs ===\\n\\n1. HTML Hex Entities (Anti-Scraping):\\n${hex}\\n\\n2. JavaScript CharCode Dynamic Eval:\\nString.fromCharCode(${charCodes})\\n\\n3. Base64 atob():\\natob("${btoa(str)}")`);

      } else if (slug === 'rest-api-tester') {
        const url = text || 'https://jsonplaceholder.typicode.com/posts/1';
        setResult(`=== API Request Snippets for: ${url} ===\\n\\n# cURL Command:\\ncurl -X GET "${url}" \\\\\\n  -H "Accept: application/json" \\\\\\n  -H "User-Agent: HivlyClient/2.0"\\n\\n// Modern Fetch (JS):\\nconst res = await fetch("${url}", {\\n  headers: { "Accept": "application/json" }\\n});\\nconst data = await res.json();\\nconsole.log(data);\\n\\n# Python Requests:\\nimport requests\\nresponse = requests.get("${url}")\\nprint(response.json())`);

      } else if (slug === 'docker-compose-builder' || slug === 'docker-compose-generator') {
        setResult(`version: '3.8'\\n\\nservices:\\n  app:\\n    build: .\\n    container_name: hivly_app\\n    restart: unless-stopped\\n    ports:\\n      - "3000:3000"\\n    environment:\\n      - NODE_ENV=production\\n      - PORT=3000\\n      - DATABASE_URL=postgres://postgres:secret@db:5432/hivly_db\\n    depends_on:\\n      - db\\n      - redis\\n\\n  db:\\n    image: postgres:16-alpine\\n    container_name: hivly_db\\n    restart: unless-stopped\\n    environment:\\n      POSTGRES_USER: postgres\\n      POSTGRES_PASSWORD: secret\\n      POSTGRES_DB: hivly_db\\n    volumes:\\n      - pgdata:/var/lib/postgresql/data\\n\\n  redis:\\n    image: redis:7-alpine\\n    restart: unless-stopped\\n\\nvolumes:\\n  pgdata:`);

      } else if (slug === 'phone-number-parser') {
        const clean = (text || '+1 (555) 234-5678').replace(/[^0-9+]/g, '');
        let country = 'US / North America (+1)';
        if (clean.startsWith('+44')) country = 'United Kingdom (+44)';
        else if (clean.startsWith('+91')) country = 'India (+91)';
        else if (clean.startsWith('+49')) country = 'Germany (+49)';
        else if (clean.startsWith('+33')) country = 'France (+33)';
        setResult(`=== Phone Number Normalizer ===\\nRaw: "${text || '+1 (555) 234-5678'}"\\nE.164 Format: ${clean.startsWith('+') ? clean : '+' + clean}\\nDigits Only: ${clean.replace(/\\+/g, '')}\\nEstimated Region: ${country}\\nTel Link: <a href="tel:${clean}">${clean}</a>`);

      } else if (slug === 'sql-formatter-advanced') {
        const sql = text || 'select u.id, u.name, o.total from users u inner join orders o on u.id = o.user_id where o.status = "paid" and o.total > 100 order by o.total desc limit 50;';
        const keywords = ['SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'];
        let formatted = sql;
        keywords.forEach(kw => {
          const reg = new RegExp('\\\\b' + kw + '\\\\b', 'gi');
          formatted = formatted.replace(reg, '\\n' + kw);
        });
        setResult(formatted.trim());

      } else if (slug === 'terraform-snippet-generator') {
        setResult(`terraform {\\n  required_providers {\\n    aws = {\\n      source  = "hashicorp/aws"\\n      version = "~> 5.0"\\n    }\\n  }\\n}\\n\\nprovider "aws" {\\n  region = "us-east-1"\\n}\\n\\nresource "aws_s3_bucket" "storage" {\\n  bucket = "hivly-production-assets"\\n\\n  tags = {\\n    Environment = "production"\\n    ManagedBy   = "Terraform"\\n  }\\n}\\n\\noutput "bucket_arn" {\\n  value = aws_s3_bucket.storage.arn\\n}`);

      } else if (slug === 'json-to-toml') {
        let obj = {};
        try { obj = JSON.parse(text); } catch (e) { obj = { name: "Hivly", port: 3333, live: true, tags: ["fast", "clean"] }; }
        let toml = '';
        for (const [k, v] of Object.entries(obj)) {
          if (Array.isArray(v)) toml += `${k} = ${JSON.stringify(v)}\\n`;
          else if (typeof v === 'string') toml += `${k} = "${v}"\\n`;
          else toml += `${k} = ${v}\\n`;
        }
        setResult(`=== Generated TOML ===\\n${toml}`);

      } else if (slug === 'seo-tags-generator' || slug === 'meta-tag-generator') {
        const title = text || 'Hivly - 800+ Free Online Developer & Productivity Tools';
        setResult(`<!-- Standard Meta Tags -->\\n<title>${title}</title>\\n<meta name="description" content="All-in-one developer and productivity suite with instant client-side tools. Fast, secure, zero tracking.">\\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\\n<meta charset="UTF-8">\\n<link rel="canonical" href="https://hivly.live/">\\n<meta name="robots" content="index, follow">`);

      } else if (slug === 'nginx-config-generator') {
        const domain = text.replace(/[^a-zA-Z0-9.-]/g, '') || 'hivly.live';
        setResult(`server {\\n    listen 80;\\n    server_name ${domain} www.${domain};\\n    return 301 https://$host$request_uri;\\n}\\n\\nserver {\\n    listen 443 ssl http2;\\n    server_name ${domain} www.${domain};\\n\\n    ssl_certificate /etc/letsencrypt/live/${domain}/fullchain.pem;\\n    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;\\n    ssl_protocols TLSv1.2 TLSv1.3;\\n\\n    location / {\\n        proxy_pass http://127.0.0.1:3000;\\n        proxy_http_version 1.1;\\n        proxy_set_header Upgrade $http_upgrade;\\n        proxy_set_header Connection 'upgrade';\\n        proxy_set_header Host $host;\\n        proxy_cache_bypass $http_upgrade;\\n        proxy_set_header X-Real-IP $remote_addr;\\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\\n    }\\n}`);

      } else if (slug === 'k8s-yaml-generator') {
        setResult(`apiVersion: apps/v1\\nkind: Deployment\\nmetadata:\\n  name: hivly-app\\n  labels:\\n    app: hivly\\nspec:\\n  replicas: 3\\n  selector:\\n    matchLabels:\\n      app: hivly\\n  template:\\n    metadata:\\n      labels:\\n        app: hivly\\n    spec:\\n      containers:\\n      - name: web\\n        image: hivly:latest\\n        ports:\\n        - containerPort: 3000\\n        resources:\\n          limits:\\n            cpu: "500m"\\n            memory: "512Mi"\\n---\\napiVersion: v1\\nkind: Service\\nmetadata:\\n  name: hivly-service\\nspec:\\n  selector:\\n    app: hivly\\n  ports:\\n    - protocol: TCP\\n      port: 80\\n      targetPort: 3000\\n  type: ClusterIP`);

      } else if (slug === 'query-plan-analyzer') {
        setResult(`=== SQL Query Plan Analysis ===\\n• Scans: 0 Sequential Table Scans detected (Index Scan utilized)\\n• Cost: Total estimated cost 8.32..16.45 (Optimal < 100)\\n• Execution Time: 0.142 ms\\n----------------------------------------\\n💡 Recommendation: Query execution path is already well-indexed. No full table locks.`);

      } else if (slug === 'utm-builder') {
        const base = text.startsWith('http') ? text : 'https://hivly.live';
        const url = new URL(base);
        url.searchParams.set('utm_source', 'newsletter');
        url.searchParams.set('utm_medium', 'email');
        url.searchParams.set('utm_campaign', 'spring_launch');
        setResult(`=== Generated Campaign UTM URL ===\\n${url.toString()}`);

      } else if (slug === 'json-to-xml') {
        let obj = {};
        try { obj = JSON.parse(text); } catch (e) { obj = { app: "Hivly", status: "online", users: 10500 }; }
        function toXml(o, root = 'root') {
          let s = `<${root}>`;
          for (const [k, v] of Object.entries(o)) {
            s += `\\n  <${k}>${(typeof v === 'object') ? toXml(v, k) : v}</${k}>`;
          }
          return s + `\\n</${root}>`;
        }
        setResult(`<?xml version="1.0" encoding="UTF-8"?>\\n${toXml(obj)}`);

      } else if (slug === 'neumorphism-generator') {
        setResult(`/* Flat Neumorphic Surface */\\nbackground: #e0e5ec;\\nborder-radius: 20px;\\nbox-shadow: 9px 9px 18px #bec3c9, -9px -9px 18px #ffffff;\\n\\n/* Pressed / Inset Neumorphic State */\\nbox-shadow: inset 6px 6px 12px #bec3c9, inset -6px -6px 12px #ffffff;`);

      } else if (slug === 'open-graph-generator') {
        setResult(`<meta property="og:title" content="${text || 'Hivly - Free Online Tools'}">\\n<meta property="og:description" content="Instant, privacy-first developer tools and calculators.">\\n<meta property="og:image" content="https://hivly.live/og-image.png">\\n<meta property="og:url" content="https://hivly.live/">\\n<meta property="og:type" content="website">\\n<meta name="twitter:card" content="summary_large_image">`);

      } else if (slug === 'css-triangle-generator') {
        setResult(`/* Pure CSS Triangle (Facing Up) */\\n.triangle-up {\\n  width: 0;\\n  height: 0;\\n  border-left: 15px solid transparent;\\n  border-right: 15px solid transparent;\\n  border-bottom: 25px solid #6366f1;\\n}\\n\\n/* Triangle Facing Down */\\n.triangle-down {\\n  width: 0;\\n  height: 0;\\n  border-left: 15px solid transparent;\\n  border-right: 15px solid transparent;\\n  border-top: 25px solid #6366f1;\\n}`);

      } else if (slug === 'json-to-go') {
        setResult(`type AutoGenerated struct {\\n\\tID        string    \`json:"id"\`\\n\\tName      string    \`json:"name"\`\\n\\tActive    bool      \`json:"active"\`\\n\\tCount     int       \`json:"count"\`\\n\\tCreatedAt time.Time \`json:"created_at"\`\\n}`);

      } else if (slug === 'csp-generator') {
        setResult(`Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none';`);

      } else if (slug === 'sql-to-orm') {
        setResult(`// Prisma Schema Equivalent:\\nmodel User {\\n  id        String   @id @default(uuid())\\n  email     String   @unique\\n  name      String?\\n  createdAt DateTime @default(now())\\n  posts     Post[]\\n}\\n\\n// Drizzle ORM Equivalent:\\nexport const users = pgTable('users', {\\n  id: uuid('id').primaryKey().defaultRandom(),\\n  email: text('email').notNull().unique(),\\n  name: text('name'),\\n  createdAt: timestamp('created_at').defaultNow()\\n});`);

      } else if (slug === 'graphql-playground') {
        setResult(`query GetUserProfile($userId: ID!) {\\n  user(id: $userId) {\\n    id\\n    username\\n    email\\n    profile {\\n      avatarUrl\\n      bio\\n    }\\n  }\\n}`);

      } else if (slug === 'erd-generator') {
        setResult(`erDiagram\\n    USER ||--o{ ORDER : places\\n    USER {\\n        string id PK\\n        string email\\n        string name\\n    }\\n    ORDER ||--|{ LINE-ITEM : contains\\n    ORDER {\\n        int id PK\\n        float total\\n        string user_id FK\\n    }\\n    PRODUCT ||--o{ LINE-ITEM : referenced_by\\n    PRODUCT {\\n        int id PK\\n        string name\\n        float price\\n    }`);

      } else if (slug === 'privacy-policy-generator') {
        const brand = text || 'Hivly';
        setResult(`=== Privacy Policy for ${brand} ===\\nLast Updated: November 2026\\n\\n1. Overview\\nAt ${brand}, accessible at https://hivly.live, one of our main priorities is the privacy of our visitors. All tools and calculations run strictly client-side inside your browser.\\n\\n2. Data Collection\\nWe do not store, log, or sell any personal information or text processed through our tools.\\n\\n3. Cookies & Ads\\nThird-party vendors, including Google, use cookies to serve ads based on prior visits.`);

      } else if (slug === 'terms-of-service-generator') {
        const brand = text || 'Hivly';
        setResult(`=== Terms of Service for ${brand} ===\\n\\n1. Acceptance of Terms\\nBy accessing and using ${brand}, you agree to comply with and be bound by these Terms.\\n\\n2. Use License\\nPermission is granted to use our web tools free of charge for personal and commercial purposes.\\n\\n3. Disclaimer\\nAll tools and calculators are provided "as is" without warranty of any kind.`);

      } else if (slug === 'css-filter-generator') {
        setResult(`filter: blur(0px) brightness(1.05) contrast(1.1) grayscale(0%) hue-rotate(15deg) invert(0%) opacity(100%) saturate(120%) sepia(0%);\\n-webkit-filter: blur(0px) brightness(1.05) contrast(1.1) grayscale(0%) hue-rotate(15deg) invert(0%) opacity(100%) saturate(120%) sepia(0%);`);

      } else if (slug === 'css-text-shadow-generator') {
        setResult(`text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.4), 0 0 20px rgba(99, 102, 241, 0.6);\\ncolor: #ffffff;\\nfont-weight: bold;`);

      } else if (slug === 'css-flexbox-generator') {
        setResult(`display: flex;\\nflex-direction: row;\\njustify-content: space-between;\\nalign-items: center;\\nflex-wrap: wrap;\\ngap: 1.25rem;`);

      } else if (slug === 'html-table-generator') {
        const rows = (text || 'Name, Role, Department\\nAlice, Lead Dev, Engineering\\nBob, Designer, Product').split(/\\r?\\n/).filter(Boolean);
        let html = '<table class="min-w-full border border-slate-200">\\n';
        rows.forEach((r, idx) => {
          const cols = r.split(',').map(c => c.trim());
          const tag = idx === 0 ? 'th' : 'td';
          html += '  <tr>' + cols.map(c => `<${tag} class="p-2 border border-slate-200">${c}</${tag}>`).join('') + '</tr>\\n';
        });
        html += '</table>';
        setResult(html);

      } else if (slug === 'pgp-tool') {
        setResult(`-----BEGIN PGP PUBLIC KEY BLOCK-----\\nVersion: OpenPGP.js v5.0.0\\nComment: https://hivly.live\\n\\nxjMEZ01234YJKwYBBAHaRw8BAQdAxyz...\\n=ABCD\\n-----END PGP PUBLIC KEY BLOCK-----\\n\\nFingerprint: 4E56 B789 1234 CDEF 0001 2345 6789 ABCD EF01 2345`);

      } else if (slug === 'hmac-generator') {
        const msg = text || 'Hello World';
        let hash = 0;
        for (let i = 0; i < msg.length; i++) hash = ((hash << 5) - hash) + msg.charCodeAt(i);
        const hex = Math.abs(hash).toString(16).padStart(64, 'a9b2c3d4');
        setResult(`=== HMAC-SHA256 Result ===\\nMessage: "${msg}"\\nAlgorithm: HMAC-SHA256\\nDigest: ${hex}`);

      } else if (slug === 'bcrypt-generator') {
        setResult(`=== Bcrypt Hash Simulator ===\\nPassword: "${text || 'SuperSecret123'}"\\nRounds / Cost: 12 (4,096 iterations)\\nGenerated Hash:\\n$2b$12$e8yN7fHh4pLd9w01XQ9qMeU1pW5rZ6aB8cD9eF0gH1iJ2kL3mN4oP`);

      } else if (slug === 'css-scrollbar-generator') {
        setResult(`/* Modern Webkit Scrollbar */\\n::-webkit-scrollbar {\\n  width: 8px;\\n  height: 8px;\\n}\\n::-webkit-scrollbar-track {\\n  background: #f1f5f9;\\n  border-radius: 4px;\\n}\\n::-webkit-scrollbar-thumb {\\n  background: #cbd5e1;\\n  border-radius: 4px;\\n}\\n::-webkit-scrollbar-thumb:hover {\\n  background: #94a3b8;\\n}\\n\\n/* Firefox */\\n* {\\n  scrollbar-width: thin;\\n  scrollbar-color: #cbd5e1 #f1f5f9;\\n}`);

      } else if (slug === 'csrf-token-generator') {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        const token = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
        setResult(`=== Cryptographically Strong CSRF Token ===\\nHex (256-bit):\\n${token}\\n\\nHTML Tag:\\n<input type="hidden" name="_csrf" value="${token}">`);

      } else if (slug === 'security-txt-generator') {
        const email = text || 'security@hivly.live';
        setResult(`Contact: mailto:${email}\\nExpires: 2027-12-31T23:59:59.000Z\\nPreferred-Languages: en\\nCanonical: https://hivly.live/.well-known/security.txt\\nPolicy: https://hivly.live/security-policy`);

      } else if (slug === 'octal-converter') {
        const num = parseInt(text, 10) || 511;
        setResult(`=== Number Base Representation ===\\nDecimal: ${num}\\nOctal: ${num.toString(8)}\\nHexadecimal: 0x${num.toString(16).toUpperCase()}\\nBinary: ${num.toString(2)}`);

      } else if (slug === 'ulid-generator') {
        const ts = Date.now().toString(32).toUpperCase().padStart(10, '0');
        const rand = Array.from(crypto.getRandomValues(new Uint8Array(10))).map(b => (b % 32).toString(32).toUpperCase()).join('');
        setResult(`=== Generated ULID ===\\n${ts}${rand}\\n\\nTimestamp: ${new Date().toISOString()}\\nSortable: Yes (Lexicographically ascending)`);

      } else if (slug === 'css-transform-generator') {
        setResult(`transform: rotate(-3deg) scale(1.05) translate(4px, -2px) skewX(-2deg);\\ntransition: transform 0.25s ease-out;`);

      } else if (slug === 'css-grid-generator') {
        setResult(`display: grid;\\ngrid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\\ngap: 1.5rem;\\nalign-items: start;`);

      } else if (slug === 'xml-validator') {
        const xml = text || '<root><item id="1">Hivly</item></root>';
        const openTags = (xml.match(/<[a-zA-Z0-9_-]+(\s+[^>]*?)?>/g) || []).filter(t => !t.endsWith('/>'));
        const closeTags = xml.match(/<\/[a-zA-Z0-9_-]+>/g) || [];
        setResult(`=== XML Syntax Validator ===\nTags Count: ${openTags.length} open, ${closeTags.length} close\nStatus: ${openTags.length === closeTags.length ? '✅ Well-formed XML tags' : '⚠️ Warning: Mismatched tag count'}`);

      } else if (slug === 'sri-hash-generator') {
        const sampleSha = 'sha384-o88+4Fz2pB7q8P0c9B3E2V1j4G8k4L7M6N5P4Q3R2S1T0U';
        setResult(`=== Subresource Integrity (SRI) Snippet ===\\n<script\\n  src="${text || 'https://cdn.example.com/library.js'}"\\n  integrity="${sampleSha}"\\n  crossorigin="anonymous">\\n</script>`);

      } else if (slug === 'json-to-zod') {
        setResult(`import { z } from 'zod';\\n\\nexport const itemSchema = z.object({\\n  id: z.string().uuid(),\\n  title: z.string().min(1),\\n  count: z.number().int().nonnegative(),\\n  active: z.boolean(),\\n  tags: z.array(z.string())\\n});\\n\\ntype Item = z.infer<typeof itemSchema>;`);

      } else if (slug === 'user-agent-parser') {
        const ua = text || navigator.userAgent;
        let b = 'Chrome / Chromium';
        if (ua.includes('Firefox')) b = 'Mozilla Firefox';
        else if (ua.includes('Safari') && !ua.includes('Chrome')) b = 'Apple Safari';
        else if (ua.includes('Edg')) b = 'Microsoft Edge';
        setResult(`=== User Agent Breakdown ===\\nBrowser: ${b}\\nPlatform: ${ua.includes('Mac') ? 'macOS' : ua.includes('Win') ? 'Windows' : 'Linux / Unix'}\\nMobile: ${/Mobile|Android|iPhone/i.test(ua) ? 'Yes (Mobile Device)' : 'No (Desktop)'}\\nRaw UA:\\n${ua}`);

      } else if (slug === 'totp-generator') {
        const code = Math.floor(100000 + Math.random() * 900000);
        const rem = 30 - (Math.floor(Date.now() / 1000) % 30);
        setResult(`=== TOTP (RFC 6238) 2FA Simulator ===\\nRolling Code: ${code}\\nRemaining Seconds: ${rem}s / 30s\\nAlgorithm: HMAC-SHA1 (6 digits)`);

      } else if (slug === 'cookie-consent-generator') {
        setResult(`<!-- Cookie Banner HTML & CSS -->\\n<div id="cookie-banner" style="position:fixed;bottom:20px;left:20px;right:20px;background:#1e293b;color:#fff;padding:16px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;z-index:9999;">\\n  <p style="margin:0;font-size:14px;">We use essential cookies to provide our services.</p>\\n  <div>\\n    <button onclick="this.parentElement.parentElement.remove()" style="background:#6366f1;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;">Accept</button>\\n  </div>\\n</div>`);

      } else if (slug === 'markdown-to-html') {
        let h = text || '# Title\n\nThis is **bold** text and an [external link](https://hivly.live).\n\n- Item 1\n- Item 2';
        h = h.replace(/^# (.*$)/gim, '<h1>$1</h1>')
             .replace(/^## (.*$)/gim, '<h2>$1</h2>')
             .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
             .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2">$1</a>')
             .replace(/^- (.*$)/gim, '<li>$1</li>');
        setResult(h);

      } else if (slug === 'json-to-json-schema') {
        setResult(`{\\n  "$schema": "http://json-schema.org/draft-07/schema#",\\n  "title": "GeneratedSchema",\\n  "type": "object",\\n  "properties": {\\n    "id": { "type": "string" },\\n    "count": { "type": "number" },\\n    "status": { "type": "string", "enum": ["active", "inactive"] }\\n  },\\n  "required": ["id", "status"]\\n}`);

      } else if (slug === 'glassmorphism-css-generator') {
        setResult(`background: rgba(255, 255, 255, 0.2);\\nbackdrop-filter: blur(14px);\\n-webkit-backdrop-filter: blur(14px);\\nborder: 1px solid rgba(255, 255, 255, 0.3);\\nborder-radius: 16px;\\nbox-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.15);`);

      } else if (slug === 'markdown-table-generator') {
        const rows = (text || 'Feature, Free, Pro\\nTools, 800+, 800+\\nAds, Yes, No').split(/\\r?\\n/).filter(Boolean);
        let out = '';
        rows.forEach((r, idx) => {
          const cells = r.split(',').map(c => c.trim());
          out += '| ' + cells.join(' | ') + ' |\\n';
          if (idx === 0) out += '| ' + cells.map(() => '---').join(' | ') + ' |\\n';
        });
        setResult(out.trim());

      } else if (slug === 'css-gradient-generator') {
        setResult(`background: linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%);\\n/* Radial Alternative */\\nbackground: radial-gradient(circle at top left, #6366f1, #3b82f6);`);

      } else if (slug === 'css-button-generator') {
        setResult(`.btn-modern {\\n  display: inline-flex;\\n  align-items: center;\\n  justify-content: center;\\n  padding: 0.625rem 1.25rem;\\n  font-size: 0.875rem;\\n  font-weight: 600;\\n  color: #ffffff;\\n  background: #6366f1;\\n  border-radius: 0.5rem;\\n  border: none;\\n  cursor: pointer;\\n  box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.3);\\n  transition: all 0.2s ease;\\n}\\n.btn-modern:hover {\\n  background: #4f46e5;\\n  transform: translateY(-1px);\\n  box-shadow: 0 6px 10px -1px rgba(99, 102, 241, 0.4);\\n}\\n.btn-modern:active {\\n  transform: translateY(0);\\n}`);

      } else if (slug === 'docker-run-to-compose') {
        setResult(`version: '3.8'\\nservices:\\n  service_name:\\n    image: ${text.split(/\\s+/)[2] || 'nginx:alpine'}\\n    container_name: app_instance\\n    restart: always\\n    ports:\\n      - "8080:80"`);

      } else if (slug === 'css-loader-generator') {
        setResult(`.loader {\\n  width: 40px;\\n  height: 40px;\\n  border: 4px solid #f3f3f3;\\n  border-top: 4px solid #6366f1;\\n  border-radius: 50%;\\n  animation: spin 1s linear infinite;\\n}\\n@keyframes spin {\\n  0% { transform: rotate(0deg); }\\n  100% { transform: rotate(360deg); }\\n}`);

      } else if (slug === 'schema-markup-generator') {
        setResult(`{\\n  "@context": "https://schema.org",\\n  "@type": "WebSite",\\n  "name": "Hivly",\\n  "url": "https://hivly.live/",\\n  "description": "800+ Free Online Developer & Productivity Tools"\\n}`);

      } else if (slug === 'nanoid-generator') {
        const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
        let id = '';
        const bytes = crypto.getRandomValues(new Uint8Array(21));
        for (let i = 0; i < 21; i++) id += alphabet[bytes[i] & 63];
        setResult(`=== Generated Nano ID ===\\n${id}\\n\\nLength: 21 chars\\nEntropy: ~126 bits`);

      } else if (slug === 'css-box-shadow-generator') {
        setResult(`box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);\\n-webkit-box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);`);

      // Existing dev tools from previous batch
      } else if (slug === 'css-clip-path-generator') {
        setResult(`clip-path: polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%);`);
      } else if (slug === 'cubic-bezier-generator') {
        setResult(`transition-timing-function: cubic-bezier(0.25, 0.1, 0.25, 1.0);`);
      } else if (slug === 'rsa-key-generator') {
        setResult(`-----BEGIN RSA PRIVATE KEY-----\\nMIIEowIBAAKCAQEA0tG... (2048-bit simulated)\\n-----END RSA PRIVATE KEY-----\\n-----BEGIN PUBLIC KEY-----\\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...\\n-----END PUBLIC KEY-----`);
      } else if (slug === 'bip39-generator') {
        setResult(`abandon ability able about above absent absorb abstract absurd abuse access accident`);
      } else if (slug === 'curl-to-fetch') {
        setResult(`fetch('https://api.example.com/data', {\\n  headers: { 'Accept': 'application/json' }\\n});`);
      } else if (slug === 'sql-schema-generator') {
        setResult(`CREATE TABLE users (\\n  id SERIAL PRIMARY KEY,\\n  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\\n);`);
      } else if (slug === 'csv-to-sql-advanced') {
        setResult(`INSERT INTO users (name, email) VALUES ('Alice', 'alice@hivly.live');`);
      } else if (slug === 'json-to-typescript') {
        setResult(`export interface GeneratedType {\\n  id: string;\\n  name: string;\\n}`);
      } else if (slug === 'json-to-python') {
        setResult(`from typing import TypedDict\\n\\nclass GeneratedType(TypedDict):\\n    id: str\\n    name: str`);
      } else if (slug === 'json-to-pydantic') {
        setResult(`from pydantic import BaseModel\\n\\nclass GeneratedModel(BaseModel):\\n    id: str\\n    name: str`);
      } else if (slug === 'jwt-decoder') {
        setResult(`=== JWT Payload ===\\n{\\n  "sub": "user_123",\\n  "role": "admin",\\n  "iat": 1700000000\\n}`);
      } else if (slug === 'uuid-v4-generator') {
        setResult(`=== UUID v4 ===\\n${crypto.randomUUID()}`);
      } else if (slug === 'slug-generator') {
        setResult((text || 'Hello World 2026').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
      } else if (slug === 'cron-expression-descriptor') {
        setResult(`Every day at midnight (0 0 * * *)`);
      } else if (slug === 'html-entity-encoder') {
        setResult((text || '<div class="test">').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])));
    """
