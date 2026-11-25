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
    return runSuite('setupMermaidEditor');
  }

  function setupDrawSuite(ctx) {
    const isDraw = ctx.category === 'draw' || ctx.path.includes('/draw/') || ctx.host.startsWith('draw.');
    if (!isDraw) return;

    const island = document.querySelector('astro-island');
    if (!island) return;

    // A. Diagram Maker (/draw/diagram-maker/)
    if (ctx.path.includes('diagram-maker')) {
      setupMermaidEditor();
      return;
    }

    // B. Flowchart Maker
    if (ctx.path.includes('flowchart')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span class="text-[var(--muted)] mr-1">Add Shape:</span>
              <button id="fc-add-start" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">⬭ Start/End</button>
              <button id="fc-add-proc" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">▭ Process</button>
              <button id="fc-add-dec" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">◇ Decision</button>
              <button id="fc-add-io" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">▱ Input/Output</button>
              <button id="fc-connect-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">➔ Connect</button>
              <button id="fc-del-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2 py-1.5 hover:bg-red-50">Delete</button>
              <button id="fc-clear-btn" type="button" class="rounded-lg border border-[var(--rule)] px-2 py-1.5 hover:bg-black/5">Clear</button>
            </div>
            <button id="fc-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Download Flowchart (PNG)
            </button>
          </div>
          <div class="relative bg-white cursor-crosshair">
            <canvas id="fc-canvas" class="w-full h-[580px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Click shape to add. Drag to move. Double-click to rename. Click Connect and then two nodes to link with an arrow.
          </div>
        </div>
      `;

      const canvas = document.getElementById('fc-canvas');
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      let nodes = [
        { id: 1, type: 'start', text: 'Start Process', x: 220, y: 70, w: 140, h: 48 },
        { id: 2, type: 'proc', text: 'Verify Input Data', x: 220, y: 170, w: 150, h: 54 },
        { id: 3, type: 'dec', text: 'Valid Credentials?', x: 220, y: 290, w: 160, h: 68 },
        { id: 4, type: 'proc', text: 'Grant Access', x: 440, y: 300, w: 140, h: 54 },
        { id: 5, type: 'start', text: 'End', x: 440, y: 420, w: 120, h: 48 }
      ];
      let links = [
        { from: 1, to: 2, label: '' },
        { from: 2, to: 3, label: '' },
        { from: 3, to: 4, label: 'Yes' },
        { from: 4, to: 5, label: '' }
      ];

      let selectedNode = null;
      let connectMode = false;
      let connectSource = null;
      let isDragging = false;
      let dragOffset = { x: 0, y: 0 };

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx2d.scale(dpr, dpr);
        render();
      }

      function render() {
        const rect = canvas.getBoundingClientRect();
        ctx2d.clearRect(0, 0, rect.width, rect.height);

        // Dot grid
        ctx2d.fillStyle = '#e5e7eb';
        for (let x = 15; x < rect.width; x += 25) {
          for (let y = 15; y < rect.height; y += 25) {
            ctx2d.fillRect(x, y, 1.5, 1.5);
          }
        }

        // Links
        links.forEach(l => {
          const fromNode = nodes.find(n => n.id === l.from);
          const toNode = nodes.find(n => n.id === l.to);
          if (fromNode && toNode) {
            drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, l.label);
          }
        });

        // Nodes
        nodes.forEach(n => {
          const isSel = selectedNode === n;
          ctx2d.save();
          ctx2d.translate(n.x, n.y);
          ctx2d.lineWidth = isSel ? 2.5 : 1.5;
          ctx2d.strokeStyle = isSel ? '#0284c7' : '#374151';
          ctx2d.fillStyle = isSel ? '#f0f9ff' : '#ffffff';

          if (n.type === 'start') {
            ctx2d.beginPath();
            ctx2d.roundRect(-n.w/2, -n.h/2, n.w, n.h, n.h/2);
            ctx2d.fill();
            ctx2d.stroke();
          } else if (n.type === 'dec') {
            ctx2d.beginPath();
            ctx2d.moveTo(0, -n.h/2);
            ctx2d.lineTo(n.w/2, 0);
            ctx2d.lineTo(0, n.h/2);
            ctx2d.lineTo(-n.w/2, 0);
            ctx2d.closePath();
            ctx2d.fill();
            ctx2d.stroke();
          } else if (n.type === 'io') {
            const skew = 12;
            ctx2d.beginPath();
            ctx2d.moveTo(-n.w/2 + skew, -n.h/2);
            ctx2d.lineTo(n.w/2, -n.h/2);
            ctx2d.lineTo(n.w/2 - skew, n.h/2);
            ctx2d.lineTo(-n.w/2, n.h/2);
            ctx2d.closePath();
            ctx2d.fill();
            ctx2d.stroke();
          } else {
            ctx2d.beginPath();
            ctx2d.roundRect(-n.w/2, -n.h/2, n.w, n.h, 6);
            ctx2d.fill();
            ctx2d.stroke();
          }

          ctx2d.fillStyle = '#111827';
          ctx2d.font = '600 13px system-ui, -apple-system, sans-serif';
          ctx2d.textAlign = 'center';
          ctx2d.textBaseline = 'middle';
          ctx2d.fillText(n.text, 0, 0);
          ctx2d.restore();
        });
      }

      function drawArrow(x1, y1, x2, y2, label) {
        ctx2d.save();
        ctx2d.strokeStyle = '#4b5563';
        ctx2d.fillStyle = '#4b5563';
        ctx2d.lineWidth = 1.5;

        const angle = Math.atan2(y2 - y1, x2 - x1);
        const arrowLen = 10;

        ctx2d.beginPath();
        ctx2d.moveTo(x1, y1);
        ctx2d.lineTo(x2, y2);
        ctx2d.stroke();

        ctx2d.beginPath();
        ctx2d.moveTo(x2, y2);
        ctx2d.lineTo(x2 - arrowLen * Math.cos(angle - Math.PI / 6), y2 - arrowLen * Math.sin(angle - Math.PI / 6));
        ctx2d.lineTo(x2 - arrowLen * Math.cos(angle + Math.PI / 6), y2 - arrowLen * Math.sin(angle + Math.PI / 6));
        ctx2d.closePath();
        ctx2d.fill();

        if (label) {
          ctx2d.fillStyle = '#2563eb';
          ctx2d.font = '700 11px system-ui';
          ctx2d.textAlign = 'center';
          ctx2d.fillText(label, (x1 + x2)/2, (y1 + y2)/2 - 8);
        }
        ctx2d.restore();
      }

      function findNode(x, y) {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          if (x >= n.x - n.w/2 && x <= n.x + n.w/2 && y >= n.y - n.h/2 && y <= n.y + n.h/2) {
            return n;
          }
        }
        return null;
      }

      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const node = findNode(x, y);

        if (connectMode) {
          if (node) {
            if (!connectSource) {
              connectSource = node;
            } else if (connectSource !== node) {
              const label = prompt('Arrow label (e.g. Yes/No, or empty):', '') || '';
              links.push({ from: connectSource.id, to: node.id, label });
              connectMode = false;
              connectSource = null;
              document.getElementById('fc-connect-btn').style.backgroundColor = '';
            }
          }
          render();
          return;
        }

        if (node) {
          selectedNode = node;
          isDragging = true;
          dragOffset.x = x - node.x;
          dragOffset.y = y - node.y;
        } else {
          selectedNode = null;
        }
        render();
      });

      canvas.addEventListener('mousemove', (e) => {
        if (!isDragging || !selectedNode) return;
        const rect = canvas.getBoundingClientRect();
        selectedNode.x = Math.max(selectedNode.w/2, Math.min(rect.width - selectedNode.w/2, e.clientX - rect.left - dragOffset.x));
        selectedNode.y = Math.max(selectedNode.h/2, Math.min(rect.height - selectedNode.h/2, e.clientY - rect.top - dragOffset.y));
        render();
      });

      window.addEventListener('mouseup', () => { isDragging = false; });

      canvas.addEventListener('dblclick', (e) => {
        const rect = canvas.getBoundingClientRect();
        const node = findNode(e.clientX - rect.left, e.clientY - rect.top);
        if (node) {
          const newText = prompt('Edit label:', node.text);
          if (newText !== null && newText.trim()) {
            node.text = newText.trim();
            render();
          }
        }
      });

      document.getElementById('fc-add-start').addEventListener('click', () => {
        nodes.push({ id: Date.now(), type: 'start', text: 'Start/End', x: 180, y: 150, w: 130, h: 48 });
        render();
      });
      document.getElementById('fc-add-proc').addEventListener('click', () => {
        nodes.push({ id: Date.now(), type: 'proc', text: 'Step Action', x: 200, y: 200, w: 140, h: 54 });
        render();
      });
      document.getElementById('fc-add-dec').addEventListener('click', () => {
        nodes.push({ id: Date.now(), type: 'dec', text: 'Condition?', x: 220, y: 220, w: 150, h: 68 });
        render();
      });
      document.getElementById('fc-add-io').addEventListener('click', () => {
        nodes.push({ id: Date.now(), type: 'io', text: 'Data Input/Output', x: 180, y: 180, w: 140, h: 48 });
        render();
      });
      document.getElementById('fc-connect-btn').addEventListener('click', (e) => {
        connectMode = !connectMode;
        connectSource = null;
        e.target.style.backgroundColor = connectMode ? '#dbeafe' : '';
      });
      document.getElementById('fc-del-btn').addEventListener('click', () => {
        if (selectedNode) {
          links = links.filter(l => l.from !== selectedNode.id && l.to !== selectedNode.id);
          nodes = nodes.filter(n => n !== selectedNode);
          selectedNode = null;
          render();
        }
      });
      document.getElementById('fc-clear-btn').addEventListener('click', () => {
        if (confirm('Clear entire flowchart?')) {
          nodes = [];
          links = [];
          selectedNode = null;
          render();
        }
      });
      document.getElementById('fc-dl-btn').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'flowchart.png';
        a.click();
      });

      resize();
      window.addEventListener('resize', resize);
      return;
    }

    // B. Mind Map Maker
    if (ctx.path.includes('mind-map')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="mm-add-child" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 hover:opacity-90">+ Add Sub-topic</button>
              <button id="mm-add-sibling" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 hover:border-[var(--accent)]">+ Add Sibling</button>
              <button id="mm-del-node" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Delete</button>
              <button id="mm-color-btn" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 hover:bg-black/5">Change Color</button>
            </div>
            <button id="mm-dl-btn" type="button" class="rounded-lg bg-gray-900 text-white px-4 py-1.5 text-sm font-semibold hover:bg-black">
              Download Mind Map (PNG)
            </button>
          </div>
          <div class="relative bg-white cursor-grab">
            <canvas id="mm-canvas" class="w-full h-[580px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Click topic to select. Drag nodes to reposition. Double-click to rename topic.
          </div>
        </div>
      `;

      const canvas = document.getElementById('mm-canvas');
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

      let nodes = [
        { id: 1, parent: null, text: 'Central Project Idea', x: 380, y: 260, color: '#2563eb', isRoot: true },
        { id: 2, parent: 1, text: 'Research & Discovery', x: 180, y: 150, color: '#10b981' },
        { id: 3, parent: 1, text: 'Design & Architecture', x: 580, y: 150, color: '#f59e0b' },
        { id: 4, parent: 1, text: 'Implementation Plan', x: 580, y: 370, color: '#8b5cf6' },
        { id: 5, parent: 1, text: 'Testing & Launch', x: 180, y: 370, color: '#ec4899' }
      ];

      let selectedNode = nodes[0];
      let isDragging = false;
      let dragOffset = { x: 0, y: 0 };

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx2d.scale(dpr, dpr);
        render();
      }

      function render() {
        const rect = canvas.getBoundingClientRect();
        ctx2d.clearRect(0, 0, rect.width, rect.height);

        // Curved connections
        nodes.forEach(n => {
          if (n.parent) {
            const p = nodes.find(item => item.id === n.parent);
            if (p) {
              ctx2d.beginPath();
              ctx2d.moveTo(p.x, p.y);
              const cp1x = (p.x + n.x) / 2;
              const cp1y = p.y;
              const cp2x = (p.x + n.x) / 2;
              const cp2y = n.y;
              ctx2d.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, n.x, n.y);
              ctx2d.strokeStyle = n.color || '#9ca3af';
              ctx2d.lineWidth = n.isRoot ? 3 : 2;
              ctx2d.stroke();
            }
          }
        });

        // Nodes
        nodes.forEach(n => {
          const isSel = selectedNode === n;
          ctx2d.save();
          ctx2d.font = n.isRoot ? '700 14px system-ui' : '600 12px system-ui';
          const textWidth = ctx2d.measureText(n.text).width;
          const padX = n.isRoot ? 20 : 14;
          const padY = n.isRoot ? 12 : 8;
          const w = textWidth + padX * 2;
          const h = (n.isRoot ? 24 : 18) + padY * 2;
          n.w = w;
          n.h = h;

          ctx2d.fillStyle = n.isRoot ? '#1e293b' : '#ffffff';
          ctx2d.strokeStyle = isSel ? '#0284c7' : (n.color || '#9ca3af');
          ctx2d.lineWidth = isSel ? 3 : 2;

          ctx2d.beginPath();
          ctx2d.roundRect(n.x - w/2, n.y - h/2, w, h, n.isRoot ? 14 : 8);
          ctx2d.fill();
          ctx2d.stroke();

          ctx2d.fillStyle = n.isRoot ? '#ffffff' : '#1f2937';
          ctx2d.textAlign = 'center';
          ctx2d.textBaseline = 'middle';
          ctx2d.fillText(n.text, n.x, n.y);
          ctx2d.restore();
        });
      }

      function findNode(x, y) {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          if (x >= n.x - (n.w||80)/2 && x <= n.x + (n.w||80)/2 && y >= n.y - (n.h||35)/2 && y <= n.y + (n.h||35)/2) {
            return n;
          }
        }
        return null;
      }

      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const n = findNode(x, y);
        if (n) {
          selectedNode = n;
          isDragging = true;
          dragOffset.x = x - n.x;
          dragOffset.y = y - n.y;
        } else {
          selectedNode = null;
        }
        render();
      });

      canvas.addEventListener('mousemove', (e) => {
        if (!isDragging || !selectedNode) return;
        const rect = canvas.getBoundingClientRect();
        selectedNode.x = e.clientX - rect.left - dragOffset.x;
        selectedNode.y = e.clientY - rect.top - dragOffset.y;
        render();
      });

      window.addEventListener('mouseup', () => { isDragging = false; });

      canvas.addEventListener('dblclick', (e) => {
        const rect = canvas.getBoundingClientRect();
        const n = findNode(e.clientX - rect.left, e.clientY - rect.top);
        if (n) {
          const newText = prompt('Rename topic:', n.text);
          if (newText !== null && newText.trim()) {
            n.text = newText.trim();
            render();
          }
        }
      });

      document.getElementById('mm-add-child').addEventListener('click', () => {
        const parent = selectedNode || nodes[0];
        const offset = (Math.random() - 0.5) * 60;
        const color = parent.isRoot ? colors[Math.floor(Math.random() * colors.length)] : parent.color;
        const newNode = {
          id: Date.now(),
          parent: parent.id,
          text: 'New Sub-topic',
          x: parent.x + (parent.x < 380 ? -160 : 160),
          y: parent.y + offset,
          color
        };
        nodes.push(newNode);
        selectedNode = newNode;
        render();
      });

      document.getElementById('mm-add-sibling').addEventListener('click', () => {
        if (!selectedNode || selectedNode.isRoot) return;
        const parent = nodes.find(n => n.id === selectedNode.parent) || nodes[0];
        const newNode = {
          id: Date.now(),
          parent: parent.id,
          text: 'New Sibling Topic',
          x: selectedNode.x,
          y: selectedNode.y + 55,
          color: selectedNode.color
        };
        nodes.push(newNode);
        selectedNode = newNode;
        render();
      });

      document.getElementById('mm-del-node').addEventListener('click', () => {
        if (selectedNode && !selectedNode.isRoot) {
          const idsToDelete = new Set([selectedNode.id]);
          let added = true;
          while (added) {
            added = false;
            nodes.forEach(n => {
              if (idsToDelete.has(n.parent) && !idsToDelete.has(n.id)) {
                idsToDelete.add(n.id);
                added = true;
              }
            });
          }
          nodes = nodes.filter(n => !idsToDelete.has(n.id));
          selectedNode = nodes[0];
          render();
        }
      });

      document.getElementById('mm-color-btn').addEventListener('click', () => {
        if (selectedNode && !selectedNode.isRoot) {
          const curIdx = colors.indexOf(selectedNode.color);
          selectedNode.color = colors[(curIdx + 1) % colors.length];
          render();
        }
      });

      document.getElementById('mm-dl-btn').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'mind-map.png';
        a.click();
      });

      resize();
      window.addEventListener('resize', resize);
      return;
    }

    // C. Org Chart Maker (/draw/org-chart-maker/)
    if (ctx.path.includes("org-chart")) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="org-add-report" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 hover:opacity-90">+ Add Report</button>
              <button id="org-add-peer" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 hover:border-[var(--accent)]">+ Add Peer</button>
              <button id="org-del-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Delete</button>
              <button id="org-reset-btn" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 hover:bg-black/5">Reset</button>
            </div>
            <button id="org-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Download Org Chart (PNG)
            </button>
          </div>
          <div class="relative bg-white cursor-grab">
            <canvas id="org-canvas" class="w-full h-[580px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Click member to select. Double-click to edit name or title. Drag cards to arrange.
          </div>
        </div>
      `;

      const canvas = document.getElementById("org-canvas");
      if (!canvas) return;
      const ctx2d = canvas.getContext("2d");

      let members = [
        { id: 1, parent: null, name: "Alex Vance", role: "Chief Executive Officer", dept: "Executive", x: 380, y: 70, w: 170, h: 58 },
        { id: 2, parent: 1, name: "Morgan Lee", role: "VP of Engineering", dept: "Engineering", x: 190, y: 190, w: 160, h: 54 },
        { id: 3, parent: 1, name: "Sam Taylor", role: "VP of Product", dept: "Product", x: 380, y: 190, w: 160, h: 54 },
        { id: 4, parent: 1, name: "Jordan Green", role: "VP of Marketing", dept: "Marketing", x: 570, y: 190, w: 160, h: 54 },
        { id: 5, parent: 2, name: "Robin Chen", role: "Lead Architect", dept: "Engineering", x: 100, y: 310, w: 150, h: 50 },
        { id: 6, parent: 2, name: "Devin Scott", role: "Staff Engineer", dept: "Engineering", x: 270, y: 310, w: 150, h: 50 },
        { id: 7, parent: 3, name: "Casey Diaz", role: "Senior Designer", dept: "Design", x: 380, y: 310, w: 150, h: 50 }
      ];

      let selectedMember = members[0];
      let isDragging = false;
      let dragOffset = { x: 0, y: 0 };

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx2d.scale(dpr, dpr);
        render();
      }

      function render() {
        const rect = canvas.getBoundingClientRect();
        ctx2d.clearRect(0, 0, rect.width, rect.height);

        // Dot grid
        ctx2d.fillStyle = "#f1f5f9";
        for (let x = 15; x < rect.width; x += 25) {
          for (let y = 15; y < rect.height; y += 25) {
            ctx2d.fillRect(x, y, 1.5, 1.5);
          }
        }

        // Connecting lines (elbow connector)
        members.forEach(m => {
          if (m.parent) {
            const p = members.find(item => item.id === m.parent);
            if (p) {
              const startX = p.x;
              const startY = p.y + p.h / 2;
              const endX = m.x;
              const endY = m.y - m.h / 2;
              const midY = (startY + endY) / 2;

              ctx2d.beginPath();
              ctx2d.moveTo(startX, startY);
              ctx2d.lineTo(startX, midY);
              ctx2d.lineTo(endX, midY);
              ctx2d.lineTo(endX, endY);
              ctx2d.strokeStyle = "#94a3b8";
              ctx2d.lineWidth = 1.5;
              ctx2d.stroke();
            }
          }
        });

        // Member Cards
        members.forEach(m => {
          const isSel = selectedMember === m;
          ctx2d.save();
          ctx2d.translate(m.x, m.y);

          ctx2d.fillStyle = "#ffffff";
          ctx2d.beginPath();
          ctx2d.roundRect(-m.w/2, -m.h/2, m.w, m.h, 8);
          ctx2d.fill();

          ctx2d.lineWidth = isSel ? 2.5 : 1;
          ctx2d.strokeStyle = isSel ? "#0284c7" : "#cbd5e1";
          ctx2d.stroke();

          const deptColors = {
            "Executive": "#0284c7",
            "Engineering": "#10b981",
            "Product": "#f59e0b",
            "Marketing": "#8b5cf6",
            "Design": "#ec4899"
          };
          ctx2d.fillStyle = deptColors[m.dept] || "#64748b";
          ctx2d.beginPath();
          ctx2d.roundRect(-m.w/2, -m.h/2, m.w, 4, [8, 8, 0, 0]);
          ctx2d.fill();

          ctx2d.fillStyle = "#0f172a";
          ctx2d.font = "700 12px system-ui";
          ctx2d.textAlign = "center";
          ctx2d.textBaseline = "top";
          ctx2d.fillText(m.name, 0, -m.h/2 + 10);

          ctx2d.fillStyle = "#64748b";
          ctx2d.font = "500 10.5px system-ui";
          ctx2d.fillText(m.role, 0, -m.h/2 + 28);

          ctx2d.restore();
        });
      }

      function findMember(x, y) {
        for (let i = members.length - 1; i >= 0; i--) {
          const m = members[i];
          if (x >= m.x - m.w/2 && x <= m.x + m.w/2 && y >= m.y - m.h/2 && y <= m.y + m.h/2) {
            return m;
          }
        }
        return null;
      }

      canvas.addEventListener("mousedown", (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const m = findMember(x, y);
        if (m) {
          selectedMember = m;
          isDragging = true;
          dragOffset.x = x - m.x;
          dragOffset.y = y - m.y;
        } else {
          selectedMember = null;
        }
        render();
      });

      canvas.addEventListener("mousemove", (e) => {
        if (!isDragging || !selectedMember) return;
        const rect = canvas.getBoundingClientRect();
        selectedMember.x = e.clientX - rect.left - dragOffset.x;
        selectedMember.y = e.clientY - rect.top - dragOffset.y;
        render();
      });

      window.addEventListener("mouseup", () => { isDragging = false; });

      canvas.addEventListener("dblclick", (e) => {
        const rect = canvas.getBoundingClientRect();
        const m = findMember(e.clientX - rect.left, e.clientY - rect.top);
        if (m) {
          const newName = prompt("Member Name:", m.name);
          if (newName !== null && newName.trim()) m.name = newName.trim();
          const newRole = prompt("Job Role / Title:", m.role);
          if (newRole !== null && newRole.trim()) m.role = newRole.trim();
          render();
        }
      });

      document.getElementById("org-add-report").addEventListener("click", () => {
        const parent = selectedMember || members[0];
        const newM = {
          id: Date.now(),
          parent: parent.id,
          name: "New Team Member",
          role: "Team Role",
          dept: parent.dept,
          x: parent.x,
          y: parent.y + 110,
          w: 150,
          h: 50
        };
        members.push(newM);
        selectedMember = newM;
        render();
      });

      document.getElementById("org-add-peer").addEventListener("click", () => {
        if (!selectedMember || !selectedMember.parent) return;
        const newM = {
          id: Date.now(),
          parent: selectedMember.parent,
          name: "Peer Member",
          role: selectedMember.role,
          dept: selectedMember.dept,
          x: selectedMember.x + 170,
          y: selectedMember.y,
          w: selectedMember.w,
          h: selectedMember.h
        };
        members.push(newM);
        selectedMember = newM;
        render();
      });

      document.getElementById("org-del-btn").addEventListener("click", () => {
        if (selectedMember && selectedMember.parent) {
          members = members.filter(m => m.id !== selectedMember.id && m.parent !== selectedMember.id);
          selectedMember = members[0];
          render();
        }
      });

      document.getElementById("org-reset-btn").addEventListener("click", () => {
        if (confirm("Reset org chart to default hierarchy?")) {
          location.reload();
        }
      });

      document.getElementById("org-dl-btn").addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = "organization-chart.png";
        a.click();
      });

      resize();
      window.addEventListener("resize", resize);
      return;
    }

    // D. Wireframe Tool (/draw/wireframe-tool/)
    if (ctx.path.includes("wireframe")) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span class="text-[var(--muted)] mr-1">Add Block:</span>
              <button id="wf-add-nav" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Navbar</button>
              <button id="wf-add-hero" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Hero Section</button>
              <button id="wf-add-grid" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ 3-Card Grid</button>
              <button id="wf-add-form" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Input Form</button>
              <button id="wf-add-footer" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Footer</button>
              <button id="wf-clear-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Clear</button>
            </div>
            <button id="wf-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Download Wireframe (PNG)
            </button>
          </div>
          <div class="p-6 bg-[#f1f5f9] min-h-[580px] overflow-auto flex justify-center">
            <div id="wf-stage" class="w-full max-w-4xl bg-white rounded-xl border border-gray-300 p-6 shadow-sm space-y-4">
            </div>
          </div>
        </div>
      `;

      const stage = document.getElementById("wf-stage");
      const blocks = [];

      function renderWireframe() {
        stage.innerHTML = "";
        if (!blocks.length) {
          stage.innerHTML = `
            <div class="text-center py-20 text-gray-400">
              <p class="text-base font-semibold">Wireframe canvas is currently empty.</p>
              <p class="text-xs mt-1">Click the "+ Add Block" buttons above to assemble page layouts.</p>
            </div>
          `;
          return;
        }

        blocks.forEach((b, idx) => {
          const wrap = document.createElement("div");
          wrap.className = "relative group border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50/50 hover:border-blue-400 transition-colors";
          wrap.innerHTML = `
            <div class="absolute top-2 right-2 hidden group-hover:flex items-center gap-1 z-10">
              <button data-up="${idx}" class="p-1 rounded bg-white border border-gray-200 text-xs font-bold hover:bg-gray-100">↑</button>
              <button data-down="${idx}" class="p-1 rounded bg-white border border-gray-200 text-xs font-bold hover:bg-gray-100">↓</button>
              <button data-del="${idx}" class="p-1 rounded bg-white border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50">✕</button>
            </div>
            ${b.html}
          `;
          stage.appendChild(wrap);
        });

        stage.querySelectorAll("button[data-del]").forEach(btn => {
          btn.onclick = () => { blocks.splice(parseInt(btn.dataset.del, 10), 1); renderWireframe(); };
        });
        stage.querySelectorAll("button[data-up]").forEach(btn => {
          btn.onclick = () => {
            const i = parseInt(btn.dataset.up, 10);
            if (i > 0) { const temp = blocks[i]; blocks[i] = blocks[i-1]; blocks[i-1] = temp; renderWireframe(); }
          };
        });
        stage.querySelectorAll("button[data-down]").forEach(btn => {
          btn.onclick = () => {
            const i = parseInt(btn.dataset.down, 10);
            if (i < blocks.length - 1) { const temp = blocks[i]; blocks[i] = blocks[i+1]; blocks[i+1] = temp; renderWireframe(); }
          };
        });
      }

      document.getElementById("wf-add-nav").onclick = () => {
        blocks.push({
          type: "nav",
          html: `
            <div class="flex items-center justify-between pb-2 border-b border-gray-200">
              <div class="h-6 w-24 bg-gray-400 rounded"></div>
              <div class="flex items-center gap-3">
                <div class="h-4 w-12 bg-gray-300 rounded"></div>
                <div class="h-4 w-12 bg-gray-300 rounded"></div>
                <div class="h-4 w-12 bg-gray-300 rounded"></div>
                <div class="h-7 w-20 bg-blue-600 rounded"></div>
              </div>
            </div>
          `
        });
        renderWireframe();
      };

      document.getElementById("wf-add-hero").onclick = () => {
        blocks.push({
          type: "hero",
          html: `
            <div class="py-12 px-6 text-center space-y-4 bg-gray-100 rounded-lg">
              <div class="h-8 w-2/3 mx-auto bg-gray-800 rounded"></div>
              <div class="h-4 w-1/2 mx-auto bg-gray-400 rounded"></div>
              <div class="flex justify-center gap-3 pt-3">
                <div class="h-9 w-28 bg-blue-600 rounded-md"></div>
                <div class="h-9 w-28 bg-gray-300 rounded-md"></div>
              </div>
            </div>
          `
        });
        renderWireframe();
      };

      document.getElementById("wf-add-grid").onclick = () => {
        blocks.push({
          type: "grid",
          html: `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
              <div class="p-4 border border-gray-200 rounded-lg bg-white space-y-3">
                <div class="h-8 w-8 bg-blue-200 rounded"></div>
                <div class="h-5 w-3/4 bg-gray-700 rounded"></div>
                <div class="h-3 w-full bg-gray-300 rounded"></div>
                <div class="h-3 w-5/6 bg-gray-300 rounded"></div>
              </div>
              <div class="p-4 border border-gray-200 rounded-lg bg-white space-y-3">
                <div class="h-8 w-8 bg-emerald-200 rounded"></div>
                <div class="h-5 w-3/4 bg-gray-700 rounded"></div>
                <div class="h-3 w-full bg-gray-300 rounded"></div>
                <div class="h-3 w-5/6 bg-gray-300 rounded"></div>
              </div>
              <div class="p-4 border border-gray-200 rounded-lg bg-white space-y-3">
                <div class="h-8 w-8 bg-amber-200 rounded"></div>
                <div class="h-5 w-3/4 bg-gray-700 rounded"></div>
                <div class="h-3 w-full bg-gray-300 rounded"></div>
                <div class="h-3 w-5/6 bg-gray-300 rounded"></div>
              </div>
            </div>
          `
        });
        renderWireframe();
      };

      document.getElementById("wf-add-form").onclick = () => {
        blocks.push({
          type: "form",
          html: `
            <div class="p-6 border border-gray-200 rounded-lg bg-white max-w-md mx-auto space-y-3">
              <div class="h-5 w-1/3 bg-gray-700 rounded"></div>
              <div class="h-8 w-full border border-gray-300 rounded bg-gray-50"></div>
              <div class="h-8 w-full border border-gray-300 rounded bg-gray-50"></div>
              <div class="h-9 w-full bg-blue-600 rounded"></div>
            </div>
          `
        });
        renderWireframe();
      };

      document.getElementById("wf-add-footer").onclick = () => {
        blocks.push({
          type: "footer",
          html: `
            <div class="py-6 border-t border-gray-200 flex items-center justify-between text-xs text-gray-400">
              <div class="h-4 w-24 bg-gray-300 rounded"></div>
              <div class="flex gap-4">
                <div class="h-3 w-12 bg-gray-300 rounded"></div>
                <div class="h-3 w-12 bg-gray-300 rounded"></div>
                <div class="h-3 w-12 bg-gray-300 rounded"></div>
              </div>
            </div>
          `
        });
        renderWireframe();
      };

      document.getElementById("wf-clear-btn").onclick = () => {
        blocks.length = 0;
        renderWireframe();
      };

      document.getElementById("wf-dl-btn").onclick = () => {
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${stage.offsetWidth}" height="${stage.offsetHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${stage.outerHTML}</div></foreignObject></svg>`;
        const canvas = document.createElement("canvas");
        canvas.width = stage.offsetWidth * 2;
        canvas.height = stage.offsetHeight * 2;
        const ctx = canvas.getContext("2d");
        ctx.scale(2, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          const a = document.createElement("a");
          a.href = canvas.toDataURL("image/png");
          a.download = "wireframe.png";
          a.click();
        };
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgContent);
      };

      document.getElementById("wf-add-nav").click();
      document.getElementById("wf-add-hero").click();
      document.getElementById("wf-add-grid").click();
      document.getElementById("wf-add-footer").click();
      return;
    }

    // C. Whiteboard & Drawing Board (General Creative Canvas)
    island.innerHTML = `
      <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
          <div class="flex flex-wrap items-center gap-1.5">
            <button id="wb-tool-pen" type="button" class="wb-tool-btn rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold">✏️ Pen</button>
            <button id="wb-tool-rect" type="button" class="wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">▭ Rect</button>
            <button id="wb-tool-circle" type="button" class="wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">⭕ Circle</button>
            <button id="wb-tool-line" type="button" class="wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">📏 Line</button>
            <button id="wb-tool-arrow" type="button" class="wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">↗ Arrow</button>
            <button id="wb-tool-erase" type="button" class="wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">🧽 Eraser</button>
            <input type="color" id="wb-color" value="#111827" class="h-7 w-7 cursor-pointer rounded border border-[var(--rule)] p-0.5">
            <select id="wb-size" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-xs font-semibold">
              <option value="2">2px Fine</option>
              <option value="5" selected>5px Normal</option>
              <option value="12">12px Thick</option>
              <option value="24">24px Marker</option>
            </select>
            <button id="wb-undo-btn" type="button" class="rounded-lg border border-[var(--rule)] px-2 py-1 text-xs font-semibold hover:bg-black/5">↩ Undo</button>
            <button id="wb-clear-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2 py-1 text-xs font-semibold hover:bg-red-50">Clear</button>
          </div>
          <button id="wb-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download PNG
          </button>
        </div>
        <div class="relative bg-white cursor-crosshair">
          <canvas id="wb-canvas" class="w-full h-[580px] block"></canvas>
        </div>
      </div>
    `;

    const canvas = document.getElementById('wb-canvas');
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    let currentTool = 'pen';
    let isDrawing = false;
    let startX = 0, startY = 0;
    const history = [];

    function saveState() {
      if (history.length > 25) history.shift();
      history.push(canvas.toDataURL());
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx2d.scale(dpr, dpr);
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, rect.width, rect.height);
      ctx2d.lineCap = 'round';
      ctx2d.lineJoin = 'round';
      saveState();
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    let snapshot = null;

    canvas.addEventListener('mousedown', (e) => {
      isDrawing = true;
      const p = getPos(e);
      startX = p.x;
      startY = p.y;
      snapshot = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
      if (currentTool === 'pen' || currentTool === 'erase') {
        ctx2d.beginPath();
        ctx2d.moveTo(p.x, p.y);
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      if (!isDrawing) return;
      const p = getPos(e);
      const color = document.getElementById('wb-color').value;
      const size = parseInt(document.getElementById('wb-size').value, 10);
      ctx2d.lineWidth = size;
      ctx2d.strokeStyle = currentTool === 'erase' ? '#ffffff' : color;
      ctx2d.fillStyle = color;

      if (currentTool === 'pen' || currentTool === 'erase') {
        ctx2d.lineTo(p.x, p.y);
        ctx2d.stroke();
      } else {
        ctx2d.putImageData(snapshot, 0, 0);
        ctx2d.beginPath();
        if (currentTool === 'rect') {
          ctx2d.strokeRect(startX, startY, p.x - startX, p.y - startY);
        } else if (currentTool === 'circle') {
          const r = Math.hypot(p.x - startX, p.y - startY);
          ctx2d.arc(startX, startY, r, 0, 2 * Math.PI);
          ctx2d.stroke();
        } else if (currentTool === 'line' || currentTool === 'arrow') {
          ctx2d.moveTo(startX, startY);
          ctx2d.lineTo(p.x, p.y);
          ctx2d.stroke();
          if (currentTool === 'arrow') {
            const angle = Math.atan2(p.y - startY, p.x - startX);
            const headLen = size * 3;
            ctx2d.beginPath();
            ctx2d.moveTo(p.x, p.y);
            ctx2d.lineTo(p.x - headLen * Math.cos(angle - Math.PI / 6), p.y - headLen * Math.sin(angle - Math.PI / 6));
            ctx2d.lineTo(p.x - headLen * Math.cos(angle + Math.PI / 6), p.y - headLen * Math.sin(angle + Math.PI / 6));
            ctx2d.closePath();
            ctx2d.fill();
          }
        }
      }
    });

    window.addEventListener('mouseup', () => {
      if (isDrawing) {
        isDrawing = false;
        saveState();
      }
    });

    const toolBtns = document.querySelectorAll('.wb-tool-btn');
    function selectTool(tool, btn) {
      currentTool = tool;
      toolBtns.forEach(b => {
        b.className = 'wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]';
      });
      btn.className = 'wb-tool-btn rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold';
    }

    document.getElementById('wb-tool-pen').addEventListener('click', (e) => selectTool('pen', e.target));
    document.getElementById('wb-tool-rect').addEventListener('click', (e) => selectTool('rect', e.target));
    document.getElementById('wb-tool-circle').addEventListener('click', (e) => selectTool('circle', e.target));
    document.getElementById('wb-tool-line').addEventListener('click', (e) => selectTool('line', e.target));
    document.getElementById('wb-tool-arrow').addEventListener('click', (e) => selectTool('arrow', e.target));
    document.getElementById('wb-tool-erase').addEventListener('click', (e) => selectTool('erase', e.target));

    document.getElementById('wb-undo-btn').addEventListener('click', () => {
      if (history.length > 1) {
        history.pop();
        const prev = history[history.length - 1];
        const img = new Image();
        img.onload = () => {
          ctx2d.clearRect(0, 0, canvas.width, canvas.height);
          ctx2d.drawImage(img, 0, 0, canvas.getBoundingClientRect().width, canvas.getBoundingClientRect().height);
        };
        img.src = prev;
      }
    });

    document.getElementById('wb-clear-btn').addEventListener('click', () => {
      const rect = canvas.getBoundingClientRect();
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, rect.width, rect.height);
      saveState();
    });

    document.getElementById('wb-dl-btn').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'whiteboard.png';
      a.click();
    });

    resize();
    window.addEventListener('resize', resize);
  }

  // ------------------------------------------
  // 17. PLAY SUITE (Interactive Games & Generators)
  // ------------------------------------------

  registerSuite('setupDrawSuite', setupDrawSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
