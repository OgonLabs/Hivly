let asrPipeline = null;
let loadingPromise = null;

export async function getEngine(opts = {}) {
  if (asrPipeline) {
    if (opts && typeof opts.progress_callback === "function") {
      opts.progress_callback({ progress: 100 });
    }
    return true;
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const tf = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/transformers.min.js");
    tf.env.allowLocalModels = false;
    tf.env.useBrowserCache = true;
    if (tf.env.backends && tf.env.backends.onnx && tf.env.backends.onnx.wasm) {
      tf.env.backends.onnx.wasm.numThreads = 1;
      tf.env.backends.onnx.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/";
    }
    const device = typeof navigator !== "undefined" && navigator.gpu ? "webgpu" : "wasm";
    const pipeOpts = {
      dtype: "q8",
      device,
      progress_callback: (info) => {
        if (opts && typeof opts.progress_callback === "function" && info) {
          if (typeof info.progress === "number") {
            opts.progress_callback({ progress: Math.round(info.progress) });
          } else if (info.status === "ready") {
            opts.progress_callback({ progress: 100 });
          }
        }
      }
    };
    try {
      asrPipeline = await tf.pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", pipeOpts);
    } catch (webgpuErr) {
      if (device !== "wasm") {
        asrPipeline = await tf.pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", {
          ...pipeOpts,
          device: "wasm"
        });
      } else {
        throw webgpuErr;
      }
    }
    if (opts && typeof opts.progress_callback === "function") {
      opts.progress_callback({ progress: 100 });
    }
    return true;
  })().catch((err) => {
    loadingPromise = null;
    throw err;
  });

  return loadingPromise;
}

export async function transcribe(samples) {
  if (!samples || !samples.length) return "";
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) sumSq += samples[i] * samples[i];
  const rms = Math.sqrt(sumSq / samples.length);
  if (rms <= 0.005) return "";

  if (!asrPipeline) await getEngine();
  const res = await asrPipeline(samples, { sampling_rate: 16000 });
  const raw = (res && typeof res.text === "string" ? res.text : "").trim();
  if (!raw) return "";
  if (/^\[(?:BLANK_AUDIO|Silence|Music|Noise)\]$/i.test(raw) || /^\((?:music|silence|applause)\)$/i.test(raw)) {
    return "";
  }
  return raw;
}
