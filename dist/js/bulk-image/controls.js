import { ANCHORS, ASPECT_PRESETS, BACKDROPS, FILTER_PRESETS } from './presets.js';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function slider(s, key, label, min, max, unit = '', step = 1) {
  return `<label class="bie-field"><span class="bie-label">${label}<span class="bie-val" data-val="${key}">${s[key]}${unit}</span></span><input type="range" class="bie-range" data-k="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${s[key]}" /></label>`;
}

function anchorGrid(s, key) {
  return `<div class="bie-anchor">${ANCHORS.map(a => `<button type="button" data-anchor="${key}:${a}" class="${s[key] === a ? 'is-active' : ''}" aria-label="Anchor ${a}"></button>`).join('')}</div>`;
}

function opt(cur, val, label) {
  return `<option value="${val}"${cur === val ? ' selected' : ''}>${label}</option>`;
}

export function renderControlsHtml(tab, s, hasLogo) {
  if (tab === 'resize') {
    return `<div class="bie-sec">
      <label class="bie-field"><span class="bie-label">Resize mode</span>
        <select class="bie-select" data-k="resizeMode">
          ${opt(s.resizeMode, 'off', 'Original size')}
          ${opt(s.resizeMode, 'max-w', 'Max width')}
          ${opt(s.resizeMode, 'max-h', 'Max height')}
          ${opt(s.resizeMode, 'exact', 'Exact W × H')}
          ${opt(s.resizeMode, 'percent', 'Scale by %')}
        </select>
      </label>
      ${s.resizeMode === 'percent' ? slider(s, 'percent', 'Scale', 10, 200, '%') : ''}
      ${s.resizeMode === 'max-w' || s.resizeMode === 'exact' ? `<label class="bie-field"><span class="bie-label">Width (px)</span><input type="number" class="bie-input" min="1" max="12000" data-k="width" value="${s.width}" /></label>` : ''}
      ${s.resizeMode === 'max-h' || s.resizeMode === 'exact' ? `<label class="bie-field"><span class="bie-label">Height (px)</span><input type="number" class="bie-input" min="1" max="12000" data-k="height" value="${s.height}" /></label>` : ''}
      ${s.resizeMode === 'exact' ? `<label class="bie-field"><span class="bie-label">Fit</span><select class="bie-select" data-k="fit">${opt(s.fit, 'contain', 'Contain (keep ratio)')}${opt(s.fit, 'cover', 'Cover (fill &amp; crop)')}${opt(s.fit, 'stretch', 'Stretch')}</select></label>` : ''}
      ${s.resizeMode !== 'off' && s.resizeMode !== 'percent' ? `<label class="bie-check"><input type="checkbox" data-k="noUpscale"${s.noUpscale ? ' checked' : ''} /> Never upscale smaller images</label>` : ''}
      <div class="bie-divider">
        <span class="bie-label">Rotate &amp; flip all</span>
        <div class="bie-row">
          <button type="button" class="bie-btn bie-btn-sm" data-rot="-90">↺ 90°</button>
          <button type="button" class="bie-btn bie-btn-sm" data-rot="90">↻ 90°</button>
          <button type="button" class="bie-btn bie-btn-sm${s.flipH ? ' bie-btn-primary' : ''}" data-flip="flipH">Flip H</button>
          <button type="button" class="bie-btn bie-btn-sm${s.flipV ? ' bie-btn-primary' : ''}" data-flip="flipV">Flip V</button>
        </div>
        ${slider(s, 'straighten', 'Straighten', -15, 15, '°', 0.5)}
      </div>
    </div>`;
  }

  if (tab === 'crop') {
    return `<div class="bie-sec">
      <span class="bie-label">Aspect ratio</span>
      <div class="bie-chips">${ASPECT_PRESETS.map(p => `<button type="button" class="bie-chip${s.cropAspect === p.id ? ' is-active' : ''}" data-aspect="${p.id}">${p.label}</button>`).join('')}</div>
      <div class="bie-field"><span class="bie-label">Crop anchor</span>${anchorGrid(s, 'cropAnchor')}</div>
      ${slider(s, 'cropMargin', 'Edge trim margin', 0, 35, '%')}
    </div>`;
  }

  if (tab === 'color') {
    return `<div class="bie-sec">
      <div class="bie-chips">${Object.entries(FILTER_PRESETS).map(([k, p]) => `<button type="button" class="bie-chip${s.preset === k ? ' is-active' : ''}" data-preset="${k}">${p.label}</button>`).join('')}</div>
      ${slider(s, 'brightness', 'Brightness', 40, 180, '%')}
      ${slider(s, 'contrast', 'Contrast', 40, 180, '%')}
      ${slider(s, 'saturate', 'Saturation', 0, 220, '%')}
      ${slider(s, 'warmth', 'Warmth', -100, 100, '')}
      ${slider(s, 'hue', 'Hue shift', -180, 180, '°')}
      ${slider(s, 'sharpen', 'Sharpen', 0, 100, '%')}
      ${slider(s, 'blur', 'Blur', 0, 16, 'px', 0.5)}
      ${slider(s, 'vignette', 'Vignette', 0, 100, '%')}
    </div>`;
  }

  if (tab === 'frame') {
    return `<div class="bie-sec">
      ${slider(s, 'padding', 'Padding', 0, 28, '%')}
      ${slider(s, 'radius', 'Corner radius', 0, 50, '%')}
      <span class="bie-label">Backdrop</span>
      <div class="bie-chips">
        ${Object.keys(BACKDROPS).map(k => `<button type="button" class="bie-chip${s.backdrop === k ? ' is-active' : ''}" data-bg="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}
        <button type="button" class="bie-chip${s.backdrop === 'custom' ? ' is-active' : ''}" data-bg="custom">Custom</button>
      </div>
      ${s.backdrop === 'custom' ? `<label class="bie-field"><span class="bie-label">Backdrop color</span><input type="color" class="bie-input" data-k="backdropColor" value="${s.backdropColor}" /></label>` : ''}
      <label class="bie-field"><span class="bie-label">JPG transparency matte</span><input type="color" class="bie-input" data-k="matte" value="${s.matte}" /></label>
    </div>`;
  }

  if (tab === 'mark') {
    return `<div class="bie-sec">
      <label class="bie-field"><span class="bie-label">Watermark mode</span>
        <select class="bie-select" data-k="wmMode">${opt(s.wmMode, 'off', 'Off')}${opt(s.wmMode, 'text', 'Text')}${opt(s.wmMode, 'logo', 'Logo image')}</select>
      </label>
      ${s.wmMode === 'text' ? `<label class="bie-field"><span class="bie-label">Text</span><input type="text" class="bie-input" data-k="wmText" value="${escapeHtml(s.wmText)}" /></label><label class="bie-field"><span class="bie-label">Color</span><input type="color" class="bie-input" data-k="wmColor" value="${s.wmColor}" /></label>` : ''}
      ${s.wmMode === 'logo' ? `<div class="bie-row"><button type="button" class="bie-btn bie-btn-sm" id="bie-pick-logo">${hasLogo ? 'Change logo' : 'Upload logo'}</button><span class="bie-stat">${hasLogo ? 'Logo ready' : 'No logo yet'}</span></div>` : ''}
      ${s.wmMode !== 'off' ? `
        ${slider(s, 'wmSize', 'Size', 2, 35, '%')}
        ${slider(s, 'wmOpacity', 'Opacity', 10, 100, '%')}
        ${slider(s, 'wmAngle', 'Angle', -45, 45, '°')}
        <label class="bie-check"><input type="checkbox" data-k="wmTile"${s.wmTile ? ' checked' : ''} /> Repeat as grid tile</label>
        ${s.wmTile ? '' : `<div class="bie-field"><span class="bie-label">Position</span>${anchorGrid(s, 'wmAnchor')}</div>`}
      ` : ''}
    </div>`;
  }

  return `<div class="bie-sec">
    <div class="bie-field-row">
      <label class="bie-field"><span class="bie-label">Format</span>
        <select class="bie-select" data-k="format">${opt(s.format, 'keep', 'Keep original')}${opt(s.format, 'webp', 'WebP')}${opt(s.format, 'jpg', 'JPG')}${opt(s.format, 'png', 'PNG')}${opt(s.format, 'avif', 'AVIF')}</select>
      </label>
      <label class="bie-field"><span class="bie-label">Case</span>
        <select class="bie-select" data-k="renameCase">${opt(s.renameCase, 'keep', 'Keep')}${opt(s.renameCase, 'lower', 'lower')}${opt(s.renameCase, 'upper', 'UPPER')}${opt(s.renameCase, 'slug', 'slug-case')}</select>
      </label>
    </div>
    ${s.format === 'png' ? '' : slider(s, 'quality', 'Quality', 20, 100, '%')}
    <label class="bie-field"><span class="bie-label">Filename pattern</span><input type="text" class="bie-input" data-k="renamePattern" value="${escapeHtml(s.renamePattern)}" placeholder="{name}" /></label>
    <div class="bie-field-row">
      <label class="bie-field"><span class="bie-label">Prefix</span><input type="text" class="bie-input" data-k="renamePrefix" value="${escapeHtml(s.renamePrefix)}" /></label>
      <label class="bie-field"><span class="bie-label">Suffix</span><input type="text" class="bie-input" data-k="renameSuffix" value="${escapeHtml(s.renameSuffix)}" /></label>
    </div>
    <div class="bie-field-row">
      <label class="bie-field"><span class="bie-label">Start #</span><input type="number" class="bie-input" min="0" data-k="renameStart" value="${s.renameStart}" /></label>
      <label class="bie-field"><span class="bie-label">Zero pad</span><input type="number" class="bie-input" min="1" max="6" data-k="renamePad" value="${s.renamePad}" /></label>
    </div>
    <span class="bie-stat">Tokens: {name} {index} {w} {h} {ext}</span>
  </div>`;
}
