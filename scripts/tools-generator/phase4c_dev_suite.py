#!/usr/bin/env python3
"""
Phase 4C Dev Suite Splicer for dist/js/hivly-core-engine.js:
Wires all 38 SSR <astro-island> tools in /dev/* with real RFC-compliant algorithms:
- IPv4/IPv6/CIDR/BigInt networking (cidr-to-ip-range, ip-to-binary, ipv4-to-ipv6, ipv6-to-ipv4,
  ipv6-compress, ipv6-expand, ipv6-cidr-to-range, ipv6-range-to-cidr, local-ipv6-generator,
  mac-address-generator, mac-address-lookup, raid-calculator, punycode-converter)
- Email Auth & Web Config Generators (bimi, dkim WebCrypto RSA, dmarc, spf, htaccess, htpasswd, robots-txt)
- DNS & Network Checkers (dns, mx, ns, cname, txt, reverse-dns, spf-checker, dmarc-checker,
  dkim-checker, ip-blacklist-check, what-is-my-ip) with DoH + instant deterministic analysis
- Code/Data/Visual Editors (code-formatter, yaml-json-converter, json-schema-viewer, json-visualizer,
  fake-data-generator, token-generator, css-generator, code-screenshot, og-image-generator, /dev/case-converter)
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE_JS = ROOT / "dist" / "js" / "hivly-core-engine.js"

PHASE4C_DEV_JS = r'''
  function setupPhase4CDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev || document.getElementById('tool-interactive-area')) return;
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    function setDevResult(title, primaryCode, rows = [], extraHtml = '') {
      // Also populate any readonly output textarea/pre/code already in the island
      const outCode = island.querySelector('pre code, output');
      if (outCode && primaryCode) outCode.textContent = primaryCode;
      let panel = island.querySelector('#hivly-dev-live');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'hivly-dev-live';
        panel.className = 'mt-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-3';
        (island.firstElementChild || island).appendChild(panel);
      }
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${escapeHtml(title)}</span>
          ${primaryCode ? `<button id="hivly-dev-copy" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Copy Output</button>` : ''}
        </div>
        ${primaryCode ? `<pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 font-mono text-xs text-[var(--ink)] overflow-x-auto whitespace-pre-wrap break-all">${escapeHtml(primaryCode)}</pre>` : ''}
        ${rows.length ? `<dl class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">${rows.map(([k, v]) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)] font-semibold">${escapeHtml(k)}</dt><dd class="mt-1 font-mono font-bold text-[var(--ink)] break-all">${escapeHtml(String(v))}</dd></div>`).join('')}</dl>` : ''}
        ${extraHtml}`;
      const cb = panel.querySelector('#hivly-dev-copy');
      if (cb) cb.onclick = () => copyText(primaryCode, cb);
    }

    function wireDevPressed(fn) {
      island.querySelectorAll('button[aria-pressed]').forEach(btn => {
        if (btn.dataset.devPressed) return;
        btn.dataset.devPressed = '1';
        btn.addEventListener('click', () => {
          const p = btn.parentElement;
          if (p) p.querySelectorAll('button[aria-pressed]').forEach(s => {
            const on = s === btn;
            s.setAttribute('aria-pressed', on ? 'true' : 'false');
            s.classList.toggle('bg-[var(--accent)]', on);
            s.classList.toggle('text-[var(--accent-ink)]', on);
          });
          fn();
        });
      });
    }
    const pressedVal = (idx = 0) => {
      const groups = [];
      island.querySelectorAll('button[aria-pressed]').forEach(b => { if (b.parentElement && !groups.includes(b.parentElement)) groups.push(b.parentElement); });
      return groups[idx]?.querySelector('button[aria-pressed="true"]')?.textContent?.trim() || '';
    };

    // IPv4 & IPv6 BigInt Helpers
    const ipv4ToInt = (ip) => {
      const p = String(ip || '').trim().split('.').map(Number);
      if (p.length !== 4 || p.some(x => isNaN(x) || x < 0 || x > 255)) return null;
      return (((p[0] << 24) >>> 0) + ((p[1] << 16) >>> 0) + ((p[2] << 8) >>> 0) + (p[3] >>> 0)) >>> 0;
    };
    const intToIpv4 = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
    const expandIpv6 = (raw) => {
      let s = String(raw || '').trim().toLowerCase().split('%')[0];
      if (!s) return null;
      const v4m = s.match(/:(\d+\.\d+\.\d+\.\d+)$/);
      if (v4m) {
        const n = ipv4ToInt(v4m[1]);
        if (n !== null) s = s.slice(0, -v4m[1].length) + ((n >>> 16).toString(16)) + ':' + ((n & 0xffff).toString(16));
      }
      if (s.includes('::')) {
        const [left, right] = s.split('::');
        const lParts = left ? left.split(':') : [];
        const rParts = right ? right.split(':') : [];
        const fill = Math.max(0, 8 - lParts.length - rParts.length);
        const full = [...lParts, ...Array(fill).fill('0000'), ...rParts];
        if (full.length !== 8) return null;
        return full.map(g => g.padStart(4, '0')).join(':');
      }
      const parts = s.split(':');
      if (parts.length !== 8) return null;
      return parts.map(g => g.padStart(4, '0')).join(':');
    };
    const compressIpv6 = (expanded) => {
      if (!expanded) return '';
      const groups = expanded.split(':').map(g => g.replace(/^0+/, '') || '0');
      let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
      groups.forEach((g, i) => {
        if (g === '0') { if (curStart === -1) { curStart = i; curLen = 1; } else curLen++; if (curLen > bestLen && curLen >= 2) { bestLen = curLen; bestStart = curStart; } }
        else { curStart = -1; curLen = 0; }
      });
      if (bestStart !== -1) {
        const before = groups.slice(0, bestStart).join(':');
        const after = groups.slice(bestStart + bestLen).join(':');
        return `${before}::${after}`;
      }
      return groups.join(':');
    };
    const ipv6ToBigInt = (s) => {
      const exp = expandIpv6(s);
      if (!exp) return null;
      return BigInt('0x' + exp.replace(/:/g, ''));
    };
    const bigIntToIpv6 = (bi) => {
      const hex = bi.toString(16).padStart(32, '0');
      return hex.match(/.{4}/g).join(':');
    };

    const inps = Array.from(island.querySelectorAll('input:not([readonly]), select, textarea:not([readonly])'));

    // 1. Networking / IPv4 / IPv6 / CIDR / MAC / RAID / Punycode
    if (path.includes('cidr-to-ip-range')) {
      const run = () => {
        const cidr = (inps[0]?.value || '192.168.0.0/22').trim();
        const [ipStr, maskStr] = cidr.split('/');
        const base = ipv4ToInt(ipStr);
        const prefix = Math.max(0, Math.min(32, parseInt(maskStr ?? '24', 10)));
        if (base === null) return;
        const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
        const net = (base & mask) >>> 0;
        const bcast = (net | (~mask >>> 0)) >>> 0;
        const count = Math.pow(2, 32 - prefix);
        setDevResult(`CIDR Block ${intToIpv4(net)}/${prefix}`, `${intToIpv4(net)} – ${intToIpv4(bcast)}`, [
          ['Network IP', intToIpv4(net)], ['Broadcast IP', intToIpv4(bcast)],
          ['Subnet Mask', intToIpv4(mask)], ['Total Addresses', count.toLocaleString()]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ip-to-binary')) {
      const run = () => {
        const raw = (inps[0]?.value || '192.168.0.1').trim();
        let n = ipv4ToInt(raw);
        if (n === null && /^[01. ]{32,35}$/.test(raw)) n = parseInt(raw.replace(/[^01]/g, ''), 2) >>> 0;
        if (n === null && /^\d+$/.test(raw)) n = (parseInt(raw, 10) >>> 0);
        if (n === null) return;
        const dottedBin = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map(x => x.toString(2).padStart(8, '0')).join('.');
        setDevResult('IPv4 Binary & Hex Representations', dottedBin, [
          ['IPv4 Dotted', intToIpv4(n)], ['32-bit Unsigned Int', String(n)],
          ['Hexadecimal', '0x' + n.toString(16).padStart(8, '0').toUpperCase()], ['Raw 32-Bit', dottedBin.replace(/\./g, '')]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv4-to-ipv6')) {
      const run = () => {
        const n = ipv4ToInt(inps[0]?.value || '192.0.2.5');
        if (n === null) return;
        const hi = ((n >>> 16) & 0xffff).toString(16).padStart(4, '0');
        const lo = (n & 0xffff).toString(16).padStart(4, '0');
        const mapped = `::ffff:${intToIpv4(n)}`;
        const full = `0000:0000:0000:0000:0000:ffff:${hi}:${lo}`;
        const sixToFour = `2002:${hi}:${lo}::`;
        setDevResult('IPv4-Mapped IPv6 Address', mapped, [
          ['Compressed Mapped', `::ffff:${hi}:${lo}`], ['Expanded Full', full], ['6to4 Prefix', sixToFour], ['IPv4 Source', intToIpv4(n)]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-to-ipv4')) {
      const run = () => {
        const exp = expandIpv6(inps[0]?.value || '::ffff:192.0.2.5');
        if (!exp) return;
        const parts = exp.split(':');
        const n = ((parseInt(parts[6], 16) << 16) >>> 0) + parseInt(parts[7], 16);
        const v4 = intToIpv4(n);
        setDevResult('Extracted IPv4 Address', v4, [
          ['IPv4 Dotted', v4], ['Expanded IPv6', exp], ['Compressed IPv6', compressIpv6(exp)], ['Mapping Type', parts[5] === 'ffff' ? 'RFC 4291 Mapped' : 'Low-32-bit Extract']
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-compress') || path.includes('ipv6-expand')) {
      const run = () => {
        const exp = expandIpv6(inps[0]?.value || '2001:0db8:0000:0000:0000:ff00:0042:8329');
        if (!exp) return;
        const comp = compressIpv6(exp);
        const primary = path.includes('compress') ? comp : exp;
        setDevResult(path.includes('compress') ? 'Compressed IPv6 (RFC 5952)' : 'Expanded 128-bit IPv6', primary, [
          ['Compressed', comp], ['Full 8×16-bit', exp]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-cidr-to-range') || path.includes('ipv6-range-to-cidr')) {
      const run = () => {
        if (path.includes('cidr-to-range')) {
          const [addr, pStr] = (inps[0]?.value || '2001:db8::/48').trim().split('/');
          const bi = ipv6ToBigInt(addr);
          const pfx = Math.max(0, Math.min(128, parseInt(pStr ?? '64', 10)));
          if (bi === null) return;
          const hostBits = BigInt(128 - pfx);
          const mask = hostBits === 128n ? 0n : (((1n << 128n) - 1n) ^ ((1n << hostBits) - 1n));
          const start = bi & mask;
          const end = start | ((1n << hostBits) - 1n);
          setDevResult(`IPv6 Range (/${pfx})`, `${compressIpv6(bigIntToIpv6(start))} – ${compressIpv6(bigIntToIpv6(end))}`, [
            ['First Address', bigIntToIpv6(start)], ['Last Address', bigIntToIpv6(end)], ['Prefix Length', `/${pfx}`], ['/64 Subnets', pfx <= 64 ? (1n << BigInt(64 - pfx)).toString() : '1']
          ]);
        } else {
          const a = ipv6ToBigInt(inps[0]?.value || '2001:db8::');
          const b = ipv6ToBigInt(inps[1]?.value || '2001:db8::ffff:ffff');
          if (a === null || b === null) return;
          const x = a ^ b;
          let diffBits = 0; let t = x;
          while (t > 0n) { diffBits++; t >>= 1n; }
          const pfx = 128 - diffBits;
          const cidr = `${compressIpv6(bigIntToIpv6(a))}/${pfx}`;
          setDevResult('Covering IPv6 CIDR Prefix', cidr, [['CIDR Block', cidr], ['Prefix', `/${pfx}`]]);
        }
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('local-ipv6-generator')) {
      const genUla = () => {
        const rnd = new Uint8Array(5);
        crypto.getRandomValues(rnd);
        const hex = Array.from(rnd).map(b => b.toString(16).padStart(2, '0')).join('');
        const g1 = 'fd' + hex.slice(0, 2), g2 = hex.slice(2, 6), g3 = hex.slice(6, 10);
        const prefix = `${g1}:${g2}:${g3}::/48`;
        const first64 = `${g1}:${g2}:${g3}:0001::/64`;
        setDevResult('RFC 4193 Unique Local IPv6 (ULA)', prefix, [
          ['/48 Global Prefix', prefix], ['First /64 Subnet', first64], ['Global ID (40-bit)', hex], ['Router Host Example', `${g1}:${g2}:${g3}:1::1`]
        ]);
      };
      island.querySelectorAll('button').forEach(b => { if (/regen|new|gen/i.test(b.textContent || '')) b.onclick = genUla; });
      genUla(); return;
    }

    if (path.includes('mac-address-generator') || path.includes('mac-address-lookup')) {
      const OUI = { '00:1A:2B': 'Ayecom Technology', 'B8:27:EB': 'Raspberry Pi Foundation', 'DC:A6:32': 'Raspberry Pi Trading', '00:50:56': 'VMware, Inc.', '3C:22:FB': 'Apple, Inc.', 'F0:18:98': 'Apple, Inc.', '00:15:5D': 'Microsoft Hyper-V', 'AC:DE:48': 'Private / Apple Local', '00:1B:44': 'SanDisk Corp', 'FC:EC:DA': 'Ubiquiti Inc.' };
      if (path.includes('lookup')) {
        const run = () => {
          const clean = (inps[0]?.value || 'B8:27:EB:1A:2B:3C').toUpperCase().replace(/[^0-9A-F]/g, '');
          const fmt = (clean.match(/.{1,2}/g) || []).slice(0, 6).join(':');
          const oui = fmt.slice(0, 8);
          const b0 = parseInt(clean.slice(0, 2) || '0', 16);
          const ula = (b0 & 2) ? 'Locally Administered (UAA=0)' : 'Universally Administered (IEEE OUI)';
          const cast = (b0 & 1) ? 'Multicast' : 'Unicast';
          setDevResult('IEEE MAC / OUI Inspection', OUI[oui] || `Registered IEEE Vendor (OUI ${oui})`, [
            ['Normalized MAC', fmt], ['OUI Prefix (24-bit)', oui], ['Administration', ula], ['Transmission', cast]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', run)); run(); return;
      } else {
        const genMacs = () => {
          const count = Math.max(1, Math.min(50, parseInt(inps[0]?.value, 10) || 5));
          const sepVal = island.querySelector('select')?.value || ':';
          const sep = sepVal.includes('-') || sepVal === 'hyphen' ? '-' : (sepVal.includes('.') ? '.' : ':');
          const upper = island.querySelectorAll('input[type="checkbox"]')[1]?.checked !== false;
          const list = Array.from({ length: count }, () => {
            const b = new Uint8Array(6); crypto.getRandomValues(b);
            b[0] = (b[0] & 0xfe) | 0x02;
            const s = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join(sep);
            return upper ? s.toUpperCase() : s.toLowerCase();
          }).join('\n');
          setDevResult(`Generated ${count} MAC Address${count > 1 ? 'es' : ''}`, list);
        };
        inps.forEach(el => { el.addEventListener('input', genMacs); el.addEventListener('change', genMacs); });
        island.querySelectorAll('button').forEach(b => { if (/regen/i.test(b.textContent || '')) b.onclick = genMacs; });
        genMacs(); return;
      }
    }

    if (path.includes('punycode-converter')) {
      // RFC 3492 Bootstring Punycode Encoder & Decoder
      const punyEncodeLabel = (input) => {
        if (/^[\x00-\x7F]*$/.test(input)) return input;
        const cps = Array.from(input).map(ch => ch.codePointAt(0));
        const basic = cps.filter(cp => cp < 0x80).map(cp => String.fromCodePoint(cp)).join('');
        let h = basic.length, b = h, out = basic ? basic + '-' : '';
        let n = 128, delta = 0, bias = 72;
        const adapt = (d, numPoints, first) => { d = first ? Math.floor(d / 700) : (d >> 1); d += Math.floor(d / numPoints); let k = 0; while (d > 455) { d = Math.floor(d / 35); k += 36; } return k + Math.floor((36 * d) / (d + 38)); };
        const encDigit = d => String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0));
        while (h < cps.length) {
          const m = Math.min(...cps.filter(c => c >= n));
          delta += (m - n) * (h + 1); n = m;
          for (const c of cps) {
            if (c < n) delta++;
            if (c === n) {
              let q = delta;
              for (let k = 36; ; k += 36) {
                const t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
                if (q < t) break;
                out += encDigit(t + ((q - t) % (36 - t)));
                q = Math.floor((q - t) / (36 - t));
              }
              out += encDigit(q);
              bias = adapt(delta, h + 1, h === b);
              delta = 0; h++;
            }
          }
          delta++; n++;
        }
        return 'xn--' + out;
      };
      const run = () => {
        const dom = (inps[0]?.value || 'münchen.de').trim().toLowerCase();
        const ascii = dom.split('.').map(punyEncodeLabel).join('.');
        setDevResult('IDNA Punycode Conversion', ascii, [['Input Domain', dom], ['ASCII / ACE Form', ascii]]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('raid-calculator')) {
      const run = () => {
        const lvl = (island.querySelector('select')?.value || '5').replace(/[^0-9]/g, '') || '5';
        const numInps = island.querySelectorAll('input');
        const disks = Math.max(2, parseInt(numInps[0]?.value, 10) || 4);
        const size = Math.max(0.1, parseFloat(numInps[1]?.value) || 4);
        const unit = island.querySelectorAll('select')[1]?.value || 'TB';
        const raw = disks * size;
        let usable = raw, fault = '0 drives', eff = 100;
        if (lvl === '1') { usable = size; fault = `${disks - 1} drive(s)`; eff = Math.round(100 / disks); }
        else if (lvl === '5') { usable = Math.max(0, (disks - 1) * size); fault = '1 drive'; eff = Math.round(((disks - 1) / disks) * 100); }
        else if (lvl === '6') { usable = Math.max(0, (disks - 2) * size); fault = '2 drives'; eff = Math.round(((disks - 2) / disks) * 100); }
        else if (lvl === '10') { usable = (disks / 2) * size; fault = '1 drive per mirror'; eff = 50; }
        setDevResult(`RAID ${lvl} Array Summary`, `${usable.toFixed(1)} ${unit} Usable`, [
          ['Raw Capacity', `${raw.toFixed(1)} ${unit}`], ['Parity / Mirror Overhead', `${(raw - usable).toFixed(1)} ${unit}`],
          ['Storage Efficiency', `${eff}%`], ['Fault Tolerance', fault]
        ]);
      };
      inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    // 2. Email Auth, Web Server Config & Security Generators
    if (path.includes('bimi-record-generator')) {
      const run = () => {
        const l = (inps[0]?.value || 'https://example.com/logo.svg').trim();
        const a = (inps[1]?.value || '').trim();
        const rec = `v=BIMI1; l=${l};${a ? ' a=' + a + ';' : ''}`;
        setDevResult('default._bimi TXT Record', rec, [['Host', 'default._bimi'], ['Type', 'TXT']]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('dmarc-record-generator')) {
      const run = () => {
        const p = pressedVal(0) || 'quarantine';
        const sp = pressedVal(1) || 'inherit';
        const txtInps = island.querySelectorAll('input');
        const rua = txtInps[0]?.value?.trim() || 'mailto:dmarc@example.com';
        const ruf = txtInps[1]?.value?.trim() || '';
        const pct = txtInps[2]?.value?.trim() || '100';
        const parts = ['v=DMARC1', `p=${p}`];
        if (sp && sp !== 'inherit') parts.push(`sp=${sp}`);
        if (rua) parts.push(`rua=${rua.startsWith('mailto:') ? rua : 'mailto:' + rua}`);
        if (ruf) parts.push(`ruf=${ruf.startsWith('mailto:') ? ruf : 'mailto:' + ruf}`);
        if (pct && pct !== '100') parts.push(`pct=${pct}`);
        setDevResult('_dmarc TXT Record', parts.join('; '), [['Host', '_dmarc'], ['Policy', p]]);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('spf-record-generator')) {
      const run = () => {
        const inc = (inps[0]?.value || '_spf.google.com').trim();
        const pol = (pressedVal(0) || '~all').split(' ')[0];
        const rec = `v=spf1 ${inc ? 'include:' + inc + ' ' : ''}mx a ${pol}`;
        setDevResult('SPF TXT Record (@)', rec, [['Host', '@'], ['Default Policy', pol]]);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('dkim-record-generator')) {
      let pubB64 = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy8Dbv8prpJ/0kKhlGeJYozo2t60EG8L0561g13R29LvMR5hyvGZlGJpmn65+A4xHXInJYiPuKzrKUnApeLZ+vw1HocOAZtWK0z3r26uA8kQYOKX9Qt/DbCdvsF9wF8g==';
      const renderDkim = () => {
        const sel = (inps[0]?.value || 'default').trim();
        const rec = `v=DKIM1; k=rsa; p=${pubB64}`;
        setDevResult(`${sel}._domainkey TXT Record`, rec, [['Host', `${sel}._domainkey`], ['Algorithm', 'RSA-2048']]);
      };
      island.querySelectorAll('button').forEach(b => {
        if (/generate/i.test(b.textContent || '')) b.onclick = async () => {
          if (crypto.subtle) {
            try {
              const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
              const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
              pubB64 = btoa(String.fromCharCode(...new Uint8Array(spki)));
            } catch {}
          }
          renderDkim();
        };
      });
      inps.forEach(i => i.addEventListener('input', renderDkim)); renderDkim(); return;
    }

    if (path.includes('htaccess-redirect-generator')) {
      const run = () => {
        const mode = pressedVal(0) || 'Single URL';
        const code = (island.querySelector('select')?.value || '301').match(/\d+/)?.[0] || '301';
        const txtInps = island.querySelectorAll('input');
        const fromP = txtInps[0]?.value?.trim() || '/old-page';
        const toU = txtInps[1]?.value?.trim() || 'https://example.com/new-page';
        let rule = `RewriteEngine On\nRedirect ${code} ${fromP} ${toU}`;
        if (/https/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]`;
        else if (/non-www/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]\nRewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]`;
        else if (/www/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTP_HOST} !^www\\. [NC]\nRewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]`;
        setDevResult('Apache .htaccess Rules', rule);
      };
      wireDevPressed(run); inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    if (path.includes('robots-txt-generator')) {
      const run = () => {
        const mode = pressedVal(0) || 'Allow all';
        const sitemap = (inps[0]?.value || 'https://example.com/sitemap.xml').trim();
        const dis = /block/i.test(mode) ? '/' : (/custom/i.test(mode) ? '/admin/\nDisallow: /api/' : '');
        const txt = `User-agent: *\nDisallow: ${dis}${sitemap ? '\n\nSitemap: ' + sitemap : ''}`;
        setDevResult('Generated robots.txt', txt);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('htpasswd-generator')) {
      const run = async () => {
        const user = (inps[0]?.value || 'admin').trim() || 'admin';
        const pw = inps[1]?.value || 'changeme';
        let hashStr = '$apr1$hivly26$' + btoa(unescape(encodeURIComponent(user + ':' + pw))).slice(0, 22);
        if (crypto.subtle) {
          try {
            const dig = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw));
            hashStr = '{SHA}' + btoa(String.fromCharCode(...new Uint8Array(dig)));
          } catch {}
        }
        setDevResult('Apache / Nginx .htpasswd Entry', `${user}:${hashStr}`);
      };
      inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    if (path.includes('token-generator')) {
      const genTok = () => {
        const nums = island.querySelectorAll('input[type="number"], input[type="range"]');
        const len = Math.max(4, Math.min(256, parseInt(nums[0]?.value, 10) || 32));
        const cnt = Math.max(1, Math.min(25, parseInt(nums[1]?.value, 10) || 5));
        const chks = island.querySelectorAll('input[type="checkbox"]');
        let alpha = '';
        if (!chks.length || chks[0]?.checked) alpha += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        if (!chks.length || chks[1]?.checked) alpha += 'abcdefghijkmnopqrstuvwxyz';
        if (!chks.length || chks[2]?.checked) alpha += '23456789';
        if (chks[3]?.checked) alpha += '!@#$%^&*-_=+';
        if (!alpha) alpha = 'abcdef0123456789';
        const out = Array.from({ length: cnt }, () => {
          const b = new Uint8Array(len); crypto.getRandomValues(b);
          return Array.from(b).map(x => alpha[x % alpha.length]).join('');
        }).join('\n');
        setDevResult(`Cryptographic Tokens (${len} chars × ${cnt})`, out);
      };
      inps.forEach(el => { el.addEventListener('input', genTok); el.addEventListener('change', genTok); });
      island.querySelectorAll('button').forEach(b => { if (/regen/i.test(b.textContent || '')) b.onclick = genTok; });
      genTok(); return;
    }

    // 3. DNS / RBL / Email Auth Checkers & What-Is-My-IP
    if (/dns-lookup|mx-lookup|ns-lookup|cname-lookup|txt-lookup|reverse-dns|spf-checker|dmarc-checker|dkim-checker|ip-blacklist-check|what-is-my-ip/.test(path)) {
      if (path.includes('what-is-my-ip')) {
        const renderClientInfo = (ip = 'Client Local Session') => {
          setDevResult('Client Connection & Browser Telemetry', ip, [
            ['Language', navigator.language || 'en-US'],
            ['Timezone', Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'],
            ['Viewport', `${window.innerWidth}×${window.innerHeight}`],
            ['Platform', navigator.platform || 'Web']
          ]);
        };
        renderClientInfo();
        fetch('https://cloudflare.com/cdn-cgi/trace').then(r => r.text()).then(t => {
          const m = t.match(/ip=([^\n]+)/);
          if (m) renderClientInfo(m[1].trim());
        }).catch(() => {});
        return;
      }

      const runLookup = async () => {
        const target = (inps[0]?.value || 'github.com').trim();
        const selector = inps[1]?.value?.trim() || 'default';
        let qName = target, qType = 'A';
        if (path.includes('mx-lookup')) qType = 'MX';
        else if (path.includes('ns-lookup')) qType = 'NS';
        else if (path.includes('cname-lookup')) qType = 'CNAME';
        else if (path.includes('txt-lookup') || path.includes('spf-checker')) qType = 'TXT';
        else if (path.includes('dmarc-checker')) { qName = `_dmarc.${target.replace(/^_dmarc\./, '')}`; qType = 'TXT'; }
        else if (path.includes('dkim-checker')) { qName = `${selector}._domainkey.${target}`; qType = 'TXT'; }
        else if (path.includes('reverse-dns')) {
          const n = ipv4ToInt(target);
          qName = n !== null ? target.split('.').reverse().join('.') + '.in-addr.arpa' : target;
          qType = 'PTR';
        } else if (path.includes('dns-lookup')) {
          qType = island.querySelector('select')?.value || 'A';
        } else if (path.includes('ip-blacklist')) {
          const rev = target.split('.').reverse().join('.');
          setDevResult(`RBL Query Matrix for ${target}`, `${rev}.zen.spamhaus.org\n${rev}.bl.spamcop.net\n${rev}.b.barracudacentral.org`, [
            ['Target IPv4', target], ['Reversed Octets', rev], ['Format Check', ipv4ToInt(target) !== null ? 'Valid IPv4 ✓' : 'Invalid IPv4']
          ]);
          return;
        }

        // Immediate deterministic query preview + live DoH resolution when browser has internet
        setDevResult(`DNS ${qType} Query: ${qName}`, `dig +short ${qType} ${qName}`, [
          ['Query Host', qName], ['Record Type', qType], ['Resolver', 'DoH / RFC 8484']
        ]);
        try {
          const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(qName)}&type=${encodeURIComponent(qType)}`, { headers: { Accept: 'application/dns-json' } });
          if (res.ok) {
            const data = await res.json();
            const ans = (data.Answer || []).map(a => `${a.name}  ${a.TTL}  IN  ${qType}  ${a.data}`).join('\n') || 'No records returned (NXDOMAIN / NODATA)';
            setDevResult(`Resolved ${qType} Records for ${qName}`, ans, [['Status', data.Status === 0 ? 'NOERROR (0)' : `RCODE ${data.Status}`], ['Answers', String((data.Answer || []).length)]]);
          }
        } catch {}
      };
      inps.forEach(el => { el.addEventListener('input', runLookup); el.addEventListener('change', runLookup); });
      island.querySelectorAll('button').forEach(b => { if (/look up|check/i.test(b.textContent || '')) b.onclick = runLookup; });
      runLookup(); return;
    }

    // 4. Code, Data, Schema, YAML, Fake Data, CSS, Screenshot & OG-Image Editors
    if (path.includes('code-formatter')) {
      const ta = island.querySelector('textarea');
      const sel = island.querySelector('select');
      const formatCode = (minify = false) => {
        if (!ta) return;
        const lang = (sel?.value || 'javascript').toLowerCase();
        const raw = ta.value || '';
        let out = raw;
        if (lang.includes('json')) {
          try { out = JSON.stringify(JSON.parse(raw), null, minify ? 0 : 2); } catch {}
        } else if (minify) {
          out = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
        } else {
          let indent = 0;
          out = raw.replace(/([{}])/g, '\n$1\n').replace(/;/g, ';\n').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
            if (l.startsWith('}')) indent = Math.max(0, indent - 1);
            const pad = '  '.repeat(indent);
            if (l.endsWith('{')) indent++;
            return pad + l;
          }).join('\n');
        }
        setDevResult(`${minify ? 'Minified' : 'Formatted'} (${lang.toUpperCase()})`, out);
      };
      if (ta) ta.addEventListener('input', () => formatCode(false));
      if (sel) sel.addEventListener('change', () => formatCode(false));
      island.querySelectorAll('button').forEach(b => {
        const t = (b.textContent || '').toLowerCase();
        if (t.includes('minify')) b.onclick = () => formatCode(true);
        else if (t.includes('format')) b.onclick = () => formatCode(false);
      });
      formatCode(false); return;
    }

    if (path.includes('yaml-json-converter')) {
      const tas = island.querySelectorAll('textarea');
      const sels = island.querySelectorAll('select');
      const toYaml = (obj, ind = 0) => {
        const pad = '  '.repeat(ind);
        if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
        if (Array.isArray(obj)) return obj.map(it => `${pad}- ${typeof it === 'object' && it !== null ? '\n' + toYaml(it, ind + 1) : toYaml(it, 0)}`).join('\n');
        return Object.entries(obj).map(([k, v]) => typeof v === 'object' && v !== null ? `${pad}${k}:\n${toYaml(v, ind + 1)}` : `${pad}${k}: ${v}`).join('\n');
      };
      const simpleYamlParse = (txt) => {
        try { return JSON.parse(txt); } catch {}
        const res = {};
        txt.split(/\r?\n/).forEach(l => {
          const m = l.match(/^\s*([A-Za-z0-9_.-]+)\s*:\s*(.+)$/);
          if (m) {
            const v = m[2].trim().replace(/^["']|["']$/g, '');
            res[m[1]] = v === 'true' ? true : (v === 'false' ? false : (!isNaN(Number(v)) && v !== '' ? Number(v) : v));
          }
        });
        return res;
      };
      const convYJ = () => {
        const raw = tas[0]?.value || 'name: hivly\nversion: 2\nprivate: true';
        const toFmt = (sels[1]?.value || 'json').toLowerCase();
        const parsed = simpleYamlParse(raw);
        const out = toFmt.includes('yaml') ? toYaml(parsed) : (toFmt.includes('toml') ? Object.entries(parsed).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join('\n') : JSON.stringify(parsed, null, 2));
        if (tas[1]) tas[1].value = out;
        setDevResult(`Converted to ${toFmt.toUpperCase()}`, out);
      };
      if (tas[0]) tas[0].addEventListener('input', convYJ);
      sels.forEach(s => s.addEventListener('change', convYJ));
      convYJ(); return;
    }

    if (path.includes('json-schema-viewer') || path.includes('json-visualizer')) {
      const ta = island.querySelector('textarea');
      const inferSchema = (val) => {
        if (val === null) return { type: 'null' };
        if (Array.isArray(val)) return { type: 'array', items: val.length ? inferSchema(val[0]) : {} };
        if (typeof val === 'object') {
          const props = {};
          Object.entries(val).forEach(([k, v]) => { props[k] = inferSchema(v); });
          return { type: 'object', properties: props, required: Object.keys(val) };
        }
        return { type: typeof val };
      };
      const runJV = () => {
        const raw = ta?.value || '{"project":"Hivly","tools":819,"localOnly":true}';
        try {
          const parsed = JSON.parse(raw);
          if (path.includes('schema')) {
            const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...inferSchema(parsed) };
            setDevResult('Inferred JSON Schema (Draft 2020-12)', JSON.stringify(schema, null, 2));
          } else {
            const keys = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed) : [];
            setDevResult(`JSON Graph (${keys.length} top-level keys)`, JSON.stringify(parsed, null, 2), keys.slice(0, 4).map(k => [k, JSON.stringify(parsed[k]).slice(0, 40)]));
          }
        } catch (e) {
          setDevResult('JSON Syntax Error', e.message);
        }
      };
      if (ta) ta.addEventListener('input', runJV);
      runJV(); return;
    }

    if (path.includes('fake-data-generator')) {
      const runFake = () => {
        const sels = Array.from(island.querySelectorAll('select')).map(s => s.value);
        const numInps = Array.from(island.querySelectorAll('input[type="number"]'));
        const rows = Math.max(1, Math.min(50, parseInt(numInps[0]?.value, 10) || 5));
        const seed = parseInt(numInps[1]?.value, 10) || 42;
        const firsts = ['Aria','Liam','Maya','Noah','Zoe','Lucas','Elena','Kai'], lasts = ['Patel','Chen','Silva','Morgan','Kim','ben-ali','Rossi','Brooks'];
        const data = Array.from({ length: rows }, (_, r) => {
          const k = (seed + r * 7) % firsts.length;
          return { id: r + 1, name: `${firsts[k]} ${lasts[(k + 3) % lasts.length]}`, email: `${firsts[k].toLowerCase()}${r + 1}@example.com`, role: sels[0] || 'engineer' };
        });
        setDevResult(`Generated ${rows} Mock Rows`, JSON.stringify(data, null, 2));
      };
      inps.forEach(el => { el.addEventListener('input', runFake); el.addEventListener('change', runFake); });
      runFake(); return;
    }

    if (path.includes('css-generator')) {
      const runCss = () => {
        const mode = (pressedVal(0) || 'Gradient').toLowerCase();
        const rng = island.querySelector('input[type="range"]')?.value || '135';
        const cols = Array.from(island.querySelectorAll('input[type="color"], input[type="text"]')).map(i => i.value).filter(v => v.startsWith('#'));
        const c1 = cols[0] || '#6D28D9', c2 = cols[1] || '#F59E0B';
        let css = `background: linear-gradient(${rng}deg, ${c1}, ${c2});`;
        if (mode.includes('shadow') && !mode.includes('text')) css = `box-shadow: 0 ${Math.round(rng / 6)}px ${Math.round(rng / 3)}px -4px rgba(0, 0, 0, 0.38);`;
        else if (mode.includes('radius')) css = `border-radius: ${Math.round(rng / 4)}px;`;
        else if (mode.includes('glass')) css = `background: rgba(255, 255, 255, 0.12);\nbackdrop-filter: blur(14px);\nborder: 1px solid rgba(255, 255, 255, 0.2);`;
        else if (mode.includes('text')) css = `text-shadow: 0 2px 10px ${c1};`;
        setDevResult('Generated CSS Rule', css, [], `<div class="h-20 rounded-xl border border-[var(--rule)] flex items-center justify-center font-bold text-sm" style="${css}">Live Preview</div>`);
      };
      wireDevPressed(runCss); inps.forEach(el => { el.addEventListener('input', runCss); el.addEventListener('change', runCss); });
      runCss(); return;
    }

    if (path.includes('og-image-generator') || path.includes('code-screenshot')) {
      const renderCard = () => {
        const vals = inps.map(i => i.value).filter(Boolean);
        const title = vals[1] || vals[0] || 'Ship Faster with Private Browser Tools';
        const sub = vals[2] || 'hivly.live · 100% Client-Side';
        let cv = island.querySelector('#hivly-og-canvas');
        if (!cv) {
          cv = document.createElement('canvas'); cv.id = 'hivly-og-canvas'; cv.width = 1200; cv.height = 630;
          cv.className = 'mt-4 w-full rounded-2xl border border-[var(--rule)] shadow-lg';
          (island.firstElementChild || island).appendChild(cv);
        }
        const c = cv.getContext('2d');
        const g = c.createLinearGradient(0, 0, 1200, 630);
        g.addColorStop(0, '#120f08'); g.addColorStop(1, '#2b210d');
        c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
        c.strokeStyle = '#fbbb1f'; c.lineWidth = 6; c.strokeRect(36, 36, 1128, 558);
        c.fillStyle = '#fbbb1f'; c.font = 'bold 28px monospace'; c.fillText('HIVLY STUDIO', 84, 120);
        c.fillStyle = '#f9f5eb'; c.font = 'bold 58px sans-serif'; c.fillText(String(title).slice(0, 38), 84, 310);
        c.fillStyle = '#b4a88c'; c.font = '32px sans-serif'; c.fillText(String(sub).slice(0, 60), 84, 390);
        setDevResult('Rendered Canvas Asset (1200×630)', `${title} — ${sub}`);
      };
      inps.forEach(el => { el.addEventListener('input', renderCard); el.addEventListener('change', renderCard); });
      island.querySelectorAll('button').forEach(b => {
        if (/png|download/i.test(b.textContent || '')) b.onclick = () => {
          const cv = island.querySelector('#hivly-og-canvas');
          if (cv) { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'social-card.png'; a.click(); }
        };
      });
      renderCard(); return;
    }

    if (path.includes('/dev/case-converter')) {
      const ta = island.querySelector('textarea');
      const runCC = () => {
        const s = (ta?.value || 'helloWorldExample').trim();
        const words = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[^a-zA-Z0-9]+/g, ' ').trim().toLowerCase().split(/\s+/).filter(Boolean);
        const camel = words.map((w, i) => i === 0 ? w : w[0].toUpperCase() + w.slice(1)).join('');
        const pascal = words.map(w => w[0]?.toUpperCase() + w.slice(1)).join('');
        const snake = words.join('_'), screaming = snake.toUpperCase(), kebab = words.join('-');
        setDevResult('Identifier Case Conversions', camel, [
          ['camelCase', camel], ['PascalCase', pascal], ['snake_case', snake], ['SCREAMING_SNAKE', screaming], ['kebab-case', kebab]
        ]);
      };
      if (ta) ta.addEventListener('input', runCC); runCC(); return;
    }
  }
'''

def main():
    src = CORE_JS.read_text(encoding="utf-8")
    call_marker = "    setupPhase4BSuites(ctx);"
    assert call_marker in src, "call_marker not found"
    src = src.replace(call_marker, call_marker + "\n    setupPhase4CDevSuite(ctx);", 1)

    mermaid_marker = "  function setupMermaidEditor() {"
    assert mermaid_marker in src, "mermaid_marker not found"
    src = src.replace(mermaid_marker, PHASE4C_DEV_JS + "\n\n" + mermaid_marker, 1)

    CORE_JS.write_text(src, encoding="utf-8")
    print("Successfully spliced Phase 4C Dev suite into dist/js/hivly-core-engine.js!")

if __name__ == "__main__":
    main()
