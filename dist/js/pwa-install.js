/**
 * Global Hivly Offline PWA Service Worker & Install Prompt
 * Works across both Next.js hub pages and static tool pages without duplicates.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__hivlyPwaInit) return;
  window.__hivlyPwaInit = true;

  if ('serviceWorker' in navigator) {
    var reg = function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }

  var KEY = 'hivly-pwa-dismiss';
  var standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  if (standalone) return;

  try {
    if (localStorage.getItem(KEY)) return;
  } catch (e) {}

  // If page already has inline #pwa-install markup, just update any stale count and stop.
  var existing = document.getElementById('pwa-install');
  if (existing) {
    existing.querySelectorAll('.pwa-sub').forEach(function (el) {
      if (el.textContent && el.textContent.indexOf('500+') !== -1) {
        el.textContent = el.textContent.replace('500+', '930+');
      }
    });
    return;
  }

  function createToast() {
    var box = document.getElementById('pwa-install');
    if (box) return box;

    var style = document.createElement('style');
    style.textContent =
      '#pwa-install{position:fixed;left:.75rem;right:.75rem;bottom:.75rem;z-index:95;margin-inline:auto;display:flex;align-items:center;gap:.75rem;max-width:23rem;padding:.75rem .9rem;border-radius:1rem;border:1px solid var(--rule,rgba(255,255,255,.14));background:var(--card,var(--paper,#1c1917));color:var(--ink,#f5f5f4);box-shadow:0 12px 32px -8px rgba(0,0,0,.45);font-family:var(--font-sans,system-ui,sans-serif)}' +
      '@media(min-width:640px){#pwa-install{left:auto;right:1rem;bottom:1rem}}' +
      '#pwa-install[hidden]{display:none!important}' +
      '#pwa-install .pwa-icon{flex-shrink:0;border-radius:.6rem}' +
      '#pwa-install .pwa-body{flex:1;min-width:0}' +
      '#pwa-install .pwa-title{font-weight:700;font-size:.9rem;line-height:1.2;margin:0}' +
      '#pwa-install .pwa-sub{margin:.2rem 0 0;font-size:.76rem;line-height:1.3;color:var(--muted,var(--ink-muted,#a8a29e))}' +
      '#pwa-install .pwa-accept{flex-shrink:0;border:0;border-radius:.55rem;padding:.42rem .85rem;font-size:.8rem;font-weight:700;cursor:pointer;background:var(--accent,#fbbf24);color:var(--accent-ink,#1c1917)}' +
      '#pwa-install .pwa-accept:hover{opacity:.92}' +
      '#pwa-install .pwa-close{flex-shrink:0;border:0;background:transparent;padding:.25rem;font-size:.85rem;line-height:1;cursor:pointer;color:var(--muted,var(--ink-muted,#a8a29e))}' +
      '#pwa-install .pwa-close:hover{color:var(--ink,#f5f5f4)}';
    document.head.appendChild(style);

    box = document.createElement('div');
    box.id = 'pwa-install';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Install Hivly');
    box.hidden = true;
    box.innerHTML =
      '<img src="/icon-192.png" alt="" width="40" height="40" class="pwa-icon" aria-hidden="true">' +
      '<div class="pwa-body">' +
      '  <p class="pwa-title">Install Hivly Offline</p>' +
      '  <p class="pwa-sub">930+ free tools, offline ready.</p>' +
      '  <p class="pwa-sub" id="pwa-install-ios" hidden>Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</p>' +
      '</div>' +
      '<button type="button" id="pwa-install-accept" class="pwa-accept">Install</button>' +
      '<button type="button" id="pwa-install-dismiss" class="pwa-close" aria-label="Not now">✕</button>';
    document.body.appendChild(box);
    return box;
  }

  function mount() {
    var box = createToast();
    var acceptBtn = document.getElementById('pwa-install-accept');
    var iosNote = document.getElementById('pwa-install-ios');
    var dismissBtn = document.getElementById('pwa-install-dismiss');

    function hide(remember) {
      box.hidden = true;
      if (remember) {
        try { localStorage.setItem(KEY, '1'); } catch (e) {}
      }
    }

    if (dismissBtn) dismissBtn.addEventListener('click', function () { hide(true); });

    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      box.hidden = false;
    });

    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt();
        var choice = deferred.userChoice;
        deferred = null;
        hide(true);
        if (choice && choice.then) choice.catch(function () {});
      });
    }

    window.addEventListener('appinstalled', function () { hide(true); });

    var ua = navigator.userAgent || '';
    var isIOS = /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    if (isIOS) {
      if (acceptBtn) acceptBtn.hidden = true;
      if (iosNote) iosNote.hidden = false;
      setTimeout(function () { box.hidden = false; }, 1500);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
