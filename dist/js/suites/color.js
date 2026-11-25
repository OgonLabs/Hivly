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

  function setupColorSuite(ctx) {
    const isColor = ctx.category === 'color' || ctx.path.includes('/color/') || ctx.host.startsWith('color.');
    if (!isColor) return;

    const island = document.querySelector('astro-island') || document;
    if (!island) return;

    function hexToRgb(hex) {
      hex = hex.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      const num = parseInt(hex, 16);
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function rgbToHex(r, g, b) {
      return '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
    }

    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
      }
      return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function hslToRgb(h, s, l) {
      h /= 360; s /= 100; l /= 100;
      let r, g, b;
      if (s === 0) {
        r = g = b = l;
      } else {
        const hue2rgb = (p, q, t) => {
          if (t < 0) t += 1;
          if (t > 1) t -= 1;
          if (t < 1/6) return p + (q - p) * 6 * t;
          if (t < 1/2) return q;
          if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
          return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
      }
      return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }

    function getLuminance(r, g, b) {
      const a = [r, g, b].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    }

    // 1. Contrast Checker
    if (ctx.path.includes('contrast-checker')) {
      const area = island;
      if (area) {
        area.innerHTML = `
          <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] flex flex-col items-center justify-center p-6 space-y-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] space-y-2">
                <label class="text-xs font-bold text-[var(--muted)] uppercase tracking-wider">Foreground (Text)</label>
                <div class="flex items-center gap-2">
                  <input id="cc-fg-color" type="color" value="#0f172a" class="w-10 h-10 rounded-lg cursor-pointer border border-[var(--rule)]">
                  <input id="cc-fg-hex" type="text" value="#0f172a" class="w-full px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-mono text-sm font-bold uppercase">
                </div>
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] space-y-2">
                <label class="text-xs font-bold text-[var(--muted)] uppercase tracking-wider">Background</label>
                <div class="flex items-center gap-2">
                  <input id="cc-bg-color" type="color" value="#ffffff" class="w-10 h-10 rounded-lg cursor-pointer border border-[var(--rule)]">
                  <input id="cc-bg-hex" type="text" value="#ffffff" class="w-full px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-mono text-sm font-bold uppercase">
                </div>
              </div>
            </div>
            <div id="cc-preview-card" class="w-full max-w-lg p-6 rounded-2xl border border-[var(--rule)] text-center transition-colors" style="background-color: #ffffff; color: #0f172a;">
              <h3 class="text-2xl font-bold">Contrast Ratio: <span id="cc-ratio-val">16.1 : 1</span></h3>
              <p class="text-sm mt-2">The quick brown fox jumps over the lazy dog.</p>
              <p class="text-xs mt-1 opacity-80">Small 14px body text example</p>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-lg">
              <div id="cc-badge-normal-aa" class="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-center font-bold text-xs">AA Normal: PASS</div>
              <div id="cc-badge-normal-aaa" class="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-center font-bold text-xs">AAA Normal: PASS</div>
              <div id="cc-badge-large-aa" class="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-center font-bold text-xs">AA Large: PASS</div>
              <div id="cc-badge-large-aaa" class="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-center font-bold text-xs">AAA Large: PASS</div>
            </div>
          </div>
        `;

        const fgColor = area.querySelector('#cc-fg-color');
        const fgHex = area.querySelector('#cc-fg-hex');
        const bgColor = area.querySelector('#cc-bg-color');
        const bgHex = area.querySelector('#cc-bg-hex');
        const preview = area.querySelector('#cc-preview-card');
        const ratioVal = area.querySelector('#cc-ratio-val');
        const bNormalAA = area.querySelector('#cc-badge-normal-aa');
        const bNormalAAA = area.querySelector('#cc-badge-normal-aaa');
        const bLargeAA = area.querySelector('#cc-badge-large-aa');
        const bLargeAAA = area.querySelector('#cc-badge-large-aaa');

        function updateContrast() {
          let fg = fgHex.value.trim(); if (/^[0-9A-Fa-f]{6}$/.test(fg)) fg = '#' + fg;
          let bg = bgHex.value.trim(); if (/^[0-9A-Fa-f]{6}$/.test(bg)) bg = '#' + bg;
          if (!/^#[0-9A-Fa-f]{6}$/.test(fg) || !/^#[0-9A-Fa-f]{6}$/.test(bg)) return;

          preview.style.color = fg;
          preview.style.backgroundColor = bg;
          fgColor.value = fg;
          bgColor.value = bg;

          const rgb1 = hexToRgb(fg);
          const rgb2 = hexToRgb(bg);
          const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
          const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          ratioVal.textContent = ratio.toFixed(2) + ' : 1';

          function setBadge(el, pass) {
            el.className = pass
              ? 'p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 text-center font-bold text-xs'
              : 'p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 text-center font-bold text-xs';
            el.textContent = el.textContent.split(':')[0] + ': ' + (pass ? 'PASS' : 'FAIL');
          }

          setBadge(bNormalAA, ratio >= 4.5);
          setBadge(bNormalAAA, ratio >= 7.0);
          setBadge(bLargeAA, ratio >= 3.0);
          setBadge(bLargeAAA, ratio >= 4.5);
        }

        fgColor.oninput = (e) => { fgHex.value = e.target.value; updateContrast(); };
        bgColor.oninput = (e) => { bgHex.value = e.target.value; updateContrast(); };
        fgHex.oninput = updateContrast;
        bgHex.oninput = updateContrast;
      }
      return;
    }

    // 2. Palette Generator
    if (ctx.path.includes('palette-generator')) {
      const area = island;
      if (area) {
        area.innerHTML = `
          <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] flex flex-col items-center justify-center p-6 space-y-6">
            <div class="flex flex-wrap items-center justify-center gap-3 w-full max-w-lg">
              <label class="flex items-center gap-2 text-xs font-bold text-[var(--muted)]">
                <span>Seed Color</span>
                <input id="pal-seed-color" type="color" value="#fbbb1f" class="w-9 h-9 rounded-lg cursor-pointer border border-[var(--rule)]">
              </label>
              <input id="pal-seed-hex" type="text" value="#fbbb1f" class="w-28 px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-mono text-xs font-bold uppercase text-[var(--ink)]">
            </div>
            <div id="palette-grid" class="grid grid-cols-1 sm:grid-cols-5 gap-3 w-full max-w-2xl">
              <!-- 5 Palette Cards -->
            </div>
            <div class="flex items-center gap-3">
              <button id="pal-generate-btn" type="button" class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm shadow hover:opacity-90 active:scale-95">Generate Palette (Spacebar)</button>
              <button id="pal-export-btn" type="button" class="px-5 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-xs font-bold text-[var(--ink)]">Export CSS</button>
            </div>
          </div>
        `;

        let colors = ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'];
        let locked = [false, false, false, false, false];
        const grid = area.querySelector('#palette-grid');
        const genBtn = area.querySelector('#pal-generate-btn');
        const exportBtn = area.querySelector('#pal-export-btn');
        const seedColor = area.querySelector('#pal-seed-color');
        const seedHex = area.querySelector('#pal-seed-hex');

        function applySeed(hx) {
          let v = (hx || '').trim();
          if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (!/^#[0-9a-f]{6}$/i.test(v)) return;
          const rgb = hexToRgb(v);
          const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
          colors = colors.map((c, i) => {
            if (locked[i]) return c;
            if (i === 0) return v.toLowerCase();
            const cRgb = hslToRgb((hsl.h + i * 38) % 360, Math.max(35, Math.min(90, hsl.s)), Math.max(28, Math.min(78, 35 + i * 10)));
            return rgbToHex(cRgb.r, cRgb.g, cRgb.b);
          });
          renderPalette();
        }
        if (seedColor) seedColor.oninput = () => { if (seedHex) seedHex.value = seedColor.value; applySeed(seedColor.value); };
        if (seedHex) seedHex.oninput = () => {
          let v = seedHex.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) { if (seedColor) seedColor.value = v.toLowerCase(); applySeed(v); }
        };

        function renderPalette() {
          grid.innerHTML = colors.map((c, i) => `
            <div class="flex flex-col rounded-2xl overflow-hidden border border-[var(--rule)] bg-[var(--card)] shadow-sm">
              <div class="h-28 w-full cursor-pointer transition-transform hover:scale-105" style="background-color: ${c}" data-idx="${i}"></div>
              <div class="p-3 text-center space-y-2">
                <button type="button" data-copy="${c}" class="font-mono text-xs font-bold uppercase text-[var(--ink)] hover:text-[var(--accent)]">${c}</button>
                <div>
                  <button type="button" data-lock="${i}" class="text-xs px-2 py-0.5 rounded border ${locked[i] ? 'bg-amber-500/10 text-amber-600 border-amber-500/30 font-bold' : 'text-[var(--muted)] border-[var(--rule)]'}">
                    ${locked[i] ? '🔒 Locked' : '🔓 Lock'}
                  </button>
                </div>
              </div>
            </div>
          `).join('');

          grid.querySelectorAll('[data-copy]').forEach(b => {
            b.onclick = () => copyText(b.getAttribute('data-copy'), b);
          });
          grid.querySelectorAll('[data-lock]').forEach(b => {
            b.onclick = () => {
              const idx = parseInt(b.getAttribute('data-lock'), 10);
              locked[idx] = !locked[idx];
              renderPalette();
            };
          });
        }

        function generateNewPalette() {
          const baseH = Math.floor(Math.random() * 360);
          colors = colors.map((c, i) => {
            if (locked[i]) return c;
            const h = (baseH + i * 40) % 360;
            const s = 65 + Math.floor(Math.random() * 25);
            const l = 45 + Math.floor(Math.random() * 20);
            const rgb = hslToRgb(h, s, l);
            return rgbToHex(rgb.r, rgb.g, rgb.b);
          });
          renderPalette();
        }

        genBtn.onclick = generateNewPalette;
        exportBtn.onclick = () => {
          const css = `:root {\n` + colors.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n') + `\n}`;
          copyText(css, exportBtn);
        };

        window.addEventListener('keydown', (e) => {
          if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            generateNewPalette();
          }
        });

        renderPalette();
      }
      return;
    }

    // 3. Color Blender
    if (ctx.path.includes('color-blender') || ctx.path.includes('color-mixer')) {
      const area = island;
      if (area) {
        area.innerHTML = `
          <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] flex flex-col items-center justify-center p-6 space-y-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-md">
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex items-center gap-3">
                <input id="cb-c1" type="color" value="#3b82f6" class="w-10 h-10 rounded-lg cursor-pointer">
                <input id="cb-t1" type="text" value="#3b82f6" class="w-full font-mono font-bold text-sm bg-transparent">
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex items-center gap-3">
                <input id="cb-c2" type="color" value="#ec4899" class="w-10 h-10 rounded-lg cursor-pointer">
                <input id="cb-t2" type="text" value="#ec4899" class="w-full font-mono font-bold text-sm bg-transparent">
              </div>
            </div>
            <div class="w-full max-w-md flex items-center gap-4">
              <span class="text-xs font-bold text-[var(--muted)]">Steps: <strong id="cb-steps-val" class="text-[var(--ink)]">7</strong></span>
              <input id="cb-steps" type="range" min="3" max="15" value="7" class="w-full accent-[var(--accent)]">
            </div>
            <div id="cb-palette" class="flex items-center gap-1 w-full max-w-xl h-20 rounded-xl overflow-hidden shadow-sm"></div>
            <div id="cb-swatches" class="flex flex-wrap gap-2 justify-center max-w-xl"></div>
          </div>
        `;

        const c1Inp = area.querySelector('#cb-c1');
        const t1Inp = area.querySelector('#cb-t1');
        const c2Inp = area.querySelector('#cb-c2');
        const t2Inp = area.querySelector('#cb-t2');
        const stepsInp = area.querySelector('#cb-steps');
        const stepsVal = area.querySelector('#cb-steps-val');
        const palContainer = area.querySelector('#cb-palette');
        const swatchesContainer = area.querySelector('#cb-swatches');

        function blendColors() {
          const hex1 = c1Inp.value;
          const hex2 = c2Inp.value;
          t1Inp.value = hex1;
          t2Inp.value = hex2;
          const n = parseInt(stepsInp.value, 10);
          stepsVal.textContent = n;

          const rgb1 = hexToRgb(hex1);
          const rgb2 = hexToRgb(hex2);
          let steps = [];

          for (let i = 0; i < n; i++) {
            const ratio = i / (n - 1);
            const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * ratio);
            const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * ratio);
            const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * ratio);
            steps.push(rgbToHex(r, g, b));
          }

          palContainer.innerHTML = steps.map(c => `
            <div class="h-full flex-1 transition-transform hover:scale-105 cursor-pointer" style="background-color: ${c}" title="${c}" data-copy="${c}"></div>
          `).join('');

          swatchesContainer.innerHTML = steps.map(c => `
            <button type="button" data-copy="${c}" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-mono text-xs font-bold text-[var(--ink)] hover:text-[var(--accent)] flex items-center gap-1.5">
              <span class="w-3 h-3 rounded-full" style="background-color: ${c}"></span>
              ${c}
            </button>
          `).join('');

          area.querySelectorAll('[data-copy]').forEach(el => {
            el.onclick = () => copyText(el.getAttribute('data-copy'), el);
          });
        }

        c1Inp.oninput = () => { t1Inp.value = c1Inp.value; blendColors(); };
        c2Inp.oninput = () => { t2Inp.value = c2Inp.value; blendColors(); };
        t1Inp.oninput = () => {
          let v = t1Inp.value.trim();
          if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) { c1Inp.value = v.toLowerCase(); blendColors(); }
        };
        t2Inp.oninput = () => {
          let v = t2Inp.value.trim();
          if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) { c2Inp.value = v.toLowerCase(); blendColors(); }
        };
        stepsInp.oninput = blendColors;
        blendColors();
      }
      return;
    }

    // 4. Gradient Generator
    if (ctx.path.includes('gradient-generator')) {
      const area = island;
      if (area) {
        area.innerHTML = `
          <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] flex flex-col items-center justify-center p-6 space-y-6">
            <div id="grad-preview" class="w-full max-w-lg h-44 rounded-2xl shadow-lg border border-[var(--rule)] transition-all"></div>
            <div class="grid grid-cols-2 gap-4 w-full max-w-lg">
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex items-center gap-2">
                <input id="grad-c1" type="color" value="#6366f1" class="w-8 h-8 rounded cursor-pointer shrink-0">
                <input id="grad-t1" type="text" value="#6366f1" class="w-full font-mono text-xs font-bold bg-transparent text-[var(--ink)]">
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex items-center gap-2">
                <input id="grad-c2" type="color" value="#a855f7" class="w-8 h-8 rounded cursor-pointer shrink-0">
                <input id="grad-t2" type="text" value="#a855f7" class="w-full font-mono text-xs font-bold bg-transparent text-[var(--ink)]">
              </div>
            </div>
            <div class="w-full max-w-lg flex items-center gap-4">
              <span class="text-xs font-bold text-[var(--muted)]">Angle: <strong id="grad-angle-val" class="text-[var(--ink)]">90°</strong></span>
              <input id="grad-angle" type="range" min="0" max="360" value="90" class="w-full accent-[var(--accent)]">
            </div>
            <div class="flex items-center gap-2 w-full max-w-lg">
              <input id="grad-css" type="text" readonly class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--card)] font-mono text-xs text-[var(--ink)]">
              <button id="grad-copy-btn" type="button" class="shrink-0 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Copy CSS</button>
            </div>
          </div>
        `;

        const preview = area.querySelector('#grad-preview');
        const c1 = area.querySelector('#grad-c1');
        const t1 = area.querySelector('#grad-t1');
        const c2 = area.querySelector('#grad-c2');
        const t2 = area.querySelector('#grad-t2');
        const angle = area.querySelector('#grad-angle');
        const angleVal = area.querySelector('#grad-angle-val');
        const cssInp = area.querySelector('#grad-css');
        const copyBtn = area.querySelector('#grad-copy-btn');

        function updateGrad() {
          const a = angle.value;
          angleVal.textContent = a + '°';
          const css = `linear-gradient(${a}deg, ${c1.value}, ${c2.value})`;
          preview.style.background = css;
          cssInp.value = `background: ${css};`;
        }

        c1.oninput = () => { t1.value = c1.value; updateGrad(); };
        c2.oninput = () => { t2.value = c2.value; updateGrad(); };
        t1.oninput = () => {
          let v = t1.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) { c1.value = v.toLowerCase(); updateGrad(); }
        };
        t2.oninput = () => {
          let v = t2.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v;
          if (/^#[0-9a-f]{6}$/i.test(v)) { c2.value = v.toLowerCase(); updateGrad(); }
        };
        angle.oninput = updateGrad;
        copyBtn.onclick = () => copyText(cssInp.value, copyBtn);
        updateGrad();
      }
      return;
    }

    // 5. General Color Picker & Format Converter
    const colorInput = document.querySelector('input[type="color"]');
    const hexInput = document.querySelector('input:not([type="color"]):not([type="file"]):not([type="checkbox"])');
    const formatBtns = document.querySelectorAll('button[type="button"]');
    const previewBox = document.querySelector('.aspect-square.rounded-xl, .h-24.w-24.rounded-xl, .h-40');

    function syncColor(hex) {
      if (!hex.startsWith('#')) hex = '#' + hex;
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;

      if (colorInput && colorInput.value !== hex) colorInput.value = hex;
      if (hexInput && hexInput.value !== hex) hexInput.value = hex;
      if (previewBox) previewBox.style.backgroundColor = hex;

      const rgb = hexToRgb(hex);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

      formatBtns.forEach(btn => {
        const t = (btn.textContent || '').trim();
        if (t.startsWith('#')) btn.textContent = hex;
        else if (t.startsWith('rgb(')) btn.textContent = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        else if (t.startsWith('hsl(')) btn.textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
        else if (/^\d+,\s*\d+,\s*\d+$/.test(t)) btn.textContent = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
      });
    }

    if (colorInput) colorInput.addEventListener('input', e => syncColor(e.target.value));
    if (hexInput) hexInput.addEventListener('input', e => syncColor(e.target.value));
    formatBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const val = (btn.textContent || '').trim();
        if (val) copyText(val, btn);
      });
    });
  }

  function setupPhase4BColor(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'color' || path.includes('/color/')) {
      const hexToRgbArr = (hex) => {
        const m = String(hex || '').trim().replace(/^#/, '');
        const full = m.length === 3 ? m.split('').map(c => c + c).join('') : m.padEnd(6, '0').slice(0, 6);
        const n = parseInt(full, 16);
        return isNaN(n) ? [251, 187, 31] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      const rgbToHexStr = (r, g, b) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
      const rgbToHsl = (r, g, b) => {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
        let h = 0, s = 0;
        if (max !== min) {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) { case r: h = (g - b) / d + (g < b ? 6 : 0); break; case g: h = (b - r) / d + 2; break; case b: h = (r - g) / d + 4; break; }
          h /= 6;
        }
        return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
      };
      const hslToHex = (h, s, l) => {
        h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return rgbToHexStr(f(0) * 255, f(8) * 255, f(4) * 255);
      };
      const rgbToCmyk = (r, g, b) => {
        const k = 1 - Math.max(r / 255, g / 255, b / 255);
        if (k >= 0.999) return [0, 0, 0, 100];
        return [r, g, b].map(v => Math.round(((1 - v / 255 - k) / (1 - k)) * 100)).concat([Math.round(k * 100)]);
      };

      if (path.includes('cmyk-converter') || path.includes('hex-to-rgb') || path.includes('rgb-to-hex') || path.includes('color-picker') || path.includes('color-names') || path.includes('color-harmony') || path.includes('shades-and-tints') || path.includes('color-blindness-simulator') || path.includes('random-color-generator')) {
        const inps = Array.from(island.querySelectorAll('input, select'));
        const updateColorTool = (fromEl) => {
          let r = 251, g = 187, b = 31;
          if (path.includes('cmyk-converter')) {
            if (fromEl && fromEl.type === 'text' && fromEl.value.trim().startsWith('#')) {
              [r, g, b] = hexToRgbArr(fromEl.value);
            } else {
              const c = parseFloat(inps[0]?.value) || 0, m = parseFloat(inps[1]?.value) || 0, y = parseFloat(inps[2]?.value) || 0, k = parseFloat(inps[3]?.value) || 0;
              r = Math.round(255 * (1 - c / 100) * (1 - k / 100));
              g = Math.round(255 * (1 - m / 100) * (1 - k / 100));
              b = Math.round(255 * (1 - y / 100) * (1 - k / 100));
            }
          } else if (path.includes('rgb-to-hex')) {
            r = parseFloat(inps[0]?.value) || 0; g = parseFloat(inps[1]?.value) || 0; b = parseFloat(inps[2]?.value) || 0;
          } else {
            const hexInp = inps.find(i => i.type === 'text' || i.type === 'color') || inps[0];
            if (fromEl && (fromEl.type === 'color' || fromEl.type === 'text')) [r, g, b] = hexToRgbArr(fromEl.value);
            else if (hexInp) [r, g, b] = hexToRgbArr(hexInp.value);
          }
          const hex = rgbToHexStr(r, g, b);
          const [h, s, l] = rgbToHsl(r, g, b);
          const [c, m, y, k] = rgbToCmyk(r, g, b);
          const hsvV = Math.round((Math.max(r, g, b) / 255) * 100);
          const hsvS = Math.max(r, g, b) === 0 ? 0 : Math.round(((Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b)) * 100);

          let swatches = `<div class="h-12 rounded-xl border border-[var(--rule)]" style="background:${hex}"></div>`;
          if (path.includes('color-harmony')) {
            const harmonies = [['Base', hex], ['Complementary', hslToHex(h + 180, s, l)], ['Analogous -30°', hslToHex(h - 30, s, l)], ['Analogous +30°', hslToHex(h + 30, s, l)], ['Triadic +120°', hslToHex(h + 120, s, l)], ['Triadic +240°', hslToHex(h + 240, s, l)]];
            swatches = `<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">${harmonies.map(([nm, hx]) => `<button type="button" data-copyhex="${hx}" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2 text-center"><span class="block h-10 rounded-lg mb-1" style="background:${hx}"></span><span class="block text-[10px] text-[var(--muted)]">${nm}</span><span class="font-mono text-xs font-bold">${hx}</span></button>`).join('')}</div>`;
          } else if (path.includes('shades-and-tints')) {
            const steps = Math.max(3, Math.min(16, parseInt(island.querySelector('input[type="range"], input[type="number"]')?.value, 10) || 8));
            const list = Array.from({ length: steps }, (_, i) => hslToHex(h, s, Math.round(10 + (82 * i) / (steps - 1))));
            swatches = `<div class="grid grid-cols-4 sm:grid-cols-8 gap-2">${list.map(hx => `<button type="button" data-copyhex="${hx}" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-1.5 text-center"><span class="block h-9 rounded mb-1" style="background:${hx}"></span><span class="font-mono text-[11px] font-bold">${hx}</span></button>`).join('')}</div>`;
          } else if (path.includes('color-blindness-simulator')) {
            const bgHex = inps[2]?.value || inps[3]?.value || '#FFFFFF';
            const simProtan = rgbToHexStr(0.567 * r + 0.433 * g, 0.558 * r + 0.442 * g, 0.242 * g + 0.758 * b);
            const simDeutan = rgbToHexStr(0.625 * r + 0.375 * g, 0.7 * r + 0.3 * g, 0.3 * g + 0.7 * b);
            const simTritan = rgbToHexStr(0.95 * r + 0.05 * g, 0.433 * g + 0.567 * b, 0.475 * g + 0.525 * b);
            const simMono = rgbToHexStr(0.299 * r + 0.587 * g + 0.114 * b, 0.299 * r + 0.587 * g + 0.114 * b, 0.299 * r + 0.587 * g + 0.114 * b);
            swatches = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">${[['Protanopia', simProtan], ['Deuteranopia', simDeutan], ['Tritanopia', simTritan], ['Achromatopsia', simMono]].map(([nm, hx]) => `<div class="rounded-xl border border-[var(--rule)] p-3 text-center" style="background:${bgHex};color:${hx}"><strong>${nm}</strong><div class="font-mono mt-1">${hx}</div></div>`).join('')}</div>`;
          }

          renderIslandResults('Color Space Values', `${hex} · rgb(${r}, ${g}, ${b})`, [
            ['HEX', hex], ['RGB', `rgb(${r}, ${g}, ${b})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
            ['HSV', `hsv(${h}, ${hsvS}%, ${hsvV}%)`], ['CMYK', `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`], ['R, G, B', `${r}, ${g}, ${b}`]
          ], swatches);
          island.querySelectorAll('[data-copyhex]').forEach(btn => { btn.onclick = () => copyText(btn.dataset.copyhex, btn); });
        };
        inps.forEach(el => { el.addEventListener('input', () => updateColorTool(el)); el.addEventListener('change', () => updateColorTool(el)); });
        island.querySelectorAll('button').forEach(btn => {
          if (/random|generate|shuffle/i.test(btn.textContent || '')) {
            btn.onclick = () => {
              const rnd = hslToHex(Math.floor(Math.random() * 360), 78, 55);
              if (inps[0] && (inps[0].type === 'text' || inps[0].type === 'color')) inps[0].value = rnd;
              updateColorTool(inps[0]);
            };
          }
        });
        updateColorTool(inps[0]);
        return;
      }

      if (path.includes('image-color-extractor')) {
        const fileInp = island.querySelector('input[type="file"]');
        if (fileInp) {
          fileInp.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const img = new Image();
            img.onload = () => {
              const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
              const c = cv.getContext('2d'); c.drawImage(img, 0, 0, 64, 64);
              const d = c.getImageData(0, 0, 64, 64).data;
              const buckets = {};
              for (let i = 0; i < d.length; i += 16) {
                const qHex = rgbToHexStr(Math.round(d[i] / 32) * 32, Math.round(d[i + 1] / 32) * 32, Math.round(d[i + 2] / 32) * 32);
                buckets[qHex] = (buckets[qHex] || 0) + 1;
              }
              const top = Object.entries(buckets).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([hx]) => hx);
              renderIslandResults('Dominant Palette', top[0] || '#FBBB1F', top.slice(0, 4).map((hx, i) => [`Swatch ${i + 1}`, hx]),
                `<div class="grid grid-cols-4 sm:grid-cols-8 gap-2">${top.map(hx => `<button type="button" data-copyhex="${hx}" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-center"><span class="block h-10 rounded mb-1" style="background:${hx}"></span><span class="font-mono text-xs font-bold">${hx}</span></button>`).join('')}</div>`);
              island.querySelectorAll('[data-copyhex]').forEach(btn => { btn.onclick = () => copyText(btn.dataset.copyhex, btn); });
            };
            img.src = URL.createObjectURL(f);
          });
        }
        return;
      }
    }

  }

  registerSuite('setupColorSuite', setupColorSuite);
  registerSuite('setupPhase4BColor', setupPhase4BColor);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
