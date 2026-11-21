const $ = id => document.getElementById(id);
const nameInp = $("lib-name"), bioInp = $("lib-bio"), linksDiv = $("lib-links"), addBtn = $("lib-add-link");
const presetSel = $("lib-preset"), accentInp = $("lib-accent"), bgSel = $("lib-bg");
const photoInp = $("lib-photo"), photoPrev = $("lib-photo-preview"), photoRem = $("lib-photo-remove");
const dlBtn = $("lib-download"), copyBtn = $("lib-copy"), resetBtn = $("lib-reset"), statusEl = $("lib-status"), frame = $("lib-frame");
let state = { photo: "", links: [{ label: "Portfolio & Case Studies", url: "https://example.com/work" }, { label: "Book an Intro Call", url: "https://example.com/call" }] };
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"); }
function buildHtml() {
  const nm = esc(nameInp?.value || "Alex Rivera"), bio = esc(bioInp?.value || "Product designer & indie maker.");
  const accent = accentInp?.value || "#fbbb1f", isDark = (bgSel?.value || "dark") !== "light";
  const bg = isDark ? "#120f08" : "#faf8f5", fg = isDark ? "#f7f3eb" : "#1c1917";
  const avatar = state.photo ? "<img src=\"" + state.photo + "\" alt=\"" + nm + "\" style=\"width:84px;height:84px;border-radius:50%;object-fit:cover;border:3px solid " + accent + ";margin:0 auto 14px;\" />" : "";
  const btns = state.links.filter(l => l.label || l.url).map(l => "<a href=\"" + esc(l.url || "#") + "\" target=\"_blank\" rel=\"noopener\" style=\"display:block;padding:14px 18px;margin:10px 0;border-radius:14px;background:" + accent + ";color:#120f08;font-weight:700;text-decoration:none;text-align:center;\">" + esc(l.label || l.url) + "</a>").join("");
  return "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + nm + "</title></head><body style=\"margin:0;min-height:100vh;display:flex;justify-content:center;background:" + bg + ";color:" + fg + ";font-family:system-ui,sans-serif;padding:40px 20px;\"><main style=\"width:100%;max-width:420px;text-align:center;\">" + avatar + "<h1 style=\"margin:0 0 8px;font-size:1.6rem;\">" + nm + "</h1><p style=\"margin:0 0 24px;opacity:0.8;line-height:1.5;\">" + bio + "</p>" + btns + "</main></body></html>";
}
function syncPreview() { if (frame) frame.srcdoc = buildHtml(); }
function renderLinks() {
  if (!linksDiv) return;
  linksDiv.innerHTML = state.links.map((l, idx) => "<div class=\"flex gap-2 mb-2\"><input data-idx=\"" + idx + "\" value=\"" + esc(l.label) + "\" placeholder=\"Button label\" class=\"lib-lbl flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm\" /><input data-idx=\"" + idx + "\" value=\"" + esc(l.url) + "\" placeholder=\"https://...\" class=\"lib-url flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm\" /><button type=\"button\" data-del=\"" + idx + "\" class=\"rounded-lg border border-[var(--rule)] px-2.5 py-1 text-xs\">✕</button></div>").join("");
  linksDiv.querySelectorAll(".lib-lbl").forEach(el => el.addEventListener("input", () => { state.links[el.dataset.idx].label = el.value; syncPreview(); }));
  linksDiv.querySelectorAll(".lib-url").forEach(el => el.addEventListener("input", () => { state.links[el.dataset.idx].url = el.value; syncPreview(); }));
  linksDiv.querySelectorAll("[data-del]").forEach(btn => btn.addEventListener("click", () => { state.links.splice(Number(btn.dataset.del), 1); renderLinks(); syncPreview(); }));
}
if (nameInp && !nameInp.value) nameInp.value = "Alex Rivera";
if (bioInp && !bioInp.value) bioInp.value = "Product designer & indie maker.";
[nameInp, bioInp, presetSel, accentInp, bgSel].forEach(el => el?.addEventListener("input", syncPreview));
addBtn?.addEventListener("click", () => { state.links.push({ label: "New Link", url: "https://example.com" }); renderLinks(); syncPreview(); });
photoInp?.addEventListener("change", () => { const f = photoInp.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = e => { state.photo = e.target.result; if (photoPrev) { photoPrev.src = state.photo; photoPrev.classList.remove("hidden"); } syncPreview(); }; r.readAsDataURL(f); });
photoRem?.addEventListener("click", () => { state.photo = ""; if (photoPrev) photoPrev.classList.add("hidden"); syncPreview(); });
dlBtn?.addEventListener("click", () => { const b = new Blob([buildHtml()], { type: "text/html" }); const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "links.html"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); });
copyBtn?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(buildHtml()); } catch (e) {} if (statusEl) { statusEl.textContent = "HTML copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
resetBtn?.addEventListener("click", () => { state.links = [{ label: "Website", url: "https://example.com" }]; renderLinks(); syncPreview(); });
renderLinks(); syncPreview();
export default {};