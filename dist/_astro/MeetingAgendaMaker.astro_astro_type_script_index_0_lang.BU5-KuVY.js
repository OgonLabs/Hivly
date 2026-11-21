import { jsPDF } from "./jspdf.es.min.Ba0QyAHy.js";
const $ = id => document.getElementById(id);
const titleInp = $("ma-title"), dateInp = $("ma-date"), startInp = $("ma-start"), locInp = $("ma-location"), orgInp = $("ma-organizer"), objInp = $("ma-objective");
const attList = $("ma-attendees-list"), addAttBtn = $("ma-add-attendee"), loadCommonBtn = $("ma-load-common");
const itemsList = $("ma-items-list"), addItemBtn = $("ma-add-item"), notesInp = $("ma-notes");
const prevEl = $("ma-preview"), totalEl = $("ma-total"), endEl = $("ma-end"), dlBtn = $("ma-download"), copyBtn = $("ma-copy"), resetBtn = $("ma-reset"), statusEl = $("ma-status");
let attendees = ["Priya Nair", "Marcus Vance"];
let items = [{ topic: "Context & Goals", owner: "Priya", mins: 10 }, { topic: "Roadmap Tradeoffs", owner: "Marcus", mins: 20 }, { topic: "Action Items", owner: "Team", mins: 10 }];
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"); }
function addMins(hhmm, mins) { const m = String(hhmm || "09:00").match(/^(\d{1,2}):(\d{2})$/); const base = m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : 540; const tot = (base + mins) % 1440; return String(Math.floor(tot / 60)).padStart(2, "0") + ":" + String(tot % 60).padStart(2, "0"); }
function buildText() {
  const title = titleInp?.value || "Weekly Product Sync", start = startInp?.value || "09:30"; let elapsed = 0;
  const lines = ["MEETING AGENDA: " + title, "Date: " + (dateInp?.value || "2026-11-20") + " | Start: " + start + (locInp?.value ? " | Location: " + locInp.value : ""), orgInp?.value ? "Organizer: " + orgInp.value : "", attendees.filter(Boolean).length ? "Attendees: " + attendees.filter(Boolean).join(", ") : "", objInp?.value ? "\nObjective:\n" + objInp.value : "", "\nTimed Agenda:"].filter(Boolean);
  items.forEach((it, idx) => { const s0 = addMins(start, elapsed); elapsed += Number(it.mins) || 0; const s1 = addMins(start, elapsed); lines.push((idx + 1) + ". [" + s0 + "–" + s1 + "] " + (it.topic || "Item") + " (" + (it.mins || 0) + "m)" + (it.owner ? " — " + it.owner : "")); });
  if (notesInp?.value) lines.push("\nPre-read / Notes:\n" + notesInp.value);
  if (totalEl) totalEl.textContent = elapsed + " min";
  if (endEl) endEl.textContent = addMins(start, elapsed);
  return lines.join("\n");
}
function updatePreview() { const txt = buildText(); if (prevEl) prevEl.textContent = txt; return txt; }
function renderLists() {
  if (attList) {
    attList.innerHTML = attendees.map((a, i) => "<div class=\"flex gap-2 mb-1.5\"><input data-ai=\"" + i + "\" value=\"" + esc(a) + "\" placeholder=\"Attendee name\" class=\"ma-att flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 text-sm\" /><button type=\"button\" data-dela=\"" + i + "\" class=\"rounded-lg border border-[var(--rule)] px-2 text-xs\">✕</button></div>").join("");
    attList.querySelectorAll(".ma-att").forEach(el => el.addEventListener("input", () => { attendees[el.dataset.ai] = el.value; updatePreview(); }));
    attList.querySelectorAll("[data-dela]").forEach(b => b.addEventListener("click", () => { attendees.splice(Number(b.dataset.dela), 1); renderLists(); }));
  }
  if (itemsList) {
    itemsList.innerHTML = items.map((it, i) => "<div class=\"grid grid-cols-12 gap-2 mb-2\"><input data-ii=\"" + i + "\" value=\"" + esc(it.topic) + "\" placeholder=\"Agenda topic\" class=\"ma-it-topic col-span-6 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm\" /><input data-ii=\"" + i + "\" value=\"" + esc(it.owner) + "\" placeholder=\"Owner\" class=\"ma-it-own col-span-3 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2 py-1.5 text-sm\" /><input data-ii=\"" + i + "\" type=\"number\" min=\"1\" value=\"" + it.mins + "\" class=\"ma-it-min col-span-2 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2 py-1.5 text-sm font-mono\" /><button type=\"button\" data-deli=\"" + i + "\" class=\"col-span-1 rounded-lg border border-[var(--rule)] text-xs\">✕</button></div>").join("");
    itemsList.querySelectorAll(".ma-it-topic").forEach(el => el.addEventListener("input", () => { items[el.dataset.ii].topic = el.value; updatePreview(); }));
    itemsList.querySelectorAll(".ma-it-own").forEach(el => el.addEventListener("input", () => { items[el.dataset.ii].owner = el.value; updatePreview(); }));
    itemsList.querySelectorAll(".ma-it-min").forEach(el => el.addEventListener("input", () => { items[el.dataset.ii].mins = parseInt(el.value, 10) || 5; updatePreview(); }));
    itemsList.querySelectorAll("[data-deli]").forEach(b => b.addEventListener("click", () => { items.splice(Number(b.dataset.deli), 1); renderLists(); }));
  }
  updatePreview();
}
[titleInp, dateInp, startInp, locInp, orgInp, objInp, notesInp].forEach(el => el?.addEventListener("input", updatePreview));
addAttBtn?.addEventListener("click", () => { attendees.push(""); renderLists(); });
loadCommonBtn?.addEventListener("click", () => { items = [{ topic: "Wins & Blockers", owner: "All", mins: 10 }, { topic: "Key Decisions", owner: "Lead", mins: 15 }, { topic: "Next Steps", owner: "All", mins: 5 }]; renderLists(); });
addItemBtn?.addEventListener("click", () => { items.push({ topic: "Discussion topic", owner: "", mins: 10 }); renderLists(); });
dlBtn?.addEventListener("click", () => { const doc = new jsPDF({ unit: "pt", format: "letter" }); let y = 54; for (const ln of updatePreview().split("\n")) { for (const w of doc.splitTextToSize(ln, 504)) { if (y > 738) { doc.addPage(); y = 54; } doc.text(w, 54, y); y += 15; } } doc.save("meeting-agenda.pdf"); });
copyBtn?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(updatePreview()); } catch (e) {} if (statusEl) { statusEl.textContent = "Agenda copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
resetBtn?.addEventListener("click", () => { attendees = []; items = [{ topic: "Kickoff", owner: "", mins: 15 }]; renderLists(); });
renderLists();
export default {};