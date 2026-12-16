/**
 * Hivly Universal Client Engine (Modular Bootstrap Core)
 * 100% private, client-side, zero-upload in-browser utilities.
 */
(function () {
  'use strict';

  // 1. Neutralize Astro hydration bundle errors & suppress tracking popups
  if (typeof window !== 'undefined') {
    window.Astro = window.Astro || {};
    window.Astro.load = function () { return Promise.resolve(); };
    try {
      localStorage.setItem('hivly-consent', 'granted');
    } catch (e) {}
  }

  function getToolContext() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    const parts = path.split('/').filter(Boolean);
    let category = '';
    let tool = '';

    if (parts.length === 1) {
      tool = parts[0];
      // Infer category from tool name
      if (/interest|mortgage|loan|apr|cd-|credit|debt|tax|salary|retirement|down-payment|inflation|investment|refinance|savings/i.test(tool)) category = 'finance';
      else if (/calorie|bmi|bmr|tdee|weight|body-fat|water-intake/i.test(tool)) category = 'health';
      else if (/converter|roman-numeral|number-base/i.test(tool)) category = 'convert';
      else if (/counter|case-converter|slugify|reverse-text/i.test(tool)) category = 'text';
      else if (/percentage|fraction|quadratic/i.test(tool)) category = 'math';
      else if (/stopwatch|timer|countdown|clock/i.test(tool)) category = 'time';
      else if (/font|fancy-text|bold-text/i.test(tool)) category = 'font';
      else if (/base64|json-|url-encode|uuid|hash/i.test(tool)) category = 'dev';
      else if (/color|palette|contrast/i.test(tool)) category = 'color';
      else if (/whiteboard|draw|mind-map/i.test(tool)) category = 'draw';
      else if (/qr-/i.test(tool)) category = 'qr';
    } else if (parts.length >= 2) {
      category = parts[0];
      tool = parts[1];
    }

    if (!category && host.includes('.')) {
      const sub = host.split('.')[0];
      if (sub !== 'www' && sub !== 'hivly') category = sub;
    }

    return { host, path, category, tool };
  }

  function setupGlobalThemeToggle() {
    try {
      const savedTheme = localStorage.getItem('hivly:theme');
      const isDark = savedTheme !== 'light';
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      if (document.getElementById('hivly-nav-theme-toggle')) return;

      const header = document.querySelector('header');
      if (!header) return;

      const rightCluster = header.querySelector('div.flex.items-center.gap-2, div.flex.items-center.gap-3, div.flex.items-center.gap-4, div:last-child');
      
      const toggleBtn = document.createElement('button');
      toggleBtn.id = 'hivly-nav-theme-toggle';
      toggleBtn.type = 'button';
      toggleBtn.className = 'hivly-theme-toggle ml-2';
      toggleBtn.setAttribute('aria-label', 'Toggle Dark/Light Mode');
      toggleBtn.title = 'Toggle Dark/Light Mode';

      function renderIcon(dark) {
        toggleBtn.innerHTML = dark
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
          : '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
      }

      renderIcon(document.documentElement.classList.contains('dark'));

      toggleBtn.onclick = (e) => {
        e.preventDefault();
        const currentlyDark = document.documentElement.classList.contains('dark');
        const nextDark = !currentlyDark;
        if (nextDark) {
          document.documentElement.classList.add('dark');
          try { localStorage.setItem('hivly:theme', 'dark'); } catch(err){}
        } else {
          document.documentElement.classList.remove('dark');
          try { localStorage.setItem('hivly:theme', 'light'); } catch(err){}
        }
        renderIcon(nextDark);
      };

      if (rightCluster && rightCluster !== header) {
        rightCluster.appendChild(toggleBtn);
      } else {
        header.appendChild(toggleBtn);
      }
    } catch (e) {
      // Theme toggle mounting fallback
    }
  }


  const SUITE_CACHE_BUSTER = '20261125-v1';
  const suites = Object.create(null);
  const loadedBundles = new Map();
  let engineReadyResolve = null;

  if (typeof window !== 'undefined') {
    window.__hivlyLoadedBundles = [];
    window.__hivlyEngineReady = new Promise((resolve) => {
      engineReadyResolve = resolve;
    });
  }

  function registerSuite(name, fn) {
    if (name && typeof fn === 'function') {
      suites[name] = fn;
    }
  }

  function runSuite(name, ...args) {
    const fn = suites[name];
    if (typeof fn === 'function') {
      return fn(...args);
    }
    return undefined;
  }

  function loadBundle(name) {
    if (!name) return Promise.resolve();
    if (loadedBundles.has(name)) return loadedBundles.get(name);
    const p = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = '/js/suites/' + name + '.js?v=' + SUITE_CACHE_BUSTER;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = (err) => {
        console.warn('[hivly] Suite bundle failed to load:', name, err);
        resolve();
      };
      document.head.appendChild(s);
    });
    loadedBundles.set(name, p);
    return p;
  }

  function getBundlesForContext(ctx) {
    const bundles = [];
    const seen = new Set();
    const add = (b) => {
      if (b && !seen.has(b)) {
        seen.add(b);
        bundles.push(b);
      }
    };

    const path = ctx.path || '';
    const cat = ctx.category || '';
    const hasArea = !!document.getElementById('tool-interactive-area');

    if (hasArea) {
      const needsVisual =
        path.includes('lyric-video-generator') ||
        ['dev', 'signature', 'font', 'tools', 'qr', 'print', 'draw', 'brain', 'play'].includes(cat);
      if (needsVisual) add('visual-previews');
      add('dynamic-tools');
    }

    switch (cat) {
      case 'text':
        add('text');
        break;
      case 'font':
        add('font');
        break;
      case 'convert':
        add('convert');
        break;
      case 'math':
        add('math');
        break;
      case 'date':
        add('date');
        break;
      case 'finance':
        add('finance');
        break;
      case 'health':
        add('health');
        break;
      case 'cook':
        add('cook');
        break;
      case 'brain':
        add('brain');
        break;
      case 'test':
        add('test-device');
        break;
      case 'fence':
        add('fence');
        break;
      case 'tools':
        add('tools');
        break;
      case 'dev':
        add('dev');
        add('mermaid');
        if (path.includes('qr-code-generator')) add('qr');
        break;
      case 'color':
        add('color');
        break;
      case 'ai':
        add('ai');
        break;
      case 'time':
        add('time');
        break;
      case 'qr':
        add('qr');
        break;
      case 'draw':
        add('draw');
        add('mermaid');
        break;
      case 'play':
        add('play');
        break;
      case 'game':
        add('games');
        break;
      case 'excel':
        add('excel');
        break;
      case 'files':
        add('files');
        break;
      case 'pdf':
        add('pdf');
        break;
      case 'study':
        add('study');
        if (path.includes('percentage-calculator')) add('finance');
        break;
      case 'print':
        add('print');
        break;
      case '3d':
      case 'invoice':
      case 'resume':
        add('career-3d');
        break;
      case 'recovery':
        add('recovery');
        break;
      default:
        break;
    }

    if (path.includes('password-generator')) add('play');
    add('common-fallbacks');
    return bundles;
  }

  function phase4bHelpers(island) {
    function renderIslandResults(heroLabel, heroValue, pairs, extraHtml = '') {
      const dts = Array.from(island.querySelectorAll('dt'));
      if (dts.length && pairs && pairs.length) {
        pairs.forEach(([k, v], idx) => {
          const match = dts.find(dt => dt.textContent.trim().toLowerCase().includes(k.toLowerCase())) || dts[idx];
          const dd = match && match.nextElementSibling;
          if (dd && dd.tagName === 'DD') dd.textContent = String(v);
        });
      }
      const heroCandidates = Array.from(island.querySelectorAll('p, div')).filter(el =>
        !el.querySelector('input, select, textarea, button, dl') &&
        /text-(3xl|4xl|5xl)/.test(el.className || '')
      );
      if (heroCandidates.length) {
        heroCandidates[0].textContent = String(heroValue);
        if (dts.length && !extraHtml) return;
      }
      let box = island.querySelector('#hivly-live-results');
      if (!box) {
        box = document.createElement('div');
        box.id = 'hivly-live-results';
        box.className = 'mt-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4';
        const wrap = island.firstElementChild || island;
        wrap.appendChild(box);
      }
      box.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${escapeHtml(heroLabel)}</div>
          <div class="mt-1 text-2xl sm:text-3xl font-extrabold text-[var(--accent)]">${escapeHtml(String(heroValue))}</div>
        </div>
        ${pairs && pairs.length ? `<dl class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">${pairs.map(([k, v]) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)] font-semibold">${escapeHtml(k)}</dt><dd class="mt-1 text-sm font-bold text-[var(--ink)] font-mono">${escapeHtml(String(v))}</dd></div>`).join('')}</dl>` : ''}
        ${extraHtml}`;
    }

    function wirePressedGroups(onChange) {
      island.querySelectorAll('button[aria-pressed]').forEach(btn => {
        if (btn.dataset.hivlyPressedBound) return;
        btn.dataset.hivlyPressedBound = '1';
        btn.addEventListener('click', () => {
          const parent = btn.parentElement;
          if (parent) {
            parent.querySelectorAll('button[aria-pressed]').forEach(sib => {
              const active = sib === btn;
              sib.setAttribute('aria-pressed', active ? 'true' : 'false');
              sib.classList.toggle('bg-[var(--accent)]', active);
              sib.classList.toggle('text-[var(--accent-ink)]', active);
              sib.classList.toggle('text-[var(--muted)]', !active);
            });
          }
          onChange();
        });
      });
    }

    function getPressedText(groupIdx = 0) {
      const groups = [];
      island.querySelectorAll('button[aria-pressed]').forEach(b => {
        if (b.parentElement && !groups.includes(b.parentElement)) groups.push(b.parentElement);
      });
      const g = groups[groupIdx];
      const active = g && g.querySelector('button[aria-pressed="true"]');
      return active ? active.textContent.trim() : '';
    }

    return { renderIslandResults, wirePressedGroups, getPressedText };
  }

  function setupToolsDropdownLayout() {
    const tints = [
      ['var(--tint-amber)', '#f59e0b'],
      ['var(--tint-teal)', '#14b8a6'],
      ['var(--tint-sky)', '#38bdf8'],
      ['var(--tint-violet)', '#a855f7'],
      ['var(--tint-rose)', '#f43f5e'],
      ['var(--tint-sage)', '#22c55e'],
      ['var(--tint-coral)', '#f97316']
    ];
    document.querySelectorAll('header details ul').forEach((ul) => {
      ul.querySelectorAll('li a > span:first-child').forEach((badge, idx) => {
        const [bg, fg] = tints[idx % tints.length];
        badge.classList.remove('bg-[var(--card)]', 'text-gray-700', 'text-[var(--on-tint)]');
        badge.style.setProperty('background', bg, 'important');
        badge.style.setProperty('color', fg, 'important');
      });
      if (ul.querySelectorAll('li').length < 6) return;
      const panel = ul.closest('div[class*="absolute"], div[class*="rounded"]');
      if (panel) {
        panel.style.width = 'min(92vw, 680px)';
        panel.style.maxHeight = '72vh';
        panel.style.overflowY = 'auto';
      }
      ul.style.display = 'grid';
      ul.style.gridTemplateColumns = 'repeat(auto-fill, minmax(195px, 1fr))';
      ul.style.gap = '4px 8px';
      ul.style.maxHeight = '64vh';
      ul.style.overflowY = 'auto';
    });
  }

  async function init() {
    setupGlobalThemeToggle();
    setupToolsDropdownLayout();
    if (window.location.pathname === '/guides' || window.location.pathname.startsWith('/guides/')) {
      setupGlobalUtilities();
      setupToolReportingSystem({ category: 'guides', tool: 'guide' });
      if (engineReadyResolve) engineReadyResolve([]);
      return;
    }
    setupCodeMirrorFallbacks();
    setupGlobalUtilities();
    setupLiveStatusHelpers();
    const ctx = getToolContext();
    setupToolReportingSystem(ctx);

    const bundles = getBundlesForContext(ctx);
    await Promise.all(bundles.map(loadBundle));
    setupToolsDropdownLayout();
    if (typeof window !== 'undefined') {
      window.__hivlyLoadedBundles = bundles.slice();
    }

    if (runSuite('setupVisualPreviewSuites', ctx)) {
      runSuite('setupUniversalButtonsAndForms', ctx);
      if (engineReadyResolve) engineReadyResolve(bundles);
      return;
    }

    runSuite('setupPhase4Health', ctx);
    runSuite('setupPhase4Dev', ctx);
    runSuite('setupPhase4Text', ctx);
    runSuite('setupCareerAnd3dSuites', ctx);

    runSuite('setupPhase4BText', ctx);
    runSuite('setupPhase4BTest', ctx);
    runSuite('setupPhase4BCook', ctx);
    runSuite('setupPhase4BDate', ctx);
    runSuite('setupPhase4BFence', ctx);
    runSuite('setupPhase4BColor', ctx);
    runSuite('setupPhase4BStudy', ctx);
    runSuite('setupPhase4BPrint', ctx);
    runSuite('setupPhase4BFinance', ctx);
    runSuite('setupPhase4BHealth', ctx);
    runSuite('setupPhase4BFiles', ctx);
    runSuite('setupPhase4BAi', ctx);

    runSuite('setupPhase4CDevSuite', ctx);

    if (runSuite('recovery', ctx)) {
      if (engineReadyResolve) engineReadyResolve(bundles);
      return;
    }

    runSuite('setupTextSuite', ctx);
    runSuite('setupFontSuite', ctx);
    runSuite('setupDevSuite', ctx);
    runSuite('setupColorSuite', ctx);
    runSuite('setupTimeSuite', ctx);
    runSuite('setupConvertSuite', ctx);
    runSuite('setupMathSuite', ctx);
    runSuite('setupDateSuite', ctx);
    runSuite('setupFinanceSuite', ctx);
    runSuite('setupHealthSuite', ctx);
    runSuite('setupCookSuite', ctx);
    runSuite('setupTestBrainSuite', ctx);
    runSuite('setupDeviceTestSuite', ctx);
    runSuite('setupFenceSuite', ctx);
    runSuite('setupToolsSuite', ctx);
    runSuite('setupQrSuite', ctx);
    runSuite('setupDrawSuite', ctx);
    runSuite('setupPlaySuite', ctx);
    runSuite('setupExcelSuite', ctx);
    runSuite('setupFilesSuite', ctx);
    runSuite('setupPdfSuite', ctx);
    runSuite('setupGamesSuite', ctx);
    setupToolsDropdownLayout();
    runSuite('setupDynamicToolsEngine', ctx);
    runSuite('setupAiSuite', ctx);
    runSuite('setupUniversalButtonsAndForms', ctx);
    runSuite('setupPhase7LivePerfection', ctx);

    if (engineReadyResolve) engineReadyResolve(bundles);
  }

  // Inject native textarea into empty CodeMirror containers
  function setupCodeMirrorFallbacks() {
    const cms = document.querySelectorAll('.cm-brand');
    cms.forEach((cm, idx) => {
      if (!cm.querySelector('textarea')) {
        const ta = document.createElement('textarea');
        ta.className = 'w-full h-full min-h-[300px] p-4 font-mono text-sm bg-transparent outline-none resize-y text-[var(--ink)] placeholder:text-[var(--muted)]';
        ta.placeholder = idx === 0 ? 'Paste or type content here...' : 'Output will appear here...';
        ta.spellcheck = false;
        cm.appendChild(ta);
      }
    });
  }

  // Global Utilities (Copy, Download, Bookmarking, Menu Styling & Normalization)
  function setupGlobalUtilities() {

    // Inject menu stylesheet for solid white background, clean contrast, and smooth animation
    if (!document.getElementById('hivly-menu-style')) {
      const style = document.createElement('style');
      style.id = 'hivly-menu-style';
      style.textContent = `
        html:not(.dark) details.tools-menu > div,
        html:not(.dark) .tools-menu > div {
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #111827 !important;
          border-color: #e5e7eb !important;
        }
        html.dark details.tools-menu > div,
        html.dark .tools-menu > div {
          background-color: #1a150b !important;
          background: #1a150b !important;
          color: #f9f5eb !important;
          border-color: rgba(251, 187, 31, 0.2) !important;
          box-shadow: 0 20px 50px -12px rgba(15, 30, 55, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.06) !important;
        }
        details.tools-menu[open] > div {
          animation: hivlyMenuFadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes hivlyMenuFadeIn {
          from {
            opacity: 0;
            transform: scale(0.97) translateY(-4px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        html:not(.dark) details.tools-menu > div p,
        html:not(.dark) .tools-menu > div p {
          color: #4b5563 !important;
          font-weight: 700 !important;
        }
        html:not(.dark) details.tools-menu > div a,
        html:not(.dark) .tools-menu > div a {
          color: #111827 !important;
          text-decoration: none !important;
        }
        html:not(.dark) details.tools-menu > div a:hover,
        html:not(.dark) .tools-menu > div a:hover {
          background-color: #f3f4f6 !important;
          color: #000000 !important;
        }
        html:not(.dark) details.tools-menu > div span,
        html:not(.dark) .tools-menu > div span {
          color: #6b7280 !important;
        }
        html.dark details.tools-menu > div p,
        html.dark .tools-menu > div p {
          color: #fbbb1f !important;
          font-weight: 700 !important;
        }
        html.dark details.tools-menu > div a,
        html.dark .tools-menu > div a {
          color: #f5efe0 !important;
          text-decoration: none !important;
        }
        html.dark details.tools-menu > div a:hover,
        html.dark .tools-menu > div a:hover {
          background-color: #272115 !important;
          color: #fbbb1f !important;
        }
        html.dark details.tools-menu > div span,
        html.dark .tools-menu > div span {
          color: #b5ac9a !important;
        }
      `;
      document.head.appendChild(style);
    }

    // Auto-close details.tools-menu when clicking outside
    document.addEventListener('click', function (e) {
      const openMenus = document.querySelectorAll('details.tools-menu[open]');
      openMenus.forEach(menu => {
        if (!menu.contains(e.target)) {
          menu.removeAttribute('open');
        }
      });

      const btn = e.target.closest('button');
      if (!btn) return;
      const txt = (btn.textContent || '').trim();
      if (txt.includes('Bookmark this page')) {
        e.preventDefault();
        alert('Press ' + (navigator.userAgent.includes('Mac') ? 'Cmd + D' : 'Ctrl + D') + ' to bookmark this tool in your browser!');
      }
    });
  }


  // ==========================================
  // TOOL ISSUE REPORTING SYSTEM WITH DEVICE METADATA
  // ==========================================
  function setupToolReportingSystem(ctx) {
    if (window.__hivly_reporting_initialized) return;
    window.__hivly_reporting_initialized = true;

    function collectDeviceMetadata() {
      const screen = window.screen || {};
      const nav = window.navigator || {};
      const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
      return {
        url: window.location.href,
        pathname: window.location.pathname,
        referrer: document.referrer || '',
        userAgent: nav.userAgent || 'Unknown',
        platform: nav.platform || (nav.userAgentData && nav.userAgentData.platform) || 'Unknown',
        language: nav.language || (nav.languages && nav.languages.join(', ')) || 'en',
        screenResolution: `${screen.width || 0}x${screen.height || 0} (${screen.colorDepth || 24}-bit)`,
        viewport: `${window.innerWidth || 0}x${window.innerHeight || 0}`,
        devicePixelRatio: window.devicePixelRatio || 1,
        touchSupport: ('ontouchstart' in window) || (nav.maxTouchPoints > 0),
        colorScheme: (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light',
        timezone: (Intl && Intl.DateTimeFormat) ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC',
        timestamp: new Date().toISOString(),
        hardwareConcurrency: nav.hardwareConcurrency || 'N/A',
        deviceMemory: nav.deviceMemory ? `${nav.deviceMemory} GB` : 'N/A',
        connectionType: conn ? (conn.effectiveType || conn.type || 'N/A') : 'N/A'
      };
    }

    // Modal Builder
    function ensureModal() {
      let modal = document.getElementById('hivly-report-modal');
      if (modal) return modal;

      modal = document.createElement('div');
      modal.id = 'hivly-report-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'hivly-report-title');
      modal.className = 'fixed inset-0 z-[9999] hidden flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity';
      modal.innerHTML = `
        <div style="max-height:calc(100vh - 96px);margin-top:56px;overflow-y:auto;" class="relative w-full max-w-lg rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 sm:p-6 shadow-2xl text-[var(--ink)] space-y-4 max-h-[90vh] overflow-y-auto">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 id="hivly-report-title" class="text-base sm:text-lg font-bold flex items-center gap-2 text-[var(--ink)]">
                <svg class="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
                Report an Issue with this Tool
              </h3>
              <p id="hivly-report-tool-path" class="text-xs font-mono text-[var(--muted)] truncate max-w-xs sm:max-w-sm mt-0.5"></p>
            </div>
            <button id="hivly-report-close-btn" type="button" aria-label="Close report modal" class="grid h-8 w-8 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--rule)] hover:text-[var(--ink)] transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
            </button>
          </div>

          <!-- Status banner -->
          <div id="hivly-report-status" class="hidden p-3 rounded-xl text-xs font-semibold"></div>

          <!-- Form -->
          <form id="hivly-report-form" class="space-y-3.5">
            <input type="text" id="hivly-report-honeypot" name="website" tabindex="-1" autocomplete="off" style="display:none !important;" />

            <div>
              <label for="hivly-report-category" class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Issue Category</label>
              <select id="hivly-report-category" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-medium text-[var(--ink)] focus:border-amber-500 focus:outline-none">
                <option value="broken_button">Broken button / doesn't respond</option>
                <option value="incorrect_output">Wrong calculation / incorrect result</option>
                <option value="visual_defect">Visual / layout / styling defect</option>
                <option value="performance">Performance / freezing / slow</option>
                <option value="feature_request">Feature request / suggestion</option>
                <option value="other">Other issue</option>
              </select>
            </div>

            <div>
              <label for="hivly-report-message" class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                What went wrong? <span class="text-rose-500">*</span>
              </label>
              <textarea id="hivly-report-message" rows="3" required placeholder="Describe what happened, what you expected, or steps to reproduce..." class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm text-[var(--ink)] placeholder-[var(--muted)] focus:border-amber-500 focus:outline-none resize-y"></textarea>
            </div>

            <div>
              <label for="hivly-report-email" class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Your Email <span class="text-[var(--muted)] font-normal text-[11px]">(optional, if you would like a follow-up)</span>
              </label>
              <input type="email" id="hivly-report-email" placeholder="you@example.com" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm text-[var(--ink)] placeholder-[var(--muted)] focus:border-amber-500 focus:outline-none" />
            </div>

            <!-- Privacy & Device Metadata Box -->
            <div class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--ink)] space-y-1.5">
              <div class="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                Privacy &amp; Diagnostic Device Metadata Notice
              </div>
              <p class="leading-relaxed text-[var(--muted)]">
                To help us reproduce and fix this defect across different screen sizes and operating systems, your device diagnostic metadata (browser, OS, viewport, screen resolution, and tool URL) will be transmitted with this report. This diagnostic data is kept confidential, <strong>never sold</strong>, and is permanently deleted once the issue is resolved.
              </p>
              <details class="text-[11px] text-[var(--muted)] pt-1">
                <summary class="cursor-pointer font-semibold text-amber-600 dark:text-amber-400 hover:underline">View technical metadata to be sent</summary>
                <pre id="hivly-report-metadata-preview" class="mt-2 p-2 rounded-lg bg-black/10 dark:bg-black/30 font-mono overflow-x-auto text-[10px] leading-tight text-[var(--ink)]"></pre>
              </details>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center justify-end gap-3 pt-2 border-t border-[var(--rule)]">
              <button id="hivly-report-cancel-btn" type="button" class="px-4 py-2 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors">
                Cancel
              </button>
              <button id="hivly-report-submit-btn" type="submit" class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-sm font-bold shadow transition-all flex items-center gap-2">
                <span>Submit Report</span>
              </button>
            </div>
          </form>
        </div>
      `;

      document.body.appendChild(modal);

      // Wire close handlers
      const closeBtn = modal.querySelector('#hivly-report-close-btn');
      const cancelBtn = modal.querySelector('#hivly-report-cancel-btn');
      const close = () => modal.classList.add('hidden');

      if (closeBtn) closeBtn.onclick = close;
      if (cancelBtn) cancelBtn.onclick = close;
      modal.onclick = (e) => { if (e.target === modal) close(); };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
          close();
          return;
        }
        if ((e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
          const t = e.target;
          const isInput = t && (/^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName) || t.isContentEditable);
          if (!isInput || (e.metaKey || e.ctrlKey)) {
            const btn = document.querySelector('button[aria-label*="Search"], #cmdk-trigger, header nav div:nth-child(2) button');
            if (btn || document.querySelector('#hivly-cmdk-modal')) {
              e.preventDefault();
              if (typeof window.__hivlyOpenSearch === 'function') {
                window.__hivlyOpenSearch();
              } else if (btn) {
                btn.click();
              }
              const inp = document.querySelector('#cmdk-input');
              if (inp) setTimeout(() => inp.focus(), 40);
            }
          }
        }
      });

      // Wire form submission
      const form = modal.querySelector('#hivly-report-form');
      const statusEl = modal.querySelector('#hivly-report-status');
      const submitBtn = modal.querySelector('#hivly-report-submit-btn');

      if (form) {
        form.onsubmit = async (e) => {
          e.preventDefault();
          const category = modal.querySelector('#hivly-report-category').value;
          const message = modal.querySelector('#hivly-report-message').value.trim();
          const email = modal.querySelector('#hivly-report-email').value.trim();
          const honeypot = modal.querySelector('#hivly-report-honeypot').value;

          if (!message || message.length < 5) {
            statusEl.className = 'p-3 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-500 border border-rose-500/30';
            statusEl.textContent = 'Please describe the issue with at least 5 characters.';
            statusEl.classList.remove('hidden');
            return;
          }

          submitBtn.disabled = true;
          submitBtn.classList.add('opacity-50');
          submitBtn.innerHTML = `
            <svg class="animate-spin w-4 h-4 mr-1 text-white inline" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            Submitting...
          `;

          try {
            const metadata = collectDeviceMetadata();
            const res = await fetch('/api/report', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ category, message, email, website: honeypot, metadata })
            });

            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
              statusEl.className = 'p-3 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30';
              statusEl.textContent = `✓ Report received successfully (Ref: ${data.id || 'received'}). Thank you for helping us improve!`;
              statusEl.classList.remove('hidden');
              form.reset();
              setTimeout(() => {
                close();
                statusEl.classList.add('hidden');
              }, 2500);
            } else {
              statusEl.className = 'p-3 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-500 border border-rose-500/30';
              statusEl.textContent = data.error || 'Failed to submit report. Please try again later.';
              statusEl.classList.remove('hidden');
            }
          } catch (err) {
            statusEl.className = 'p-3 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-500 border border-rose-500/30';
            statusEl.textContent = 'Network error while submitting report. Please try again.';
            statusEl.classList.remove('hidden');
          } finally {
            submitBtn.disabled = false;
            submitBtn.classList.remove('opacity-50');
            submitBtn.innerHTML = `<span>Submit Report</span>`;
          }
        };
      }

      return modal;
    }

    function openModal() {
      const modal = ensureModal();
      const metadata = collectDeviceMetadata();
      const previewEl = modal.querySelector('#hivly-report-metadata-preview');
      if (previewEl) previewEl.textContent = JSON.stringify(metadata, null, 2);

      const pathEl = modal.querySelector('#hivly-report-tool-path');
      if (pathEl) pathEl.textContent = window.location.pathname;

      const statusEl = modal.querySelector('#hivly-report-status');
      if (statusEl) statusEl.classList.add('hidden');

      modal.classList.remove('hidden');
      const msg = modal.querySelector('#hivly-report-message');
      if (msg) setTimeout(() => msg.focus(), 50);
    }

    // 1. Inject trigger button in bottom action bar (next to bookmark button)
    const actionBars = Array.from(document.querySelectorAll('.border-t'));
    actionBars.forEach(bar => {
      const bookmarkBtn = Array.from(bar.querySelectorAll('button')).find(b => (b.textContent || '').includes('Bookmark this page'));
      if (bookmarkBtn && !bar.querySelector('.hivly-report-trigger')) {
        const reportBtn = document.createElement('button');
        reportBtn.type = 'button';
        reportBtn.className = 'hivly-report-trigger inline-flex items-center gap-1.5 font-semibold text-[var(--on-navy-muted)] hover:text-amber-500 transition-colors cursor-pointer text-sm';
        reportBtn.innerHTML = `
          <svg class="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
          <span>Report an issue</span>
        `;
        reportBtn.onclick = (e) => {
          e.preventDefault();
          openModal();
        };
        bookmarkBtn.parentElement.appendChild(reportBtn);
      }
    });

    // 2. Inject floating button on tool pages
    const hasIsland = document.querySelector('astro-island');
    const isTool = ctx && (ctx.tool || ctx.category || window.location.pathname !== '/');
    if ((hasIsland || isTool) && !document.getElementById('hivly-floating-report')) {
      const floatBtn = document.createElement('button');
      floatBtn.id = 'hivly-floating-report';
      floatBtn.type = 'button';
      floatBtn.setAttribute('aria-label', 'Report an issue with this tool');
      floatBtn.style.cssText = 'position:fixed !important; bottom:16px !important; right:16px !important; top:auto !important; left:auto !important; z-index:9990 !important;';
      floatBtn.className = 'hivly-report-trigger inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--rule)] bg-[var(--card)]/90 backdrop-blur text-xs font-semibold text-[var(--muted)] hover:text-amber-500 hover:border-amber-500/50 shadow-md transition-all cursor-pointer';
      floatBtn.innerHTML = `
        <svg class="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>
        <span>Report issue</span>
      `;
      floatBtn.onclick = (e) => {
        e.preventDefault();
        openModal();
      };
      document.body.appendChild(floatBtn);
    }

    // Expose open function globally for direct triggers
    window.openHivlyReportModal = openModal;
  }


    function copyText(str, btn) {
    if (!str && str !== 0) return;
    str = String(str);
    if (!navigator.clipboard) {
      const ta = document.createElement('textarea');
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } else {
      navigator.clipboard.writeText(str).catch(() => {});
    }
    if (btn) {
      const orig = btn.innerHTML;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.innerHTML = orig; }, 1500);
    }
  }

  function ensureExtension(filename, defaultExt = 'txt', mimeType = '') {
    if (!filename || typeof filename !== 'string') filename = 'hivly-export';
    filename = filename.replace(/[/\\?%*:|"<>]/g, '_').trim().replace(/\.+$/, '');
    if (/\.[a-z0-9]{2,5}$/i.test(filename)) return filename;
    let ext = defaultExt;
    const mt = (mimeType || '').toLowerCase();
    if (mt.includes('png')) ext = 'png';
    else if (mt.includes('jpeg') || mt.includes('jpg')) ext = 'jpg';
    else if (mt.includes('pdf')) ext = 'pdf';
    else if (mt.includes('svg')) ext = 'svg';
    else if (mt.includes('json')) ext = 'json';
    else if (mt.includes('csv')) ext = 'csv';
    else if (mt.includes('zip')) ext = 'zip';
    else if (mt.includes('wav')) ext = 'wav';
    else if (mt.includes('webm')) ext = 'webm';
    else if (mt.includes('html')) ext = 'html';
    else if (mt.includes('sql')) ext = 'sql';
    else if (mt.includes('xml')) ext = 'xml';
    return `${filename}.${ext}`;
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;
    filename = ensureExtension(filename, 'bin', blob.type || '');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function downloadFile(content, filename, type) {
    if (content === undefined || content === null) return;
    type = type || 'text/plain;charset=utf-8';
    filename = ensureExtension(filename, 'txt', type);
    const blob = new Blob([content], { type });
    downloadBlob(blob, filename);
  }

  // Vector print helper using isolated hidden iframe for document fidelity
  function printStyledDocument(sheetEl, title = 'Document') {
    if (!sheetEl) return window.print();
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4; margin: 0; }
      body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #ffffff; color: #0f172a; }
      * { box-sizing: border-box; }
      svg { max-width: 100%; height: auto; }
    </style></head><body>${sheetEl.outerHTML || sheetEl.innerHTML}</body></html>`);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => iframe.remove(), 1500);
    }, 300);
  }
  window.printStyledDocument = printStyledDocument;

  function formatUrl(url) {
    if (!url) return '';
    url = String(url).trim();
    if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url) && !/^tel:/i.test(url)) {
      return 'https://' + url;
    }
    return url;
  }

  async function ensureHtml2Canvas() {
    if (window.html2canvas) return window.html2canvas;
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/html2canvas.min.js';
      s.onload = () => resolve(window.html2canvas);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function ensurePdfLib() {
    if (window.PDFLib) return window.PDFLib;
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/pdf-lib.min.js';
      s.onload = () => resolve(window.PDFLib);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  window.ensureHtml2Canvas = ensureHtml2Canvas;
  window.ensurePdfLib = ensurePdfLib;

  // 100% Exact Element-to-PDF Generator: Captures the rendered DOM with exact CSS styling,
  // supports multi-page A4 splitting, and embeds active clickable PDF link annotations for all <a> tags.
  async function exportExactElementPdf(sheetEl, filename, title = 'Document') {
    if (!sheetEl) return;
    try {
      await ensureHtml2Canvas();
      await ensurePdfLib();
      const { PDFDocument, PDFName, PDFString } = window.PDFLib;

      // Off-screen clean A4 staging wrapper to eliminate preview card borders, shadows, and rounded corners
      const printWrapper = document.createElement('div');
      printWrapper.style.position = 'fixed';
      printWrapper.style.left = '-9999px';
      printWrapper.style.top = '0';
      printWrapper.style.width = '794px';
      printWrapper.style.backgroundColor = '#ffffff';
      printWrapper.style.borderRadius = '0';
      printWrapper.style.border = 'none';
      printWrapper.style.boxShadow = 'none';
      printWrapper.style.margin = '0';
      printWrapper.style.padding = '0';
      printWrapper.style.zIndex = '-9999';
      printWrapper.style.overflow = 'visible';

      const clone = sheetEl.cloneNode(true);
      clone.style.width = '794px';
      clone.style.minHeight = '1123px';
      clone.style.borderRadius = '0';
      clone.style.border = 'none';
      clone.style.boxShadow = 'none';
      clone.style.margin = '0';
      clone.style.backgroundColor = '#ffffff';
      printWrapper.appendChild(clone);
      document.body.appendChild(printWrapper);

      const canvas = await window.html2canvas(clone, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });

      // Collect all clickable links from the pristine A4 clone
      const mountRect = clone.getBoundingClientRect();
      const a4W = 595.28;
      const a4H = 841.89;
      const imgW = a4W;
      const imgH = (canvas.height * a4W) / canvas.width;

      const links = Array.from(clone.querySelectorAll('a[href]')).map(a => {
        const r = a.getBoundingClientRect();
        const rawHref = a.getAttribute('href') || '';
        const href = formatUrl(rawHref);
        return {
          href,
          x: ((r.left - mountRect.left) / mountRect.width) * a4W,
          yFromTop: ((r.top - mountRect.top) / mountRect.height) * imgH,
          w: (r.width / mountRect.width) * a4W,
          h: (r.height / mountRect.height) * imgH
        };
      }).filter(l => l.href && l.w > 0 && l.h > 0);

      printWrapper.remove();

      const imgData = canvas.toDataURL('image/png');
      const pngBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
      const doc = await PDFDocument.create();
      const embeddedPng = await doc.embedPng(pngBytes);

      if (imgH <= a4H) {
        const page = doc.addPage([a4W, a4H]);
        page.drawImage(embeddedPng, {
          x: 0,
          y: a4H - imgH,
          width: imgW,
          height: imgH
        });

        const annots = [];
        for (const l of links) {
          const pdfY = a4H - l.yFromTop - l.h;
          const annot = doc.context.obj({
            Type: 'Annot',
            Subtype: 'Link',
            Rect: [l.x, pdfY, l.x + l.w, pdfY + l.h],
            Border: [0, 0, 0],
            A: {
              Type: 'Action',
              S: 'URI',
              URI: PDFString.of(l.href)
            }
          });
          annots.push(doc.context.register(annot));
        }
        if (annots.length) {
          page.node.set(PDFName.of('Annots'), doc.context.obj(annots));
        }
      } else {
        let renderedY = 0;
        while (renderedY < imgH) {
          const page = doc.addPage([a4W, a4H]);
          const currentSlice = renderedY;
          page.drawImage(embeddedPng, {
            x: 0,
            y: a4H - imgH + currentSlice,
            width: imgW,
            height: imgH
          });

          const pageLinks = links.filter(l => l.yFromTop >= currentSlice && l.yFromTop < currentSlice + a4H);
          const annots = [];
          for (const l of pageLinks) {
            const localYFromTop = l.yFromTop - currentSlice;
            const pdfY = a4H - localYFromTop - l.h;
            const annot = doc.context.obj({
              Type: 'Annot',
              Subtype: 'Link',
              Rect: [l.x, pdfY, l.x + l.w, pdfY + l.h],
              Border: [0, 0, 0],
              A: {
                Type: 'Action',
                S: 'URI',
                URI: PDFString.of(l.href)
              }
            });
            annots.push(doc.context.register(annot));
          }
          if (annots.length) {
            page.node.set(PDFName.of('Annots'), doc.context.obj(annots));
          }

          renderedY += a4H;
        }
      }

      const pdfBytes = await doc.save();
      downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), filename || 'document.pdf');
    } catch (err) {
      console.warn('Exact PDF generation fallback to print:', err);
      printStyledDocument(sheetEl, title);
    }
  }
  window.exportExactElementPdf = exportExactElementPdf;

  // Safe setter that NEVER overwrites heading elements and completely prevents NaN / Infinity leaks
  function setSafeText(el, val, fallback) {
    if (!el || el.matches('h1, h2, h3, h4, h5, h6')) return;
    if (val === undefined || val === null) {
      el.textContent = fallback !== undefined ? fallback : '—';
      return;
    }
    const str = String(val);
    if (str.includes('NaN') || str.includes('Infinity') || str.includes('undefined') || str.includes('null')) {
      if (fallback !== undefined) {
        el.textContent = fallback;
      } else if (str.startsWith('$')) {
        el.textContent = '$0.00';
      } else if (str.endsWith('%')) {
        el.textContent = '0.00%';
      } else if (str.includes('cal')) {
        el.textContent = '0 cal';
      } else if (str.includes('yr') || str.includes('mo')) {
        el.textContent = '—';
      } else if (str.endsWith('kg') || str.endsWith('L') || str.endsWith('oz') || str.endsWith('cups')) {
        const unit = str.split(' ').pop();
        el.textContent = '0 ' + unit;
      } else {
        el.textContent = '0';
      }
      return;
    }
    el.textContent = str;
  }

  // Universal NaN / Infinity sanitizers
  function safeNum(val, def = 0) {
    if (val === undefined || val === null) return def;
    const n = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.-]/g, ''));
    return isNaN(n) || !isFinite(n) ? def : n;
  }

  function safeInt(val, def = 0) {
    if (val === undefined || val === null) return def;
    const n = typeof val === 'number' ? Math.floor(val) : parseInt(String(val).replace(/[^0-9-]/g, ''), 10);
    return isNaN(n) || !isFinite(n) ? def : n;
  }

  function formatMoney(n, decimals = 2) {
    const val = safeNum(n, 0);
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function formatMoneyRound(n) {
    const val = safeNum(n, 0);
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function formatPct(n, dec = 2) {
    const val = safeNum(n, 0);
    return val.toFixed(dec) + '%';
  }


  function setupLiveStatusHelpers() {
    const resVol = document.getElementById('res-vol');
    if (resVol && !document.getElementById('res-vol-live')) {
      const badge = document.createElement('span');
      badge.id = 'res-vol-live';
      badge.className = 'ml-2 text-xs font-mono font-semibold text-[var(--muted)]';
      resVol.parentElement?.appendChild(badge);
      const updVol = () => { badge.textContent = Math.round(parseFloat(resVol.value || '0.35') * 100) + '%'; };
      resVol.addEventListener('input', updVol);
      resVol.addEventListener('change', updVol);
      updVol();
    }

    const ssgNames = document.getElementById('ssg-names');
    if (ssgNames && !document.getElementById('ssg-live-count')) {
      const badge = document.createElement('div');
      badge.id = 'ssg-live-count';
      badge.className = 'mt-1.5 text-xs font-semibold text-[var(--muted)]';
      ssgNames.insertAdjacentElement('afterend', badge);
      const updSsg = () => {
        const names = ssgNames.value.split('\n').map(s => s.trim()).filter(Boolean);
        badge.textContent = `${names.length} participant${names.length === 1 ? '' : 's'} ready${names.length < 3 ? ' (enter at least 3 to draw)' : ''}`;
      };
      ssgNames.addEventListener('input', updSsg);
      updSsg();
    }

    const tthText = document.getElementById('tth-text');
    if (tthText && !document.getElementById('tth-live-stats')) {
      const badge = document.createElement('div');
      badge.id = 'tth-live-stats';
      badge.className = 'mt-1.5 text-xs font-mono text-[var(--muted)]';
      tthText.insertAdjacentElement('afterend', badge);
      const updTth = () => {
        const raw = tthText.value || '';
        const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
        badge.textContent = `${words} words · ${raw.length} characters`;
      };
      tthText.addEventListener('input', updTth);
      updTth();
    }
  }

  if (typeof window !== 'undefined') {
    window.__hivlyCore = {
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
      suites,
      registerSuite,
      runSuite,
      init
    };
  }

  function installGlobalArrowControls() {
    if (window.__hivlyArrowControlsInstalled) return;
    window.__hivlyArrowControlsInstalled = true;
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      if (document.querySelector('dialog[open]')) return;
      const ae = document.activeElement;
      if (ae) {
        const tag = ae.tagName;
        const role = (ae.getAttribute && ae.getAttribute('role')) || '';
        if (tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable) return;
        if (['slider', 'listbox', 'combobox', 'spinbutton', 'menu', 'menubar', 'tree', 'grid'].includes(role)) return;
        if (tag === 'INPUT') {
          const t = (ae.type || 'text').toLowerCase();
          if (!['button', 'submit', 'reset', 'checkbox', 'radio'].includes(t)) return;
        }
      }
      const root = document.querySelector('main') || document.body;
      if (!root) return;

      // 1. Tablist arrow navigation when focus is on a tab
      if (ae && ae.getAttribute('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const list = ae.closest('[role="tablist"]');
        if (list) {
          const tabs = [...list.querySelectorAll('[role="tab"]:not([disabled])')];
          const idx = tabs.indexOf(ae);
          if (idx >= 0 && tabs.length > 1) {
            e.preventDefault();
            const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
            next.focus(); next.click();
            return;
          }
        }
      }

      // 2. Prev / Next page or step buttons (PDF viewers, flashcards, paginated previews)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const isNext = e.key === 'ArrowRight';
        const btns = [...root.querySelectorAll('button:not([disabled]), a[role="button"]')].filter((b) => b.offsetParent !== null);
        const target = btns.find((b) => {
          const id = (b.id || '').toLowerCase();
          const ar = (b.getAttribute('aria-label') || '').trim().toLowerCase();
          const tx = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
          if (isNext) {
            return id === 'next' || b.hasAttribute('data-next') || /^(?:next(?:\s+(?:page|card|slide|question|item))?|→)$/.test(ar) || /^(?:next(?:\s+(?:page|card|slide))?(?:\s*→)?|→)$/.test(tx);
          }
          return id === 'prev' || b.hasAttribute('data-prev') || /^(?:prev(?:ious)?(?:\s+(?:page|card|slide|question|item))?|←)$/.test(ar) || /^(?:(?:←\s*)?prev(?:ious)?(?:\s+(?:page|card|slide))?|←)$/.test(tx);
        });
        if (target) {
          e.preventDefault();
          target.click();
          return;
        }
      }

      // 3. Active audio / video seek (ArrowLeft/Right) & volume (ArrowUp/Down only when player focused)
      const media = [...root.querySelectorAll('video, audio')].find((m) => Number.isFinite(m.duration) && m.duration > 0 && !m.classList.contains('hidden') && m.offsetParent !== null);
      if (media) {
        const mediaContainer = media.closest('[data-player], .audio-player, .video-player, #player-controls') || media.parentElement;
        const focusInPlayer = Boolean(ae && (ae === media || (mediaContainer && mediaContainer.contains(ae))));
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          if (focusInPlayer || !ae || ae === document.body) {
            e.preventDefault();
            const step = e.shiftKey ? 1 : 5;
            media.currentTime = Math.max(0, Math.min(media.duration, media.currentTime + (e.key === 'ArrowRight' ? step : -step)));
            return;
          }
        }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && focusInPlayer) {
          e.preventDefault();
          media.volume = Math.max(0, Math.min(1, Number((media.volume + (e.key === 'ArrowUp' ? 0.05 : -0.05)).toFixed(2))));
          return;
        }
      }

      // 4. Primary visual split / comparison slider (e.g. #split on image-diff)
      const slider = root.querySelector('#split, [data-arrow-slider]');
      if (slider && slider.offsetParent !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        const min = Number(slider.min || 0), max = Number(slider.max || 100), st = Number(slider.step || 1) * (e.shiftKey ? 5 : 1);
        slider.value = String(Math.max(min, Math.min(max, Number(slider.value) + (e.key === 'ArrowRight' ? st : -st))));
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  function initGlobalSearchModal() {
    if (document.getElementById('cmdk-input') || document.getElementById('hivly-cmdk-modal')) return;
    let indexCache = null;
    let activeIdx = 0;
    let currentMatches = [];

    const modal = document.createElement('div');
    modal.id = 'hivly-cmdk-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;display:none;align-items:flex-start;justify-content:center;background:rgba(0,0,0,0.65);backdrop-filter:blur(6px);padding:64px 16px 16px;';
    modal.innerHTML = `
      <div id="hivly-cmdk-card" style="width:100%;max-width:672px;overflow:hidden;border-radius:16px;border:1px solid rgba(255,255,255,0.12);background:#1c1917;color:#f5f5f4;box-shadow:0 25px 50px -12px rgba(0,0,0,0.65);font-family:inherit;">
        <div style="display:flex;align-items:center;border-bottom:1px solid rgba(255,255,255,0.1);padding:12px 16px;">
          <svg style="width:20px;height:20px;color:#a8a29e;flex-shrink:0;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"/></svg>
          <input id="cmdk-input" type="text" autocomplete="off" placeholder="Search all 930+ tools, calculators, studios, or categories..." style="flex:1;background:transparent;border:none;outline:none;padding:0 12px;font-size:15px;color:#ffffff;" />
          <button type="button" id="hivly-cmdk-close" style="background:transparent;border:none;border-radius:8px;padding:4px;color:#a8a29e;cursor:pointer;display:flex;align-items:center;justify-content:center;" aria-label="Close search">
            <svg style="width:20px;height:20px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div id="hivly-cmdk-results" style="max-height:60vh;overflow-y:auto;padding:8px;"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.1);background:rgba(12,10,9,0.55);padding:8px 16px;font-size:11px;color:#a8a29e;">
          <div style="display:flex;align-items:center;gap:14px;">
            <span><kbd style="border:1px solid rgba(255,255,255,0.15);background:#292524;color:#d6d3d1;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;">↑↓</kbd> to navigate</span>
            <span><kbd style="border:1px solid rgba(255,255,255,0.15);background:#292524;color:#d6d3d1;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;">↵</kbd> to open</span>
            <span><kbd style="border:1px solid rgba(255,255,255,0.15);background:#292524;color:#d6d3d1;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;">esc</kbd> to close</span>
          </div>
          <span style="color:#10b981;font-weight:600;">100% In-Browser</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const inp = modal.querySelector('#cmdk-input');
    const resultsEl = modal.querySelector('#hivly-cmdk-results');
    const closeBtn = modal.querySelector('#hivly-cmdk-close');

    const closeModal = () => {
      modal.style.display = 'none';
    };

    const renderResults = (q) => {
      const query = (q || '').trim().toLowerCase();
      if (!query) {
        currentMatches = [];
        resultsEl.innerHTML = `
          <div style="padding:28px 16px;text-align:center;font-size:14px;color:#a8a29e;">
            <svg style="width:24px;height:24px;color:#f59e0b;margin:0 auto 8px;opacity:0.9;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/></svg>
            <p style="font-weight:600;color:#ffffff;margin:0;">Discover tools across 36 workspaces</p>
            <p style="margin:4px 0 0;font-size:12px;color:#a8a29e;">Type a keyword like "compress", "pdf", "lyric", "json", "timer", or "qr".</p>
          </div>`;
        return;
      }
      if (!indexCache) {
        resultsEl.innerHTML = '<div style="padding:24px;text-align:center;font-size:12px;color:#a8a29e;">Loading tools index...</div>';
        return;
      }
      const terms = query.split(/\s+/).filter(Boolean);
      const matched = indexCache.filter((item) => {
        const hay = `${item.label || ''} ${item.sub || ''} ${item.kw || ''} ${item.url || ''}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
      const workspaces = matched.filter((m) => m.t === 'workspace' || m.t === 'cat').slice(0, 4);
      const tools = matched.filter((m) => m.t !== 'workspace' && m.t !== 'cat').slice(0, 12);
      currentMatches = [...workspaces, ...tools];

      activeIdx = 0;
      if (currentMatches.length === 0) {
        const safeQ = q.replace(/[<>&]/g, '');
        resultsEl.innerHTML = `<div style="padding:32px 16px;text-align:center;font-size:14px;color:#a8a29e;">No tools matching "<span style="font-weight:600;color:#ffffff;">${safeQ}</span>".</div>`;
        return;
      }
      let idxCounter = 0;
      const renderRow = (item) => {
        const i = idxCounter++;
        const isFirst = i === 0;
        const bg = isFirst ? 'background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.35);' : 'background:transparent;border:1px solid transparent;';
        return `
          <a href="${item.url}" data-idx="${i}" class="hivly-cmdk-item" style="display:flex;align-items:center;justify-content:space-between;border-radius:12px;padding:10px 12px;text-decoration:none;color:#f5f5f4;margin-bottom:2px;${bg}">
            <div style="min-width:0;">
              <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${isFirst ? '#fbbf24' : '#f5f5f4'};">${String(item.label || '').replace(/[<>&]/g, '')}</div>
              <div style="font-size:12px;color:#a8a29e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${String(item.sub || '').replace(/[<>&]/g, '')}</div>
            </div>
            <svg style="width:16px;height:16px;flex-shrink:0;color:#a8a29e;margin-left:12px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 17L17 7M7 7h10v10"/></svg>
          </a>`;
      };
      let html = '<div style="display:flex;flex-direction:column;gap:12px;">';
      if (workspaces.length) {
        html += `<div><div style="padding:4px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#a8a29e;">Workspaces (${workspaces.length})</div>${workspaces.map(renderRow).join('')}</div>`;
      }
      if (tools.length) {
        html += `<div><div style="padding:4px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#a8a29e;">Specific Tools (${tools.length})</div>${tools.map(renderRow).join('')}</div>`;
      }
      html += '</div>';
      resultsEl.innerHTML = html;
    };

    const openModal = async () => {
      modal.style.display = 'flex';
      setTimeout(() => inp.focus(), 20);
      if (!indexCache) {
        renderResults(inp.value);
        try {
          const res = await fetch('/js/cmdk-index.json');
          if (res.ok) indexCache = await res.json();
        } catch {}
      }
      renderResults(inp.value);
    };

    window.__hivlyOpenSearch = openModal;

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('button[aria-label*="Search"], #cmdk-trigger, header nav div:nth-child(2) button');
      if (trigger) {
        e.preventDefault();
        openModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        const t = e.target;
        const isInput = t && (/^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName) || t.isContentEditable);
        if (!isInput || (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          openModal();
        }
      }
    });

    closeBtn.onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
    inp.oninput = () => renderResults(inp.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Escape') { closeModal(); return; }
      if (!currentMatches.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx + (e.key === 'ArrowDown' ? 1 : -1) + currentMatches.length) % currentMatches.length;
        resultsEl.querySelectorAll('.hivly-cmdk-item').forEach((el, idx) => {
          const active = idx === activeIdx;
          el.style.background = active ? 'rgba(245,158,11,0.14)' : 'transparent';
          el.style.borderColor = active ? 'rgba(245,158,11,0.35)' : 'transparent';
        });
      } else if (e.key === 'Enter' && currentMatches[activeIdx]) {
        e.preventDefault();
        window.location.href = currentMatches[activeIdx].url;
      }
    };
  }

  function initPromptPermutationEnhancer() {
    if (!location.pathname.includes('/tools/prompt-permutation-generator')) return;
    const ta = document.querySelector('main textarea');
    if (!ta || ta.dataset.hivlyEnhanced) return;
    ta.dataset.hivlyEnhanced = '1';
    const sample = 'A {photo|painting} of a {red, blue, green} car at {sunrise, sunset}';

    const copyBtn = Array.from(document.querySelectorAll('main button')).find((b) => /copy all/i.test(b.textContent || ''));
    if (copyBtn && copyBtn.parentElement) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:inline-flex;gap:8px;align-items:center;margin-right:8px;';
      const exBtn = document.createElement('button');
      exBtn.type = 'button';
      exBtn.textContent = 'Load Example';
      exBtn.style.cssText = 'padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#f5f5f4;font-size:13px;font-weight:600;cursor:pointer;';
      exBtn.onclick = () => {
        ta.value = sample;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      };

      const clrBtn = document.createElement('button');
      clrBtn.type = 'button';
      clrBtn.textContent = 'Clear';
      clrBtn.style.cssText = 'padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:transparent;color:#a8a29e;font-size:13px;font-weight:600;cursor:pointer;';
      clrBtn.onclick = () => {
        ta.value = '';
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        ta.focus();
      };

      wrap.appendChild(exBtn);
      wrap.appendChild(clrBtn);
      copyBtn.parentElement.insertBefore(wrap, copyBtn);
    }

    if (!ta.value.trim()) {
      ta.value = sample;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function initTopScrollBar() {
    if (document.getElementById('hivly-top-scroll-bar')) return;
    const style = document.createElement('style');
    style.id = 'hivly-hide-scrollbar-style';
    style.textContent = `
      html, body { scrollbar-width: none; -ms-overflow-style: none; }
      html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; width: 0; height: 0; }
    `;
    document.head.appendChild(style);

    const track = document.createElement('div');
    track.id = 'hivly-top-scroll-bar';
    track.setAttribute('aria-hidden', 'true');
    track.style.cssText = 'position:fixed;top:0;left:0;right:0;height:3px;z-index:99998;pointer-events:none;background:rgba(255,255,255,0.06);';
    const fill = document.createElement('div');
    fill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#f59e0b,#fbbf24,#fde68a);box-shadow:0 0 10px rgba(245,158,11,0.55);transition:width 80ms linear;border-radius:0 2px 2px 0;';
    track.appendChild(fill);
    document.body.appendChild(track);

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      fill.style.width = pct.toFixed(2) + '%';
      track.style.opacity = max > 20 ? '1' : '0';
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  function loadGlobalPwaPrompt() {
    if (window.__hivlyPwaInit || document.querySelector('script[src^="/js/pwa-install.js"]')) return;
    const s = document.createElement('script');
    s.src = '/js/pwa-install.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  // Self-execute on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); installGlobalArrowControls(); initGlobalSearchModal(); initPromptPermutationEnhancer(); initTopScrollBar(); loadGlobalPwaPrompt(); });
  } else {
    init();
    installGlobalArrowControls();
    initGlobalSearchModal();
    initPromptPermutationEnhancer();
    initTopScrollBar();
    loadGlobalPwaPrompt();
  }
})();
