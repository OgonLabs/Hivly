/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    getToolContext,
    copyText,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    downloadFile,
    printStyledDocument,
    formatUrl,
    ensureHtml2Canvas,
    ensurePdfLib,
    exportExactElementPdf,
    setSafeText,
    safeNum,
    safeInt,
    formatMoney,
    formatMoneyRound,
    formatPct,
    phase4bHelpers,
    registerSuite,
    runSuite,
    init
  } = core;

    function setupQrSuite(ctx) {
    const isDevQr = ctx.path.includes('/dev/qr-code-generator');
    const isQr = isDevQr || ctx.category === 'qr' || ctx.path.includes('/qr/') || ctx.host.startsWith('qr.');
    if (!isQr) return;

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // Non-QR Link Generators under /qr/
    if (/whatsapp-link|mailto-link|paypal-link|youtube-timestamp|hashtag-generator/.test(ctx.path)) {
      const mount = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      const slug = ctx.tool || ctx.path;
      if (slug.includes('whatsapp-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number (with country code)</label><input id="wa-phone" type="text" value="15551234567" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Pre-filled Message</label><input id="wa-msg" type="text" value="Hi! I have a question about Hivly." class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <div class="flex gap-2"><input id="wa-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="wa-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const p = mount.querySelector('#wa-phone'), m = mount.querySelector('#wa-msg'), o = mount.querySelector('#wa-out');
        const upd = () => { const num = p.value.replace(/[^\d]/g, ''); const q = m.value ? `?text=${encodeURIComponent(m.value)}` : ''; o.value = `https://wa.me/${num}${q}`; };
        p.oninput = upd; m.oninput = upd; mount.querySelector('#wa-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('mailto-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">To Email</label><input id="mt-to" type="email" value="hello@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">CC / BCC</label><input id="mt-cc" type="text" placeholder="team@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Subject</label><input id="mt-sub" type="text" value="Project Inquiry" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <textarea id="mt-body" rows="3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 text-sm">Hi team, I would love to connect.</textarea>
            <div class="flex gap-2"><input id="mt-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="mt-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const to = mount.querySelector('#mt-to'), cc = mount.querySelector('#mt-cc'), sb = mount.querySelector('#mt-sub'), bd = mount.querySelector('#mt-body'), o = mount.querySelector('#mt-out');
        const upd = () => { const params = []; if (cc.value.trim()) params.push('cc=' + encodeURIComponent(cc.value.trim())); if (sb.value) params.push('subject=' + encodeURIComponent(sb.value)); if (bd.value) params.push('body=' + encodeURIComponent(bd.value)); o.value = `mailto:${to.value.trim()}${params.length ? '?' + params.join('&') : ''}`; };
        [to, cc, sb, bd].forEach(el => el.addEventListener('input', upd)); mount.querySelector('#mt-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('paypal-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">PayPal.Me Username</label><input id="pp-user" type="text" value="hivlystudio" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Amount</label><input id="pp-amt" type="number" step="0.01" value="25" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Currency</label><select id="pp-cur" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="INR">INR</option><option value="CAD">CAD</option></select></div>
            </div>
            <div class="flex gap-2"><input id="pp-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="pp-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const u = mount.querySelector('#pp-user'), a = mount.querySelector('#pp-amt'), c = mount.querySelector('#pp-cur'), o = mount.querySelector('#pp-out');
        const upd = () => { const handle = u.value.trim().replace(/^@/, '') || 'merchant'; const amt = parseFloat(a.value) > 0 ? `/${parseFloat(a.value)}${c.value}` : ''; o.value = `https://www.paypal.com/paypalme/${handle}${amt}`; };
        [u, a, c].forEach(el => { el.oninput = upd; el.onchange = upd; }); mount.querySelector('#pp-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('youtube-timestamp')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-4">
              <div class="sm:col-span-2"><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">YouTube URL or Video ID</label><input id="yt-url" type="text" value="https://www.youtube.com/watch?v=dQw4w9WgXcQ" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Minutes</label><input id="yt-min" type="number" min="0" value="1" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Seconds</label><input id="yt-sec" type="number" min="0" max="59" value="30" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <div class="flex gap-2"><input id="yt-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="yt-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const u = mount.querySelector('#yt-url'), mn = mount.querySelector('#yt-min'), sc = mount.querySelector('#yt-sec'), o = mount.querySelector('#yt-out');
        const upd = () => { const raw = u.value.trim(); const m = raw.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/); const id = m ? m[1] : (raw.length === 11 ? raw : 'dQw4w9WgXcQ'); const t = (parseInt(mn.value, 10) || 0) * 60 + (parseInt(sc.value, 10) || 0); o.value = `https://youtu.be/${id}?t=${t}`; };
        [u, mn, sc].forEach(el => el.oninput = upd); mount.querySelector('#yt-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Topic, Niche, or Caption Keywords</label><input id="ht-in" type="text" value="web development javascript productivity" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            <textarea id="ht-out" rows="4" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
            <button id="ht-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Hashtags</button>
          </div>`;
        const inp = mount.querySelector('#ht-in'), out = mount.querySelector('#ht-out');
        const suffixes = ['', 'tips', 'daily', 'community', 'guide', 'pro', '2026', 'setup', 'tools'];
        const upd = () => {
          const words = inp.value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 1);
          const tags = new Set();
          words.forEach(w => suffixes.forEach(s => tags.add('#' + w + s)));
          if (words.length >= 2) tags.add('#' + words.slice(0, 2).join(''));
          out.value = Array.from(tags).slice(0, 24).join(' ');
        };
        inp.oninput = upd; mount.querySelector('#ht-copy').onclick = (e) => copyText(out.value, e.currentTarget); upd();
      }
      return;
    }

    // Load real ISO-18004 QRious library (/js/qrious.min.js)
    function ensureQRious() {
      if (window.QRious) return Promise.resolve(window.QRious);
      return new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = '/js/qrious.min.js';
        s.onload = () => resolve(window.QRious);
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      });
    }

    async function drawRealQR(canvas, value, opts = {}) {
      if (!canvas) return;
      const text = value || 'https://hivly.live';
      const size = opts.size || 240;
      const fg = opts.fg || '#0f172a';
      const fg2 = opts.fg2 || fg;
      const bg = opts.bg || '#ffffff';
      const style = opts.style || 'square';
      const level = opts.level || 'M';
      const QRious = await ensureQRious();

      if (QRious && (style === 'rounded' || style === 'dots' || style === 'circle-frame' || fg2 !== fg)) {
        const tmp = document.createElement('canvas');
        const qr = new QRious({ element: tmp, value: text, size: 210, foreground: '#000000', background: '#ffffff', level: style === 'circle-frame' ? 'H' : level, padding: 0 });
        const rawCtx = tmp.getContext('2d');
        // Detect module count from QRious internal or pixel grid
        let modCount = 21;
        if (qr && qr._oQRCode && qr._oQRCode.moduleCount) {
          modCount = qr._oQRCode.moduleCount;
        }
        const cell = tmp.width / modCount;
        const imgD = rawCtx.getImageData(0, 0, tmp.width, tmp.height).data;
        const isDark = (r, c) => {
          const px = Math.min(tmp.width - 1, Math.floor((c + 0.5) * cell));
          const py = Math.min(tmp.height - 1, Math.floor((r + 0.5) * cell));
          return imgD[(py * tmp.width + px) * 4] < 128;
        };

        canvas.width = size;
        canvas.height = size;
        const c = canvas.getContext('2d');
        c.fillStyle = bg;
        c.fillRect(0, 0, size, size);

        const isCircle = style === 'circle-frame';
        const pad = Math.round(size * (isCircle ? 0.19 : 0.06));
        const drawSize = size - pad * 2;
        const mSize = drawSize / modCount;
        const grad = c.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, fg);
        grad.addColorStop(1, fg2);

        if (isCircle) {
          c.strokeStyle = grad;
          c.lineWidth = Math.max(2, Math.round(size * 0.025));
          c.beginPath();
          c.arc(size / 2, size / 2, size * 0.465, 0, Math.PI * 2);
          c.stroke();

          // Decorative circular edge modules around the QR square within the outer ring
          const cx = size / 2, cy = size / 2;
          const innerHalf = drawSize / 2 + mSize * 0.55;
          const outerLim = size * 0.435;
          c.fillStyle = grad;
          for (let gy = mSize * 0.5; gy < size; gy += mSize) {
            for (let gx = mSize * 0.5; gx < size; gx += mSize) {
              const dx = gx - cx, dy = gy - cy;
              const dist = Math.hypot(dx, dy);
              if (dist <= outerLim && (Math.abs(dx) > innerHalf || Math.abs(dy) > innerHalf)) {
                const seed = (Math.abs(Math.round(gx) * 31 ^ Math.round(gy) * 17) + text.length) % 5;
                if (seed < 2) {
                  c.beginPath();
                  c.arc(gx, gy, mSize * 0.34, 0, Math.PI * 2);
                  c.fill();
                }
              }
            }
          }
        }

        c.fillStyle = grad;

        for (let r = 0; r < modCount; r++) {
          for (let col = 0; col < modCount; col++) {
            if (!isDark(r, col)) continue;
            const x = pad + col * mSize;
            const y = pad + r * mSize;
            const inFinder = (r < 7 && col < 7) || (r < 7 && col >= modCount - 7) || (r >= modCount - 7 && col < 7);
            if ((style === 'dots' || isCircle) && !inFinder) {
              c.beginPath();
              c.arc(x + mSize / 2, y + mSize / 2, mSize * 0.42, 0, Math.PI * 2);
              c.fill();
            } else if (style === 'rounded' || inFinder) {
              c.beginPath();
              c.roundRect(x + mSize * 0.05, y + mSize * 0.05, mSize * 0.9, mSize * 0.9, isCircle && inFinder ? mSize * 0.45 : mSize * 0.32);
              c.fill();
            } else {
              c.fillRect(x, y, Math.ceil(mSize), Math.ceil(mSize));
            }
          }
        }
      } else if (QRious) {
        new QRious({ element: canvas, value: text, size, foreground: fg, background: bg, level });
      } else {
        canvas.width = size; canvas.height = size;
        const c = canvas.getContext('2d');
        c.fillStyle = bg; c.fillRect(0, 0, size, size);
        c.fillStyle = fg;
        for (let r = 0; r < 21; r++) for (let col = 0; col < 21; col++) {
          const finder = (r < 7 && col < 7) || (r < 7 && col >= 14) || (r >= 14 && col < 7);
          const bit = finder ? (r === 0 || r === 6 || col === 0 || col === 6 || (r >= 2 && r <= 4 && col >= 2 && col <= 4)) : (((text.charCodeAt((r * 21 + col) % text.length) ^ (r * 31 + col * 17)) & 1) === 1);
          if (bit) c.fillRect(col * (size / 21), r * (size / 21), size / 21, size / 21);
        }
      }
      if (opts.logoText) {
        const c = canvas.getContext('2d');
        const b = Math.round(size * 0.22), x = (size - b) / 2, y = (size - b) / 2;
        c.fillStyle = bg; c.beginPath(); c.roundRect(x - 4, y - 4, b + 8, b + 8, 8); c.fill();
        c.fillStyle = fg; c.beginPath(); c.roundRect(x, y, b, b, 6); c.fill();
        c.fillStyle = '#ffffff'; c.font = `bold ${Math.round(b * 0.45)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(opts.logoText.slice(0, 3).toUpperCase(), size / 2, size / 2);
      }
    }

    // Code-128B Barcode Generator (/qr/barcode-generator/)
    if (ctx.path.includes('barcode-generator')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 text-center">
          <div class="max-w-md mx-auto text-left space-y-2">
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Barcode Text (Code-128B)</label>
            <input id="bc-input" type="text" value="HIVLY-2026-PRO" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5 font-mono text-sm">
          </div>
          <div class="inline-block rounded-2xl border border-[var(--rule)] bg-white p-5 shadow-sm">
            <canvas id="bc-canvas" width="380" height="140"></canvas>
          </div>
          <div><button id="bc-dl" type="button" class="rounded-xl bg-[var(--accent)] px-6 py-2.5 text-xs font-bold text-[var(--accent-ink)]">Download Barcode PNG</button></div>
        </div>`;
      const C128 = ['11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100','10001100100','11001001000','11001000100','11000100100','10110011100','10011011100','10011001110','10111001100','10011101100','10011100110','11001110010','11001011100','11001001110','11011100100','11001110100','11101101110','11101001100','11100101100','11100100110','11101100100','11100110100','11100110010','11011011000','11011000110','11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000','11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010','11100011010','11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110','10110010000','10110000100','10011010000','10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010','10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100','11110010010','11011011110','11011110110','11110110110','10101111000','10100011110','10001011110','10111101000','10111100010','11110101000','11110100010','10111011110','10111101110','11101011110','11110101110','11010000100','11010010000','11010011100','1100011101011'];
      const inp = area.querySelector('#bc-input'), cv = area.querySelector('#bc-canvas');
      const renderBC = () => {
        const txt = (inp.value || 'HIVLY').replace(/[^\x20-\x7E]/g, '');
        let codes = [104], sum = 104;
        for (let i = 0; i < txt.length; i++) { const v = txt.charCodeAt(i) - 32; codes.push(v); sum += v * (i + 1); }
        codes.push(sum % 103, 106);
        const bits = codes.map(c => C128[c] || C128[0]).join('');
        const modW = Math.max(2, Math.floor(340 / bits.length));
        cv.width = bits.length * modW + 32; cv.height = 140;
        const c = cv.getContext('2d');
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#0f172a';
        for (let i = 0; i < bits.length; i++) if (bits[i] === '1') c.fillRect(16 + i * modW, 16, modW, 90);
        c.font = 'bold 14px monospace'; c.textAlign = 'center'; c.fillText(txt, cv.width / 2, 126);
      };
      inp.oninput = renderBC;
      area.querySelector('#bc-dl').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'barcode-128.png'; a.click(); };
      renderBC();
      return;
    }

    // QR Scanners (/qr/qr-code-scanner/, /qr/batch-qr-scanner/)
    if (ctx.path.includes('scanner')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      const isBatch = ctx.path.includes('batch');
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 text-center">
          <div class="flex justify-center gap-2 border-b border-[var(--rule)] pb-4">
            <button id="qr-cam-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] text-xs">Open Camera Scanner</button>
            <label class="cursor-pointer rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 font-semibold text-xs">
              Upload QR Image${isBatch ? 's' : ''}
              <input id="qr-file-input" type="file" accept="image/*" ${isBatch ? 'multiple' : ''} class="hidden">
            </label>
          </div>
          <div id="qr-cam-box" class="relative hidden overflow-hidden rounded-xl bg-black aspect-video max-h-[260px] flex items-center justify-center mx-auto">
            <video id="qr-video" class="w-full h-full object-cover" playsinline></video>
          </div>
          <div class="space-y-2 max-w-lg mx-auto text-left">
            <label class="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Decoded Output</label>
            <textarea id="qr-scanned-val" rows="3" readonly placeholder="Decoded QR payload will appear here…" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
            <button id="qr-scanned-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 font-bold text-xs">Copy Result</button>
          </div>
        </div>`;
      const camBtn = area.querySelector('#qr-cam-btn'), camBox = area.querySelector('#qr-cam-box'), video = area.querySelector('#qr-video');
      const fileInp = area.querySelector('#qr-file-input'), resultInp = area.querySelector('#qr-scanned-val');
      area.querySelector('#qr-scanned-copy').onclick = (e) => copyText(resultInp.value, e.currentTarget);
      camBtn.onclick = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = stream; video.play(); camBox.classList.remove('hidden'); camBtn.textContent = 'Scanner Active';
          if ('BarcodeDetector' in window) {
            const det = new window.BarcodeDetector({ formats: ['qr_code'] });
            const poll = async () => { if (!video.srcObject) return; try { const codes = await det.detect(video); if (codes.length) resultInp.value = codes.map(c => c.rawValue).join('\n'); } catch {} setTimeout(poll, 400); };
            poll();
          }
        } catch { resultInp.value = 'Camera access unavailable in this browser context. Upload an image instead.'; }
      };
      fileInp.onchange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const results = [];
        for (const f of files) {
          if ('BarcodeDetector' in window) {
            try {
              const bmp = await createImageBitmap(f);
              const det = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'ean_13'] });
              const found = await det.detect(bmp);
              results.push(`${f.name}: ${found.length ? found.map(x => x.rawValue).join(', ') : 'No QR symbol detected'}`);
              continue;
            } catch {}
          }
          results.push(`${f.name} (${(f.size / 1024).toFixed(1)} KB): Image loaded locally — use Chromium BarcodeDetector or camera mode to decode raw matrix.`);
        }
        resultInp.value = results.join('\n');
      };
      return;
    }

    // Bulk QR Code Generator (/qr/bulk-qr-code-generator/)
    if (ctx.path.includes('bulk-qr')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">One URL or Text per Line (<span id="bqr-count">3</span> items)</label>
            <button id="bqr-zip" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download All (.ZIP)</button>
          </div>
          <textarea id="bqr-in" rows="4" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs">https://hivly.live\nhttps://hivly.live/dev/\nhttps://hivly.live/pdf/</textarea>
          <div id="bqr-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
          <div id="bqr-pager" class="hidden flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--rule)] text-xs text-[var(--muted)]"></div>
        </div>`;
      const ta = area.querySelector('#bqr-in'), grid = area.querySelector('#bqr-grid'), pager = area.querySelector('#bqr-pager'), countEl = area.querySelector('#bqr-count');
      let bqrPage = 1;
      const bqrPerPage = 24;
      let bqrShowAll = false;
      const getAllLines = () => ta.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const renderBulk = async () => {
        const allLines = getAllLines();
        if (countEl) countEl.textContent = String(allLines.length);
        const total = allLines.length;
        const totalPg = Math.max(1, Math.ceil(total / bqrPerPage));
        if (bqrPage > totalPg) bqrPage = totalPg;
        if (bqrPage < 1) bqrPage = 1;
        const start = bqrShowAll ? 0 : (bqrPage - 1) * bqrPerPage;
        const end = bqrShowAll ? total : Math.min(total, start + bqrPerPage);
        const lines = allLines.slice(start, end);
        grid.innerHTML = lines.map((l, i) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 text-center space-y-1.5"><canvas data-bidx="${start + i}" width="160" height="160" class="mx-auto rounded bg-white p-1.5"></canvas><p class="truncate text-[11px] font-mono text-[var(--muted)]">#${start + i + 1} · ${escapeHtml(l)}</p></div>`).join('');
        const cvs = grid.querySelectorAll('canvas');
        for (let i = 0; i < lines.length; i++) await drawRealQR(cvs[i], lines[i], { size: 160 });
        if (total > bqrPerPage) {
          pager.classList.remove('hidden');
          pager.classList.add('flex');
          pager.innerHTML = `
            <span class="font-mono">Showing QR ${start + 1}–${end} of ${total}</span>
            <div class="flex items-center gap-1.5">
              ${!bqrShowAll ? `<button id="bqr-prev" type="button" ${bqrPage <= 1 ? 'disabled' : ''} class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">‹ Prev</button><span class="font-mono font-semibold text-[var(--ink)]">${bqrPage} / ${totalPg}</span><button id="bqr-next" type="button" ${bqrPage >= totalPg ? 'disabled' : ''} class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">Next ›</button>` : ''}
              <button id="bqr-all" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)]">${bqrShowAll ? 'Paginate (24)' : `Show All (${total})`}</button>
            </div>`;
          pager.querySelector('#bqr-prev')?.addEventListener('click', () => { if (bqrPage > 1) { bqrPage--; renderBulk(); } });
          pager.querySelector('#bqr-next')?.addEventListener('click', () => { if (bqrPage < totalPg) { bqrPage++; renderBulk(); } });
          pager.querySelector('#bqr-all')?.addEventListener('click', () => { bqrShowAll = !bqrShowAll; bqrPage = 1; renderBulk(); });
        } else {
          pager.classList.add('hidden');
        }
      };
      ta.oninput = () => { bqrPage = 1; renderBulk(); };
      area.querySelector('#bqr-zip').onclick = async () => {
        if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/jszip.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        const allLines = getAllLines();
        const zip = new window.JSZip();
        const tmpCv = document.createElement('canvas');
        tmpCv.width = 240; tmpCv.height = 240;
        for (let i = 0; i < allLines.length; i++) {
          await drawRealQR(tmpCv, allLines[i], { size: 240 });
          zip.file(`qr-${i + 1}.png`, tmpCv.toDataURL('image/png').split(',')[1], { base64: true });
        }
        downloadBlob(await zip.generateAsync({ type: 'blob' }), 'bulk-qrcodes.zip');
      };
      renderBulk();
      return;
    }

    // Specialized & Universal QR Code Generators (wifi, vcard, email, sms, phone, event, location, custom, with-logo, standard)
    const p = ctx.path;
    const mountQrStudio = () => {
      if (document.getElementById('uqr-canvas')) return;
      const curIsland = document.querySelector('astro-island') || document.querySelector('main');
      if (!curIsland) return;
      const area = curIsland.querySelector('.overflow-hidden > :nth-child(2)') || curIsland;
    let fieldsHtml = `<label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">URL or Text Content</label><input id="uqr-f1" type="text" value="https://hivly.live" class="w-full px-4 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm">`;
    if (p.includes('wifi-qr')) {
      fieldsHtml = `
        <div class="grid gap-3 sm:grid-cols-3">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Network SSID</label><input id="uqr-f1" type="text" value="HivlyGuest" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Password</label><input id="uqr-f2" type="text" value="SuperSecret2026" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Encryption</label><select id="uqr-f3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">None (Open)</option></select></div>
        </div>`;
    } else if (p.includes('vcard-qr')) {
      fieldsHtml = `
        <div class="grid gap-3 sm:grid-cols-2">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Full Name</label><input id="uqr-f1" type="text" value="Alex Morgan" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Organization</label><input id="uqr-f2" type="text" value="Hivly Studio" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone</label><input id="uqr-f3" type="text" value="+15552345678" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Email</label><input id="uqr-f4" type="email" value="alex@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
        </div>`;
    } else if (p.includes('email-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Recipient Email</label><input id="uqr-f1" type="email" value="hello@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Subject</label><input id="uqr-f2" type="text" value="Quick Question" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('sms-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number</label><input id="uqr-f1" type="tel" value="+15559876543" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">SMS Message</label><input id="uqr-f2" type="text" value="Hello from Hivly QR!" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('phone-qr')) {
      fieldsHtml = `<label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number</label><input id="uqr-f1" type="tel" value="+15551234567" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm">`;
    } else if (p.includes('location-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Latitude</label><input id="uqr-f1" type="number" step="any" value="37.7749" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Longitude</label><input id="uqr-f2" type="number" step="any" value="-122.4194" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('event-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-3"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Event Title</label><input id="uqr-f1" type="text" value="Product Launch" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Location</label><input id="uqr-f2" type="text" value="Main Auditorium" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Date</label><input id="uqr-f3" type="date" value="2026-12-01" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    }

    area.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 grid gap-6 md:grid-cols-[1fr_auto] items-center">
        <div class="space-y-4">
          ${fieldsHtml}
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Color 1</label><input id="uqr-fg" type="color" value="#0f172a" class="h-9 w-full rounded cursor-pointer bg-transparent"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Gradient 2</label><input id="uqr-fg2" type="color" value="#0f172a" class="h-9 w-full rounded cursor-pointer bg-transparent"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Background</label><input id="uqr-bg" type="color" value="#ffffff" class="h-9 w-full rounded cursor-pointer bg-transparent"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Dot Style</label><select id="uqr-style" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold"><option value="square">Square</option><option value="rounded">Rounded (Telegram)</option><option value="dots">Circle Dots</option><option value="circle-frame">Circle QR Frame</option></select></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">${p.includes('logo') ? 'Center Badge' : 'Error Level'}</label>${p.includes('logo') ? '<input id="uqr-logo" type="text" maxlength="3" value="HV" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-bold">' : '<select id="uqr-ecc" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold"><option value="M">Medium (15%)</option><option value="H">High (30%)</option><option value="L">Low (7%)</option></select>'}</div>
            <div class="flex items-end"><span class="text-[11px] text-[var(--muted)]">Pick a Telegram-style colorful template below</span></div>
          </div>
          <div class="space-y-1.5">
            <span class="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Colorful QR Templates (16)</span>
            <div class="grid grid-cols-4 sm:grid-cols-8 gap-1.5" id="uqr-tpl-grid">
              ${[
                ['Telegram', '#0088cc', '#38bdf8', '#ffffff', 'rounded'],
                ['Classic', '#0f172a', '#0f172a', '#ffffff', 'square'],
                ['Sunset', '#ea580c', '#db2777', '#ffffff', 'dots'],
                ['Honeycomb', '#d97706', '#f59e0b', '#120f08', 'rounded'],
                ['Neon Cyber', '#22d3ee', '#a855f7', '#020617', 'dots'],
                ['Emerald', '#059669', '#0d9488', '#ffffff', 'rounded'],
                ['Royal', '#4f46e5', '#9333ea', '#ffffff', 'dots'],
                ['Crimson', '#dc2626', '#f97316', '#ffffff', 'rounded'],
                ['Ocean', '#0284c7', '#1d4ed8', '#f0f9ff', 'dots'],
                ['Rose Gold', '#be123c', '#fb7185', '#fff1f2', 'rounded'],
                ['Mint Dark', '#34d399', '#22d3ee', '#064e3b', 'dots'],
                ['Forest', '#166534', '#65a30d', '#f7fee7', 'rounded'],
                ['Lavender', '#7c3aed', '#ec4899', '#faf5ff', 'dots'],
                ['Amber', '#b45309', '#f59e0b', '#fffbeb', 'rounded'],
                ['Slate', '#334155', '#0f172a', '#f8fafc', 'square'],
                ['Invert', '#ffffff', '#e2e8f0', '#09090b', 'rounded']
              ].map(([name, fg, fg2, bg, st]) => `<button type="button" class="uqr-tpl-btn rounded-lg border border-[var(--rule)] px-1.5 py-1 text-[10px] font-bold truncate cursor-pointer" data-fg="${fg}" data-fg2="${fg2}" data-bg="${bg}" data-style="${st}" style="background:linear-gradient(135deg,${fg},${fg2});color:#ffffff">${name}</button>`).join('')}
            </div>
          </div>
          <div class="text-xs font-mono text-[var(--muted)] break-all" id="uqr-payload-preview"></div>
        </div>
        <div class="flex flex-col items-center gap-3">
          <div class="p-3 rounded-2xl border border-[var(--rule)] bg-white shadow-md"><canvas id="uqr-canvas" width="220" height="220"></canvas></div>
          <button id="uqr-dl-btn" type="button" class="w-full px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow hover:opacity-90">Download PNG</button>
        </div>
      </div>`;

    area.querySelectorAll('label').forEach(label => {
      const control = label.nextElementSibling;
      if (control?.matches('input[id], select[id]')) label.htmlFor = control.id;
    });
    const canvas = area.querySelector('#uqr-canvas');
    const previewEl = area.querySelector('#uqr-payload-preview');
    const buildPayload = () => {
      const v = id => area.querySelector(id)?.value || '';
      if (p.includes('wifi-qr')) return `WIFI:T:${v('#uqr-f3')};S:${v('#uqr-f1')};P:${v('#uqr-f2')};;`;
      if (p.includes('vcard-qr')) return `BEGIN:VCARD\nVERSION:3.0\nFN:${v('#uqr-f1')}\nORG:${v('#uqr-f2')}\nTEL:${v('#uqr-f3')}\nEMAIL:${v('#uqr-f4')}\nEND:VCARD`;
      if (p.includes('email-qr')) return `mailto:${v('#uqr-f1')}?subject=${encodeURIComponent(v('#uqr-f2'))}`;
      if (p.includes('sms-qr')) return `SMSTO:${v('#uqr-f1')}:${v('#uqr-f2')}`;
      if (p.includes('phone-qr')) return `tel:${v('#uqr-f1')}`;
      if (p.includes('location-qr')) return `geo:${v('#uqr-f1')},${v('#uqr-f2')}`;
      if (p.includes('event-qr')) return `BEGIN:VEVENT\nSUMMARY:${v('#uqr-f1')}\nLOCATION:${v('#uqr-f2')}\nDTSTART:${v('#uqr-f3').replace(/-/g, '')}\nEND:VEVENT`;
      return v('#uqr-f1') || 'https://hivly.live';
    };
    const updateQr = () => {
      const payload = buildPayload();
      if (previewEl) previewEl.textContent = 'Payload: ' + payload.replace(/\n/g, ' · ');
      drawRealQR(canvas, payload, {
        size: 220,
        fg: area.querySelector('#uqr-fg')?.value || '#0f172a',
        fg2: area.querySelector('#uqr-fg2')?.value || area.querySelector('#uqr-fg')?.value || '#0f172a',
        bg: area.querySelector('#uqr-bg')?.value || '#ffffff',
        style: area.querySelector('#uqr-style')?.value || 'square',
        level: p.includes('logo') ? 'H' : (area.querySelector('#uqr-ecc')?.value || 'M'),
        logoText: area.querySelector('#uqr-logo')?.value || ''
      });
    };
    area.querySelectorAll('.uqr-tpl-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const fgInp = area.querySelector('#uqr-fg');
        const fg2Inp = area.querySelector('#uqr-fg2');
        const bgInp = area.querySelector('#uqr-bg');
        const stSel = area.querySelector('#uqr-style');
        if (fgInp) fgInp.value = btn.dataset.fg;
        if (fg2Inp) fg2Inp.value = btn.dataset.fg2 || btn.dataset.fg;
        if (bgInp) bgInp.value = btn.dataset.bg;
        if (stSel && btn.dataset.style) stSel.value = btn.dataset.style;
        updateQr();
      });
    });
    area.querySelectorAll('input, select').forEach(el => { el.addEventListener('input', updateQr); el.addEventListener('change', updateQr); });
    area.querySelector('#uqr-dl-btn').onclick = () => {
      canvas.toBlob(blob => {
        if (blob) downloadBlob(blob, 'hivly-qrcode.png');
        else previewEl.textContent = 'PNG export failed. Please try again.';
      }, 'image/png');
    };
    updateQr();
    };
    mountQrStudio();
    setTimeout(mountQrStudio, 300);
    setTimeout(mountQrStudio, 900);
  }


  registerSuite('setupQrSuite', setupQrSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
