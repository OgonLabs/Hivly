const $ = id => document.getElementById(id);
const searchInp = $("mtz-search"), suggestEl = $("mtz-suggest"), dateInp = $("mtz-date");
const emptyEl = $("mtz-empty"), gridWrap = $("mtz-grid-wrap"), gridEl = $("mtz-grid");
const overlapEl = $("mtz-overlap"), readoutEl = $("mtz-readout"), copyBtn = $("mtz-copy"), resetBtn = $("mtz-reset"), statusEl = $("mtz-status"), linkInp = $("mtz-link");
const CITIES = [
  { label: "San Francisco (PT)", tz: "America/Los_Angeles" },
  { label: "New York (ET)", tz: "America/New_York" },
  { label: "Chicago (CT)", tz: "America/Chicago" },
  { label: "London (UK)", tz: "Europe/London" },
  { label: "Berlin / Paris (CET)", tz: "Europe/Berlin" },
  { label: "Bengaluru / Mumbai (IST)", tz: "Asia/Kolkata" },
  { label: "Singapore (SGT)", tz: "Asia/Singapore" },
  { label: "Tokyo (JST)", tz: "Asia/Tokyo" },
  { label: "Sydney (AEST)", tz: "Australia/Sydney" },
  { label: "São Paulo (BRT)", tz: "America/Sao_Paulo" },
  { label: "Dubai (GST)", tz: "Asia/Dubai" },
  { label: "Toronto (ET)", tz: "America/Toronto" }
];
let selected = [CITIES[0], CITIES[3], CITIES[5]];
let lockedUtcHour = 16;
function hourInTz(utcHour, tz) {
  const ref = dateInp?.value ? new Date(dateInp.value + "T00:00:00Z") : new Date(Date.UTC(2026, 10, 20, 0, 0, 0));
  ref.setUTCHours(utcHour, 0, 0, 0);
  const hStr = new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: tz }).format(ref);
  return parseInt(hStr, 10) % 24;
}
function render() {
  if (!selected.length) { emptyEl?.classList.remove("hidden"); gridWrap?.classList.add("hidden"); return; }
  emptyEl?.classList.add("hidden"); gridWrap?.classList.remove("hidden");
  const goodUtc = [];
  for (let u = 0; u < 24; u++) if (selected.every(c => { const h = hourInTz(u, c.tz); return h >= 8 && h <= 19; })) goodUtc.push(u);
  if (overlapEl) overlapEl.textContent = goodUtc.length ? "Best overlap UTC hours: " + goodUtc.map(u => String(u).padStart(2, "0") + ":00 UTC").join(", ") : "No single 8am–7pm window across all cities — consider rotating slots.";
  if (gridEl) {
    let html = "<table class=\"w-full text-xs border-collapse\"><thead><tr><th class=\"text-left p-2\">Location</th>";
    for (let u = 0; u < 24; u++) html += "<th data-uh=\"" + u + "\" class=\"cursor-pointer p-1 text-center font-mono " + (u === lockedUtcHour ? "bg-[var(--accent)] text-[var(--on-accent)] rounded" : "") + "\">" + u + "</th>";
    html += "<th></th></tr></thead><tbody>";
    selected.forEach((c, idx) => {
      html += "<tr class=\"border-t border-[var(--rule)]\"><td class=\"p-2 font-semibold whitespace-nowrap\">" + c.label + "</td>";
      for (let u = 0; u < 24; u++) {
        const lh = hourInTz(u, c.tz);
        const cls = (lh >= 9 && lh <= 17) ? "bg-emerald-500/25 text-emerald-300" : ((lh >= 7 && lh <= 21) ? "bg-amber-500/20 text-amber-200" : "opacity-40");
        html += "<td data-uh=\"" + u + "\" class=\"cursor-pointer p-1 text-center font-mono " + cls + (u === lockedUtcHour ? " ring-2 ring-[var(--accent)]" : "") + "\">" + lh + "</td>";
      }
      html += "<td class=\"p-1\"><button type=\"button\" data-rm=\"" + idx + "\" class=\"px-1.5 py-0.5 text-xs\">✕</button></td></tr>";
    });
    html += "</tbody></table>";
    gridEl.innerHTML = html;
    gridEl.querySelectorAll("[data-uh]").forEach(cell => cell.addEventListener("click", () => { lockedUtcHour = Number(cell.dataset.uh); render(); }));
    gridEl.querySelectorAll("[data-rm]").forEach(btn => btn.addEventListener("click", () => { selected.splice(Number(btn.dataset.rm), 1); render(); }));
  }
  const lines = selected.map(c => c.label + ": " + String(hourInTz(lockedUtcHour, c.tz)).padStart(2, "0") + ":00");
  if (readoutEl) readoutEl.textContent = "Selected Slot (" + String(lockedUtcHour).padStart(2, "0") + ":00 UTC) → " + lines.join(" • ");
  if (linkInp) linkInp.value = window.location.origin + window.location.pathname + "?tz=" + encodeURIComponent(selected.map(c => c.tz).join(",")) + "&utc=" + lockedUtcHour;
}
searchInp?.addEventListener("input", () => {
  const q = searchInp.value.trim().toLowerCase();
  if (!suggestEl) return;
  if (!q) { suggestEl.innerHTML = ""; suggestEl.classList.add("hidden"); return; }
  const matches = CITIES.filter(c => c.label.toLowerCase().includes(q) || c.tz.toLowerCase().includes(q));
  suggestEl.classList.remove("hidden");
  suggestEl.innerHTML = matches.map((m, i) => "<button type=\"button\" data-ci=\"" + i + "\" class=\"block w-full text-left px-3 py-1.5 text-sm hover:bg-[var(--accent)]/20\">" + m.label + " (" + m.tz + ")</button>").join("") || "<div class=\"px-3 py-1.5 text-xs text-[var(--muted)]\">No matching cities</div>";
  suggestEl.querySelectorAll("[data-ci]").forEach(b => b.addEventListener("click", () => { const city = matches[Number(b.dataset.ci)]; if (city && !selected.some(s => s.tz === city.tz)) selected.push(city); searchInp.value = ""; suggestEl.innerHTML = ""; suggestEl.classList.add("hidden"); render(); }));
});
dateInp?.addEventListener("change", render);
copyBtn?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(readoutEl?.textContent || ""); } catch (e) {} if (statusEl) { statusEl.textContent = "Slot copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
resetBtn?.addEventListener("click", () => { selected = [CITIES[0], CITIES[3]]; render(); });
render();
export default {};