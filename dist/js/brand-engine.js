(function () {
  'use strict';
  const root = document.getElementById('brand-studio');
  if (!root) return;
  const mode = root.getAttribute('data-mode') || 'name';
  const inp = document.getElementById('brand-in-main');
  const sel = document.getElementById('brand-in-style');
  const inp2 = document.getElementById('brand-in-sub');
  const out = document.getElementById('brand-out');
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function copyVal(txt, btn) {
    navigator.clipboard?.writeText(txt);
    if (btn) { const old = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = old; }, 1200); }
  }

  function render() {
    const q = (inp?.value || 'hive flow').trim();
    const style = sel?.value || 'modern';
    const sub = (inp2?.value || 'creators and fast teams').trim();
    const clean = q.toLowerCase().replace(/[^a-z0-9]/g, '') || 'hivly';
    const words = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const stem = (words[0] || 'nova').slice(0, 5);
    const stem2 = (words[1] || 'pulse').slice(0, 5);
    const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';

    if (mode === 'name') {
      const suffixes = style === 'latin' ? ['ia','ora','ium','is','ova','ara','ix','on'] : (style === 'compound' ? ['forge','craft','grid','stack','nest','base','loop','beam'] : ['ly','ify','io','hq','za','vy','ra','ko']);
      const cands = suffixes.map((sf, i) => {
        const nm = i % 2 === 0 ? cap(stem) + sf : cap(stem.slice(0, 3) + stem2.slice(0, 3)) + (i > 4 ? sf : '');
        const score = Math.min(99, Math.max(72, 98 - Math.abs(nm.length - 6) * 4));
        return { nm, dom: nm.toLowerCase() + '.com', len: nm.length, score };
      });
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${cands.map(c => `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-2">
          <div class="flex items-center justify-between"><span class="text-lg font-extrabold text-[var(--ink)]">${esc(c.nm)}</span><span class="rounded bg-[var(--accent)]/15 px-2 py-0.5 text-[11px] font-mono font-bold text-[var(--accent)]">${c.score}/100</span></div>
          <div class="text-xs font-mono text-[var(--muted)]">${esc(c.dom)} · ${c.len} chars</div>
          <button type="button" data-copy="${esc(c.nm)}" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] py-1.5 text-xs font-bold hover:border-[var(--accent)]">Copy Name</button>
        </div>`).join('')}</div>`;
    } else if (mode === 'domain') {
      const tlds = ['.com','.io','.ai','.co','.dev','.app','.live','.org'];
      const label = clean.slice(0, 32);
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${tlds.map(tld => {
        const full = label + tld;
        const brevity = label.length <= 7 ? 'Short & Memorable ✓' : (label.length <= 12 ? 'Good Length' : 'Long (>12 chars)');
        return `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-1.5">
          <div class="font-mono text-sm font-extrabold text-[var(--accent)]">${esc(full)}</div>
          <div class="text-xs text-[var(--muted)]">${brevity} · No hyphens</div>
          <button type="button" data-copy="${esc(full)}" class="mt-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1 text-xs font-bold">Copy Domain</button>
        </div>`;
      }).join('')}</div>`;
    } else if (mode === 'handle') {
      const handle = clean.slice(0, 20);
      const nets = [
        ['GitHub', 39, `https://github.com/${handle}`],
        ['X / Twitter', 15, `https://x.com/${handle.slice(0,15)}`],
        ['Instagram', 30, `https://instagram.com/${handle}`],
        ['YouTube', 30, `https://youtube.com/@${handle}`],
        ['LinkedIn', 50, `https://linkedin.com/company/${handle}`],
        ['TikTok', 24, `https://tiktok.com/@${handle}`],
        ['Reddit', 20, `https://reddit.com/u/${handle}`],
        ['Product Hunt', 30, `https://producthunt.com/@${handle}`]
      ];
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2">${nets.map(([nm, lim, url]) => {
        const ok = clean.length >= 2 && clean.length <= lim;
        return `<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-xs">
          <div><div class="font-bold text-sm text-[var(--ink)]">${nm} <span class="${ok ? 'text-emerald-400' : 'text-amber-400'} font-mono">(${clean.length}/${lim})</span></div><div class="font-mono text-[var(--muted)]">${esc(url)}</div></div>
          <button type="button" data-copy="@${esc(handle)}" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]">Copy</button>
        </div>`;
      }).join('')}</div>`;
    } else if (mode === 'tagline') {
      const brand = cap(words[0] || 'Hivly');
      const lines = [
        `${brand}: Built for ${sub}, zero friction.`,
        `The fastest way for ${sub} to ship ${q}.`,
        `Small, sharp ${q} — right in your browser.`,
        `Private ${q} designed for ${sub}.`,
        `Less busywork. More ${q} for ${sub}.`,
        `${brand} — Where ${sub} get work done.`
      ];
      out.innerHTML = `<div class="space-y-2.5">${lines.map(l => `<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm"><span class="font-semibold">${esc(l)} <small class="ml-2 font-mono text-xs text-[var(--muted)]">(${l.split(/\s+/).length}w)</small></span><button type="button" data-copy="${esc(l)}" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>`).join('')}</div>`;
    } else if (mode === 'palette') {
      let hash = 0; for (let i = 0; i < q.length; i++) hash = (hash * 31 + q.charCodeAt(i)) % 360;
      const hslHex = (h, s, l) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const k = n => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0'); return `#${f(0)}${f(8)}${f(4)}`.toUpperCase(); };
      const p = [
        ['Primary', hslHex(hash, 82, 54)],
        ['Secondary', hslHex(hash + 34, 72, 46)],
        ['Accent', hslHex(hash + 185, 78, 56)],
        ['Dark Surface', hslHex(hash, 24, 10)],
        ['Light Ink', hslHex(hash, 30, 95)]
      ];
      const cssVars = `:root {\n${p.map(([k, v]) => `  --brand-${k.toLowerCase().replace(/\s+/g, '-')}: ${v};`).join('\n')}\n}`;
      out.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">${p.map(([k, v]) => `<button type="button" data-copy="${v}" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-left"><span class="block h-16 rounded-lg mb-2" style="background:${v}"></span><span class="block text-xs font-bold">${k}</span><span class="font-mono text-xs text-[var(--muted)]">${v}</span></button>`).join('')}</div><pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs">${esc(cssVars)}</pre>`;
    } else if (mode === 'fonts') {
      const pairs = {
        modern: ['Space Grotesk', 'Inter', 'JetBrains Mono'],
        editorial: ['Fraunces', 'Source Serif 4', 'IBM Plex Mono'],
        geometric: ['Plus Jakarta Sans', 'DM Sans', 'Fira Code']
      };
      const [disp, body, mono] = pairs[style] || pairs.modern;
      out.innerHTML = `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-6 space-y-4">
        <div class="text-xs font-mono text-[var(--accent)]">Display: ${disp} · Body: ${body} · Mono: ${mono}</div>
        <h3 class="text-3xl font-extrabold tracking-tight">${esc(q || 'Design Systems That Scale')}</h3>
        <p class="text-sm text-[var(--muted)] leading-relaxed">Built for ${esc(sub)} with a 1.250 Major Third modular scale and crisp optical hierarchy.</p>
        <pre class="rounded-lg bg-black/30 p-3 font-mono text-xs">--font-display: '${disp}', sans-serif;\n--font-body: '${body}', sans-serif;\n--font-mono: '${mono}', monospace;</pre>
      </div>`;
    } else if (mode === 'logo') {
      const initials = words.slice(0, 2).map(w => w[0]?.toUpperCase() || 'H').join('') || 'HV';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 80" width="280" height="80"><rect x="0" y="0" width="280" height="80" rx="12" fill="#120f08"/><rect x="12" y="12" width="56" height="56" rx="14" fill="#fbbb1f"/><text x="40" y="48" font-family="sans-serif" font-size="22" font-weight="900" text-anchor="middle" fill="#120f08">${esc(initials)}</text><text x="86" y="49" font-family="sans-serif" font-size="26" font-weight="800" fill="#f9f5eb">${esc(cap(q).slice(0, 14))}</text></svg>`;
      out.innerHTML = `<div class="flex flex-col items-center gap-4 rounded-xl border border-[var(--rule)] p-6" style="background-color:#120f08;color:#f9f5eb">${svg}<button id="brand-dl-svg" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Vector .SVG</button></div>`;
      const dl = document.getElementById('brand-dl-svg');
      if (dl) dl.onclick = () => { const a = document.createElement('a'); const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.href = u; a.download = `${clean}-logo.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
    } else {
      const md = `# ${cap(q)} — Brand Style Guide\n\n## Audience & Positioning\nServing **${sub}** with a **${style}** voice.\n\n## Voice Principles\n- **Clear over clever**: State outcomes directly in plain language.\n- **Respectful & private**: Zero dark patterns or unnecessary jargon.\n- **Consistent**: Use title case for product surfaces and sentence case for UI actions.`;
      out.innerHTML = `<pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs whitespace-pre-wrap">${esc(md)}</pre><button type="button" data-copy="${esc(md)}" class="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Markdown Guide</button>`;
    }
    out.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyVal(b.getAttribute('data-copy'), b); });
  }

  [inp, sel, inp2].forEach(el => { if (el) { el.addEventListener('input', render); el.addEventListener('change', render); } });
  render();
})();
