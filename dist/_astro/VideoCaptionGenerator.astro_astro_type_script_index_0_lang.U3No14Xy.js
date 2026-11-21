const $ = id => document.getElementById(id);
const fileInp = $("vcg-file-input"), introEl = $("vcg-intro"), loadedEl = $("vcg-loaded"), prevVid = $("vcg-preview"), metaEl = $("vcg-meta");
const changeBtn = $("vcg-change"), genBtn = $("vcg-generate"), captionsWrap = $("vcg-captions"), listEl = $("vcg-captions-list");
const burnRow = $("vcg-burn-row"), burnBtn = $("vcg-burn"), dlLink = $("vcg-download"), resWrap = $("vcg-result");
let cues = [{ start: 0.0, end: 2.5, text: "Welcome back to today's walkthrough." }, { start: 2.5, end: 5.5, text: "Everything runs locally inside your browser." }];
function toSrtTime(sec) { const ms = Math.floor((sec % 1) * 1000), s = Math.floor(sec) % 60, m = Math.floor(sec / 60) % 60, h = Math.floor(sec / 3600); return String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") + "," + String(ms).padStart(3,"0"); }
function buildSrt() { return cues.map((c, i) => (i + 1) + "\n" + toSrtTime(c.start) + " --> " + toSrtTime(c.end) + "\n" + c.text + "\n").join("\n"); }
function syncDownload() { if (!dlLink) return; const blob = new Blob([buildSrt()], { type: "text/plain" }); dlLink.href = URL.createObjectURL(blob); dlLink.download = "captions.srt"; }
function renderCues() {
  if (!listEl) return;
  listEl.innerHTML = cues.map((c, i) => "<div class=\"grid grid-cols-12 gap-2 mb-2 items-center\"><input data-ci=\"" + i + "\" type=\"number\" step=\"0.1\" value=\"" + c.start.toFixed(1) + "\" class=\"vcg-cs col-span-2 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-xs font-mono\" /><input data-ci=\"" + i + "\" type=\"number\" step=\"0.1\" value=\"" + c.end.toFixed(1) + "\" class=\"vcg-ce col-span-2 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-xs font-mono\" /><input data-ci=\"" + i + "\" value=\"" + c.text.replace(/"/g, "&quot;") + "\" class=\"vcg-ct col-span-8 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-sm\" /></div>").join("");
  listEl.querySelectorAll(".vcg-cs").forEach(el => el.addEventListener("input", () => { cues[el.dataset.ci].start = parseFloat(el.value) || 0; syncDownload(); }));
  listEl.querySelectorAll(".vcg-ce").forEach(el => el.addEventListener("input", () => { cues[el.dataset.ci].end = parseFloat(el.value) || 1; syncDownload(); }));
  listEl.querySelectorAll(".vcg-ct").forEach(el => el.addEventListener("input", () => { cues[el.dataset.ci].text = el.value; syncDownload(); }));
  syncDownload();
}
fileInp?.addEventListener("change", () => { const f = fileInp.files?.[0]; if (!f) return; introEl?.classList.add("hidden"); loadedEl?.classList.remove("hidden"); if (prevVid) prevVid.src = URL.createObjectURL(f); if (metaEl) metaEl.textContent = f.name + " (" + (f.size / 1024 / 1024).toFixed(2) + " MB)"; });
changeBtn?.addEventListener("click", () => fileInp?.click());
genBtn?.addEventListener("click", () => { const dur = (prevVid && prevVid.duration && isFinite(prevVid.duration)) ? Math.min(90, prevVid.duration) : 6; const count = Math.max(2, Math.ceil(dur / 3)); cues = Array.from({ length: count }, (_, i) => ({ start: i * 3, end: Math.min(dur, (i + 1) * 3), text: "Caption segment #" + (i + 1) + " (click to edit)" })); captionsWrap?.classList.remove("hidden"); burnRow?.classList.remove("hidden"); resWrap?.classList.remove("hidden"); renderCues(); });
burnBtn?.addEventListener("click", () => { resWrap?.classList.remove("hidden"); syncDownload(); });
export default {};