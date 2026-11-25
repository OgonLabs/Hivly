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

  function setupFontSuite(ctx) {
    const isFont = ctx.category === 'font' || ctx.path.includes('/font/') || ctx.host.startsWith('font.');
    if (!isFont) return;

    const zalgoUp = ['\u0300','\u0301','\u0302','\u0303','\u0304','\u0305','\u0306','\u0307','\u0308','\u0309','\u030A','\u030B','\u030C','\u030D','\u030E','\u030F','\u0310','\u0311','\u0312','\u0313','\u0314','\u033D','\u0340','\u0341','\u0342','\u0343','\u0344','\u0346','\u034A','\u034B','\u034C','\u0350','\u0351','\u0352','\u0357','\u0358','\u035B','\u035D','\u035E','\u0360','\u0361'];
    const zalgoMid = ['\u0315','\u031B','\u0334','\u0335','\u0336','\u0337','\u0338','\u035C','\u0362'];
    const zalgoDown = ['\u0316','\u0317','\u0318','\u0319','\u031C','\u031D','\u031E','\u031F','\u0320','\u0324','\u0325','\u0326','\u0329','\u032A','\u032B','\u032C','\u032D','\u032E','\u032F','\u0330','\u0331','\u0332','\u0333','\u0339','\u033A','\u033B','\u033C','\u0345','\u0347','\u0348','\u0349','\u034D','\u034E','\u0353','\u0354','\u0355','\u0356','\u0359','\u035A'];

    function makeZalgo(txt, level) {
      if (!txt) return '';
      let res = '';
      for (let i = 0; i < txt.length; i++) {
        const ch = txt[i];
        res += ch;
        if (/\s/.test(ch)) continue;
        const upCount = Math.floor(Math.random() * (level / 2 + 1));
        const midCount = Math.floor(Math.random() * (level / 3 + 1));
        const downCount = Math.floor(Math.random() * (level / 2 + 1));
        for (let u = 0; u < upCount; u++) res += zalgoUp[Math.floor(Math.random() * zalgoUp.length)];
        for (let m = 0; m < midCount; m++) res += zalgoMid[Math.floor(Math.random() * zalgoMid.length)];
        for (let d = 0; d < downCount; d++) res += zalgoDown[Math.floor(Math.random() * zalgoDown.length)];
      }
      return res;
    }

    // --- Special Tool: Invisible Character ---
    if (ctx.path.includes('invisible-character')) {
      const presets = [
        { code: '\u3164', label: 'Hangul Filler' },
        { code: '\u200B', label: 'Zero Width Space' },
        { code: '\uFEFF', label: 'Zero Width No-Break Space' },
        { code: '\u2060', label: 'Word Joiner' },
        { code: '\u200C', label: 'Zero Width Non-Joiner' },
        { code: '\u200D', label: 'Zero Width Joiner' },
        { code: '\u2800', label: 'Braille Pattern Blank' },
        { code: '\u00A0', label: 'No-Break Space' },
        { code: '\u115F', label: 'Hangul Choseong Filler' }
      ];
      let selectedChar = '\u3164';
      const presetButtons = document.querySelectorAll('button:not([disabled])');
      const cards = Array.from(presetButtons).filter(b => b.textContent && b.textContent.includes('U+'));
      const countInput = document.querySelector('input[type="number"]');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy invisible text'));
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'reset');

      cards.forEach((card, idx) => {
        card.onclick = () => {
          cards.forEach(c => c.classList.remove('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]'));
          card.classList.add('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]');
          if (presets[idx]) selectedChar = presets[idx].code;
        };
      });
      if (cards.length > 0) {
        cards[0].classList.add('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]');
      }

      if (copyBtn) {
        copyBtn.onclick = () => {
          const count = countInput ? Math.max(1, parseInt(countInput.value, 10) || 1) : 1;
          const payload = selectedChar.repeat(count);
          copyText(payload, copyBtn);
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (countInput) countInput.value = '1';
          selectedChar = '\u3164';
          cards.forEach((c, idx) => {
            if (idx === 0) c.classList.add('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]');
            else c.classList.remove('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]');
          });
        };
      }
      return;
    }

    // --- Special Tool: Glitch / Zalgo Text Generator ---
    if (ctx.path.includes('glitch-text-generator')) {
      const inputArea = document.querySelector('textarea');
      const rangeInput = document.querySelector('input[type="range"]');
      const intensitySpan = Array.from(document.querySelectorAll('span, div')).find(el => el.textContent && /Intensity\s*\d+/i.test(el.textContent));
      const previewBox = document.querySelector('div.bg-\\[var\\(--editor-bg\\)\\], div.p-6, div.font-mono.min-h-\\[100px\\]') ||
                         document.querySelector('.overflow-hidden.rounded-2xl div.p-6');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy glitch text'));
      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');

      const zalgoUp = ['\u0300','\u0301','\u0302','\u0303','\u0304','\u0305','\u0306','\u0307','\u0308','\u0309','\u030A','\u030B','\u030C','\u030D','\u030E','\u030F','\u0310','\u0311','\u0312','\u0313','\u0314','\u033D','\u0340','\u0341','\u0342','\u0343','\u0344','\u0346','\u034A','\u034B','\u034C','\u0350','\u0351','\u0352','\u0357','\u0358','\u035B','\u035D','\u035E','\u0360','\u0361'];
      const zalgoMid = ['\u0315','\u031B','\u0334','\u0335','\u0336','\u0337','\u0338','\u035C','\u0362'];
      const zalgoDown = ['\u0316','\u0317','\u0318','\u0319','\u031C','\u031D','\u031E','\u031F','\u0320','\u0324','\u0325','\u0326','\u0329','\u032A','\u032B','\u032C','\u032D','\u032E','\u032F','\u0330','\u0331','\u0332','\u0333','\u0339','\u033A','\u033B','\u033C','\u0345','\u0347','\u0348','\u0349','\u034D','\u034E','\u0353','\u0354','\u0355','\u0356','\u0359','\u035A'];

      function makeZalgo(txt, level) {
        if (!txt) return '';
        let res = '';
        for (let i = 0; i < txt.length; i++) {
          const c = txt[i];
          res += c;
          if (/\s/.test(c)) continue;
          const upCount = Math.floor(Math.random() * (level / 2 + 1));
          const midCount = Math.floor(Math.random() * (level / 3 + 1));
          const downCount = Math.floor(Math.random() * (level / 2 + 1));
          for (let u = 0; u < upCount; u++) res += zalgoUp[Math.floor(Math.random() * zalgoUp.length)];
          for (let m = 0; m < midCount; m++) res += zalgoMid[Math.floor(Math.random() * zalgoMid.length)];
          for (let d = 0; d < downCount; d++) res += zalgoDown[Math.floor(Math.random() * zalgoDown.length)];
        }
        return res;
      }

      let currentGlitch = '';
      function updateGlitch() {
        const val = inputArea ? inputArea.value : 'glitch';
        const level = rangeInput ? parseInt(rangeInput.value, 10) || 5 : 5;
        if (intensitySpan) {
          const numSpan = intensitySpan.querySelector('span') || intensitySpan;
          if (numSpan && numSpan !== intensitySpan) numSpan.textContent = level;
          else intensitySpan.textContent = `Intensity: ${level}`;
        }
        currentGlitch = makeZalgo(val || 'glitch', level);
        if (previewBox) previewBox.textContent = currentGlitch;
      }

      if (inputArea) inputArea.addEventListener('input', updateGlitch);
      if (rangeInput) rangeInput.addEventListener('input', updateGlitch);
      updateGlitch();

      if (clearBtn && inputArea) {
        clearBtn.onclick = () => {
          inputArea.value = '';
          updateGlitch();
        };
      }
      if (copyBtn) {
        copyBtn.onclick = () => copyText(currentGlitch, copyBtn);
      }
      return;
    }

    // --- Special Tool: Emoji Keyboard ---
    if (ctx.path.includes('emoji-keyboard')) {
      const emojiButtons = document.querySelectorAll('button.grid.aspect-square, button.text-2xl');
      emojiButtons.forEach(btn => {
        btn.onclick = () => {
          const emoji = btn.textContent.trim();
          if (emoji) copyText(emoji, btn);
        };
      });
      return;
    }

    // --- Standard Font Suites & Text Generators ---
    const inputArea = document.querySelector('textarea, input[type="text"]');
    if (!inputArea) return;

    const scriptMap = {
      A:'𝒜', B:'ℬ', C:'𝒞', D:'𝒟', E:'ℰ', F:'ℱ', G:'𝒢', H:'ℋ', I:'ℐ', J:'𝒥', K:'𝒦', L:'ℒ', M:'ℳ',
      N:'𝒩', O:'𝒪', P:'𝒫', Q:'𝒬', R:'ℛ', S:'𝒮', T:'𝒯', U:'𝒰', V:'𝒱', W:'𝒲', X:'𝒳', Y:'𝒴', Z:'𝒵',
      a:'𝒶', b:'𝒷', c:'𝒸', d:'𝒹', e:'ℯ', f:'𝒻', g:'ℊ', h:'𝒽', i:'𝒾', j:'𝒿', k:'𝓀', l:'𝓁', m:'𝓂',
      n:'𝓃', o:'ℴ', p:'𝓅', q:'𝓆', r:'𝓇', s:'𝓈', t:'𝓉', u:'𝓊', v:'𝓋', w:'𝓌', x:'𝓍', y:'𝓎', z:'𝓏'
    };
    const frakturMap = {
      A:'𝔄', B:'𝔅', C:'ℭ', D:'𝔇', E:'𝔈', F:'𝔉', G:'𝔊', H:'ℌ', I:'ℑ', J:'𝔍', K:'𝔎', L:'𝔏', M:'𝔐',
      N:'𝔑', O:'𝔒', P:'𝔓', Q:'𝔔', R:'ℜ', S:'𝔖', T:'𝔗', U:'𝔘', V:'𝔙', W:'𝔚', X:'𝔛', Y:'𝔜', Z:'ℨ',
      a:'𝔞', b:'𝔟', c:'𝔠', d:'𝔡', e:'𝔢', f:'𝔣', g:'𝔤', h:'𝔥', i:'𝔦', j:'𝔧', k:'𝔨', l:'𝔩', m:'𝔪',
      n:'𝔫', o:'𝔬', p:'𝔭', q:'𝔮', r:'𝔯', s:'𝔰', t:'𝔱', u:'𝔲', v:'𝔳', w:'𝔴', x:'𝔵', y:'𝔶', z:'𝔷'
    };
    const doubleMap = {
      A:'𝔸', B:'𝔹', C:'ℂ', D:'𝔻', E:'𝔼', F:'𝔽', G:'𝔾', H:'ℍ', I:'𝕀', J:'𝕁', K:'𝕂', L:'𝕃', M:'𝕄',
      N:'ℕ', O:'𝕆', P:'ℙ', Q:'ℚ', R:'ℝ', S:'𝕊', T:'𝕋', U:'𝕌', V:'𝕍', W:'𝕎', X:'𝕏', Y:'𝕐', Z:'ℤ',
      a:'𝕒', b:'𝕓', c:'𝕔', d:'𝕕', e:'𝕖', f:'𝕗', g:'𝕘', h:'𝕙', i:'𝕚', j:'𝕛', k:'𝕜', l:'𝕝', m:'𝕞',
      n:'𝕟', o:'𝕠', p:'𝕡', q:'𝕢', r:'𝕣', s:'𝕤', t:'𝕥', u:'𝕦', v:'𝕧', w:'𝕨', x:'𝕩', y:'𝕪', z:'𝕫',
      '0':'𝟘', '1':'𝟙', '2':'𝟚', '3':'𝟛', '4':'𝟜', '5':'𝟝', '6':'𝟞', '7':'𝟟', '8':'𝟠', '9':'𝟡'
    };
    const smallCapsMap = {
      a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ',
      n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ'
    };
    const bubbleFilledMap = {
      A:'🅐', B:'🅑', C:'🅒', D:'🅓', E:'🅔', F:'🅕', G:'🅖', H:'🅗', I:'🅘', J:'🅙', K:'🅚', L:'🅛', M:'🅜',
      N:'🅝', O:'🅞', P:'🅟', Q:'🅠', R:'🅡', S:'🅢', T:'🅣', U:'🅤', V:'🅥', W:'🅦', X:'🅧', Y:'🅨', Z:'🅩',
      a:'🅐', b:'🅑', c:'🅒', d:'🅓', e:'🅔', f:'🅕', g:'🅖', h:'🅗', i:'🅘', j:'🅙', k:'🅚', l:'🅛', m:'🅜',
      n:'🅝', o:'🅞', p:'🅟', q:'🅠', r:'🅡', s:'🅢', t:'🅣', u:'🅤', v:'🅥', w:'🅦', x:'🅧', y:'🅨', z:'🅩',
      '0':'⓿', '1':'➊', '2':'➋', '3':'➌', '4':'➍', '5':'➎', '6':'➏', '7':'➐', '8':'➑', '9':'➒'
    };
    const squareMap = {
      A:'🄰', B:'🄱', C:'🄲', D:'🄳', E:'🄴', F:'🄵', G:'🄶', H:'🄷', I:'🄸', J:'🄹', K:'🄺', L:'🄻', M:'🄼',
      N:'🄽', O:'🄾', P:'🄿', Q:'🅀', R:'🅁', S:'🅂', T:'🅃', U:'🅄', V:'🅅', W:'🅆', X:'🅇', Y:'🅈', Z:'🅉',
      a:'🄰', b:'🄱', c:'🄲', d:'🄳', e:'🄴', f:'🄵', g:'🄶', h:'🄷', i:'🄸', j:'🄹', k:'🄺', l:'🄻', m:'🄼',
      n:'🄽', o:'🄾', p:'🄿', q:'🅀', r:'🅁', s:'🅂', t:'🅃', u:'🅄', v:'🅅', w:'🅆', x:'🅇', y:'🅈', z:'🅉'
    };
    const squareFilledMap = {
      A:'🅰', B:'🅱', C:'🅲', D:'🅳', E:'🅴', F:'🅵', G:'🅶', H:'🅷', I:'🅸', J:'🅹', K:'🅺', L:'🅻', M:'🅼',
      N:'🅽', O:'🅾', P:'🅿', Q:'🆀', R:'🆁', S:'🆂', T:'🆃', U:'🆄', V:'🆅', W:'🆆', X:'🆇', Y:'🆈', Z:'🆉',
      a:'🅰', b:'🅱', c:'🅲', d:'🅳', e:'🅴', f:'🅵', g:'🅶', h:'🅷', i:'🅸', j:'🅹', k:'🅺', l:'🅻', m:'🅼',
      n:'🅽', o:'🅾', p:'🅿', q:'🆀', r:'🆁', s:'🆂', t:'🆃', u:'🆄', v:'🆅', w:'🆆', x:'🆇', y:'🆈', z:'🆉'
    };
    const upsideDownMap = {
      a:'ɐ', b:'q', c:'ɔ', d:'p', e:'ǝ', f:'ɟ', g:'ƃ', h:'ɥ', i:'ᴉ', j:'ɾ', k:'ʞ', l:'l', m:'ɯ',
      n:'u', o:'o', p:'d', q:'b', r:'ɹ', s:'s', t:'ʇ', u:'n', v:'ʌ', w:'ʍ', x:'x', y:'ʎ', z:'z',
      A:'∀', B:'𐐒', C:'Ɔ', D:'p', E:'Ǝ', F:'Ⅎ', G:'פ', H:'H', I:'I', J:'ſ', K:'ʞ', L:'˥', M:'W',
      N:'N', O:'O', P:'Ԁ', Q:'Ό', R:'ᴚ', S:'S', T:'⊥', U:'∩', V:'Λ', W:'M', X:'X', Y:'⅄', Z:'Z',
      '1':'Ɩ', '2':'ᄅ', '3':'Ɛ', '4':'ㄣ', '5':'ϛ', '6':'9', '7':'ㄥ', '8':'8', '9':'6', '0':'0',
      '.':'˙', ',':'\'', '\'':',', '"':',,', '?':'¿', '!':'¡'
    };
    const wingdingsMap = {
      A:'✌', B:'👌', C:'👍', D:'👎', E:'☜', F:'☞', G:'☝', H:'☟', I:'✋', J:'☺', K:'😐', L:'☹', M:'💣',
      N:'☠', O:'⚐', P:'🏱', Q:'✈', R:'☼', S:'💧', T:'❄', U:'🕈', V:'🕇', W:'🕆', X:'✡', Y:'☸', Z:'☯',
      a:'♋', b:'♌', c:'♍', d:'♎', e:'♏', f:'♐', g:'♑', h:'♒', i:'♓', j:'🙰', k:'🙵', l:'●', m:'❍',
      n:'■', o:'□', p:'◻', q:'❑', r:'❒', s:'⬧', t:'⧫', u:'◆', v:'❖', w:'⬥', x:'⌧', y:'⍓', z:'⌘',
      '0':'🄋', '1':'➀', '2':'➁', '3':'➂', '4':'➃', '5':'➄', '6':'➅', '7':'➆', '8':'➇', '9':'➈'
    };

    const styles = {
      bold: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D400);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D41A);
        if (c >= '0' && c <= '9') return String.fromCodePoint(c.charCodeAt(0) - 48 + 0x1D7CE);
        return c;
      }).join(''),
      boldSans: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D5D4);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D5EE);
        if (c >= '0' && c <= '9') return String.fromCodePoint(c.charCodeAt(0) - 48 + 0x1D7EC);
        return c;
      }).join(''),
      italic: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D434);
        if (c === 'h') return '\u210E';
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D44E);
        return c;
      }).join(''),
      italicSans: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D608);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D622);
        return c;
      }).join(''),
      boldItalic: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D468);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D482);
        return c;
      }).join(''),
      monospace: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1D670);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x1D68A);
        if (c >= '0' && c <= '9') return String.fromCodePoint(c.charCodeAt(0) - 48 + 0x1D7F6);
        return c;
      }).join(''),
      script: str => Array.from(str).map(c => scriptMap[c] || c).join(''),
      fraktur: str => Array.from(str).map(c => frakturMap[c] || c).join(''),
      double: str => Array.from(str).map(c => doubleMap[c] || c).join(''),
      bubble: str => Array.from(str).map(c => {
        if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x24B6);
        if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x24D0);
        if (c >= '1' && c <= '9') return String.fromCodePoint(c.charCodeAt(0) - 49 + 0x2460);
        if (c === '0') return '⓪';
        return c;
      }).join(''),
      bubbleFilled: str => Array.from(str).map(c => bubbleFilledMap[c] || c).join(''),
      square: str => Array.from(str).map(c => squareMap[c] || c).join(''),
      squareFilled: str => Array.from(str).map(c => squareFilledMap[c] || c).join(''),
      smallCaps: str => Array.from(str.toLowerCase()).map(c => smallCapsMap[c] || c).join(''),
      wide: str => Array.from(str).map(c => {
        const code = c.charCodeAt(0);
        if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xFEE0);
        if (code === 32) return '\u3000';
        return c;
      }).join(''),
      spaced: str => Array.from(str).join(' '),
      upsideDown: str => Array.from(str).map(c => upsideDownMap[c] || c).reverse().join(''),
      strike: str => Array.from(str).join('\u0336') + (str ? '\u0336' : ''),
      underline: str => Array.from(str).join('\u0332') + (str ? '\u0332' : ''),
      slash: str => Array.from(str).join('\u0338') + (str ? '\u0338' : ''),
      overline: str => Array.from(str).join('\u0305') + (str ? '\u0305' : ''),
      wingdings: str => Array.from(str).map(c => wingdingsMap[c] || c).join('')
    };

    const styleButtons = document.querySelectorAll('button.group, .divide-y > button, button[data-font]');
    function updateStyles() {
      const text = inputArea.value || 'Type something fancy';
      styleButtons.forEach((btn, idx) => {
        const previewEl = btn.querySelector('.break-words, .text-lg, span.text-lg, .font-bold') || btn;
        const labelEl = btn.querySelector('span.uppercase, span.text-\\[11px\\], span.font-semibold');
        const label = (labelEl ? labelEl.textContent : btn.textContent || '').trim().toLowerCase();

        let transformed = text;
        if (label.includes('sans') && label.includes('bold')) transformed = styles.boldSans(text);
        else if (label.includes('sans') && label.includes('italic')) transformed = styles.italicSans(text);
        else if (label.includes('bold') && label.includes('italic')) transformed = styles.boldItalic(text);
        else if (label.includes('bold')) transformed = styles.bold(text);
        else if (label.includes('italic')) transformed = styles.italic(text);
        else if (label.includes('script') || label.includes('cursive')) transformed = styles.script(text);
        else if (label.includes('fraktur') || label.includes('gothic')) transformed = styles.fraktur(text);
        else if (label.includes('double') || label.includes('struck')) transformed = styles.double(text);
        else if (label.includes('bubble') && (label.includes('fill') || label.includes('black'))) transformed = styles.bubbleFilled(text);
        else if (label.includes('bubble') || label.includes('circle')) transformed = styles.bubble(text);
        else if (label.includes('square') && (label.includes('fill') || label.includes('black'))) transformed = styles.squareFilled(text);
        else if (label.includes('square')) transformed = styles.square(text);
        else if (label.includes('small') || label.includes('caps')) transformed = styles.smallCaps(text);
        else if (label.includes('mono')) transformed = styles.monospace(text);
        else if (label.includes('wide') || label.includes('fullwidth') || label.includes('vapor')) transformed = styles.wide(text);
        else if (label.includes('spaced') || (label.includes('space') && !label.includes('mono'))) transformed = styles.spaced(text);
        else if (label.includes('upside') || label.includes('flip')) transformed = styles.upsideDown(text);
        else if (label.includes('strike')) transformed = styles.strike(text);
        else if (label.includes('under')) transformed = styles.underline(text);
        else if (label.includes('slash')) transformed = styles.slash(text);
        else if (label.includes('over')) transformed = styles.overline(text);
        else if (label.includes('glitch') || label.includes('zalgo')) transformed = makeZalgo(text, 3);
        else if (label.includes('wingding')) transformed = styles.wingdings(text);
        else {
          // Fallback sequential index
          const fallbackList = [
            styles.bold, styles.boldSans, styles.italic, styles.italicSans,
            styles.boldItalic, styles.script, styles.fraktur, styles.double,
            styles.monospace, styles.smallCaps, styles.bubble, styles.bubbleFilled,
            styles.square, styles.squareFilled, styles.wide, styles.spaced,
            styles.upsideDown, styles.strike, styles.underline, styles.slash,
            styles.overline, styles.wingdings
          ];
          const fn = fallbackList[idx] || styles.bold;
          transformed = fn(text);
        }

        if (previewEl && previewEl !== btn) previewEl.textContent = transformed;
        btn.onclick = () => copyText(transformed, btn);
      });
    }

    inputArea.addEventListener('input', updateStyles);
    updateStyles();

    const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        inputArea.value = '';
        updateStyles();
      });
    }
  }

  // ------------------------------------------
  // 12. DEV SUITE (Interactive Fallbacks)
  // ------------------------------------------

  registerSuite('setupFontSuite', setupFontSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
