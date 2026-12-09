/**
 * Shared local AI / ML inference helpers for Hivly (zero server uploads).
 * Exposes window.HivlyAI with:
 *   - recognizeCanvasOcr(canvas, opts)
 *   - buildSearchablePdf(pages, PDFLib)
 *   - detectFacesWithMediaPipe(imageOrCanvas)
 *   - runU2NetMask(imageOrCanvas, onProgress)
 */
(function () {
  if (window.HivlyAI) return;

  const _loadedScripts = new Map();
  function loadScriptOnce(src) {
    if (_loadedScripts.has(src)) return _loadedScripts.get(src);
    const p = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing && existing.dataset.loaded === '1') { resolve(); return; }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => { s.dataset.loaded = '1'; resolve(); };
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
    _loadedScripts.set(src, p);
    return p;
  }

  function hasWasmSimd() {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
    } catch {
      return false;
    }
  }

  let _tessWorkers = new Map();
  async function getOcrWorker(lang, onProgress) {
    const cleanLang = (lang || 'eng').trim() || 'eng';
    if (!window.Tesseract) {
      await loadScriptOnce('/js/vendor/tesseract/tesseract.min.js');
    }
    if (!window.Tesseract || typeof window.Tesseract.createWorker !== 'function') {
      throw new Error('Tesseract.js runtime unavailable');
    }
    if (_tessWorkers.has(cleanLang)) {
      const w = await _tessWorkers.get(cleanLang);
      return w;
    }
    const coreFile = hasWasmSimd()
      ? '/js/vendor/tesseract/tesseract-core-simd.wasm.js'
      : '/js/vendor/tesseract/tesseract-core.wasm.js';
    const langPath = cleanLang === 'eng'
      ? '/js/vendor/tesseract'
      : 'https://tessdata.projectnaptha.com/4.0.0_fast';

    const workerPromise = window.Tesseract.createWorker(cleanLang, 1, {
      workerPath: '/js/vendor/tesseract/worker.min.js',
      corePath: coreFile,
      langPath,
      workerBlobURL: false,
      logger: (m) => {
        if (typeof onProgress === 'function' && m) {
          onProgress(m);
        }
      }
    }).catch((err) => {
      _tessWorkers.delete(cleanLang);
      throw err;
    });
    _tessWorkers.set(cleanLang, workerPromise);
    return workerPromise;
  }

  function preprocessForOcr(srcCanvas) {
    const w = srcCanvas.width || 800;
    const h = srcCanvas.height || 600;
    // Upscale smaller images so text x-height is large enough for Tesseract LSTM
    const maxDim = Math.max(w, h);
    const scale = maxDim < 1800 ? Math.min(3, Math.max(1, 1800 / maxDim)) : 1;
    const pw = Math.max(1, Math.round(w * scale));
    const ph = Math.max(1, Math.round(h * scale));

    const proc = document.createElement('canvas');
    proc.width = pw;
    proc.height = ph;
    const pctx = proc.getContext('2d', { willReadFrequently: true });
    // Always composite onto solid white so transparent PNGs never turn black
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(0, 0, pw, ph);
    pctx.imageSmoothingEnabled = true;
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(srcCanvas, 0, 0, pw, ph);

    const imgData = pctx.getImageData(0, 0, pw, ph);
    const d = imgData.data;
    let sumLum = 0;
    let minLum = 255;
    let maxLum = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sumLum += lum;
      if (lum < minLum) minLum = lum;
      if (lum > maxLum) maxLum = lum;
    }
    const meanLum = sumLum / Math.max(1, n);
    const invert = meanLum < 110; // Dark-mode screenshot -> light background, dark text
    const range = Math.max(16, maxLum - minLum);

    for (let i = 0; i < d.length; i += 4) {
      let lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Contrast stretch to [0, 255]
      lum = ((lum - minLum) * 255) / range;
      if (invert) lum = 255 - lum;
      // Gentle S-curve contrast boost while preserving anti-aliasing
      const norm = Math.max(0, Math.min(1, lum / 255));
      const boosted = Math.round((norm < 0.5 ? 2 * norm * norm : 1 - Math.pow(-2 * norm + 2, 2) / 2) * 255);
      d[i] = d[i + 1] = d[i + 2] = boosted;
      d[i + 3] = 255;
    }
    pctx.putImageData(imgData, 0, 0);
    return { canvas: proc, scale };
  }

  async function recognizeCanvasOcr(canvasOrImg, opts = {}) {
    const lang = opts.lang || 'eng';
    const onProgress = opts.onProgress;
    // Render image source onto clean canvas if needed
    let srcCanvas = canvasOrImg;
    if (!(canvasOrImg instanceof HTMLCanvasElement)) {
      srcCanvas = document.createElement('canvas');
      srcCanvas.width = canvasOrImg.naturalWidth || canvasOrImg.width || 800;
      srcCanvas.height = canvasOrImg.naturalHeight || canvasOrImg.height || 600;
      const sctx = srcCanvas.getContext('2d');
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);
      sctx.drawImage(canvasOrImg, 0, 0, srcCanvas.width, srcCanvas.height);
    }

    const { canvas: procCanvas, scale } = preprocessForOcr(srcCanvas);
    const scaleBox = (b) => b ? {
      x0: Math.round(b.x0 / scale),
      y0: Math.round(b.y0 / scale),
      x1: Math.round(b.x1 / scale),
      y1: Math.round(b.y1 / scale)
    } : null;

    const worker = await getOcrWorker(lang, onProgress);
    const res = await worker.recognize(procCanvas);
    const data = (res && res.data) || {};
    const lines = Array.isArray(data.lines) ? data.lines.map(l => ({
      text: (l.text || '').trim(),
      confidence: typeof l.confidence === 'number' ? l.confidence : 0,
      bbox: scaleBox(l.bbox)
    })).filter(l => l.text) : [];
    const words = Array.isArray(data.words) ? data.words.map(w => ({
      text: (w.text || '').trim(),
      confidence: typeof w.confidence === 'number' ? w.confidence : 0,
      bbox: scaleBox(w.bbox)
    })).filter(w => w.text) : [];

    return {
      text: (data.text || '').trim(),
      confidence: typeof data.confidence === 'number' ? Math.round(data.confidence) : 0,
      lines,
      words,
      width: srcCanvas.width,
      height: srcCanvas.height
    };
  }

  /**
   * Creates a Searchable PDF with each raster page + invisible text layer (render mode 3)
   * pages: Array<{ canvas: HTMLCanvasElement, ocr: { words: Array<{text, bbox}>, width, height } }>
   */
  async function buildSearchablePdf(pages, PDFLib) {
    if (!PDFLib || !PDFLib.PDFDocument) throw new Error('pdf-lib unavailable');
    const doc = await PDFLib.PDFDocument.create();
    const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);

    for (const item of pages) {
      const cv = item.canvas;
      const ocr = item.ocr || {};
      const pw = cv.width || 612;
      const ph = cv.height || 792;
      const page = doc.addPage([pw, ph]);

      const pngBytes = await new Promise((res) => cv.toBlob((b) => b.arrayBuffer().then(ab => res(new Uint8Array(ab))), 'image/png'));
      const embedded = await doc.embedPng(pngBytes);
      page.drawImage(embedded, { x: 0, y: 0, width: pw, height: ph });

      const words = Array.isArray(ocr.words) ? ocr.words : [];
      if (words.length && typeof PDFLib.setTextRenderingMode === 'function' && PDFLib.TextRenderingMode) {
        page.pushOperators(PDFLib.setTextRenderingMode(PDFLib.TextRenderingMode.Invisible));
      }
      const scaleX = pw / (ocr.width || pw);
      const scaleY = ph / (ocr.height || ph);
      for (const w of words) {
        if (!w.text || !w.bbox) continue;
        // Strip unsupported non-WinAnsi chars cleanly so StandardFonts.Helvetica never throws
        const safeText = w.text.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ').trim();
        if (!safeText) continue;
        const boxW = Math.max(4, (w.bbox.x1 - w.bbox.x0) * scaleX);
        const boxH = Math.max(6, (w.bbox.y1 - w.bbox.y0) * scaleY);
        const fontSize = Math.max(4, Math.min(72, boxH * 0.85));
        const pdfX = w.bbox.x0 * scaleX;
        const pdfY = Math.max(2, ph - (w.bbox.y1 * scaleY));
        try {
          page.drawText(safeText, {
            x: pdfX,
            y: pdfY,
            size: fontSize,
            font,
            maxWidth: boxW + 20,
            opacity: typeof PDFLib.setTextRenderingMode === 'function' ? 1 : 0.01
          });
        } catch {
          // Ignore single word encoding error without aborting page
        }
      }
      if (words.length && typeof PDFLib.setTextRenderingMode === 'function' && PDFLib.TextRenderingMode) {
        page.pushOperators(PDFLib.setTextRenderingMode(PDFLib.TextRenderingMode.Fill));
      }
    }
    return await doc.save();
  }

  let _faceDetectorPromise = null;
  async function getFaceDetector() {
    if (_faceDetectorPromise) return _faceDetectorPromise;
    _faceDetectorPromise = (async () => {
      const mod = await import('/js/vendor/mediapipe/vision_bundle.mjs');
      const vision = await mod.FilesetResolver.forVisionTasks('/js/vendor/mediapipe');
      return await mod.FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/js/vendor/mediapipe/blaze_face_short_range.tflite',
          delegate: 'CPU'
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.35,
        minSuppressionThreshold: 0.3
      });
    })().catch((err) => {
      _faceDetectorPromise = null;
      throw err;
    });
    return _faceDetectorPromise;
  }

  async function detectFacesWithMediaPipe(imgOrCanvas) {
    const detector = await getFaceDetector();
    let src = imgOrCanvas;
    if (!(src instanceof HTMLCanvasElement)) {
      const c = document.createElement('canvas');
      c.width = imgOrCanvas.naturalWidth || imgOrCanvas.width;
      c.height = imgOrCanvas.naturalHeight || imgOrCanvas.height;
      c.getContext('2d').drawImage(imgOrCanvas, 0, 0, c.width, c.height);
      src = c;
    }
    const res = detector.detect(src);
    const dets = (res && res.detections) || [];
    return dets.map((d) => {
      const bb = d.boundingBox || {};
      const score = (d.categories && d.categories[0] && d.categories[0].score) || 0;
      return {
        x: bb.originX || 0,
        y: bb.originY || 0,
        w: bb.width || 0,
        h: bb.height || 0,
        score
      };
    }).filter(f => f.w > 4 && f.h > 4);
  }

  let _u2SessionPromise = null;
  async function getU2NetSession() {
    if (_u2SessionPromise) return _u2SessionPromise;
    _u2SessionPromise = (async () => {
      if (!window.ort) {
        await loadScriptOnce('/js/vendor/ort/ort.min.js');
      }
      if (!window.ort) throw new Error('ONNX Runtime Web failed to load');
      window.ort.env.wasm.wasmPaths = '/js/vendor/ort/';
      window.ort.env.wasm.numThreads = 1;
      window.ort.env.wasm.simd = hasWasmSimd();
      return await window.ort.InferenceSession.create('/js/vendor/ort/u2netp.onnx', {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all'
      });
    })().catch((err) => {
      _u2SessionPromise = null;
      throw err;
    });
    return _u2SessionPromise;
  }

  /**
   * Runs U²-Netp salient object segmentation at 320x320 and returns normalized 0..255 alpha mask.
   */
  async function runU2NetMask(imgOrCanvas) {
    const session = await getU2NetSession();
    const SIZE = 320;
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    const cx = c.getContext('2d');
    cx.drawImage(imgOrCanvas, 0, 0, SIZE, SIZE);
    const { data } = cx.getImageData(0, 0, SIZE, SIZE);

    const floatData = new Float32Array(3 * SIZE * SIZE);
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];
    const hw = SIZE * SIZE;
    for (let i = 0; i < hw; i++) {
      const p = i * 4;
      floatData[i] = (data[p] / 255 - mean[0]) / std[0];
      floatData[hw + i] = (data[p + 1] / 255 - mean[1]) / std[1];
      floatData[2 * hw + i] = (data[p + 2] / 255 - mean[2]) / std[2];
    }

    const inputName = session.inputNames[0];
    const outputName = session.outputNames[0];
    const tensor = new window.ort.Tensor('float32', floatData, [1, 3, SIZE, SIZE]);
    const results = await session.run({ [inputName]: tensor });
    const out = results[outputName].data;

    let min = Infinity, max = -Infinity;
    for (let i = 0; i < hw; i++) {
      const v = out[i];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const range = max - min || 1;
    const alpha = new Uint8ClampedArray(hw);
    for (let i = 0; i < hw; i++) {
      alpha[i] = Math.max(0, Math.min(255, Math.round(((out[i] - min) / range) * 255)));
    }
    return { width: SIZE, height: SIZE, alpha };
  }

  window.HivlyAI = {
    loadScriptOnce,
    recognizeCanvasOcr,
    buildSearchablePdf,
    detectFacesWithMediaPipe,
    runU2NetMask
  };
})();
