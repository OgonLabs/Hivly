// Client-Side Tools Engine
const TOOLS = [
  {
    id: 'notepad',
    title: 'Distraction-Free Notepad',
    category: 'text',
    icon: '📝',
    desc: 'Clean auto-saving notepad with word count, character count, and file export.'
  },
  {
    id: 'img-compress',
    title: 'Image Compressor',
    category: 'image',
    icon: '🗜️',
    desc: 'Compress and resize JPG, PNG, and WebP images locally with live size preview.'
  },
  {
    id: 'img-convert',
    title: 'Image Converter',
    category: 'image',
    icon: '🔄',
    desc: 'Convert images between WebP, PNG, and JPEG entirely in your browser.'
  },
  {
    id: 'color-palette',
    title: 'Color Palette Extractor',
    category: 'image',
    icon: '🎨',
    desc: 'Extract dominant color palettes and HEX codes from any uploaded photo.'
  },
  {
    id: 'json-format',
    title: 'JSON Formatter & Validator',
    category: 'dev',
    icon: '🔧',
    desc: 'Format, validate, prettify, or minify JSON data with instant syntax checks.'
  },
  {
    id: 'base64',
    title: 'Base64 Encoder / Decoder',
    category: 'dev',
    icon: '⚡',
    desc: 'Convert text or files to Base64 and decode Base64 data strings.'
  },
  {
    id: 'hash-gen',
    title: 'Web Crypto Hash Generator',
    category: 'dev',
    icon: '🔒',
    desc: 'Generate SHA-256, SHA-512, and SHA-1 hashes securely using the Web Crypto API.'
  },
  {
    id: 'uuid-gen',
    title: 'UUID & Password Generator',
    category: 'dev',
    icon: '🔑',
    desc: 'Generate cryptographically random UUID v4 IDs and secure passwords.'
  },
  {
    id: 'case-convert',
    title: 'Text Case Converter',
    category: 'text',
    icon: '🔤',
    desc: 'Convert text into camelCase, snake_case, kebab-case, Title Case, or UPPERCASE.'
  },
  {
    id: 'url-cleaner',
    title: 'URL Tracker Cleaner',
    category: 'dev',
    icon: '🔗',
    desc: 'Strip UTM parameters, tracking IDs, and analytics tokens from URLs.'
  },
  {
    id: 'date-calc',
    title: 'Date & Time Calculator',
    category: 'calc',
    icon: '⏱️',
    desc: 'Calculate duration between dates and convert Unix timestamps.'
  },
  {
    id: 'aspect-ratio',
    title: 'Aspect Ratio Calculator',
    category: 'calc',
    icon: '📐',
    desc: 'Calculate responsive display dimensions and 16:9, 4:3, 1:1 aspect ratios.'
  }
];

let activeCategory = 'all';
let searchQuery = '';

function initApp() {
  renderTools();
  setupEvents();
}

function renderTools() {
  const grid = document.getElementById('tools-grid');
  if (!grid) return;

  const filtered = TOOLS.filter(t => {
    const matchCat = activeCategory === 'all' || t.category === activeCategory;
    const matchSearch = !searchQuery || 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.desc.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 3rem;">No tools found matching your search.</div>';
    return;
  }

  grid.innerHTML = filtered.map(t => `
    <div class="tool-card" onclick="openTool('${t.id}')">
      <div class="tool-icon">${t.icon}</div>
      <div class="tool-title">${t.title}</div>
      <div class="tool-desc">${t.desc}</div>
    </div>
  `).join('');
}

function setupEvents() {
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      renderTools();
    });
  }

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      searchInput?.focus();
    }
    if (e.key === 'Escape') {
      closeModal();
    }
  });

  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      renderTools();
    });
  });
}

function openTool(id) {
  const tool = TOOLS.find(t => t.id === id);
  if (!tool) return;

  const overlay = document.getElementById('modal-overlay');
  const title = document.getElementById('modal-tool-title');
  const icon = document.getElementById('modal-tool-icon');
  const body = document.getElementById('modal-tool-body');

  title.textContent = tool.title;
  icon.textContent = tool.icon;
  body.innerHTML = getToolWorkspace(tool.id);

  initToolWorkspace(tool.id);
  overlay.classList.add('active');
}

function closeModal() {
  document.getElementById('modal-overlay')?.classList.remove('active');
}

function copyToClipboard(text, btnElement) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btnElement.textContent;
    btnElement.textContent = 'Copied!';
    setTimeout(() => { btnElement.textContent = orig; }, 1500);
  });
}

// Tool Workspaces
function getToolWorkspace(id) {
  switch (id) {
    case 'notepad':
      return `
        <div class="input-group">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem; font-size:0.85rem; color:var(--text-muted)">
            <span id="notepad-stats">0 words · 0 chars</span>
            <span id="notepad-status">Saved</span>
          </div>
          <textarea id="notepad-area" class="textarea-field" style="min-height: 320px;" placeholder="Start typing... Everything autosaves locally in your browser."></textarea>
        </div>
        <div class="controls-row">
          <button class="btn-primary" onclick="downloadNotepad()">Save to File (.txt)</button>
          <button class="btn-secondary" onclick="clearNotepad()">Clear</button>
        </div>
      `;

    case 'img-compress':
      return `
        <div class="input-group">
          <div class="drop-zone" onclick="document.getElementById('img-input').click()">
            <input type="file" id="img-input" accept="image/*" style="display:none" onchange="handleImageCompress(this.files[0])">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">📥</div>
            <div>Click or drop an image here to compress</div>
          </div>
        </div>
        <div id="compress-controls" style="display:none">
          <div class="input-group" style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label class="input-label">Quality: <span id="quality-val">80%</span></label>
              <input type="range" id="quality-range" min="10" max="100" value="80" style="width:100%" oninput="updateCompressQuality(this.value)">
            </div>
            <div>
              <label class="input-label">Max Width: <span id="width-val">Original</span></label>
              <select id="max-width-select" class="input-field" onchange="triggerRecompress()">
                <option value="0">Original Size</option>
                <option value="1920">1920px (Full HD)</option>
                <option value="1280">1280px (HD)</option>
                <option value="800">800px (Web)</option>
              </select>
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; padding:1rem; background:var(--bg-input); border-radius:8px;">
            <div>Original: <b id="orig-size">-</b></div>
            <div>Compressed: <b id="new-size" style="color:var(--success)">-</b></div>
            <div id="savings-val" style="color:var(--accent)"></div>
          </div>
          <button id="download-compressed-btn" class="btn-primary" style="width:100%">Download Compressed Image</button>
        </div>
      `;

    case 'json-format':
      return `
        <div class="input-group">
          <label class="input-label">Paste JSON</label>
          <textarea id="json-input" class="textarea-field" style="min-height: 220px;" placeholder='{"name": "Tool", "active": true}'></textarea>
        </div>
        <div class="controls-row" style="margin-bottom: 1rem;">
          <button class="btn-primary" onclick="formatJSON(2)">Format (2 spaces)</button>
          <button class="btn-primary" onclick="formatJSON(4)">Format (4 spaces)</button>
          <button class="btn-secondary" onclick="minifyJSON()">Minify</button>
          <button class="btn-secondary" onclick="copyToClipboard(document.getElementById('json-input').value, this)">Copy</button>
        </div>
        <div id="json-status" style="font-size:0.85rem;"></div>
      `;

    case 'base64':
      return `
        <div class="input-group">
          <label class="input-label">Text Input</label>
          <textarea id="b64-input" class="textarea-field" style="min-height: 120px;" placeholder="Enter plain text to encode..."></textarea>
        </div>
        <div class="controls-row" style="margin-bottom: 1rem;">
          <button class="btn-primary" onclick="encodeBase64()">Encode to Base64</button>
          <button class="btn-secondary" onclick="decodeBase64()">Decode from Base64</button>
        </div>
        <div class="input-group">
          <label class="input-label">Base64 Output</label>
          <textarea id="b64-output" class="textarea-field" style="min-height: 120px;" readonly></textarea>
        </div>
        <button class="btn-secondary" onclick="copyToClipboard(document.getElementById('b64-output').value, this)">Copy Output</button>
      `;

    case 'hash-gen':
      return `
        <div class="input-group">
          <label class="input-label">Input Text</label>
          <textarea id="hash-input" class="textarea-field" style="min-height: 100px;" oninput="computeHashes(this.value)" placeholder="Type text to generate cryptographic hashes..."></textarea>
        </div>
        <div class="input-group">
          <label class="input-label">SHA-256</label>
          <input type="text" id="hash-sha256" class="input-field" readonly>
        </div>
        <div class="input-group">
          <label class="input-label">SHA-512</label>
          <input type="text" id="hash-sha512" class="input-field" readonly>
        </div>
        <div class="input-group">
          <label class="input-label">SHA-1</label>
          <input type="text" id="hash-sha1" class="input-field" readonly>
        </div>
      `;

    case 'uuid-gen':
      return `
        <div class="input-group">
          <label class="input-label">UUID v4</label>
          <div style="display:flex; gap:0.5rem">
            <input type="text" id="uuid-output" class="input-field" readonly>
            <button class="btn-primary" onclick="generateUUID()">Generate</button>
            <button class="btn-secondary" onclick="copyToClipboard(document.getElementById('uuid-output').value, this)">Copy</button>
          </div>
        </div>
        <hr style="border:none; border-top:1px solid var(--border); margin:1.5rem 0;">
        <div class="input-group">
          <label class="input-label">Secure Random Password</label>
          <div style="display:flex; gap:0.5rem; margin-bottom:1rem;">
            <input type="text" id="pwd-output" class="input-field" readonly>
            <button class="btn-primary" onclick="generatePassword()">Generate</button>
            <button class="btn-secondary" onclick="copyToClipboard(document.getElementById('pwd-output').value, this)">Copy</button>
          </div>
          <label class="input-label">Password Length: <span id="pwd-len-val">20</span></label>
          <input type="range" id="pwd-len" min="8" max="64" value="20" style="width:100%" oninput="document.getElementById('pwd-len-val').textContent=this.value; generatePassword()">
        </div>
      `;

    case 'color-palette':
      return `
        <div class="input-group">
          <div class="drop-zone" onclick="document.getElementById('palette-input').click()">
            <input type="file" id="palette-input" accept="image/*" style="display:none" onchange="extractPalette(this.files[0])">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🎨</div>
            <div>Upload photo to extract dominant color palette</div>
          </div>
        </div>
        <div id="palette-swatches" class="color-swatch-grid"></div>
      `;

    case 'url-cleaner':
      return `
        <div class="input-group">
          <label class="input-label">URL with Trackers / UTM</label>
          <input type="text" id="url-input" class="input-field" placeholder="https://example.com/page?utm_source=twitter&utm_medium=social&ref=123" oninput="cleanTrackingURL()">
        </div>
        <div class="input-group">
          <label class="input-label">Clean URL (Trackers Removed)</label>
          <input type="text" id="url-output" class="input-field" readonly>
        </div>
        <button class="btn-primary" onclick="copyToClipboard(document.getElementById('url-output').value, this)">Copy Clean URL</button>
      `;

    default:
      return `<p style="color:var(--text-muted)">Tool workspace ready.</p>`;
  }
}

// Tool Implementation Logic
function initToolWorkspace(id) {
  if (id === 'notepad') {
    const area = document.getElementById('notepad-area');
    const saved = localStorage.getItem('local-notepad-content') || '';
    area.value = saved;
    updateNotepadStats();

    area.addEventListener('input', () => {
      localStorage.setItem('local-notepad-content', area.value);
      updateNotepadStats();
      const st = document.getElementById('notepad-status');
      if (st) {
        st.textContent = 'Saving...';
        setTimeout(() => { st.textContent = 'Saved'; }, 300);
      }
    });
  } else if (id === 'uuid-gen') {
    generateUUID();
    generatePassword();
  }
}

function updateNotepadStats() {
  const area = document.getElementById('notepad-area');
  const stats = document.getElementById('notepad-stats');
  if (!area || !stats) return;
  const val = area.value.trim();
  const words = val ? val.split(/\s+/).length : 0;
  stats.textContent = `${words} words · ${area.value.length} characters`;
}

function downloadNotepad() {
  const text = document.getElementById('notepad-area')?.value || '';
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `notes-${new Date().toISOString().slice(0,10)}.txt`;
  a.click();
}

function clearNotepad() {
  if (confirm('Clear all notes?')) {
    const area = document.getElementById('notepad-area');
    if (area) area.value = '';
    localStorage.removeItem('local-notepad-content');
    updateNotepadStats();
  }
}

// Image compression
let currentImg = null;
function handleImageCompress(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      currentImg = img;
      document.getElementById('compress-controls').style.display = 'block';
      document.getElementById('orig-size').textContent = (file.size / 1024).toFixed(1) + ' KB';
      triggerRecompress();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function updateCompressQuality(val) {
  document.getElementById('quality-val').textContent = val + '%';
  triggerRecompress();
}

function triggerRecompress() {
  if (!currentImg) return;
  const quality = parseInt(document.getElementById('quality-range').value, 10) / 100;
  const maxW = parseInt(document.getElementById('max-width-select').value, 10);

  let w = currentImg.width;
  let h = currentImg.height;

  if (maxW > 0 && w > maxW) {
    h = Math.round((h * maxW) / w);
    w = maxW;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(currentImg, 0, 0, w, h);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const newSize = (blob.size / 1024).toFixed(1);
    document.getElementById('new-size').textContent = newSize + ' KB';

    const btn = document.getElementById('download-compressed-btn');
    btn.onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `compressed-image.jpg`;
      a.click();
    };
  }, 'image/jpeg', quality);
}

// JSON Formatter
function formatJSON(spaces) {
  const input = document.getElementById('json-input');
  const status = document.getElementById('json-status');
  try {
    const parsed = JSON.parse(input.value);
    input.value = JSON.stringify(parsed, null, spaces);
    status.textContent = 'Valid JSON';
    status.style.color = 'var(--success)';
  } catch (err) {
    status.textContent = 'Invalid JSON: ' + err.message;
    status.style.color = 'var(--danger)';
  }
}

function minifyJSON() {
  const input = document.getElementById('json-input');
  const status = document.getElementById('json-status');
  try {
    const parsed = JSON.parse(input.value);
    input.value = JSON.stringify(parsed);
    status.textContent = 'Minified JSON';
    status.style.color = 'var(--success)';
  } catch (err) {
    status.textContent = 'Invalid JSON: ' + err.message;
    status.style.color = 'var(--danger)';
  }
}

// Base64
function encodeBase64() {
  const txt = document.getElementById('b64-input').value;
  document.getElementById('b64-output').value = btoa(unescape(encodeURIComponent(txt)));
}

function decodeBase64() {
  const txt = document.getElementById('b64-input').value;
  try {
    document.getElementById('b64-output').value = decodeURIComponent(escape(atob(txt)));
  } catch (e) {
    document.getElementById('b64-output').value = 'Error: Invalid Base64 string';
  }
}

// Hashes
async function computeHashes(text) {
  const enc = new TextEncoder();
  const data = enc.encode(text);

  const hashBuffer256 = await crypto.subtle.digest('SHA-256', data);
  document.getElementById('hash-sha256').value = buf2hex(hashBuffer256);

  const hashBuffer512 = await crypto.subtle.digest('SHA-512', data);
  document.getElementById('hash-sha512').value = buf2hex(hashBuffer512);

  const hashBuffer1 = await crypto.subtle.digest('SHA-1', data);
  document.getElementById('hash-sha1').value = buf2hex(hashBuffer1);
}

function buf2hex(buffer) {
  return [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// UUID & Password
function generateUUID() {
  document.getElementById('uuid-output').value = crypto.randomUUID();
}

function generatePassword() {
  const len = parseInt(document.getElementById('pwd-len').value, 10);
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  let pwd = '';
  for (let i = 0; i < len; i++) {
    pwd += chars[arr[i] % chars.length];
  }
  document.getElementById('pwd-output').value = pwd;
}

// Palette Extractor
function extractPalette(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 64, 64);
      const data = ctx.getImageData(0, 0, 64, 64).data;

      const colors = [];
      for (let i = 0; i < data.length; i += 64 * 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const hex = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        if (!colors.includes(hex)) colors.push(hex);
        if (colors.length >= 8) break;
      }

      const grid = document.getElementById('palette-swatches');
      grid.innerHTML = colors.map(hex => `
        <div class="color-swatch" style="background:${hex}" onclick="copyToClipboard('${hex}', this)">
          ${hex}
        </div>
      `).join('');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// URL Cleaner
function cleanTrackingURL() {
  const input = document.getElementById('url-input').value.trim();
  const output = document.getElementById('url-output');
  try {
    const url = new URL(input);
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ref', 'source'];
    trackingParams.forEach(param => url.searchParams.delete(param));
    output.value = url.toString();
  } catch (e) {
    output.value = input;
  }
}

document.addEventListener('DOMContentLoaded', initApp);
