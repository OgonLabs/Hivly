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

  function setupTextSuite(ctx) {
    const isText = ctx.category === 'text' || ctx.path.includes('/text/') || ctx.host.startsWith('text.') || /counter|case-converter|slugify|reverse/i.test(ctx.path);
    if (!isText) return;

    const island = document.querySelector('astro-island') || document;

    // Word Counter & Character Counter
    if (ctx.path.includes('word-counter') || ctx.path.includes('character-counter')) {
      const input = document.getElementById('wc-input') ||
                    document.getElementById('cc-input') ||
                    document.querySelector('textarea');
      if (input) {
        const island = document.querySelector('astro-island') || document;
        const statBoxes = island.querySelectorAll('.grid > div');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
        const sampleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toLowerCase().includes('sample'));

        // Twitter and SMS progress bars
        const twitterMeter = Array.from(island.querySelectorAll('div')).find(d => (d.textContent || '').includes('X / Twitter'));
        const smsMeter = Array.from(island.querySelectorAll('div')).find(d => (d.textContent || '').includes('SMS'));

        function updateCounts() {
          const text = input.value || '';
          const words = text.trim() ? text.trim().split(/\s+/).length : 0;
          const chars = text.length;
          const charsNoSpace = text.replace(/\s+/g, '').length;
          const sents = text.trim() ? text.split(/[.!?]+/).filter(s => s.trim().length).length : 0;
          const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
          const paras = text.trim() ? text.split(/\n+/).filter(p => p.trim().length).length : 0;
          const readMins = Math.ceil(words / 200);

          if (ctx.path.includes('character-counter')) {
            // Character Counter: 4 stat boxes
            if (statBoxes.length >= 4) {
              const b0 = statBoxes[0].querySelector('.font-bold');
              const b1 = statBoxes[1].querySelector('.font-bold');
              const b2 = statBoxes[2].querySelector('.font-bold');
              const b3 = statBoxes[3].querySelector('.font-bold');
              setSafeText(b0, chars.toLocaleString());
              setSafeText(b1, charsNoSpace.toLocaleString());
              setSafeText(b2, words.toLocaleString());
              setSafeText(b3, lines.toLocaleString());
            }

            // Twitter meter (280 chars)
            if (twitterMeter) {
              const numSpan = twitterMeter.querySelector('.font-mono');
              const bar = twitterMeter.querySelector('.transition-\\[width\\]');
              if (numSpan) numSpan.textContent = `${chars} / 280`;
              if (bar) bar.style.width = `${Math.min(100, (chars / 280) * 100)}%`;
            }

            // SMS meter (160 chars per segment)
            if (smsMeter) {
              const segs = Math.max(1, Math.ceil(chars / 160));
              const segChars = chars % 160 || (chars > 0 ? 160 : 0);
              const titleSpan = smsMeter.querySelector('.font-semibold');
              const numSpan = smsMeter.querySelector('.font-mono');
              const bar = smsMeter.querySelector('.transition-\\[width\\]');
              if (titleSpan) titleSpan.textContent = `SMS (${segs} segment${segs > 1 ? 's' : ''})`;
              if (numSpan) numSpan.textContent = `${chars} / ${segs * 160}`;
              if (bar) bar.style.width = `${Math.min(100, (segChars / 160) * 100)}%`;
            }
          } else {
            // Word Counter: 5 stat boxes
            if (statBoxes.length >= 5) {
              const wEl = statBoxes[0].querySelector('.font-bold');
              const cEl = statBoxes[1].querySelector('.font-bold');
              const sEl = statBoxes[2].querySelector('.font-bold');
              const pEl = statBoxes[3].querySelector('.font-bold');
              const rEl = statBoxes[4].querySelector('.font-bold');

              setSafeText(wEl, words.toLocaleString());
              setSafeText(cEl, chars.toLocaleString());
              setSafeText(sEl, sents.toLocaleString());
              setSafeText(pEl, paras.toLocaleString());
              setSafeText(rEl, words ? `${readMins} min` : '0 min');
            }
          }

          if (clearBtn) clearBtn.disabled = text.length === 0;
        }

        input.addEventListener('input', updateCounts);
        updateCounts();

        if (sampleBtn) {
          sampleBtn.addEventListener('click', () => {
            input.value = 'In-browser tools protect your digital privacy because everything is computed on your local CPU. When software runs entirely in client-side WebAssembly and JavaScript, private files, confidential notes, and sensitive data never cross a network wire or touch a remote third-party server.';
            updateCounts();
          });
        }
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            input.value = '';
            updateCounts();
          });
        }
      }
    }

    // Case Converter & Slugify & Reverse Text
    if (ctx.path.includes('case-converter') || ctx.path.includes('slugify') || ctx.path.includes('reverse-text')) {
      const textareas = document.querySelectorAll('textarea');
      const inArea = document.getElementById('case-in') || textareas[0];
      const outInput = document.querySelector('input[readonly], output, code.block');
      const outArea = textareas.length > 1 ? textareas[1] : (outInput || inArea);
      let currentMode = ctx.path.includes('reverse-text') ? 'reverse' : (ctx.path.includes('slugify') ? 'kebab-case' : 'upper');

      const modeBtns = Array.from(document.querySelectorAll('button')).filter(b => {
        const t = (b.textContent || '').trim().toLowerCase();
        return ['upper', 'lower', 'title', 'sentence', 'camelcase', 'snake_case', 'kebab-case', 'reverse'].includes(t);
      });

      function transform(text, mode) {
        if (!text) return '';
        switch (mode) {
          case 'upper': return text.toUpperCase();
          case 'lower': return text.toLowerCase();
          case 'title': return text.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
          case 'sentence': return text.toLowerCase().replace(/(^\s*\w|[\.\!\?]\s*\w)/g, c => c.toUpperCase());
          case 'camelcase': return text.replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase());
          case 'snake_case': return text.trim().toLowerCase().replace(/[\s\W-]+/g, '_');
          case 'kebab-case': return text.trim().toLowerCase().replace(/[\s\W-]+/g, '-');
          case 'reverse': return text.split('').reverse().join('');
          default: return text;
        }
      }

      function updateCase() {
        if (!inArea) return;
        const val = inArea.value;
        const res = transform(val, currentMode);
        if (outArea && outArea !== inArea) {
          if ('value' in outArea) outArea.value = res; else outArea.textContent = res;
        } else if (inArea) {
          inArea.value = res;
        }
      }

      modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          currentMode = (btn.textContent || '').trim().toLowerCase();
          modeBtns.forEach(b => {
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ' +
              (b === btn ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]');
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          });
          updateCase();
        });
      });

      if (inArea) inArea.addEventListener('input', updateCase);

      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'copy');

      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          if (inArea) inArea.value = '';
          if (outArea) outArea.value = '';
          updateCase();
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const val = outArea ? outArea.value : (inArea ? inArea.value : '');
          copyText(val, copyBtn);
        });
      }
      updateCase();
    }

    // Binary Translator
    if (ctx.path.includes('binary-translator')) {
      const textareas = island.querySelectorAll('textarea');
      const inArea = textareas[0];
      const outArea = textareas[1];
      const swapBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Swap'));
      let textToBin = true;

      function translateBinary() {
        if (!inArea || !outArea) return;
        const val = inArea.value;
        if (!val) { outArea.value = ''; return; }
        if (textToBin) {
          outArea.value = Array.from(val).map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
        } else {
          try {
            outArea.value = val.trim().split(/\s+/).map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
          } catch (e) {
            outArea.value = 'Invalid binary input';
          }
        }
      }

      if (swapBtn) {
        swapBtn.onclick = () => {
          textToBin = !textToBin;
          const tmp = inArea.value;
          inArea.value = outArea.value;
          outArea.value = tmp;
          translateBinary();
        };
      }
      if (inArea) inArea.addEventListener('input', translateBinary);
      translateBinary();
    }

    // Bionic Reading (handled cleanly in setupClientOnlyAndSuitesPhase4)
    if (ctx.path.includes('bionic-reading') && !island.querySelector('#bio-out, div[aria-live="polite"]')) {
      const textarea = island.querySelector('textarea');
      const preview = island.querySelector('.prose, .min-h-\\[200px\\]') || island.querySelectorAll('div')[island.querySelectorAll('div').length - 1];

      function updateBionic() {
        if (!textarea || !preview) return;
        const text = textarea.value;
        const html = text.split(/(\s+)/).map(token => {
          if (/^\s+$/.test(token)) return token;
          const len = token.length;
          const mid = Math.ceil(len * 0.45);
          return `<strong class="font-bold text-[var(--ink)]">${token.slice(0, mid)}</strong>${token.slice(mid)}`;
        }).join('');
        preview.innerHTML = html || '<span class="text-[var(--muted)]">Bionic reading preview will appear here...</span>';
      }
      if (textarea) textarea.addEventListener('input', updateBionic);
      updateBionic();
    }

    // Find and Replace Text
    if (ctx.path.includes('find-and-replace')) {
      const inps = island.querySelectorAll('input:not([type="checkbox"])');
      const textareas = island.querySelectorAll('textarea');
      const inArea = textareas[0];
      const outArea = textareas[1] || inArea;
      const caseBox = island.querySelector('input[type="checkbox"]');

      function doReplace() {
        if (!inArea) return;
        const findStr = inps[0]?.value || '';
        const repStr = inps[1]?.value || '';
        const text = inArea.value;
        if (!findStr) {
          if (outArea && outArea !== inArea) outArea.value = text;
          return;
        }
        const flags = caseBox && caseBox.checked ? 'g' : 'gi';
        const regex = new RegExp(findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
        const result = text.replace(regex, repStr);
        if (outArea && outArea !== inArea) outArea.value = result;
      }
      inps.forEach(i => i.addEventListener('input', doReplace));
      if (inArea) inArea.addEventListener('input', doReplace);
      if (caseBox) caseBox.addEventListener('change', doReplace);
      doReplace();
    }

    // Sort Lines & Remove Duplicates & Remove Line Breaks
    if (ctx.path.includes('sort-lines') || ctx.path.includes('duplicate-lines') || ctx.path.includes('remove-line-breaks')) {
      const textareas = island.querySelectorAll('textarea');
      const inArea = textareas[0];
      const outArea = textareas[1] || inArea;

      function processLines() {
        if (!inArea) return;
        const text = inArea.value;
        let res = text;
        if (ctx.path.includes('sort-lines')) {
          res = text.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join('\n');
        } else if (ctx.path.includes('duplicate-lines')) {
          const seen = new Set();
          res = text.split(/\r?\n/).filter(line => {
            if (seen.has(line)) return false;
            seen.add(line);
            return true;
          }).join('\n');
        } else if (ctx.path.includes('remove-line-breaks')) {
          res = text.replace(/\r?\n+/g, ' ').trim();
        }
        if (outArea && outArea !== inArea) outArea.value = res;
      }
      if (inArea) inArea.addEventListener('input', processLines);
      processLines();
    }

    // Text Repeater
    if (ctx.path.includes('text-repeater')) {
      const inp = island.querySelector('input[type="number"], input');
      const textareas = island.querySelectorAll('textarea');
      const inArea = textareas[0];
      const outArea = textareas[1] || inArea;

      function repeatText() {
        if (!inArea) return;
        const count = Math.min(1000, Math.max(1, parseInt(inp?.value || '5', 10)));
        const txt = inArea.value;
        const repeated = Array(count).fill(txt).join('\n');
        if (outArea && outArea !== inArea) outArea.value = repeated;
      }
      if (inp) inp.addEventListener('input', repeatText);
      if (inArea) inArea.addEventListener('input', repeatText);
      repeatText();
    }

  }

  // ------------------------------------------
  // 2. CONVERT SUITE (Universal Unit Converters)
  // ------------------------------------------
  function setupPhase4Text(ctx) {
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    if (path.includes('/text/bionic-reading')) {
      if (!island.querySelector('textarea')) {
        island.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex gap-1.5">
                <button data-bfix="0.35" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-bold">Light</button>
                <button data-bfix="0.48" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 text-xs font-bold">Medium</button>
                <button data-bfix="0.65" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-bold">Strong</button>
              </div>
              <button id="bio-copy-html" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold">Copy HTML</button>
            </div>
            <div class="grid md:grid-cols-2 gap-4">
              <textarea id="bio-in" rows="9" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm">Bionic reading guides the eye through artificial fixation points so your brain completes each word faster with effortless focus.</textarea>
              <div id="bio-out" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm leading-relaxed"></div>
            </div>
          </div>`;
      }
      const ta = island.querySelector('textarea');
      let outBox = island.querySelector('#bio-out, div[aria-live="polite"]') || Array.from(island.querySelectorAll('div')).find(d => d !== ta.parentElement && d.className.includes('leading-relaxed'));
      if (!outBox) { outBox = document.createElement('div'); outBox.id = 'bio-out'; outBox.className = 'mt-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm leading-relaxed'; ta.parentElement.appendChild(outBox); }
      let ratio = 0.48;
      const strengthBtns = [];
      let copyFmtBtn = null, copyHtmlBtn = null, clearBtn = null;
      island.querySelectorAll('button').forEach(b => {
        const t = (b.textContent || '').trim().toLowerCase();
        if (t === 'light' || t === 'medium' || t === 'strong') strengthBtns.push(b);
        else if (t.includes('copy html')) copyHtmlBtn = b;
        else if (t.includes('copy')) copyFmtBtn = b;
        else if (t === 'clear') clearBtn = b;
      });
      const renderBio = () => {
        const txt = ta.value || '';
        const hasText = txt.trim().length > 0;
        if (!hasText) {
          outBox.innerHTML = '<span class="text-[var(--muted)]">Bionic text appears here…</span>';
        } else {
          outBox.innerHTML = txt.split(/(\s+)/).map(tok => {
            if (!tok) return '';
            if (/^\s+$/.test(tok)) return escapeHtml(tok).replace(/\n/g, '<br>');
            const k = Math.max(1, Math.ceil(tok.length * ratio));
            return `<b class="font-extrabold text-[var(--ink)]">${escapeHtml(tok.slice(0, k))}</b><span class="opacity-80">${escapeHtml(tok.slice(k))}</span>`;
          }).join('');
        }
        if (copyFmtBtn) copyFmtBtn.disabled = !hasText;
        if (copyHtmlBtn) copyHtmlBtn.disabled = !hasText;
        if (clearBtn) clearBtn.disabled = !hasText;
      };
      strengthBtns.forEach(b => {
        const t = (b.textContent || '').trim().toLowerCase();
        b.onclick = () => {
          ratio = t === 'light' ? 0.35 : (t === 'strong' ? 0.65 : 0.48);
          strengthBtns.forEach(sb => {
            const active = sb === b;
            sb.setAttribute('aria-pressed', active ? 'true' : 'false');
            sb.className = active
              ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          renderBio();
        };
      });
      if (copyHtmlBtn) copyHtmlBtn.onclick = () => copyText(outBox.innerHTML, copyHtmlBtn);
      if (copyFmtBtn) copyFmtBtn.onclick = () => copyText(outBox.textContent, copyFmtBtn);
      if (clearBtn) clearBtn.onclick = () => { ta.value = ''; renderBio(); };
      ta.addEventListener('input', renderBio);
      renderBio();
      return;
    }
  }
  function setupPhase4BText(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'text' || path.includes('/text/')) {
      if (path.includes('lorem-ipsum-generator')) {
        const numInp = island.querySelector('input[type="number"], input');
        const chk = island.querySelector('input[type="checkbox"]');
        let outEl = island.querySelector('textarea[readonly], textarea') || island.querySelector('.whitespace-pre-wrap');
        if (!outEl) { outEl = document.createElement('textarea'); outEl.rows = 8; outEl.readOnly = true; outEl.className = 'w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm'; island.appendChild(outEl); }
        const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
        const makeSentence = (seed) => {
          const len = 9 + (seed % 8);
          const arr = Array.from({ length: len }, (_, i) => WORDS[(seed * 7 + i * 3) % WORDS.length]);
          arr[0] = arr[0][0].toUpperCase() + arr[0].slice(1);
          return arr.join(' ') + '.';
        };
        const gen = () => {
          const mode = getPressedText(0).toLowerCase() || 'paragraphs';
          const count = Math.max(1, Math.min(100, parseInt(numInp?.value, 10) || 3));
          const startClassic = !chk || chk.checked;
          let txt = '';
          if (mode.includes('word')) {
            const list = Array.from({ length: count }, (_, i) => WORDS[i % WORDS.length]);
            if (startClassic && list.length >= 2) { list[0] = 'Lorem'; list[1] = 'ipsum'; }
            txt = list.join(' ');
          } else if (mode.includes('list')) {
            txt = Array.from({ length: count }, (_, i) => `• ${i === 0 && startClassic ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' : makeSentence(i + 3)}`).join('\n');
          } else {
            txt = Array.from({ length: count }, (_, p) => {
              const sents = Array.from({ length: 4 }, (__, s) => (p === 0 && s === 0 && startClassic) ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' : makeSentence(p * 5 + s + 1));
              return sents.join(' ');
            }).join('\n\n');
          }
          if ('value' in outEl) outEl.value = txt; else outEl.textContent = txt;
        };
        wirePressedGroups(gen);
        if (numInp) numInp.addEventListener('input', gen);
        if (chk) chk.addEventListener('change', gen);
        island.querySelectorAll('button:not([aria-pressed])').forEach(b => {
          if (/copy/i.test(b.textContent || '')) b.onclick = () => copyText('value' in outEl ? outEl.value : outEl.textContent, b);
          if (/regenerate|generate/i.test(b.textContent || '')) b.onclick = gen;
        });
        gen();
        return;
      }

      if (path.includes('morse-code-translator')) {
        const MORSE = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.','-':'-....-',' ':'/' };
        const REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
        const tas = island.querySelectorAll('textarea');
        const inTa = tas[0];
        let outEl = tas[1] || island.querySelector('.font-mono.min-h-\\[8rem\\], pre, output');
        if (!outEl && inTa) { outEl = document.createElement('textarea'); outEl.readOnly = true; outEl.rows = 5; outEl.className = 'mt-3 w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-sm'; inTa.parentElement.appendChild(outEl); }
        const conv = () => {
          if (!inTa || !outEl) return;
          const raw = inTa.value || '';
          const toText = getPressedText(0).includes('Morse →') || (/^[.\-\s/]+$/.test(raw.trim()) && raw.trim().length > 2);
          const res = toText
            ? raw.trim().split(/\s*\/\s*/).map(w => w.split(/\s+/).map(c => REV[c] || '').join('')).join(' ')
            : raw.toUpperCase().split('').map(ch => MORSE[ch] || ch).join(' ');
          if ('value' in outEl) outEl.value = res; else outEl.textContent = res;
        };
        wirePressedGroups(conv);
        if (inTa) inTa.addEventListener('input', conv);
        island.querySelectorAll('button:not([aria-pressed])').forEach(b => {
          const t = (b.textContent || '').toLowerCase();
          if (t.includes('copy')) b.onclick = () => copyText('value' in outEl ? outEl.value : outEl.textContent, b);
          if (t.includes('play')) b.onclick = () => {
            const code = ('value' in outEl ? outEl.value : outEl.textContent) || '.-';
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ac = new Ctx();
            let now = ac.currentTime + 0.05;
            for (const ch of code.slice(0, 120)) {
              if (ch === '.' || ch === '-') {
                const dur = ch === '.' ? 0.07 : 0.21;
                const osc = ac.createOscillator(), g = ac.createGain();
                osc.frequency.value = 650; g.gain.value = 0.15;
                osc.connect(g); g.connect(ac.destination);
                osc.start(now); osc.stop(now + dur);
                now += dur + 0.07;
              } else if (ch === ' ') now += 0.12;
              else if (ch === '/') now += 0.25;
            }
          };
        });
        conv();
        return;
      }

      if (path.includes('text-diff-checker')) {
        const tas = island.querySelectorAll('textarea');
        if (tas.length >= 2) {
          let diffOut = island.querySelector('#hivly-diff-out');
          if (!diffOut) {
            diffOut = document.createElement('div');
            diffOut.id = 'hivly-diff-out';
            diffOut.className = 'm-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 font-mono text-xs space-y-1 overflow-x-auto';
            (island.firstElementChild || island).appendChild(diffOut);
          }
          const runDiff = () => {
            const wordMode = getPressedText(0).toLowerCase().includes('word');
            const a = wordMode ? (tas[0].value || '').split(/(\s+)/) : (tas[0].value || '').split(/\r?\n/);
            const b = wordMode ? (tas[1].value || '').split(/(\s+)/) : (tas[1].value || '').split(/\r?\n/);
            let added = 0, removed = 0;
            const max = Math.max(a.length, b.length);
            const parts = [];
            for (let i = 0; i < max; i++) {
              if (a[i] === b[i]) {
                if (a[i] !== undefined) parts.push(`<span class="opacity-75">${escapeHtml(a[i])}</span>`);
              } else {
                if (a[i] !== undefined) { removed++; parts.push(`<span class="bg-rose-500/20 text-rose-300 line-through px-1 rounded">- ${escapeHtml(a[i])}</span>`); }
                if (b[i] !== undefined) { added++; parts.push(`<span class="bg-emerald-500/20 text-emerald-300 px-1 rounded">+ ${escapeHtml(b[i])}</span>`); }
              }
            }
            diffOut.innerHTML = `<div class="pb-2 mb-2 border-b border-[var(--rule)] font-sans font-bold text-xs"><span class="text-emerald-400">+${added} added</span> · <span class="text-rose-400">-${removed} removed</span></div>` +
              (wordMode ? `<div>${parts.join('')}</div>` : parts.map(p => `<div>${p}</div>`).join(''));
          };
          wirePressedGroups(runDiff);
          tas[0].addEventListener('input', runDiff);
          tas[1].addEventListener('input', runDiff);
          runDiff();
          return;
        }
      }
    }

  }

  registerSuite('setupTextSuite', setupTextSuite);
  registerSuite('setupPhase4Text', setupPhase4Text);
  registerSuite('setupPhase4BText', setupPhase4BText);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
