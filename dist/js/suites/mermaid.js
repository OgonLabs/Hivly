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

  function setupMermaidEditor() {
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    island.innerHTML = `
      <div id="mermaid-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Template:</span>
            <select id="mermaid-template-select" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none">
              <option value="flowchart">Flowchart (Graph TD)</option>
              <option value="sequence">Sequence Diagram</option>
              <option value="state">State Diagram</option>
              <option value="classDiagram">Class Diagram</option>
              <option value="erDiagram">Entity Relationship (ER)</option>
              <option value="gitGraph">Git Graph</option>
              <option value="gantt">Gantt Roadmap</option>
            </select>
            <span id="mermaid-status" class="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700">
              ● Ready
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="mermaid-toggle-code" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
              Minimize Code
            </button>
            <button id="mermaid-fullscreen" type="button" title="Maximize / Minimize workspace (Esc)" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">
              ⛶ Maximize
            </button>
            <button id="mermaid-copy-code" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
              Copy Code
            </button>
            <button id="mermaid-dl-svg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
              Download SVG
            </button>
            <button id="mermaid-dl-png" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Download PNG
            </button>
          </div>
        </div>

        <!-- Visual Creation Toolbar for Nodes and Connectors -->
        <div class="flex flex-wrap items-center gap-1.5 border-b border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs">
          <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] mr-1">Insert Element:</span>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="[Step Node]">▭ [Node]</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="{Decision?}">◇ {Decision}</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="((Start/End))">⬭ ((Circle))</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="[(Database)]">🛢 [(DB)]</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="[[Subroutine]]">▤ [[Sub]]</button>
          <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] mx-1">Connectors:</span>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="-->">➔ --></button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="-->|Yes|">➔|Yes|</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="-.->">⇢ -.-></button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="==>">➜ ==></button>
          <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] mx-1">Layout:</span>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="TD">Top-Down</button>
          <button type="button" class="mm-tool-btn px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] font-mono text-[11px]" data-insert="LR">Left-Right</button>
        </div>

        <div id="mermaid-split-grid" class="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] min-h-[560px] flex-1">
          <div id="mermaid-code-pane" class="flex flex-col bg-[var(--bg)]">
            <div class="flex items-center justify-between border-b border-[var(--rule)] px-4 py-2 bg-[var(--card)] text-xs text-[var(--muted)] font-mono">
              <span>MERMAID SYNTAX</span>
              <button id="mermaid-clear" class="hover:text-red-500 text-xs">Clear</button>
            </div>
            <textarea id="mermaid-code-input" class="flex-1 w-full min-h-[460px] p-4 font-mono text-sm leading-relaxed bg-transparent outline-none resize-none text-[var(--ink)]" spellcheck="false" placeholder="Write Mermaid diagram syntax here..."></textarea>
          </div>

          <div id="mermaid-preview-pane" class="flex flex-col bg-[var(--card)]">
            <div class="flex items-center justify-between border-b border-[var(--rule)] px-4 py-2 bg-[var(--bg)] text-xs text-[var(--muted)] font-mono">
              <span>LIVE DIAGRAM PREVIEW</span>
              <div class="flex items-center gap-1.5">
                <button id="mermaid-zoom-out" type="button" class="px-2 py-0.5 rounded border border-[var(--rule)] hover:border-[var(--accent)] text-xs font-bold">−</button>
                <span id="mermaid-zoom-val" class="min-w-[3rem] text-center font-mono text-[11px]">100%</span>
                <button id="mermaid-zoom-in" type="button" class="px-2 py-0.5 rounded border border-[var(--rule)] hover:border-[var(--accent)] text-xs font-bold">+</button>
                <button id="mermaid-zoom-reset" type="button" class="px-2 py-0.5 rounded border border-[var(--rule)] hover:border-[var(--accent)] text-xs">Fit / Reset</button>
              </div>
            </div>
            <div class="flex-1 overflow-hidden p-4 flex items-center justify-center relative bg-white min-h-[460px] cursor-grab select-none" id="mermaid-preview-container">
              <div id="mermaid-render-output" class="transition-transform duration-75 origin-center select-none w-full flex items-center justify-center"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    const templates = {
      flowchart: 'graph TD\n    A[Start Request] --> B{Valid Token?}\n    B -->|Yes| C[Process Data]\n    B -->|No| D[Return 401 Unauthorized]\n    C --> E[Commit Transaction]\n    E --> F[Return 200 OK]',
      sequence: 'sequenceDiagram\n    autonumber\n    actor User\n    participant Client as Browser Client\n    participant API as Edge API\n    participant DB as SQLite DB\n\n    User->>Client: Submit Form\n    Client->>API: POST /api/v1/action\n    API->>DB: Query User Record\n    DB-->>API: User Data (2ms)\n    API-->>Client: 200 Success JSON\n    Client-->>User: Display Toast Notification',
      state: 'stateDiagram-v2\n    [*] --> Idle\n    Idle --> Running: Start Job\n    Running --> Paused: Pause\n    Paused --> Running: Resume\n    Running --> Completed: Success\n    Running --> Failed: Exception\n    Failed --> Running: Retry\n    Completed --> [*]',
      classDiagram: 'classDiagram\n    class User {\n        +String id\n        +String email\n        +Boolean isActive\n        +login() Boolean\n        +updateProfile() Void\n    }\n    class Order {\n        +String orderNumber\n        +Float totalAmount\n        +calculateTax() Float\n    }\n    User "1" --> "*" Order : places',
      erDiagram: 'erDiagram\n    CUSTOMER ||--o{ ORDER : places\n    ORDER ||--|{ LINE-ITEM : contains\n    CUSTOMER }|..|{ ADDRESS : uses\n    PRODUCT ||--o{ LINE-ITEM : referenced',
      gitGraph: 'gitGraph\n    commit id: "Initial commit"\n    branch feature-diagrams\n    checkout feature-diagrams\n    commit id: "Add mermaid editor"\n    commit id: "Support SVG export"\n    checkout main\n    merge feature-diagrams id: "Merge PR #14"\n    commit id: "Release v1.2"',
      gantt: 'gantt\n    title Software Launch Roadmap\n    dateFormat YYYY-MM-DD\n    section Research\n    Requirements Discovery :done, des1, 2026-11-01, 2026-11-07\n    Architecture Review    :done, des2, 2026-11-08, 2026-11-14\n    section Engineering\n    Core Engine Hydration   :active, eng1, 2026-11-15, 2026-11-25\n    Playwright Verification :eng2, 2026-11-26, 2026-11-30\n    Production Deploy       :milestone, 2026-11-30, 0d'
    };

    const codeInput = document.getElementById('mermaid-code-input');
    const templateSelect = document.getElementById('mermaid-template-select');
    const renderOutput = document.getElementById('mermaid-render-output');
    const statusBadge = document.getElementById('mermaid-status');
    const copyCodeBtn = document.getElementById('mermaid-copy-code');
    const dlSvgBtn = document.getElementById('mermaid-dl-svg');
    const dlPngBtn = document.getElementById('mermaid-dl-png');
    const clearBtn = document.getElementById('mermaid-clear');

    let currentZoom = 1;
    let panX = 0, panY = 0;
    let isMaximized = false;
    let codeMinimized = false;
    const shell = document.getElementById('mermaid-shell');
    const splitGrid = document.getElementById('mermaid-split-grid');
    const codePane = document.getElementById('mermaid-code-pane');
    const previewContainer = document.getElementById('mermaid-preview-container');
    const toggleCodeBtn = document.getElementById('mermaid-toggle-code');
    const fsBtn = document.getElementById('mermaid-fullscreen');
    const zoomVal = document.getElementById('mermaid-zoom-val');

    function applyTransform() {
      renderOutput.style.transform = `translate(${panX}px, ${panY}px) scale(${currentZoom})`;
      if (zoomVal) zoomVal.textContent = `${Math.round(currentZoom * 100)}%`;
    }

    function setMaximized(next) {
      isMaximized = next;
      if (shell) {
        if (next) {
          shell.className = 'fixed inset-0 z-[100] bg-[var(--card)] flex flex-col overflow-hidden';
          document.body.style.overflow = 'hidden';
        } else {
          shell.className = 'overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col';
          document.body.style.overflow = '';
        }
      }
      if (fsBtn) fsBtn.textContent = next ? '🗗 Minimize' : '⛶ Maximize';
    }
    if (fsBtn) fsBtn.onclick = () => setMaximized(!isMaximized);
    if (toggleCodeBtn && codePane && splitGrid) {
      toggleCodeBtn.onclick = () => {
        codeMinimized = !codeMinimized;
        codePane.classList.toggle('hidden', codeMinimized);
        splitGrid.className = codeMinimized
          ? 'grid grid-cols-1 min-h-[560px] flex-1'
          : 'grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] min-h-[560px] flex-1';
        toggleCodeBtn.textContent = codeMinimized ? 'Show Code' : 'Minimize Code';
      };
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMaximized) setMaximized(false);
    });
    if (previewContainer) {
      previewContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        currentZoom = Math.max(0.25, Math.min(4, currentZoom * (e.deltaY < 0 ? 1.1 : 0.9)));
        applyTransform();
      }, { passive: false });
      let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
      previewContainer.addEventListener('pointerdown', (e) => {
        dragging = true; sx = e.clientX; sy = e.clientY; ox = panX; oy = panY;
        previewContainer.style.cursor = 'grabbing';
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        panX = ox + (e.clientX - sx);
        panY = oy + (e.clientY - sy);
        applyTransform();
      });
      window.addEventListener('pointerup', () => {
        if (dragging) { dragging = false; if (previewContainer) previewContainer.style.cursor = 'grab'; }
      });
    }

    codeInput.value = templates.flowchart;

    function ensureMermaid(callback) {
      if (window.mermaid) {
        callback();
        return;
      }
      const s = document.createElement('script');
      s.src = '/js/mermaid.min.js';
      s.onload = () => {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'loose'
        });
        callback();
      };
      s.onerror = () => {
        statusBadge.className = 'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700';
        statusBadge.textContent = '● Native Mode';
      };
      document.head.appendChild(s);
    }

    let renderTimer = null;
    async function renderMermaid() {
      const code = codeInput.value.trim();
      if (!code) {
        renderOutput.innerHTML = '<span class="text-xs text-[var(--muted)]">Diagram preview is empty. Enter Mermaid code to render.</span>';
        statusBadge.className = 'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-gray-100 text-gray-700';
        statusBadge.textContent = '● Empty';
        return;
      }

      ensureMermaid(async () => {
        if (!window.mermaid) return;
        try {
          const uniqueId = 'mermaid-' + Math.random().toString(36).substring(2, 9);
          const { svg } = await window.mermaid.render(uniqueId, code);
          renderOutput.innerHTML = svg;
          statusBadge.className = 'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700';
          statusBadge.textContent = '● Valid Syntax';
        } catch (err) {
          statusBadge.className = 'inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold bg-rose-100 text-rose-700';
          statusBadge.textContent = '⚠ Syntax Error';
          renderOutput.innerHTML = `<div class="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-mono max-w-md">${err.message || 'Syntax Error in Mermaid markup'}</div>`;
        }
      });
    }

    codeInput.addEventListener('input', () => {
      clearTimeout(renderTimer);
      renderTimer = setTimeout(renderMermaid, 300);
    });

    island.querySelectorAll(".mm-tool-btn").forEach(btn => {
      btn.onclick = () => {
        const snippet = btn.dataset.insert;
        if (!snippet) return;
        const start = codeInput.selectionStart || 0;
        const end = codeInput.selectionEnd || 0;
        const val = codeInput.value;
        if (snippet === "TD" || snippet === "LR") {
          codeInput.value = val.replace(/graph (TD|LR|TB|BT|RL)/, `graph ${snippet}`);
        } else {
          const insertText = (start > 0 && val[start - 1] !== " " && val[start - 1] !== "\n" ? " " : "") + snippet + " ";
          codeInput.value = val.substring(0, start) + insertText + val.substring(end);
          codeInput.selectionStart = codeInput.selectionEnd = start + insertText.length;
        }
        codeInput.focus();
        renderMermaid();
      };
    });

    templateSelect.addEventListener('change', () => {
      const key = templateSelect.value;
      if (templates[key]) {
        codeInput.value = templates[key];
        renderMermaid();
      }
    });

    document.getElementById('mermaid-zoom-in').onclick = () => {
      currentZoom = Math.min(4, currentZoom + 0.2);
      applyTransform();
    };
    document.getElementById('mermaid-zoom-out').onclick = () => {
      currentZoom = Math.max(0.25, currentZoom - 0.2);
      applyTransform();
    };
    document.getElementById('mermaid-zoom-reset').onclick = () => {
      currentZoom = 1; panX = 0; panY = 0;
      applyTransform();
    };

    copyCodeBtn.onclick = () => {
      navigator.clipboard.writeText(codeInput.value).then(() => {
        const orig = copyCodeBtn.textContent;
        copyCodeBtn.textContent = 'Copied!';
        setTimeout(() => copyCodeBtn.textContent = orig, 1500);
      });
    };

    dlSvgBtn.onclick = () => {
      const svgEl = renderOutput.querySelector('svg');
      if (!svgEl) return;
      const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mermaid-diagram.svg';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };

    dlPngBtn.onclick = () => {
      const svgEl = renderOutput.querySelector('svg');
      if (!svgEl) return;
      const svgData = new XMLSerializer().serializeToString(svgEl);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        canvas.width = (img.width || 800) * 2;
        canvas.height = (img.height || 600) * 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'mermaid-diagram.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      };
      img.src = url;
    };

    clearBtn.onclick = () => {
      codeInput.value = '';
      renderMermaid();
    };

    renderMermaid();
  }


  // ==========================================
  // AI SUITE ENGINE (Comprehensive Tools)
  // ==========================================

  registerSuite('setupMermaidEditor', setupMermaidEditor);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
