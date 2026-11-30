(function () {
  'use strict';

  if (window.__hivlyI18nInit) return;
  window.__hivlyI18nInit = true;

  var STORAGE_KEY = 'hivly:lang';
  var DICT_CACHE = Object.create(null);

  var LANGUAGES = [
    { code: 'en', label: 'English', dir: 'ltr' },
    { code: 'es', label: 'Español', dir: 'ltr' },
    { code: 'hi', label: 'हिन्दी', dir: 'ltr' },
    { code: 'fr', label: 'Français', dir: 'ltr' },
    { code: 'de', label: 'Deutsch', dir: 'ltr' },
    { code: 'pt', label: 'Português', dir: 'ltr' },
    { code: 'ja', label: '日本語', dir: 'ltr' },
    { code: 'ar', label: 'العربية', dir: 'rtl' }
  ];

  var originalTextMap = new WeakMap();
  var originalPlaceholderMap = new WeakMap();
  var SKIP_TAGS = {
    SCRIPT: 1,
    STYLE: 1,
    NOSCRIPT: 1,
    CODE: 1,
    PRE: 1,
    KBD: 1,
    SVG: 1,
    TEXTAREA: 1,
    INPUT: 1,
    SELECT: 1,
    OPTION: 1,
    CANVAS: 1
  };

  function getSavedLang() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANGUAGES.some(function (l) { return l.code === saved; })) {
        return saved;
      }
    } catch (_) {}
    return 'en';
  }

  function saveLang(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (_) {}
  }

  function getLangMeta(code) {
    for (var i = 0; i < LANGUAGES.length; i++) {
      if (LANGUAGES[i].code === code) return LANGUAGES[i];
    }
    return LANGUAGES[0];
  }

  async function loadDictionary(langCode) {
    if (langCode === 'en') return null;
    if (DICT_CACHE[langCode]) return DICT_CACHE[langCode];
    try {
      var resp = await fetch('/js/i18n/' + encodeURIComponent(langCode) + '.json');
      if (!resp.ok) return null;
      var data = await resp.json();
      DICT_CACHE[langCode] = data;
      return data;
    } catch (_) {
      return null;
    }
  }

  function isSkippableNode(node) {
    var el = node.parentElement;
    while (el) {
      if (SKIP_TAGS[el.tagName]) return true;
      if (
        el.hasAttribute('data-no-translate') ||
        el.hasAttribute('contenteditable') ||
        (el.tagName === 'A' &&
          el.parentElement &&
          el.parentElement.parentElement &&
          el.parentElement.parentElement.tagName === 'HEADER' &&
          el.parentElement.firstElementChild === el) ||
        (el.className && typeof el.className === 'string' && el.className.indexOf('notranslate') !== -1)
      ) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function collectTextNodes() {
    var nodes = [];
    if (!document.body) return nodes;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var current;
    while ((current = walker.nextNode())) {
      if (isSkippableNode(current)) continue;
      var raw = originalTextMap.has(current) ? originalTextMap.get(current) : current.nodeValue;
      if (!raw) continue;
      var trimmed = raw.trim();
      if (trimmed.length < 2 || !/[A-Za-z]/.test(trimmed)) continue;
      if (!originalTextMap.has(current)) {
        originalTextMap.set(current, raw);
      }
      nodes.push(current);
    }
    return nodes;
  }

  function applyTranslationText(node, translatedCore) {
    var orig = originalTextMap.get(node);
    if (orig == null) return;
    var lead = orig.match(/^\s*/)[0];
    var trail = orig.match(/\s*$/)[0];
    node.nodeValue = lead + translatedCore + trail;
  }

  function translatePlaceholders(langCode, dict) {
    var inputs = document.querySelectorAll('input[placeholder], textarea[placeholder]');
    var placeholders = (dict && dict.placeholders) || {};
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (!originalPlaceholderMap.has(el)) {
        originalPlaceholderMap.set(el, el.getAttribute('placeholder') || '');
      }
      var orig = originalPlaceholderMap.get(el);
      if (langCode === 'en') {
        el.setAttribute('placeholder', orig);
      } else if (placeholders[orig]) {
        el.setAttribute('placeholder', placeholders[orig]);
      }
    }
  }

  var activeRunId = 0;

  async function applyLanguage(langCode) {
    var runId = ++activeRunId;
    var meta = getLangMeta(langCode);
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;

    var nodes = collectTextNodes();
    if (langCode === 'en') {
      for (var i = 0; i < nodes.length; i++) {
        var orig = originalTextMap.get(nodes[i]);
        if (orig != null) nodes[i].nodeValue = orig;
      }
      translatePlaceholders('en', null);
      return;
    }

    var dict = await loadDictionary(langCode);
    if (runId !== activeRunId || !dict) return;

    var exact = dict.exact || {};
    var prefixes = dict.prefixes || {};
    var prefixKeys = Object.keys(prefixes);

    for (var k = 0; k < nodes.length; k++) {
      var text = originalTextMap.get(nodes[k]).trim();
      if (exact[text]) {
        applyTranslationText(nodes[k], exact[text]);
        continue;
      }
      for (var p = 0; p < prefixKeys.length; p++) {
        var pref = prefixKeys[p];
        if (text.indexOf(pref) === 0) {
          var rest = text.slice(pref.length);
          applyTranslationText(nodes[k], prefixes[pref] + rest);
          break;
        }
      }
    }

    translatePlaceholders(langCode, dict);
  }

  function createLangIconSvg() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" class="lucide lucide-languages">' +
      '<path d="m5 8 6 6"></path>' +
      '<path d="m4 14 6-6 2-3"></path>' +
      '<path d="M2 5h12"></path>' +
      '<path d="M7 2h1"></path>' +
      '<path d="m22 22-5-10-5 10"></path>' +
      '<path d="M14 18h6"></path>' +
      '</svg>'
    );
  }

  function createChevronSvg() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" ' +
      'class="lucide lucide-chevron-down transition-transform duration-200 group-open/lang:rotate-180">' +
      '<path d="m6 9 6 6 6-6"></path>' +
      '</svg>'
    );
  }

  function createCheckSvg() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" ' +
      'class="lucide lucide-check text-[var(--accent-deep)]">' +
      '<path d="M20 6 9 17l-5-5"></path>' +
      '</svg>'
    );
  }

  function renderSwitcher(activeCode) {
    if (document.querySelector('details.lang-menu')) return;
    var header = document.querySelector('header');
    if (!header) return;
    var inner = header.firstElementChild;
    if (!inner) return;

    var mountTarget = inner.lastElementChild;
    if (!mountTarget) return;

    if (mountTarget.classList && mountTarget.classList.contains('hidden')) {
      mountTarget.classList.remove('hidden');
      mountTarget.classList.add('flex');
    }

    var activeMeta = getLangMeta(activeCode);
    var details = document.createElement('details');
    details.className = 'lang-menu group/lang relative notranslate';
    details.setAttribute('data-no-translate', 'true');

    var summary = document.createElement('summary');
    summary.className =
      'flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-white/10 [&::-webkit-details-marker]:hidden';
    summary.setAttribute('aria-label', 'Language');
    summary.innerHTML =
      createLangIconSvg() +
      '<span class="hidden sm:inline" data-lang-label>' +
      activeMeta.label +
      '</span>' +
      createChevronSvg();

    var panel = document.createElement('div');
    panel.className =
      'absolute right-0 z-50 mt-2 w-44 origin-top-right rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-2 text-[var(--ink)] shadow-[var(--shadow)]';
    panel.style.background = 'var(--paper, #18140c)';
    panel.style.color = 'var(--ink, #f5efe0)';
    panel.style.borderColor = 'var(--rule, #362d1c)';

    var ul = document.createElement('ul');
    ul.className = 'grid gap-0.5';

    function updateMenuItems(currentCode) {
      ul.innerHTML = '';
      var labelSpan = summary.querySelector('[data-lang-label]');
      if (labelSpan) labelSpan.textContent = getLangMeta(currentCode).label;

      LANGUAGES.forEach(function (lang) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        var isCurrent = lang.code === currentCode;
        btn.className =
          'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--paper-2)]' +
          (isCurrent ? ' font-semibold' : '');
        if (isCurrent) btn.setAttribute('aria-current', 'true');
        btn.innerHTML = '<span>' + lang.label + '</span>' + (isCurrent ? createCheckSvg() : '');
        btn.addEventListener('click', function () {
          saveLang(lang.code);
          updateMenuItems(lang.code);
          details.open = false;
          applyLanguage(lang.code);
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
    }

    updateMenuItems(activeCode);
    panel.appendChild(ul);
    details.appendChild(summary);
    details.appendChild(panel);
    mountTarget.appendChild(details);

    document.addEventListener('click', function (ev) {
      if (details.open && !details.contains(ev.target)) {
        details.open = false;
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && details.open) {
        details.open = false;
      }
    });
  }

  function mountProofOpenSourceCard() {
    if (location.pathname.replace(/\/+$/, '') !== '/proof') return;
    if (document.querySelector('.open-source-card')) return;
    var ol = document.querySelector('ol');
    if (!ol || !ol.parentElement) return;
    var card = document.createElement('aside');
    card.className = 'open-source-card';
    card.style.marginTop = '2rem';
    card.innerHTML =
      '<div>' +
      '<span class="panel-kicker">OPEN SOURCE · OGONLABS/HIVLY</span>' +
      '<h2>Don&#x27;t trust us? Read the code.</h2>' +
      '<p>Every tool on Hivly runs 100% in your browser with no hidden server. Don&#x27;t take our word for it — inspect the full source code on GitHub before you drop a single file.</p>' +
      '</div>' +
      '<a class="button button-ghost" href="https://github.com/OgonLabs/Hivly" target="_blank" rel="noopener noreferrer">' +
      '<svg class="github-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"></path></svg>' +
      'View on GitHub</a>';
    ol.parentElement.appendChild(card);
  }

  function boot() {
    mountProofOpenSourceCard();
    var lang = getSavedLang();
    renderSwitcher(lang);
    if (lang !== 'en') {
      applyLanguage(lang);
    }
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        if (!document.querySelector('details.lang-menu') && document.querySelector('header')) {
          renderSwitcher(getSavedLang());
        }
      });
      if (document.body) {
        obs.observe(document.body, { childList: true, subtree: true });
      }
      setTimeout(function () { obs.disconnect(); }, 5000);
    }
  }

  if (document.readyState === 'complete') {
    setTimeout(boot, 350);
  } else {
    window.addEventListener('load', function () {
      setTimeout(boot, 350);
    });
  }
})();
