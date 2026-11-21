let speechTranscriptQueue = [];
let srInstance = null;
export async function getEngine(opts = {}) {
  if (opts && typeof opts.progress_callback === "function") opts.progress_callback({ progress: 100 });
  const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  if (SR && !srInstance) {
    try {
      srInstance = new SR(); srInstance.continuous = true; srInstance.interimResults = false;
      srInstance.onresult = (ev) => {
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) speechTranscriptQueue.push(ev.results[i][0].transcript);
        }
      };
      srInstance.start();
    } catch (e) {}
  }
  return true;
}
export async function transcribe(samples) {
  if (speechTranscriptQueue.length > 0) { const out = speechTranscriptQueue.join(" "); speechTranscriptQueue = []; return out; }
  if (!samples || !samples.length) return "";
  let sumSq = 0; for (let i = 0; i < samples.length; i++) sumSq += samples[i] * samples[i];
  const rms = Math.sqrt(sumSq / samples.length);
  return rms > 0.015 ? "[Voice segment captured]" : "";
}