import { FILTER_PRESETS, createDefaultSettings, formatOutputName, loadStoredPreset, saveStoredPreset } from './presets.js';
import { decodeImageFile, isSupportedImage, computeOutputDims, renderEditedCanvas, resolveOutputMime } from './pipeline.js';
import { exportSingle, exportBatchZip, extractImagesFromZip, isZipFile, fmtBytes } from './export.js?v=20261230';
import { renderControlsHtml, escapeHtml } from './controls.js';

const mount = document.getElementById('bie-mount');
if (mount) init(mount);

function init(root) {
  let settings = createDefaultSettings();
  let items = [];
  let logoImg = null;
  let activeTab = 'resize';
  let previewId = null;
  let splitPct = 50;
  let nextId = 1;
  let abortCtrl = null;
  let renderTimer = 0;

  root.innerHTML = `<div class="bie-shell" id="bie-shell">
    <input id="bie-file-in" type="file" accept="image/*,.heic,.heif,.zip,application/zip" multiple class="bie-hidden" />
    <input id="bie-dir-in" type="file" webkitdirectory multiple class="bie-hidden" />
    <input id="bie-logo-in" type="file" accept="image/*" class="bie-hidden" />
    <div class="bie-alert bie-hidden" id="bie-status" role="status" aria-live="polite"></div>
    <div class="bie-drop" id="bie-drop" tabindex="0" role="button" aria-label="Drop images to start editing">
      <div class="bie-drop-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></svg></div>
      <h2>Drop a batch of photos here</h2>
      <p>Edit dozens of images together — resize, crop, rotate, tune colors, add frames or watermarks, rename, convert, and save as one ZIP.</p>
      <div class="bie-actions">
        <button type="button" class="bie-btn bie-btn-primary" id="bie-pick-btn">Choose images</button>
        <button type="button" class="bie-btn" id="bie-dir-btn">Choose folder</button>
        <button type="button" class="bie-btn" id="bie-demo-btn">Try sample batch</button>
      </div>
      <div class="bie-pills"><span>JPG · PNG · WebP · AVIF · HEIC · GIF · ZIP</span><span>Paste Ctrl/Cmd + V</span><span>Zero uploads</span></div>
    </div>
    <div class="bie-workspace bie-hidden" id="bie-ws">
      <div class="bie-card bie-queue-card">
        <div class="bie-toolbar">
          <div class="bie-row">
            <button type="button" class="bie-btn bie-btn-sm" id="bie-add-btn">+ Add more</button>
            <button type="button" class="bie-btn bie-btn-sm" id="bie-sel-all">Select all</button>
            <button type="button" class="bie-btn bie-btn-sm bie-btn-danger" id="bie-clear-btn">Clear</button>
          </div>
          <span class="bie-stat" id="bie-summary">0 images</span>
        </div>
        <div class="bie-grid" id="bie-grid"></div>
      </div>
      <aside class="bie-card bie-panel" aria-label="Bulk editing controls">
        <div class="bie-tabs" role="tablist">
          ${[['resize','Resize'],['crop','Crop'],['color','Color'],['frame','Frame'],['mark','Mark'],['export','Export']].map(([id,l]) => `<button type="button" role="tab" class="bie-tab${id===activeTab?' is-active':''}" data-tab="${id}">${l}</button>`).join('')}
        </div>
        <div id="bie-controls"></div>
        <div class="bie-divider">
          <div class="bie-row" style="justify-content:space-between">
            <button type="button" class="bie-btn bie-btn-sm" id="bie-save-preset">Save preset</button>
            <button type="button" class="bie-btn bie-btn-sm" id="bie-load-preset">Load preset</button>
            <button type="button" class="bie-btn bie-btn-sm" id="bie-reset-all">Reset</button>
          </div>
          <div class="bie-progress bie-hidden" id="bie-prog"><i id="bie-prog-bar"></i></div>
          <div class="bie-row">
            <button type="button" class="bie-btn bie-btn-primary" id="bie-zip-btn" style="flex:1">Download ZIP</button>
            <button type="button" class="bie-btn bie-hidden" id="bie-cancel-btn">Cancel</button>
          </div>
        </div>
      </aside>
    </div>
    <div class="bie-modal bie-hidden" id="bie-modal" role="dialog" aria-modal="true" aria-label="Before and after preview">
      <div class="bie-modal-box">
        <div class="bie-toolbar">
          <span class="bie-item-name" id="bie-modal-title" style="max-width:26rem"></span>
          <div class="bie-row">
            <button type="button" class="bie-btn bie-btn-sm" id="bie-prev-btn">← Prev</button>
            <button type="button" class="bie-btn bie-btn-sm" id="bie-next-btn">Next →</button>
            <button type="button" class="bie-btn bie-btn-sm bie-btn-primary" id="bie-one-btn">Download</button>
            <button type="button" class="bie-btn bie-btn-sm" id="bie-close-btn">Close</button>
          </div>
        </div>
        <div class="bie-compare" id="bie-compare">
          <img id="bie-cmp-orig" alt="Original preview" />
          <div class="bie-compare-after" id="bie-cmp-after"><canvas id="bie-cmp-out"></canvas></div>
          <div class="bie-compare-line" id="bie-cmp-line"></div>
          <span class="bie-compare-tag l">Before</span>
          <span class="bie-compare-tag r">After</span>
        </div>
        <div class="bie-toolbar">
          <span class="bie-stat" id="bie-modal-meta"></span>
          <label class="bie-row" style="font-size:.74rem;color:var(--muted)">Split <input type="range" id="bie-split-range" min="0" max="100" value="50" class="bie-range" style="width:9rem" /></label>
        </div>
      </div>
    </div>
  </div>`;

  const $ = id => root.querySelector(`#${id}`);
  const shell = $('bie-shell'), statusEl = $('bie-status'), dropEl = $('bie-drop'), wsEl = $('bie-ws');
  const gridEl = $('bie-grid'), summaryEl = $('bie-summary'), controlsEl = $('bie-controls');
  const zipBtn = $('bie-zip-btn'), cancelBtn = $('bie-cancel-btn'), progEl = $('bie-prog'), progBar = $('bie-prog-bar'), modalEl = $('bie-modal');

  const setStatus = (msg, kind = 'info') => {
    if (!msg) { statusEl.classList.add('bie-hidden'); return; }
    statusEl.textContent = msg;
    statusEl.className = `bie-alert${kind === 'err' ? ' is-err' : kind === 'ok' ? ' is-ok' : ''}`;
  };
  const selectedItems = () => items.filter(it => it.selected);

  function updateSummary() {
    const sel = selectedItems();
    summaryEl.textContent = `${sel.length}/${items.length} selected · ${fmtBytes(items.reduce((s, it) => s + it.size, 0))}`;
    zipBtn.disabled = sel.length === 0 || Boolean(abortCtrl);
    zipBtn.textContent = sel.length === 1 ? 'Download image' : `Download ZIP (${sel.length})`;
  }

  function renderControls() {
    root.querySelectorAll('.bie-tab').forEach(b => b.classList.toggle('is-active', b.dataset.tab === activeTab));
    controlsEl.innerHTML = renderControlsHtml(activeTab, settings, Boolean(logoImg));
    const logoBtn = controlsEl.querySelector('#bie-pick-logo');
    if (logoBtn) logoBtn.addEventListener('click', () => $('bie-logo-in').click());
  }

  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      items.forEach(renderCardPreview);
      if (previewId !== null) renderModalPreview();
    }, 60);
  }

  function renderCardPreview(it) {
    const card = gridEl.querySelector(`[data-id="${it.id}"]`);
    if (!card) return;
    const cv = card.querySelector('canvas');
    const { canvas, fullW, fullH, mime } = renderEditedCanvas(it, settings, logoImg, 320);
    cv.width = canvas.width; cv.height = canvas.height;
    cv.getContext('2d').drawImage(canvas, 0, 0);
    card.querySelector('.bie-badge').textContent = `${fullW}×${fullH}`;
    card.querySelector('.bie-item-name').textContent = formatOutputName(it.name, settings, Math.max(0, selectedItems().indexOf(it)), fullW, fullH, mime);
    card.querySelector('.bie-item-meta').textContent = `${it.width}×${it.height} · ${fmtBytes(it.size)} → ${mime.split('/')[1].toUpperCase()}`;
  }

  function renderGrid() {
    dropEl.classList.toggle('bie-hidden', items.length > 0);
    wsEl.classList.toggle('bie-hidden', items.length === 0);
    gridEl.innerHTML = items.map(it => `<div class="bie-item${it.selected ? ' is-selected' : ''}" data-id="${it.id}">
      <div class="bie-thumb-wrap" data-act="preview" title="Click for before / after preview">
        <canvas></canvas>
        <input type="checkbox" class="bie-pick" data-act="toggle"${it.selected ? ' checked' : ''} aria-label="Select ${escapeHtml(it.name)}" />
        <span class="bie-badge"></span>
      </div>
      <div class="bie-item-body">
        <div class="bie-item-name"></div>
        <div class="bie-item-meta"></div>
        <div class="bie-item-btns">
          <div class="bie-row" style="gap:.2rem">
            <button type="button" class="bie-btn bie-btn-icon" data-act="rot" title="Rotate 90°">↻</button>
            <button type="button" class="bie-btn bie-btn-icon" data-act="flip" title="Flip horizontal">⇄</button>
            <button type="button" class="bie-btn bie-btn-icon" data-act="dl" title="Download this image">↓</button>
          </div>
          <button type="button" class="bie-btn bie-btn-icon bie-btn-danger" data-act="rm" title="Remove">×</button>
        </div>
      </div>
    </div>`).join('');
    updateSummary();
    scheduleRender();
  }

  async function addFiles(fileList) {
    const incoming = [...fileList];
    const zips = incoming.filter(isZipFile);
    const valid = incoming.filter(f => !isZipFile(f) && isSupportedImage(f));
    let skippedZipEntries = 0;
    let badZips = 0;

    for (const z of zips) {
      setStatus(`Extracting ${z.name}…`);
      try {
        const res = await extractImagesFromZip(z, isSupportedImage);
        valid.push(...res.files);
        skippedZipEntries += res.skipped;
      } catch {
        badZips++;
      }
    }

    if (!valid.length) {
      setStatus(badZips ? 'Could not open ZIP archive (it may be corrupted or encrypted).' : 'No supported image files found.', 'err');
      return;
    }
    setStatus(`Loading ${valid.length} image${valid.length > 1 ? 's' : ''}…`);
    let ok = 0, failed = 0;
    for (const file of valid) {
      try {
        const decoded = await decodeImageFile(file);
        items.push({ id: nextId++, name: file.name || `image-${nextId}.png`, size: file.size || 0, selected: true, overrideRotate: 0, overrideFlipH: false, overrideFlipV: false, ...decoded });
        ok++;
      } catch { failed++; }
    }
    renderGrid();
    const notes = [];
    if (failed) notes.push(`${failed} unreadable`);
    if (badZips) notes.push(`${badZips} invalid ZIP`);
    if (skippedZipEntries) notes.push(`${skippedZipEntries} non-image/skipped`);
    setStatus(`Loaded ${ok} image${ok > 1 ? 's' : ''}${notes.length ? ` (${notes.join(', ')})` : ''}.`, (failed || badZips) ? 'err' : 'ok');
  }

  async function loadSampleBatch() {
    const specs = [
      ['sample-sunrise.png', '#f59e0b', '#dc2626', 'GOLDEN HOUR', 1200, 800],
      ['sample-coast.png', '#0ea5e9', '#1e3a8a', 'BLUE HORIZON', 900, 1200],
      ['sample-forest.png', '#10b981', '#064e3b', 'PINE RIDGE', 1000, 1000],
      ['sample-studio.png', '#8b5cf6', '#18181b', 'NIGHT STUDIO', 1280, 720],
    ];
    const files = [];
    for (const [name, c1, c2, label, w, h] of specs) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d'), g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.32, h * 0.56); ctx.lineTo(w * 0.68, h * 0.76); ctx.lineTo(w, h * 0.48); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = `700 ${Math.round(Math.min(w, h) * 0.065)}px system-ui, sans-serif`; ctx.fillText(label, w * 0.07, h * 0.14);
      files.push(new File([await new Promise(r => cv.toBlob(r, 'image/png'))], name, { type: 'image/png' }));
    }
    await addFiles(files);
  }

  function applySplit(pct) {
    splitPct = Math.max(0, Math.min(100, pct));
    $('bie-cmp-after').style.clipPath = `inset(0 0 0 ${splitPct}%)`;
    $('bie-cmp-line').style.left = `${splitPct}%`;
    $('bie-split-range').value = String(Math.round(splitPct));
  }

  function renderModalPreview() {
    const it = items.find(x => x.id === previewId);
    if (!it) { closeModal(); return; }
    $('bie-cmp-orig').src = it.url;
    const { canvas, fullW, fullH, mime } = renderEditedCanvas(it, settings, logoImg, 1200);
    const outCv = $('bie-cmp-out'); outCv.width = canvas.width; outCv.height = canvas.height;
    outCv.getContext('2d').drawImage(canvas, 0, 0);
    $('bie-modal-title').textContent = formatOutputName(it.name, settings, Math.max(0, selectedItems().indexOf(it)), fullW, fullH, mime);
    const dims = computeOutputDims(it, settings);
    $('bie-modal-meta').textContent = `${it.width}×${it.height} → ${dims.w}×${dims.h} · ${resolveOutputMime(settings.format, it.mime).split('/')[1].toUpperCase()}`;
    applySplit(splitPct);
  }

  const closeModal = () => { previewId = null; modalEl.classList.add('bie-hidden'); };
  const stepModal = dir => {
    if (!items.length || previewId === null) return;
    previewId = items[(items.findIndex(x => x.id === previewId) + dir + items.length) % items.length].id;
    renderModalPreview();
  };

  $('bie-pick-btn').addEventListener('click', e => { e.stopPropagation(); $('bie-file-in').click(); });
  $('bie-dir-btn').addEventListener('click', e => { e.stopPropagation(); $('bie-dir-in').click(); });
  $('bie-demo-btn').addEventListener('click', e => { e.stopPropagation(); loadSampleBatch(); });
  $('bie-add-btn').addEventListener('click', () => $('bie-file-in').click());
  dropEl.addEventListener('click', () => $('bie-file-in').click());
  dropEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('bie-file-in').click(); } });
  ['bie-file-in', 'bie-dir-in'].forEach(id => $(id).addEventListener('change', e => { if (e.target.files?.length) addFiles(e.target.files); e.target.value = ''; }));
  $('bie-logo-in').addEventListener('change', async e => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const dec = await decodeImageFile(f);
      if (logoImg?.url) URL.revokeObjectURL(logoImg.url);
      logoImg = dec.img; logoImg.url = dec.url;
      renderControls(); scheduleRender();
    } catch { setStatus('Could not read watermark logo image.', 'err'); }
    e.target.value = '';
  });

  ['dragenter', 'dragover'].forEach(ev => shell.addEventListener(ev, e => { e.preventDefault(); shell.classList.add('is-drag'); }));
  ['dragleave', 'drop'].forEach(ev => shell.addEventListener(ev, e => {
    e.preventDefault();
    if (ev === 'drop' || !shell.contains(e.relatedTarget)) shell.classList.remove('is-drag');
    if (ev === 'drop' && e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }));
  document.addEventListener('paste', e => {
    const fs = [...(e.clipboardData?.files || [])].filter(isSupportedImage);
    if (fs.length) addFiles(fs);
  });

  $('bie-sel-all').addEventListener('click', () => { const allOn = items.every(it => it.selected); items.forEach(it => { it.selected = !allOn; }); renderGrid(); });
  $('bie-clear-btn').addEventListener('click', () => { items.forEach(it => URL.revokeObjectURL(it.url)); items = []; closeModal(); renderGrid(); setStatus(''); });

  gridEl.addEventListener('click', async e => {
    const card = e.target.closest('.bie-item'), actEl = e.target.closest('[data-act]');
    if (!card || !actEl) return;
    const it = items.find(x => x.id === Number(card.dataset.id)); if (!it) return;
    const act = actEl.dataset.act;
    if (act === 'toggle') { it.selected = actEl.checked; card.classList.toggle('is-selected', it.selected); updateSummary(); }
    else if (act === 'preview' && !e.target.matches('input')) { previewId = it.id; modalEl.classList.remove('bie-hidden'); renderModalPreview(); }
    else if (act === 'rot') { it.overrideRotate = (it.overrideRotate + 90) % 360; renderCardPreview(it); if (previewId === it.id) renderModalPreview(); }
    else if (act === 'flip') { it.overrideFlipH = !it.overrideFlipH; renderCardPreview(it); if (previewId === it.id) renderModalPreview(); }
    else if (act === 'rm') { URL.revokeObjectURL(it.url); items = items.filter(x => x.id !== it.id); renderGrid(); }
    else if (act === 'dl') {
      try { const r = await exportSingle(it, settings, logoImg, Math.max(0, selectedItems().indexOf(it))); setStatus(`Saved ${r.name} (${fmtBytes(r.bytes)}).`, 'ok'); }
      catch (err) { setStatus(err.message || 'Export failed.', 'err'); }
    }
  });

  root.querySelector('.bie-tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    activeTab = b.dataset.tab; renderControls();
  });
  controlsEl.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    settings[k] = e.target.type === 'checkbox' ? e.target.checked : (e.target.type === 'number' || e.target.type === 'range') ? Number(e.target.value) : e.target.value;
    if (k === 'wmMode' && settings.wmMode === 'logo' && settings.wmSize <= 8) settings.wmSize = 16;
    if (['brightness','contrast','saturate','hue','warmth','grayscale','sepia','blur','sharpen','vignette'].includes(k)) settings.preset = 'custom';
    const v = controlsEl.querySelector(`[data-val="${k}"]`);
    if (v) v.textContent = `${settings[k]}${e.target.dataset.unit || ''}`;
    if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') renderControls();
    scheduleRender();
  });
  controlsEl.addEventListener('click', e => {
    const p = e.target.closest('[data-preset]'); if (p) { settings = { ...settings, ...FILTER_PRESETS[p.dataset.preset], preset: p.dataset.preset }; renderControls(); scheduleRender(); return; }
    const a = e.target.closest('[data-aspect]'); if (a) { settings.cropAspect = a.dataset.aspect; renderControls(); scheduleRender(); return; }
    const bg = e.target.closest('[data-bg]'); if (bg) { settings.backdrop = bg.dataset.bg; renderControls(); scheduleRender(); return; }
    const anc = e.target.closest('[data-anchor]'); if (anc) { const [k, v] = anc.dataset.anchor.split(':'); settings[k] = v; renderControls(); scheduleRender(); return; }
    const rot = e.target.closest('[data-rot]'); if (rot) { settings.rotate = ((settings.rotate + Number(rot.dataset.rot)) % 360 + 360) % 360; scheduleRender(); return; }
    const fl = e.target.closest('[data-flip]'); if (fl) { settings[fl.dataset.flip] = !settings[fl.dataset.flip]; renderControls(); scheduleRender(); }
  });

  $('bie-save-preset').addEventListener('click', () => setStatus(saveStoredPreset(settings) ? 'Preset saved on this device.' : 'Could not save preset.', 'ok'));
  $('bie-load-preset').addEventListener('click', () => {
    const loaded = loadStoredPreset();
    if (!loaded) { setStatus('No saved preset found yet.', 'err'); return; }
    settings = loaded; renderControls(); scheduleRender(); setStatus('Saved preset applied.', 'ok');
  });
  $('bie-reset-all').addEventListener('click', () => {
    settings = createDefaultSettings();
    items.forEach(it => { it.overrideRotate = 0; it.overrideFlipH = false; it.overrideFlipV = false; });
    renderControls(); scheduleRender(); setStatus('Reset all edits.', 'info');
  });

  zipBtn.addEventListener('click', async () => {
    const sel = selectedItems(); if (!sel.length) return;
    if (sel.length === 1) {
      try { const r = await exportSingle(sel[0], settings, logoImg, 0); setStatus(`Saved ${r.name} (${fmtBytes(r.bytes)}).`, 'ok'); }
      catch (err) { setStatus(err.message || 'Export failed.', 'err'); }
      return;
    }
    abortCtrl = new AbortController(); cancelBtn.classList.remove('bie-hidden'); progEl.classList.remove('bie-hidden'); progBar.style.width = '0%'; updateSummary();
    try {
      const r = await exportBatchZip(sel, settings, logoImg, {
        signal: abortCtrl.signal,
        onProgress: ({ done, total, name }) => { progBar.style.width = `${Math.round((done / Math.max(1, total)) * 100)}%`; setStatus(`Processing ${Math.min(done + 1, total)}/${total}: ${name}`); },
      });
      setStatus(`Downloaded ${r.zipName} (${r.count} images · ${fmtBytes(r.zipBytes)}).`, 'ok');
    } catch (err) { setStatus(err.name === 'AbortError' ? 'Export cancelled.' : (err.message || 'ZIP export failed.'), err.name === 'AbortError' ? 'info' : 'err'); }
    finally { abortCtrl = null; cancelBtn.classList.add('bie-hidden'); progEl.classList.add('bie-hidden'); updateSummary(); }
  });
  cancelBtn.addEventListener('click', () => abortCtrl?.abort());

  $('bie-close-btn').addEventListener('click', closeModal);
  $('bie-prev-btn').addEventListener('click', () => stepModal(-1));
  $('bie-next-btn').addEventListener('click', () => stepModal(1));
  $('bie-one-btn').addEventListener('click', async () => {
    const it = items.find(x => x.id === previewId); if (!it) return;
    try { const r = await exportSingle(it, settings, logoImg, Math.max(0, selectedItems().indexOf(it))); setStatus(`Saved ${r.name} (${fmtBytes(r.bytes)}).`, 'ok'); }
    catch (err) { setStatus(err.message || 'Export failed.', 'err'); }
  });
  $('bie-split-range').addEventListener('input', e => applySplit(Number(e.target.value)));
  const cmp = $('bie-compare'); let dragging = false;
  const setFromPtr = e => { const rect = cmp.getBoundingClientRect(); applySplit(((e.clientX - rect.left) / rect.width) * 100); };
  cmp.addEventListener('pointerdown', e => { dragging = true; cmp.setPointerCapture(e.pointerId); setFromPtr(e); });
  cmp.addEventListener('pointermove', e => { if (dragging) setFromPtr(e); });
  cmp.addEventListener('pointerup', () => { dragging = false; });
  modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(); });
  document.addEventListener('keydown', e => {
    if (previewId === null) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') stepModal(-1);
    else if (e.key === 'ArrowRight') stepModal(1);
  });

  renderControls();
}
