/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    downloadBlob,
    escapeHtml,
    registerSuite,
    runSuite
  } = core;

  function setupMermaidEditor() {
    return runSuite('setupMermaidEditor');
  }

  /**
   * Attaches Maximize / Minimize workspace toggle + Esc exit + resize callback.
   */
  function attachMaximizeControl(shellEl, btnEl, canvasWrapEl, onResize) {
    let maximized = false;
    const origShellClass = shellEl.className;
    const origWrapClass = canvasWrapEl ? canvasWrapEl.className : '';
    const setMax = (next) => {
      maximized = Boolean(next);
      shellEl.className = maximized
        ? 'fixed inset-0 z-[100] bg-[var(--card)] flex flex-col overflow-hidden'
        : origShellClass;
      if (canvasWrapEl) {
        canvasWrapEl.className = maximized
          ? 'relative bg-white flex-1 overflow-hidden min-h-0'
          : origWrapClass;
      }
      document.body.style.overflow = maximized ? 'hidden' : '';
      if (btnEl) btnEl.textContent = maximized ? '🗗 Minimize' : '⛶ Maximize';
      requestAnimationFrame(() => { if (onResize) onResize(); });
    };
    if (btnEl) btnEl.onclick = () => setMax(!maximized);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && maximized) setMax(false);
    });
    return { isMaximized: () => maximized, setMax };
  }

  /**
   * Attaches camera zoom/pan + fit-to-content + wheel zoom on any canvas graph.
   */
  function createGraphCamera(canvas, zoomReadoutEl, getBoundsFn, renderFn) {
    const cam = { scale: 1, tx: 0, ty: 0 };

    function toWorld(sx, sy) {
      return { x: (sx - cam.tx) / cam.scale, y: (sy - cam.ty) / cam.scale };
    }

    function fitToBounds(pad = 48) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const b = getBoundsFn();
      if (!b || b.maxX <= b.minX || b.maxY <= b.minY) {
        cam.scale = 1; cam.tx = 0; cam.ty = 0;
      } else {
        const bw = b.maxX - b.minX + pad * 2;
        const bh = b.maxY - b.minY + pad * 2;
        const nextScale = Math.max(0.25, Math.min(1.5, Math.min(rect.width / bw, rect.height / bh)));
        cam.scale = nextScale;
        cam.tx = rect.width / 2 - ((b.minX + b.maxX) / 2) * nextScale;
        cam.ty = rect.height / 2 - ((b.minY + b.maxY) / 2) * nextScale;
      }
      updateReadout();
      renderFn();
    }

    function zoomBy(factor, cx, cy) {
      const rect = canvas.getBoundingClientRect();
      const px = cx !== undefined ? cx : rect.width / 2;
      const py = cy !== undefined ? cy : rect.height / 2;
      const next = Math.max(0.25, Math.min(3.0, cam.scale * factor));
      cam.tx = px - ((px - cam.tx) / cam.scale) * next;
      cam.ty = py - ((py - cam.ty) / cam.scale) * next;
      cam.scale = next;
      updateReadout();
      renderFn();
    }

    function updateReadout() {
      if (zoomReadoutEl) zoomReadoutEl.textContent = `${Math.round(cam.scale * 100)}%`;
    }

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    return { cam, toWorld, fitToBounds, zoomBy, updateReadout };
  }

  function exportCanvasWithWhiteBg(renderWorldFn, bounds, filename, pad = 40) {
    const w = Math.max(400, Math.ceil(bounds.maxX - bounds.minX + pad * 2));
    const h = Math.max(300, Math.ceil(bounds.maxY - bounds.minY + pad * 2));
    const dpr = 2;
    const out = document.createElement('canvas');
    out.width = w * dpr;
    out.height = h * dpr;
    const cx = out.getContext('2d');
    cx.scale(dpr, dpr);
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, w, h);
    cx.save();
    cx.translate(-bounds.minX + pad, -bounds.minY + pad);
    renderWorldFn(cx);
    cx.restore();
    out.toBlob((blob) => { if (blob) downloadBlob(blob, filename); }, 'image/png');
  }

  function setupDrawSuite(ctx) {
    const isDraw = ctx.category === 'draw' || ctx.path.includes('/draw/') || ctx.host.startsWith('draw.');
    if (!isDraw) return;

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // A. Diagram Maker (/draw/diagram-maker/)
    if (ctx.path.includes('diagram-maker')) {
      setupMermaidEditor();
      return;
    }

    // B. Flowchart Maker
    if (ctx.path.includes('flowchart')) {
      island.innerHTML = `
        <div id="fc-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span class="text-[var(--muted)] mr-1">Add:</span>
              <button id="fc-add-start" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">⬭ Start/End</button>
              <button id="fc-add-proc" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">▭ Process</button>
              <button id="fc-add-dec" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">◇ Decision</button>
              <button id="fc-add-io" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">▱ I/O</button>
              <button id="fc-connect-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">➔ Connect</button>
              <button id="fc-undo-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">↶ Undo</button>
              <button id="fc-del-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Delete</button>
              <button id="fc-clear-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Clear</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="fc-zoom-out" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">−</button>
              <span id="fc-zoom-val" class="min-w-[2.8rem] text-center font-mono text-[11px]">100%</span>
              <button id="fc-zoom-in" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">+</button>
              <button id="fc-fit-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">Fit</button>
              <button id="fc-max-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">⛶ Maximize</button>
              <button id="fc-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-bold text-[var(--accent-ink)] hover:opacity-90">Download PNG</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 border-b border-[var(--rule)] px-3 py-2 bg-[var(--card)] text-xs">
            <label class="text-[var(--muted)] font-semibold">Selected Label:</label>
            <input id="fc-label-inp" type="text" placeholder="Click a node to edit label..." class="flex-1 min-w-[160px] max-w-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]">
            <label class="text-[var(--muted)] font-semibold ml-2">Edge Label:</label>
            <input id="fc-edge-inp" type="text" value="Yes" class="w-24 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--ink)]" title="Label used when connecting nodes">
          </div>
          <div id="fc-canvas-wrap" class="relative bg-white cursor-grab overflow-hidden">
            <canvas id="fc-canvas" class="w-full h-[560px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Drag nodes to position · Drag background to pan · Scroll to zoom · Click Connect then two nodes to link · Esc exits Maximize
          </div>
        </div>
      `;

      const shell = document.getElementById('fc-shell');
      const wrap = document.getElementById('fc-canvas-wrap');
      const canvas = document.getElementById('fc-canvas');
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      const labelInp = document.getElementById('fc-label-inp');
      const edgeInp = document.getElementById('fc-edge-inp');
      const connectBtn = document.getElementById('fc-connect-btn');

      let nodes = [
        { id: 1, type: 'start', text: 'Start Process', x: 240, y: 80, w: 150, h: 48 },
        { id: 2, type: 'proc', text: 'Verify Input Data', x: 240, y: 185, w: 160, h: 54 },
        { id: 3, type: 'dec', text: 'Valid Credentials?', x: 240, y: 310, w: 170, h: 72 },
        { id: 4, type: 'proc', text: 'Grant Access', x: 490, y: 310, w: 150, h: 54 },
        { id: 5, type: 'start', text: 'End', x: 490, y: 430, w: 120, h: 48 }
      ];
      let links = [
        { from: 1, to: 2, label: '' },
        { from: 2, to: 3, label: '' },
        { from: 3, to: 4, label: 'Yes' },
        { from: 4, to: 5, label: '' }
      ];
      let undoStack = [];
      let selectedNode = nodes[0];
      let connectMode = false;
      let connectSource = null;

      function snapshot() {
        undoStack.push(JSON.stringify({ nodes, links }));
        if (undoStack.length > 30) undoStack.shift();
      }
      function getBounds() {
        if (!nodes.length) return { minX: 0, minY: 0, maxX: 600, maxY: 450 };
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const n of nodes) {
          minX = Math.min(minX, n.x - n.w / 2);
          maxX = Math.max(maxX, n.x + n.w / 2);
          minY = Math.min(minY, n.y - n.h / 2);
          maxY = Math.max(maxY, n.y + n.h / 2);
        }
        return { minX, minY, maxX, maxY };
      }

      const camera = createGraphCamera(canvas, document.getElementById('fc-zoom-val'), getBounds, render);

      function resize() {
        const rect = wrap.getBoundingClientRect();
        const h = maxCtrl.isMaximized() ? Math.max(360, rect.height) : 560;
        canvas.style.height = h + 'px';
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        render();
      }

      function drawWorld(c) {
        links.forEach(l => {
          const from = nodes.find(n => n.id === l.from);
          const to = nodes.find(n => n.id === l.to);
          if (!from || !to) return;
          c.save();
          c.strokeStyle = '#64748b';
          c.fillStyle = '#64748b';
          c.lineWidth = 2;
          const angle = Math.atan2(to.y - from.y, to.x - from.x);
          const endX = to.x - Math.cos(angle) * (to.w * 0.42);
          const endY = to.y - Math.sin(angle) * (to.h * 0.42);
          c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(endX, endY); c.stroke();
          c.beginPath();
          c.moveTo(endX, endY);
          c.lineTo(endX - 10 * Math.cos(angle - Math.PI / 6), endY - 10 * Math.sin(angle - Math.PI / 6));
          c.lineTo(endX - 10 * Math.cos(angle + Math.PI / 6), endY - 10 * Math.sin(angle + Math.PI / 6));
          c.closePath(); c.fill();
          if (l.label) {
            c.fillStyle = '#2563eb'; c.font = '700 11px system-ui'; c.textAlign = 'center';
            c.fillText(l.label, (from.x + to.x) / 2, (from.y + to.y) / 2 - 8);
          }
          c.restore();
        });

        nodes.forEach(n => {
          const isSel = selectedNode === n || connectSource === n;
          c.save();
          c.translate(n.x, n.y);
          c.lineWidth = isSel ? 2.5 : 1.5;
          c.strokeStyle = isSel ? '#f59e0b' : '#334155';
          c.fillStyle = isSel ? '#fffbeb' : '#ffffff';
          if (n.type === 'start') {
            c.beginPath(); c.roundRect(-n.w / 2, -n.h / 2, n.w, n.h, n.h / 2); c.fill(); c.stroke();
          } else if (n.type === 'dec') {
            c.beginPath(); c.moveTo(0, -n.h / 2); c.lineTo(n.w / 2, 0); c.lineTo(0, n.h / 2); c.lineTo(-n.w / 2, 0); c.closePath(); c.fill(); c.stroke();
          } else if (n.type === 'io') {
            const skew = 14;
            c.beginPath(); c.moveTo(-n.w / 2 + skew, -n.h / 2); c.lineTo(n.w / 2, -n.h / 2); c.lineTo(n.w / 2 - skew, n.h / 2); c.lineTo(-n.w / 2, n.h / 2); c.closePath(); c.fill(); c.stroke();
          } else {
            c.beginPath(); c.roundRect(-n.w / 2, -n.h / 2, n.w, n.h, 8); c.fill(); c.stroke();
          }
          c.fillStyle = '#0f172a'; c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(n.text, 0, 0);
          c.restore();
        });
      }

      function render() {
        const w = wrap.clientWidth || 700, h = parseFloat(canvas.style.height) || 560;
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.fillStyle = '#e2e8f0';
        for (let gx = (camera.cam.tx % 28 + 28) % 28; gx < w; gx += 28) {
          for (let gy = (camera.cam.ty % 28 + 28) % 28; gy < h; gy += 28) ctx2d.fillRect(gx, gy, 1.5, 1.5);
        }
        ctx2d.save();
        ctx2d.translate(camera.cam.tx, camera.cam.ty);
        ctx2d.scale(camera.cam.scale, camera.cam.scale);
        drawWorld(ctx2d);
        ctx2d.restore();
      }

      function syncInspector() {
        labelInp.value = selectedNode ? selectedNode.text : '';
      }
      function findNodeWorld(wx, wy) {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          if (wx >= n.x - n.w / 2 && wx <= n.x + n.w / 2 && wy >= n.y - n.h / 2 && wy <= n.y + n.h / 2) return n;
        }
        return null;
      }

      let dragNode = null, panning = false, startSx = 0, startSy = 0, startTx = 0, startTy = 0, offX = 0, offY = 0;
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        const wp = camera.toWorld(sx, sy);
        const node = findNodeWorld(wp.x, wp.y);
        if (connectMode) {
          if (node) {
            if (!connectSource) { connectSource = node; }
            else if (connectSource !== node) {
              snapshot();
              links.push({ from: connectSource.id, to: node.id, label: (edgeInp.value || '').trim() });
              connectMode = false; connectSource = null; connectBtn.className = 'rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]';
            }
          }
          render();
          return;
        }
        if (node) {
          snapshot();
          selectedNode = node;
          syncInspector();
          dragNode = node;
          offX = wp.x - node.x; offY = wp.y - node.y;
          canvas.setPointerCapture?.(e.pointerId);
        } else {
          selectedNode = null;
          syncInspector();
          panning = true; startSx = sx; startSy = sy; startTx = camera.cam.tx; startTy = camera.cam.ty;
          wrap.style.cursor = 'grabbing';
        }
        render();
      });
      canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        if (dragNode) {
          const wp = camera.toWorld(sx, sy);
          dragNode.x = Math.round((wp.x - offX) / 5) * 5;
          dragNode.y = Math.round((wp.y - offY) / 5) * 5;
          render();
        } else if (panning) {
          camera.cam.tx = startTx + (sx - startSx);
          camera.cam.ty = startTy + (sy - startSy);
          render();
        }
      });
      window.addEventListener('pointerup', () => { dragNode = null; panning = false; wrap.style.cursor = 'grab'; });

      canvas.addEventListener('dblclick', (e) => {
        const rect = canvas.getBoundingClientRect();
        const wp = camera.toWorld(e.clientX - rect.left, e.clientY - rect.top);
        const n = findNodeWorld(wp.x, wp.y);
        if (n) { selectedNode = n; syncInspector(); labelInp.focus(); labelInp.select(); render(); }
      });

      labelInp.oninput = () => {
        if (!selectedNode) return;
        selectedNode.text = labelInp.value;
        render();
      };

      const addNode = (type, text, w, h) => {
        snapshot();
        const cx = (canvas.getBoundingClientRect().width / 2 - camera.cam.tx) / camera.cam.scale;
        const cy = (canvas.getBoundingClientRect().height / 2 - camera.cam.ty) / camera.cam.scale;
        const n = { id: Date.now() + Math.random(), type, text, x: Math.round(cx + (Math.random() - 0.5) * 60), y: Math.round(cy + (Math.random() - 0.5) * 60), w, h };
        nodes.push(n); selectedNode = n; syncInspector(); render();
      };
      document.getElementById('fc-add-start').onclick = () => addNode('start', 'Start / End', 140, 48);
      document.getElementById('fc-add-proc').onclick = () => addNode('proc', 'Process Step', 150, 54);
      document.getElementById('fc-add-dec').onclick = () => addNode('dec', 'Condition?', 160, 72);
      document.getElementById('fc-add-io').onclick = () => addNode('io', 'Input / Output', 150, 48);
      connectBtn.onclick = () => {
        connectMode = !connectMode; connectSource = null;
        connectBtn.className = connectMode ? 'rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1.5 font-bold' : 'rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]';
      };
      document.getElementById('fc-undo-btn').onclick = () => {
        if (!undoStack.length) return;
        const st = JSON.parse(undoStack.pop());
        nodes = st.nodes; links = st.links; selectedNode = nodes[0] || null; syncInspector(); render();
      };
      document.getElementById('fc-del-btn').onclick = () => {
        if (!selectedNode) return;
        snapshot();
        links = links.filter(l => l.from !== selectedNode.id && l.to !== selectedNode.id);
        nodes = nodes.filter(n => n !== selectedNode);
        selectedNode = nodes[0] || null; syncInspector(); render();
      };
      document.getElementById('fc-clear-btn').onclick = () => {
        snapshot(); nodes = []; links = []; selectedNode = null; syncInspector(); render();
      };
      document.getElementById('fc-zoom-in').onclick = () => camera.zoomBy(1.2);
      document.getElementById('fc-zoom-out').onclick = () => camera.zoomBy(0.83);
      document.getElementById('fc-fit-btn').onclick = () => camera.fitToBounds(50);
      const maxCtrl = attachMaximizeControl(shell, document.getElementById('fc-max-btn'), wrap, () => { resize(); camera.fitToBounds(50); });
      document.getElementById('fc-dl-btn').onclick = () => exportCanvasWithWhiteBg(drawWorld, getBounds(), 'flowchart.png');

      syncInspector();
      resize();
      camera.fitToBounds(50);
      window.addEventListener('resize', resize);
      return;
    }

    // C. Mind Map Maker (/draw/mind-map-maker/) — with Collapse/Expand Subtrees + Maximize/Minimize + Zoom/Fit
    if (ctx.path.includes('mind-map')) {
      island.innerHTML = `
        <div id="mm-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="mm-add-child" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 hover:opacity-90">+ Sub-topic</button>
              <button id="mm-add-sibling" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Sibling</button>
              <button id="mm-collapse-sel" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]" title="Minimize / maximize selected branch">− Branch</button>
              <button id="mm-expand-all" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Expand All</button>
              <button id="mm-collapse-all" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Minimize All</button>
              <button id="mm-layout-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">Auto-Layout</button>
              <button id="mm-color-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Color</button>
              <button id="mm-undo-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">↶</button>
              <button id="mm-del-node" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Delete</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="mm-zoom-out" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">−</button>
              <span id="mm-zoom-val" class="min-w-[2.8rem] text-center font-mono text-[11px]">100%</span>
              <button id="mm-zoom-in" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">+</button>
              <button id="mm-fit-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">Fit</button>
              <button id="mm-max-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">⛶ Maximize</button>
              <button id="mm-dl-btn" type="button" class="rounded-lg bg-gray-900 text-white px-3.5 py-1.5 font-semibold hover:bg-black">PNG</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 border-b border-[var(--rule)] px-3 py-2 bg-[var(--card)] text-xs">
            <label class="font-semibold text-[var(--muted)]">Topic Label:</label>
            <input id="mm-label-inp" type="text" class="flex-1 min-w-[180px] max-w-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]" placeholder="Select a topic to rename...">
            <span id="mm-branch-stat" class="text-[11px] font-mono text-[var(--muted)] ml-auto"></span>
          </div>
          <div id="mm-canvas-wrap" class="relative bg-white cursor-grab overflow-hidden">
            <canvas id="mm-canvas" class="w-full h-[560px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Click −/+ pills on nodes to minimize/maximize branches · Drag topics to move · Drag empty space to pan · Wheel to zoom · Esc exits Maximize
          </div>
        </div>
      `;

      const shell = document.getElementById('mm-shell');
      const wrap = document.getElementById('mm-canvas-wrap');
      const canvas = document.getElementById('mm-canvas');
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      const labelInp = document.getElementById('mm-label-inp');
      const branchStat = document.getElementById('mm-branch-stat');
      const collapseSelBtn = document.getElementById('mm-collapse-sel');
      const colors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

      let nodes = [
        { id: 1, parent: null, text: 'Central Project Idea', x: 400, y: 270, color: '#1e293b', isRoot: true, collapsed: false },
        { id: 2, parent: 1, text: 'Research & Discovery', x: 160, y: 140, color: '#10b981', collapsed: false },
        { id: 3, parent: 1, text: 'Design & Architecture', x: 640, y: 140, color: '#f59e0b', collapsed: false },
        { id: 4, parent: 1, text: 'Implementation Plan', x: 640, y: 390, color: '#8b5cf6', collapsed: false },
        { id: 5, parent: 1, text: 'Testing & Launch', x: 160, y: 390, color: '#ec4899', collapsed: false },
        { id: 6, parent: 3, text: 'Wireframes', x: 830, y: 95, color: '#f59e0b', collapsed: false },
        { id: 7, parent: 3, text: 'Design System', x: 830, y: 185, color: '#f59e0b', collapsed: false }
      ];
      let undoStack = [];
      let selectedNode = nodes[0];

      function snapshot() {
        undoStack.push(JSON.stringify(nodes));
        if (undoStack.length > 30) undoStack.shift();
      }
      function getDescendants(rootId) {
        const set = new Set();
        const q = [rootId];
        while (q.length) {
          const cur = q.shift();
          for (const n of nodes) {
            if (n.parent === cur && !set.has(n.id)) { set.add(n.id); q.push(n.id); }
          }
        }
        return set;
      }
      function isHiddenByAncestor(node) {
        let pid = node.parent;
        while (pid) {
          const p = nodes.find(x => x.id === pid);
          if (!p) break;
          if (p.collapsed) return true;
          pid = p.parent;
        }
        return false;
      }
      function visibleNodes() { return nodes.filter(n => !isHiddenByAncestor(n)); }

      function getBounds() {
        const vis = visibleNodes();
        if (!vis.length) return { minX: 0, minY: 0, maxX: 600, maxY: 400 };
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const n of vis) {
          const w = n.w || 140, h = n.h || 40;
          minX = Math.min(minX, n.x - w / 2 - 20);
          maxX = Math.max(maxX, n.x + w / 2 + 20);
          minY = Math.min(minY, n.y - h / 2 - 14);
          maxY = Math.max(maxY, n.y + h / 2 + 14);
        }
        return { minX, minY, maxX, maxY };
      }

      const camera = createGraphCamera(canvas, document.getElementById('mm-zoom-val'), getBounds, render);

      function autoLayoutMindMap() {
        const root = nodes.find(n => n.isRoot) || nodes[0];
        if (!root) return;
        root.x = 400; root.y = 280;
        const firstLevel = nodes.filter(n => n.parent === root.id);
        const leftItems = firstLevel.filter((_, i) => i % 2 === 1);
        const rightItems = firstLevel.filter((_, i) => i % 2 === 0);

        const placeSide = (list, dir) => {
          const vGap = 86;
          const subtreeSpan = (id) => {
            const n = nodes.find(x => x.id === id);
            if (!n || n.collapsed) return 1;
            const ch = nodes.filter(x => x.parent === id);
            return ch.length ? ch.reduce((s, c) => s + subtreeSpan(c.id), 0) : 1;
          };
          const layoutBranch = (node, depth, centerY) => {
            node.x = root.x + dir * (220 * depth);
            node.y = centerY;
            if (node.collapsed) return;
            const ch = nodes.filter(x => x.parent === node.id);
            if (!ch.length) return;
            const totalUnits = ch.reduce((s, c) => s + subtreeSpan(c.id), 0);
            let curY = centerY - ((totalUnits - 1) * vGap) / 2;
            for (const c of ch) {
              const u = subtreeSpan(c.id);
              layoutBranch(c, depth + 1, curY + ((u - 1) * vGap) / 2);
              curY += u * vGap;
            }
          };
          const total = list.reduce((s, c) => s + subtreeSpan(c.id), 0);
          let curY = root.y - ((total - 1) * vGap) / 2;
          for (const c of list) {
            const u = subtreeSpan(c.id);
            layoutBranch(c, 1, curY + ((u - 1) * vGap) / 2);
            curY += u * vGap;
          }
        };
        placeSide(rightItems, 1);
        placeSide(leftItems, -1);
      }

      function resize() {
        const rect = wrap.getBoundingClientRect();
        const h = maxCtrl.isMaximized() ? Math.max(360, rect.height) : 560;
        canvas.style.height = h + 'px';
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        render();
      }

      function drawWorld(c) {
        const vis = visibleNodes();
        // Connections
        vis.forEach(n => {
          if (!n.parent) return;
          const p = vis.find(item => item.id === n.parent);
          if (!p) return;
          c.beginPath();
          c.moveTo(p.x, p.y);
          const cpX = (p.x + n.x) / 2;
          c.bezierCurveTo(cpX, p.y, cpX, n.y, n.x, n.y);
          c.strokeStyle = n.color || '#94a3b8';
          c.lineWidth = 2.5;
          c.stroke();
        });

        // Nodes
        vis.forEach(n => {
          const isSel = selectedNode === n;
          c.save();
          c.font = n.isRoot ? '700 14px system-ui' : '600 12.5px system-ui';
          const tw = c.measureText(n.text || 'Topic').width;
          const w = Math.max(96, tw + (n.isRoot ? 40 : 30));
          const h = n.isRoot ? 46 : 36;
          n.w = w; n.h = h;

          c.fillStyle = n.isRoot ? '#0f172a' : '#ffffff';
          c.strokeStyle = isSel ? '#f59e0b' : (n.color || '#94a3b8');
          c.lineWidth = isSel ? 3 : 2;
          c.beginPath(); c.roundRect(n.x - w / 2, n.y - h / 2, w, h, n.isRoot ? 14 : 9);
          c.fill(); c.stroke();

          c.fillStyle = n.isRoot ? '#ffffff' : '#0f172a';
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(n.text || 'Topic', n.x, n.y);

          // Collapse / Expand pill when node has children
          const children = nodes.filter(ch => ch.parent === n.id);
          n._pill = null;
          if (children.length) {
            const descCount = getDescendants(n.id).size;
            const px = n.x + w / 2 + 2;
            const py = n.y;
            const pr = 11;
            n._pill = { x: px, y: py, r: pr };
            c.fillStyle = n.collapsed ? '#f59e0b' : '#ffffff';
            c.strokeStyle = n.collapsed ? '#b45309' : '#64748b';
            c.lineWidth = 1.5;
            c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = n.collapsed ? '#111827' : '#334155';
            c.font = '800 10px system-ui';
            c.fillText(n.collapsed ? `+${descCount}` : '−', px, py + 0.5);
          }
          c.restore();
        });
      }

      function render() {
        const w = wrap.clientWidth || 700, h = parseFloat(canvas.style.height) || 560;
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.fillStyle = '#eef2f7';
        for (let gx = (camera.cam.tx % 28 + 28) % 28; gx < w; gx += 28) {
          for (let gy = (camera.cam.ty % 28 + 28) % 28; gy < h; gy += 28) ctx2d.fillRect(gx, gy, 1.5, 1.5);
        }
        ctx2d.save();
        ctx2d.translate(camera.cam.tx, camera.cam.ty);
        ctx2d.scale(camera.cam.scale, camera.cam.scale);
        drawWorld(ctx2d);
        ctx2d.restore();
        const hiddenCount = nodes.length - visibleNodes().length;
        branchStat.textContent = `${visibleNodes().length}/${nodes.length} topics visible${hiddenCount ? ` (${hiddenCount} minimized)` : ''}`;
        if (selectedNode) {
          const hasCh = nodes.some(c => c.parent === selectedNode.id);
          collapseSelBtn.disabled = !hasCh;
          collapseSelBtn.textContent = selectedNode.collapsed ? '+ Expand Branch' : '− Minimize Branch';
        }
      }

      function syncInspector() {
        labelInp.value = selectedNode ? selectedNode.text : '';
      }

      let dragNode = null, panning = false, startSx = 0, startSy = 0, startTx = 0, startTy = 0, offX = 0, offY = 0;
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        const wp = camera.toWorld(sx, sy);
        const vis = visibleNodes();
        // 1. Check collapse/expand pill click first
        for (const n of vis) {
          if (n._pill && Math.hypot(wp.x - n._pill.x, wp.y - n._pill.y) <= n._pill.r + 5) {
            snapshot();
            n.collapsed = !n.collapsed;
            selectedNode = n;
            syncInspector();
            render();
            return;
          }
        }
        // 2. Check node body
        let hit = null;
        for (let i = vis.length - 1; i >= 0; i--) {
          const n = vis[i];
          if (wp.x >= n.x - (n.w || 100) / 2 && wp.x <= n.x + (n.w || 100) / 2 && wp.y >= n.y - (n.h || 36) / 2 && wp.y <= n.y + (n.h || 36) / 2) {
            hit = n; break;
          }
        }
        if (hit) {
          snapshot();
          selectedNode = hit; syncInspector();
          dragNode = hit; offX = wp.x - hit.x; offY = wp.y - hit.y;
          canvas.setPointerCapture?.(e.pointerId);
        } else {
          panning = true; startSx = sx; startSy = sy; startTx = camera.cam.tx; startTy = camera.cam.ty;
          wrap.style.cursor = 'grabbing';
        }
        render();
      });
      canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        if (dragNode) {
          const wp = camera.toWorld(sx, sy);
          dragNode.x = wp.x - offX; dragNode.y = wp.y - offY;
          render();
        } else if (panning) {
          camera.cam.tx = startTx + (sx - startSx);
          camera.cam.ty = startTy + (sy - startSy);
          render();
        }
      });
      window.addEventListener('pointerup', () => { dragNode = null; panning = false; wrap.style.cursor = 'grab'; });
      canvas.addEventListener('dblclick', () => { if (selectedNode) { labelInp.focus(); labelInp.select(); } });

      labelInp.oninput = () => { if (selectedNode) { selectedNode.text = labelInp.value; render(); } };
      document.getElementById('mm-add-child').onclick = () => {
        snapshot();
        const parent = selectedNode || nodes[0];
        parent.collapsed = false;
        const color = parent.isRoot ? colors[Math.floor(Math.random() * colors.length)] : parent.color;
        const nn = { id: Date.now() + Math.random(), parent: parent.id, text: 'New Sub-topic', x: parent.x + (parent.x < 400 ? -180 : 180), y: parent.y + (Math.random() - 0.5) * 60, color, collapsed: false };
        nodes.push(nn); selectedNode = nn; autoLayoutMindMap(); syncInspector(); render(); camera.fitToBounds(50);
      };
      document.getElementById('mm-add-sibling').onclick = () => {
        if (!selectedNode || selectedNode.isRoot) return;
        snapshot();
        const parent = nodes.find(n => n.id === selectedNode.parent) || nodes[0];
        const nn = { id: Date.now() + Math.random(), parent: parent.id, text: 'New Sibling Topic', x: selectedNode.x, y: selectedNode.y + 60, color: selectedNode.color, collapsed: false };
        nodes.push(nn); selectedNode = nn; autoLayoutMindMap(); syncInspector(); render(); camera.fitToBounds(50);
      };
      collapseSelBtn.onclick = () => {
        if (!selectedNode || !nodes.some(c => c.parent === selectedNode.id)) return;
        snapshot(); selectedNode.collapsed = !selectedNode.collapsed; render();
      };
      document.getElementById('mm-expand-all').onclick = () => {
        snapshot(); nodes.forEach(n => { n.collapsed = false; }); render(); camera.fitToBounds(50);
      };
      document.getElementById('mm-collapse-all').onclick = () => {
        snapshot(); nodes.forEach(n => { if (!n.isRoot && nodes.some(c => c.parent === n.id)) n.collapsed = true; }); render(); camera.fitToBounds(50);
      };
      document.getElementById('mm-layout-btn').onclick = () => { snapshot(); autoLayoutMindMap(); render(); camera.fitToBounds(50); };
      document.getElementById('mm-undo-btn').onclick = () => {
        if (!undoStack.length) return;
        nodes = JSON.parse(undoStack.pop()); selectedNode = nodes[0] || null; syncInspector(); render();
      };
      document.getElementById('mm-del-node').onclick = () => {
        if (!selectedNode || selectedNode.isRoot) return;
        snapshot();
        const rem = getDescendants(selectedNode.id); rem.add(selectedNode.id);
        nodes = nodes.filter(n => !rem.has(n.id));
        selectedNode = nodes[0] || null; syncInspector(); render();
      };
      document.getElementById('mm-color-btn').onclick = () => {
        if (selectedNode && !selectedNode.isRoot) {
          snapshot();
          selectedNode.color = colors[(colors.indexOf(selectedNode.color) + 1) % colors.length];
          render();
        }
      };
      document.getElementById('mm-zoom-in').onclick = () => camera.zoomBy(1.2);
      document.getElementById('mm-zoom-out').onclick = () => camera.zoomBy(0.83);
      document.getElementById('mm-fit-btn').onclick = () => camera.fitToBounds(50);
      const maxCtrl = attachMaximizeControl(shell, document.getElementById('mm-max-btn'), wrap, () => { resize(); camera.fitToBounds(50); });
      document.getElementById('mm-dl-btn').onclick = () => exportCanvasWithWhiteBg(drawWorld, getBounds(), 'mind-map.png');

      autoLayoutMindMap();
      syncInspector();
      resize();
      camera.fitToBounds(50);
      window.addEventListener('resize', resize);
      return;
    }

    // D. Org Chart Maker (/draw/org-chart-maker/) — Pro Tree Auto-Layout, Collapse/Expand, Maximize/Minimize, Inline Editor & PNG/SVG Export
    if (ctx.path.includes('org-chart')) {
      island.innerHTML = `
        <div id="org-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="org-add-report" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 hover:opacity-90">+ Report</button>
              <button id="org-add-peer" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">+ Peer</button>
              <button id="org-collapse-sel" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 hover:border-[var(--accent)]">− Minimize</button>
              <button id="org-expand-all" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Expand All</button>
              <button id="org-collapse-all" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Minimize All</button>
              <button id="org-orient-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Layout: Top-Down</button>
              <button id="org-layout-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">Auto-Align</button>
              <button id="org-undo-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5">↶</button>
              <button id="org-del-btn" type="button" class="rounded-lg border border-red-200 text-red-600 px-2.5 py-1.5 hover:bg-red-50">Delete</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button id="org-zoom-out" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">−</button>
              <span id="org-zoom-val" class="min-w-[2.8rem] text-center font-mono text-[11px]">100%</span>
              <button id="org-zoom-in" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">+</button>
              <button id="org-fit-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">Fit</button>
              <button id="org-max-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">⛶ Maximize</button>
              <button id="org-dl-svg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5">SVG</button>
              <button id="org-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-bold text-[var(--accent-ink)] hover:opacity-90">PNG</button>
            </div>
          </div>

          <!-- Inline Inspector Bar (replaces ugly prompt() dialogs!) -->
          <div class="flex flex-wrap items-center gap-2.5 border-b border-[var(--rule)] px-3 py-2.5 bg-[var(--card)] text-xs">
            <div class="flex items-center gap-1.5">
              <label class="font-semibold text-[var(--muted)]">Name</label>
              <input id="org-ed-name" type="text" class="w-36 sm:w-44 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-medium text-[var(--ink)]" placeholder="Member name">
            </div>
            <div class="flex items-center gap-1.5">
              <label class="font-semibold text-[var(--muted)]">Role</label>
              <input id="org-ed-role" type="text" class="w-40 sm:w-48 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-[var(--ink)]" placeholder="Title / role">
            </div>
            <div class="flex items-center gap-1.5">
              <label class="font-semibold text-[var(--muted)]">Dept</label>
              <select id="org-ed-dept" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-[var(--ink)]">
                <option value="Executive">Executive</option>
                <option value="Engineering">Engineering</option>
                <option value="Product">Product</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="Sales">Sales</option>
                <option value="Operations">Operations</option>
              </select>
            </div>
            <div class="flex items-center gap-1.5 ml-auto">
              <input id="org-search" type="search" class="w-36 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]" placeholder="Find person...">
              <span id="org-stat" class="font-mono text-[11px] text-[var(--muted)]"></span>
            </div>
          </div>

          <div id="org-canvas-wrap" class="relative bg-white cursor-grab overflow-hidden">
            <canvas id="org-canvas" class="w-full h-[580px] block"></canvas>
          </div>
          <div class="p-2 border-t border-[var(--rule)] text-xs text-[var(--muted)] text-center">
            Click card to edit inline · Click −/+ pill below managers to minimize/maximize teams · Drag background to pan · Scroll to zoom · Esc exits Maximize
          </div>
        </div>
      `;

      const shell = document.getElementById('org-shell');
      const wrap = document.getElementById('org-canvas-wrap');
      const canvas = document.getElementById('org-canvas');
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');

      const edName = document.getElementById('org-ed-name');
      const edRole = document.getElementById('org-ed-role');
      const edDept = document.getElementById('org-ed-dept');
      const searchInp = document.getElementById('org-search');
      const statEl = document.getElementById('org-stat');
      const orientBtn = document.getElementById('org-orient-btn');
      const collapseSelBtn = document.getElementById('org-collapse-sel');

      const deptColors = {
        Executive: '#0284c7',
        Engineering: '#10b981',
        Product: '#f59e0b',
        Design: '#ec4899',
        Marketing: '#8b5cf6',
        Sales: '#06b6d4',
        Operations: '#64748b'
      };

      const CARD_W = 176;
      const CARD_H = 66;
      let horizontal = false;
      let searchTerm = '';

      let members = [
        { id: 1, parent: null, name: 'Alex Vance', role: 'Chief Executive Officer', dept: 'Executive', x: 0, y: 0, collapsed: false },
        { id: 2, parent: 1, name: 'Morgan Lee', role: 'VP of Engineering', dept: 'Engineering', x: 0, y: 0, collapsed: false },
        { id: 3, parent: 1, name: 'Sam Taylor', role: 'VP of Product', dept: 'Product', x: 0, y: 0, collapsed: false },
        { id: 4, parent: 1, name: 'Jordan Green', role: 'VP of Marketing', dept: 'Marketing', x: 0, y: 0, collapsed: false },
        { id: 5, parent: 2, name: 'Robin Chen', role: 'Principal Architect', dept: 'Engineering', x: 0, y: 0, collapsed: false },
        { id: 6, parent: 2, name: 'Devin Scott', role: 'Staff Engineer', dept: 'Engineering', x: 0, y: 0, collapsed: false },
        { id: 7, parent: 3, name: 'Casey Diaz', role: 'Lead Product Designer', dept: 'Design', x: 0, y: 0, collapsed: false },
        { id: 8, parent: 4, name: 'Taylor Brooks', role: 'Growth Lead', dept: 'Marketing', x: 0, y: 0, collapsed: false }
      ];
      let undoStack = [];
      let selectedMember = members[0];

      function snapshot() {
        undoStack.push(JSON.stringify(members));
        if (undoStack.length > 35) undoStack.shift();
      }
      function getDescendants(rootId) {
        const set = new Set();
        const q = [rootId];
        while (q.length) {
          const cur = q.shift();
          for (const m of members) {
            if (m.parent === cur && !set.has(m.id)) { set.add(m.id); q.push(m.id); }
          }
        }
        return set;
      }
      function isHidden(m) {
        let pid = m.parent;
        while (pid) {
          const p = members.find(x => x.id === pid);
          if (!p) break;
          if (p.collapsed) return true;
          pid = p.parent;
        }
        return false;
      }
      function visibleMembers() { return members.filter(m => !isHidden(m)); }

      function autoLayoutTree() {
        const root = members.find(m => !m.parent) || members[0];
        if (!root) return;
        const unit = horizontal ? CARD_H + 34 : CARD_W + 28;
        const levelGap = horizontal ? CARD_W + 76 : CARD_H + 64;
        const spanCache = new Map();
        const getSpan = (id) => {
          if (spanCache.has(id)) return spanCache.get(id);
          const m = members.find(x => x.id === id);
          if (!m || m.collapsed) { spanCache.set(id, 1); return 1; }
          const ch = members.filter(c => c.parent === id);
          const sp = ch.length ? ch.reduce((s, c) => s + getSpan(c.id), 0) : 1;
          spanCache.set(id, sp);
          return sp;
        };
        const place = (m, depth, offset) => {
          const sp = getSpan(m.id);
          const center = offset + (sp * unit) / 2;
          if (horizontal) {
            m.x = 120 + depth * levelGap;
            m.y = center;
          } else {
            m.x = center;
            m.y = 80 + depth * levelGap;
          }
          if (m.collapsed) return;
          const ch = members.filter(c => c.parent === m.id);
          let cur = offset;
          for (const c of ch) {
            place(c, depth + 1, cur);
            cur += getSpan(c.id) * unit;
          }
        };
        place(root, 0, 0);
      }

      function getBounds() {
        const vis = visibleMembers();
        if (!vis.length) return { minX: 0, minY: 0, maxX: 600, maxY: 400 };
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const m of vis) {
          minX = Math.min(minX, m.x - CARD_W / 2 - 14);
          maxX = Math.max(maxX, m.x + CARD_W / 2 + 14);
          minY = Math.min(minY, m.y - CARD_H / 2 - 14);
          maxY = Math.max(maxY, m.y + CARD_H / 2 + 20);
        }
        return { minX, minY, maxX, maxY };
      }

      const camera = createGraphCamera(canvas, document.getElementById('org-zoom-val'), getBounds, render);

      function resize() {
        const rect = wrap.getBoundingClientRect();
        const h = maxCtrl.isMaximized() ? Math.max(360, rect.height) : 580;
        canvas.style.height = h + 'px';
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        render();
      }

      function initialsOf(name) {
        return (name || '?').trim().split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase() || '').join('') || '?';
      }

      function drawWorld(c) {
        const vis = visibleMembers();
        // Smooth stepped orthogonal connectors
        vis.forEach(m => {
          if (!m.parent) return;
          const p = vis.find(item => item.id === m.parent);
          if (!p) return;
          c.save();
          c.strokeStyle = '#94a3b8';
          c.lineWidth = 1.75;
          c.beginPath();
          if (horizontal) {
            const sx = p.x + CARD_W / 2, sy = p.y;
            const ex = m.x - CARD_W / 2, ey = m.y;
            const mx = (sx + ex) / 2;
            c.moveTo(sx, sy); c.lineTo(mx, sy); c.lineTo(mx, ey); c.lineTo(ex, ey);
          } else {
            const sx = p.x, sy = p.y + CARD_H / 2;
            const ex = m.x, ey = m.y - CARD_H / 2;
            const my = (sy + ey) / 2;
            c.moveTo(sx, sy); c.lineTo(sx, my); c.lineTo(ex, my); c.lineTo(ex, ey);
          }
          c.stroke();
          c.restore();
        });

        // Cards
        vis.forEach(m => {
          const isSel = selectedMember === m;
          const accent = deptColors[m.dept] || '#64748b';
          const matchesSearch = searchTerm && (`${m.name} ${m.role} ${m.dept}`.toLowerCase().includes(searchTerm));
          c.save();
          c.translate(m.x, m.y);
          // Subtle card shadow
          c.shadowColor = 'rgba(15, 23, 42, 0.08)';
          c.shadowBlur = 10;
          c.shadowOffsetY = 3;
          c.fillStyle = matchesSearch ? '#fef9c3' : '#ffffff';
          c.beginPath(); c.roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 10); c.fill();
          c.shadowColor = 'transparent';

          c.lineWidth = isSel ? 2.5 : (matchesSearch ? 2.5 : 1.25);
          c.strokeStyle = isSel ? '#f59e0b' : (matchesSearch ? '#eab308' : '#cbd5e1');
          c.stroke();

          // Left/Top dept accent stripe
          c.fillStyle = accent;
          c.beginPath(); c.roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, 4, [10, 10, 0, 0]); c.fill();

          // Initials avatar badge
          c.fillStyle = accent + '1f';
          c.beginPath(); c.arc(-CARD_W / 2 + 24, 3, 15, 0, Math.PI * 2); c.fill();
          c.fillStyle = accent;
          c.font = '800 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(initialsOf(m.name), -CARD_W / 2 + 24, 4);

          // Text block
          c.textAlign = 'left'; c.textBaseline = 'top';
          c.fillStyle = '#0f172a';
          c.font = '700 12px system-ui';
          const dispName = (m.name || 'Unnamed').slice(0, 19);
          c.fillText(dispName, -CARD_W / 2 + 46, -CARD_H / 2 + 12);

          c.fillStyle = '#475569';
          c.font = '500 10.5px system-ui';
          const dispRole = (m.role || '').slice(0, 22);
          c.fillText(dispRole, -CARD_W / 2 + 46, -CARD_H / 2 + 29);

          c.fillStyle = accent;
          c.font = '700 9px system-ui';
          c.fillText((m.dept || 'Team').toUpperCase(), -CARD_W / 2 + 46, -CARD_H / 2 + 46);
          c.restore();

          // Collapse / Expand pill outside card edge
          const children = members.filter(ch => ch.parent === m.id);
          m._pill = null;
          if (children.length) {
            const descCount = getDescendants(m.id).size;
            const px = horizontal ? m.x + CARD_W / 2 : m.x;
            const py = horizontal ? m.y : m.y + CARD_H / 2;
            const pr = 11;
            m._pill = { x: px, y: py, r: pr };
            c.save();
            c.fillStyle = m.collapsed ? '#f59e0b' : '#ffffff';
            c.strokeStyle = m.collapsed ? '#b45309' : '#64748b';
            c.lineWidth = 1.5;
            c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = m.collapsed ? '#111827' : '#334155';
            c.font = '800 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(m.collapsed ? `+${descCount}` : '−', px, py + 0.5);
            c.restore();
          }
        });
      }

      function render() {
        const w = wrap.clientWidth || 700, h = parseFloat(canvas.style.height) || 580;
        ctx2d.clearRect(0, 0, w, h);
        ctx2d.fillStyle = '#f8fafc';
        ctx2d.fillRect(0, 0, w, h);
        ctx2d.fillStyle = '#e2e8f0';
        for (let gx = (camera.cam.tx % 28 + 28) % 28; gx < w; gx += 28) {
          for (let gy = (camera.cam.ty % 28 + 28) % 28; gy < h; gy += 28) ctx2d.fillRect(gx, gy, 1.5, 1.5);
        }
        ctx2d.save();
        ctx2d.translate(camera.cam.tx, camera.cam.ty);
        ctx2d.scale(camera.cam.scale, camera.cam.scale);
        drawWorld(ctx2d);
        ctx2d.restore();
        const visCount = visibleMembers().length;
        statEl.textContent = `${visCount}/${members.length} shown`;
        if (selectedMember) {
          collapseSelBtn.disabled = !members.some(c => c.parent === selectedMember.id);
          collapseSelBtn.textContent = selectedMember.collapsed ? '+ Maximize Team' : '− Minimize Team';
        }
      }

      function syncInspector() {
        if (!selectedMember) {
          edName.value = ''; edRole.value = '';
          return;
        }
        edName.value = selectedMember.name || '';
        edRole.value = selectedMember.role || '';
        edDept.value = deptColors[selectedMember.dept] ? selectedMember.dept : 'Operations';
      }

      edName.oninput = () => { if (selectedMember) { selectedMember.name = edName.value; render(); } };
      edRole.oninput = () => { if (selectedMember) { selectedMember.role = edRole.value; render(); } };
      edDept.onchange = () => { if (selectedMember) { snapshot(); selectedMember.dept = edDept.value; render(); } };
      searchInp.oninput = () => { searchTerm = (searchInp.value || '').trim().toLowerCase(); render(); };

      let dragMember = null, panning = false, startSx = 0, startSy = 0, startTx = 0, startTy = 0, offX = 0, offY = 0;
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        const wp = camera.toWorld(sx, sy);
        const vis = visibleMembers();
        for (const m of vis) {
          if (m._pill && Math.hypot(wp.x - m._pill.x, wp.y - m._pill.y) <= m._pill.r + 6) {
            snapshot();
            m.collapsed = !m.collapsed;
            selectedMember = m;
            autoLayoutTree(); syncInspector(); render();
            return;
          }
        }
        let hit = null;
        for (let i = vis.length - 1; i >= 0; i--) {
          const m = vis[i];
          if (wp.x >= m.x - CARD_W / 2 && wp.x <= m.x + CARD_W / 2 && wp.y >= m.y - CARD_H / 2 && wp.y <= m.y + CARD_H / 2) {
            hit = m; break;
          }
        }
        if (hit) {
          snapshot();
          selectedMember = hit; syncInspector();
          dragMember = hit; offX = wp.x - hit.x; offY = wp.y - hit.y;
          canvas.setPointerCapture?.(e.pointerId);
        } else {
          panning = true; startSx = sx; startSy = sy; startTx = camera.cam.tx; startTy = camera.cam.ty;
          wrap.style.cursor = 'grabbing';
        }
        render();
      });
      canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
        if (dragMember) {
          const wp = camera.toWorld(sx, sy);
          dragMember.x = wp.x - offX; dragMember.y = wp.y - offY;
          render();
        } else if (panning) {
          camera.cam.tx = startTx + (sx - startSx);
          camera.cam.ty = startTy + (sy - startSy);
          render();
        }
      });
      window.addEventListener('pointerup', () => { dragMember = null; panning = false; wrap.style.cursor = 'grab'; });
      canvas.addEventListener('dblclick', () => { if (selectedMember) { edName.focus(); edName.select(); } });

      document.getElementById('org-add-report').onclick = () => {
        snapshot();
        const parent = selectedMember || members[0];
        parent.collapsed = false;
        const nn = { id: Date.now() + Math.random(), parent: parent.id, name: 'New Member', role: 'Specialist', dept: parent.dept, x: parent.x, y: parent.y + 120, collapsed: false };
        members.push(nn); selectedMember = nn;
        autoLayoutTree(); syncInspector(); camera.fitToBounds(50);
      };
      document.getElementById('org-add-peer').onclick = () => {
        if (!selectedMember || !selectedMember.parent) return;
        snapshot();
        const nn = { id: Date.now() + Math.random(), parent: selectedMember.parent, name: 'New Peer', role: selectedMember.role, dept: selectedMember.dept, x: selectedMember.x + 190, y: selectedMember.y, collapsed: false };
        members.push(nn); selectedMember = nn;
        autoLayoutTree(); syncInspector(); camera.fitToBounds(50);
      };
      collapseSelBtn.onclick = () => {
        if (!selectedMember || !members.some(c => c.parent === selectedMember.id)) return;
        snapshot(); selectedMember.collapsed = !selectedMember.collapsed;
        autoLayoutTree(); render(); camera.fitToBounds(50);
      };
      document.getElementById('org-expand-all').onclick = () => {
        snapshot(); members.forEach(m => { m.collapsed = false; });
        autoLayoutTree(); render(); camera.fitToBounds(50);
      };
      document.getElementById('org-collapse-all').onclick = () => {
        snapshot(); members.forEach(m => { if (m.parent && members.some(c => c.parent === m.id)) m.collapsed = true; });
        autoLayoutTree(); render(); camera.fitToBounds(50);
      };
      orientBtn.onclick = () => {
        horizontal = !horizontal;
        orientBtn.textContent = horizontal ? 'Layout: Left-Right' : 'Layout: Top-Down';
        autoLayoutTree(); render(); camera.fitToBounds(50);
      };
      document.getElementById('org-layout-btn').onclick = () => {
        snapshot(); autoLayoutTree(); render(); camera.fitToBounds(50);
      };
      document.getElementById('org-undo-btn').onclick = () => {
        if (!undoStack.length) return;
        members = JSON.parse(undoStack.pop());
        selectedMember = members[0] || null; syncInspector(); render();
      };
      document.getElementById('org-del-btn').onclick = () => {
        if (!selectedMember || !selectedMember.parent) return;
        snapshot();
        const rem = getDescendants(selectedMember.id); rem.add(selectedMember.id);
        members = members.filter(m => !rem.has(m.id));
        selectedMember = members[0] || null;
        autoLayoutTree(); syncInspector(); camera.fitToBounds(50);
      };
      document.getElementById('org-zoom-in').onclick = () => camera.zoomBy(1.2);
      document.getElementById('org-zoom-out').onclick = () => camera.zoomBy(0.83);
      document.getElementById('org-fit-btn').onclick = () => camera.fitToBounds(50);
      const maxCtrl = attachMaximizeControl(shell, document.getElementById('org-max-btn'), wrap, () => { resize(); camera.fitToBounds(50); });

      document.getElementById('org-dl-btn').onclick = () => {
        const prevSel = selectedMember;
        selectedMember = null;
        exportCanvasWithWhiteBg(drawWorld, getBounds(), 'organization-chart.png');
        selectedMember = prevSel;
      };
      document.getElementById('org-dl-svg').onclick = () => {
        const b = getBounds(), pad = 40;
        const w = Math.ceil(b.maxX - b.minX + pad * 2), h = Math.ceil(b.maxY - b.minY + pad * 2);
        const dx = -b.minX + pad, dy = -b.minY + pad;
        const vis = visibleMembers();
        const linesSvg = vis.map(m => {
          const p = m.parent && vis.find(x => x.id === m.parent);
          if (!p) return '';
          if (horizontal) {
            const sx = p.x + CARD_W / 2 + dx, sy = p.y + dy, ex = m.x - CARD_W / 2 + dx, ey = m.y + dy, mx = (sx + ex) / 2;
            return `<path d="M${sx},${sy} L${mx},${sy} L${mx},${ey} L${ex},${ey}" fill="none" stroke="#94a3b8" stroke-width="1.75"/>`;
          }
          const sx = p.x + dx, sy = p.y + CARD_H / 2 + dy, ex = m.x + dx, ey = m.y - CARD_H / 2 + dy, my = (sy + ey) / 2;
          return `<path d="M${sx},${sy} L${sx},${my} L${ex},${my} L${ex},${ey}" fill="none" stroke="#94a3b8" stroke-width="1.75"/>`;
        }).join('');
        const cardsSvg = vis.map(m => {
          const acc = deptColors[m.dept] || '#64748b';
          const cx = m.x - CARD_W / 2 + dx, cy = m.y - CARD_H / 2 + dy;
          return `<g><rect x="${cx}" y="${cy}" width="${CARD_W}" height="${CARD_H}" rx="10" fill="#ffffff" stroke="#cbd5e1"/><rect x="${cx}" y="${cy}" width="${CARD_W}" height="4" rx="2" fill="${acc}"/><text x="${cx + 16}" y="${cy + 24}" font-family="sans-serif" font-weight="700" font-size="12" fill="#0f172a">${escapeHtml(m.name)}</text><text x="${cx + 16}" y="${cy + 41}" font-family="sans-serif" font-size="10.5" fill="#475569">${escapeHtml(m.role)}</text><text x="${cx + 16}" y="${cy + 56}" font-family="sans-serif" font-weight="700" font-size="9" fill="${acc}">${escapeHtml((m.dept || '').toUpperCase())}</text></g>`;
        }).join('');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#f8fafc"/>${linesSvg}${cardsSvg}</svg>`;
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'organization-chart.svg');
      };

      autoLayoutTree();
      syncInspector();
      resize();
      camera.fitToBounds(50);
      window.addEventListener('resize', resize);
      return;
    }

    // E. Wireframe Tool (/draw/wireframe-tool/)
    if (ctx.path.includes('wireframe')) {
      island.innerHTML = `
        <div id="wf-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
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
            <div class="flex items-center gap-2">
              <button id="wf-max-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold">⛶ Maximize</button>
              <button id="wf-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">Download PNG</button>
            </div>
          </div>
          <div id="wf-wrap" class="p-6 bg-[#f1f5f9] min-h-[580px] overflow-auto flex justify-center flex-1">
            <div id="wf-stage" class="w-full max-w-4xl bg-white rounded-xl border border-gray-300 p-6 shadow-sm space-y-4"></div>
          </div>
        </div>
      `;

      attachMaximizeControl(document.getElementById('wf-shell'), document.getElementById('wf-max-btn'), document.getElementById('wf-wrap'), null);
      const stage = document.getElementById('wf-stage');
      const blocks = [];

      function renderWireframe() {
        stage.innerHTML = '';
        if (!blocks.length) {
          stage.innerHTML = `<div class="text-center py-20 text-gray-400"><p class="text-base font-semibold">Wireframe canvas is empty.</p><p class="text-xs mt-1">Click "+ Add Block" above to assemble sections.</p></div>`;
          return;
        }
        blocks.forEach((b, idx) => {
          const wrap = document.createElement('div');
          wrap.className = 'relative group border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50/50 hover:border-blue-400 transition-colors';
          wrap.innerHTML = `
            <div class="absolute top-2 right-2 hidden group-hover:flex items-center gap-1 z-10">
              <button data-up="${idx}" class="p-1 rounded bg-white border border-gray-200 text-xs font-bold hover:bg-gray-100">↑</button>
              <button data-down="${idx}" class="p-1 rounded bg-white border border-gray-200 text-xs font-bold hover:bg-gray-100">↓</button>
              <button data-del="${idx}" class="p-1 rounded bg-white border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50">✕</button>
            </div>${b.html}`;
          stage.appendChild(wrap);
        });
        stage.querySelectorAll('button[data-del]').forEach(btn => { btn.onclick = () => { blocks.splice(parseInt(btn.dataset.del, 10), 1); renderWireframe(); }; });
        stage.querySelectorAll('button[data-up]').forEach(btn => { btn.onclick = () => { const i = parseInt(btn.dataset.up, 10); if (i > 0) { [blocks[i], blocks[i - 1]] = [blocks[i - 1], blocks[i]]; renderWireframe(); } }; });
        stage.querySelectorAll('button[data-down]').forEach(btn => { btn.onclick = () => { const i = parseInt(btn.dataset.down, 10); if (i < blocks.length - 1) { [blocks[i], blocks[i + 1]] = [blocks[i + 1], blocks[i]]; renderWireframe(); } }; });
      }

      document.getElementById('wf-add-nav').onclick = () => { blocks.push({ type: 'nav', html: '<div class="flex items-center justify-between pb-2 border-b border-gray-200"><div class="h-6 w-24 bg-gray-400 rounded"></div><div class="flex items-center gap-3"><div class="h-4 w-12 bg-gray-300 rounded"></div><div class="h-4 w-12 bg-gray-300 rounded"></div><div class="h-7 w-20 bg-blue-600 rounded"></div></div></div>' }); renderWireframe(); };
      document.getElementById('wf-add-hero').onclick = () => { blocks.push({ type: 'hero', html: '<div class="py-10 px-6 text-center space-y-4 bg-gray-100 rounded-lg"><div class="h-8 w-2/3 mx-auto bg-gray-800 rounded"></div><div class="h-4 w-1/2 mx-auto bg-gray-400 rounded"></div><div class="flex justify-center gap-3 pt-2"><div class="h-9 w-28 bg-blue-600 rounded-md"></div><div class="h-9 w-28 bg-gray-300 rounded-md"></div></div></div>' }); renderWireframe(); };
      document.getElementById('wf-add-grid').onclick = () => { blocks.push({ type: 'grid', html: '<div class="grid grid-cols-1 md:grid-cols-3 gap-4 py-2"><div class="p-4 border border-gray-200 rounded-lg bg-white space-y-2"><div class="h-6 w-6 bg-blue-200 rounded"></div><div class="h-4 w-3/4 bg-gray-700 rounded"></div><div class="h-3 w-full bg-gray-300 rounded"></div></div><div class="p-4 border border-gray-200 rounded-lg bg-white space-y-2"><div class="h-6 w-6 bg-emerald-200 rounded"></div><div class="h-4 w-3/4 bg-gray-700 rounded"></div><div class="h-3 w-full bg-gray-300 rounded"></div></div><div class="p-4 border border-gray-200 rounded-lg bg-white space-y-2"><div class="h-6 w-6 bg-amber-200 rounded"></div><div class="h-4 w-3/4 bg-gray-700 rounded"></div><div class="h-3 w-full bg-gray-300 rounded"></div></div></div>' }); renderWireframe(); };
      document.getElementById('wf-add-form').onclick = () => { blocks.push({ type: 'form', html: '<div class="p-5 border border-gray-200 rounded-lg bg-white max-w-md mx-auto space-y-3"><div class="h-5 w-1/3 bg-gray-700 rounded"></div><div class="h-8 w-full border border-gray-300 rounded bg-gray-50"></div><div class="h-9 w-full bg-blue-600 rounded"></div></div>' }); renderWireframe(); };
      document.getElementById('wf-add-footer').onclick = () => { blocks.push({ type: 'footer', html: '<div class="py-5 border-t border-gray-200 flex items-center justify-between"><div class="h-4 w-24 bg-gray-300 rounded"></div><div class="flex gap-4"><div class="h-3 w-12 bg-gray-300 rounded"></div><div class="h-3 w-12 bg-gray-300 rounded"></div></div></div>' }); renderWireframe(); };
      document.getElementById('wf-clear-btn').onclick = () => { blocks.length = 0; renderWireframe(); };
      document.getElementById('wf-dl-btn').onclick = () => {
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${stage.offsetWidth}" height="${stage.offsetHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${stage.outerHTML}</div></foreignObject></svg>`;
        const canvas = document.createElement('canvas');
        canvas.width = stage.offsetWidth * 2; canvas.height = stage.offsetHeight * 2;
        const cx = canvas.getContext('2d'); cx.scale(2, 2); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, canvas.width, canvas.height);
        const img = new Image();
        img.onload = () => { cx.drawImage(img, 0, 0); canvas.toBlob(b => b && downloadBlob(b, 'wireframe.png'), 'image/png'); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgContent);
      };

      document.getElementById('wf-add-nav').click();
      document.getElementById('wf-add-hero').click();
      document.getElementById('wf-add-grid').click();
      document.getElementById('wf-add-footer').click();
      return;
    }

    // F. Whiteboard & Drawing Board (with Maximize / Minimize toggle)
    island.innerHTML = `
      <div id="wb-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm flex flex-col">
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
          <div class="flex items-center gap-2">
            <button id="wb-max-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold">⛶ Maximize</button>
            <button id="wb-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">Download PNG</button>
          </div>
        </div>
        <div id="wb-wrap" class="relative bg-white cursor-crosshair">
          <canvas id="wb-canvas" class="w-full h-[580px] block"></canvas>
        </div>
      </div>
    `;

    const shell = document.getElementById('wb-shell');
    const wrap = document.getElementById('wb-wrap');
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

    const maxCtrl = attachMaximizeControl(shell, document.getElementById('wb-max-btn'), wrap, resize);
    function resize() {
      const prev = history.length ? history[history.length - 1] : null;
      const rect = wrap.getBoundingClientRect();
      const h = maxCtrl.isMaximized() ? Math.max(360, rect.height) : 580;
      canvas.style.height = h + 'px';
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, rect.width, h);
      ctx2d.lineCap = 'round'; ctx2d.lineJoin = 'round';
      if (prev) {
        const im = new Image();
        im.onload = () => ctx2d.drawImage(im, 0, 0, rect.width, h);
        im.src = prev;
      } else {
        saveState();
      }
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    let snapshotData = null;
    canvas.addEventListener('pointerdown', (e) => {
      isDrawing = true;
      const p = getPos(e);
      startX = p.x; startY = p.y;
      snapshotData = ctx2d.getImageData(0, 0, canvas.width, canvas.height);
      if (currentTool === 'pen' || currentTool === 'erase') { ctx2d.beginPath(); ctx2d.moveTo(p.x, p.y); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!isDrawing) return;
      const p = getPos(e);
      const color = document.getElementById('wb-color').value;
      const size = parseInt(document.getElementById('wb-size').value, 10);
      ctx2d.lineWidth = size;
      ctx2d.strokeStyle = currentTool === 'erase' ? '#ffffff' : color;
      ctx2d.fillStyle = color;
      if (currentTool === 'pen' || currentTool === 'erase') {
        ctx2d.lineTo(p.x, p.y); ctx2d.stroke();
      } else {
        ctx2d.putImageData(snapshotData, 0, 0);
        ctx2d.beginPath();
        if (currentTool === 'rect') ctx2d.strokeRect(startX, startY, p.x - startX, p.y - startY);
        else if (currentTool === 'circle') { ctx2d.arc(startX, startY, Math.hypot(p.x - startX, p.y - startY), 0, 2 * Math.PI); ctx2d.stroke(); }
        else if (currentTool === 'line' || currentTool === 'arrow') {
          ctx2d.moveTo(startX, startY); ctx2d.lineTo(p.x, p.y); ctx2d.stroke();
          if (currentTool === 'arrow') {
            const angle = Math.atan2(p.y - startY, p.x - startX), headLen = size * 3;
            ctx2d.beginPath(); ctx2d.moveTo(p.x, p.y);
            ctx2d.lineTo(p.x - headLen * Math.cos(angle - Math.PI / 6), p.y - headLen * Math.sin(angle - Math.PI / 6));
            ctx2d.lineTo(p.x - headLen * Math.cos(angle + Math.PI / 6), p.y - headLen * Math.sin(angle + Math.PI / 6));
            ctx2d.closePath(); ctx2d.fill();
          }
        }
      }
    });
    window.addEventListener('pointerup', () => { if (isDrawing) { isDrawing = false; saveState(); } });

    const toolBtns = document.querySelectorAll('.wb-tool-btn');
    function selectTool(tool, btn) {
      currentTool = tool;
      toolBtns.forEach(b => { b.className = 'wb-tool-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]'; });
      btn.className = 'wb-tool-btn rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold';
    }
    document.getElementById('wb-tool-pen').onclick = (e) => selectTool('pen', e.currentTarget);
    document.getElementById('wb-tool-rect').onclick = (e) => selectTool('rect', e.currentTarget);
    document.getElementById('wb-tool-circle').onclick = (e) => selectTool('circle', e.currentTarget);
    document.getElementById('wb-tool-line').onclick = (e) => selectTool('line', e.currentTarget);
    document.getElementById('wb-tool-arrow').onclick = (e) => selectTool('arrow', e.currentTarget);
    document.getElementById('wb-tool-erase').onclick = (e) => selectTool('erase', e.currentTarget);

    document.getElementById('wb-undo-btn').onclick = () => {
      if (history.length > 1) {
        history.pop();
        const img = new Image();
        img.onload = () => {
          const r = canvas.getBoundingClientRect();
          ctx2d.clearRect(0, 0, r.width, r.height);
          ctx2d.drawImage(img, 0, 0, r.width, r.height);
        };
        img.src = history[history.length - 1];
      }
    };
    document.getElementById('wb-clear-btn').onclick = () => {
      const r = canvas.getBoundingClientRect();
      ctx2d.fillStyle = '#ffffff'; ctx2d.fillRect(0, 0, r.width, r.height); saveState();
    };
    document.getElementById('wb-dl-btn').onclick = () => canvas.toBlob(b => b && downloadBlob(b, 'whiteboard.png'), 'image/png');

    resize();
    window.addEventListener('resize', resize);
  }

  registerSuite('setupDrawSuite', setupDrawSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
