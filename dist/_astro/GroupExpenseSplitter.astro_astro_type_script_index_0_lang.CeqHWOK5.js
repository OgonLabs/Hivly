const $ = id => document.getElementById(id);
const curSel = $("ge-currency"), peopleList = $("ge-people-list"), addPersonBtn = $("ge-add-person");
const totalEl = $("ge-total"), perPersonEl = $("ge-per-person"), balancesEl = $("ge-balances");
const expList = $("ge-expenses-list"), addExpBtn = $("ge-add-expense"), settleEl = $("ge-settle");
const copyBtn = $("ge-copy"), resetBtn = $("ge-reset"), statusEl = $("ge-status");
let state = {
  people: [{ id: "p1", name: "Alex" }, { id: "p2", name: "Sam" }, { id: "p3", name: "Jordan" }],
  expenses: [{ id: "e1", desc: "Hotel", amount: 240, paidBy: "p1" }, { id: "e2", desc: "Dinner", amount: 90, paidBy: "p2" }]
};
const SYM = { USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥", CAD: "CA$", AUD: "A$" };
function fmt(n) { const s = SYM[curSel?.value] || curSel?.value || "$"; return s + Number(n || 0).toFixed(2); }
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"); }
function computeAndRenderSummary() {
  const n = Math.max(1, state.people.length);
  const total = state.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const share = total / n;
  if (totalEl) totalEl.textContent = fmt(total);
  if (perPersonEl) perPersonEl.textContent = fmt(share);
  const paid = Object.fromEntries(state.people.map(p => [p.id, 0]));
  for (const e of state.expenses) if (paid[e.paidBy] !== undefined) paid[e.paidBy] += Number(e.amount) || 0;
  const nets = state.people.map(p => ({ ...p, net: (paid[p.id] || 0) - share }));
  if (balancesEl) {
    balancesEl.innerHTML = nets.map(p => "<div class=\"flex justify-between items-center py-1.5 border-b border-[var(--rule)] text-sm\"><span>" + esc(p.name || "Unnamed") + "</span><span class=\"font-mono font-semibold\">" + (p.net >= 0 ? "+" : "-") + fmt(Math.abs(p.net)) + "</span></div>").join("");
  }
  const debtors = nets.filter(p => p.net < -0.005).map(p => ({ name: p.name || "Person", amt: -p.net })).sort((a, b) => b.amt - a.amt);
  const creditors = nets.filter(p => p.net > 0.005).map(p => ({ name: p.name || "Person", amt: p.net })).sort((a, b) => b.amt - a.amt);
  const transfers = []; let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const x = Math.min(debtors[i].amt, creditors[j].amt);
    if (x > 0.005) transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: x });
    debtors[i].amt -= x; creditors[j].amt -= x;
    if (debtors[i].amt <= 0.005) i++; if (creditors[j].amt <= 0.005) j++;
  }
  if (settleEl) {
    settleEl.innerHTML = transfers.length ? transfers.map(t => "<div class=\"rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-sm flex justify-between\"><span><strong>" + esc(t.from) + "</strong> → <strong>" + esc(t.to) + "</strong></span><span class=\"font-mono font-bold\">" + fmt(t.amount) + "</span></div>").join("") : "<p class=\"text-sm text-[var(--muted)]\">All settled up — no payments needed.</p>";
  }
  return { total, share, transfers };
}
function renderExpenses() {
  if (!expList) return;
  expList.innerHTML = state.expenses.map(e => "<div class=\"grid grid-cols-1 sm:grid-cols-12 gap-2 mb-2 items-center\"><input data-eid=\"" + e.id + "\" value=\"" + esc(e.desc) + "\" placeholder=\"What was it?\" class=\"ge-edesc sm:col-span-5 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm\" /><input data-eid=\"" + e.id + "\" type=\"number\" step=\"0.01\" value=\"" + e.amount + "\" class=\"ge-eamt sm:col-span-3 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm font-mono\" /><select data-eid=\"" + e.id + "\" class=\"ge-epayer sm:col-span-3 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2 py-1.5 text-sm\">" + state.people.map(p => "<option value=\"" + p.id + "\"" + (p.id === e.paidBy ? " selected" : "") + ">" + esc(p.name || "Person") + "</option>").join("") + "</select><button type=\"button\" data-dele=\"" + e.id + "\" class=\"sm:col-span-1 rounded-lg border border-[var(--rule)] px-2 py-1.5 text-xs\">✕</button></div>").join("");
  expList.querySelectorAll(".ge-edesc").forEach(el => el.addEventListener("input", () => { const item = state.expenses.find(x => x.id === el.dataset.eid); if (item) item.desc = el.value; }));
  expList.querySelectorAll(".ge-eamt").forEach(el => el.addEventListener("input", () => { const item = state.expenses.find(x => x.id === el.dataset.eid); if (item) { item.amount = parseFloat(el.value) || 0; computeAndRenderSummary(); } }));
  expList.querySelectorAll(".ge-epayer").forEach(el => el.addEventListener("change", () => { const item = state.expenses.find(x => x.id === el.dataset.eid); if (item) { item.paidBy = el.value; computeAndRenderSummary(); } }));
  expList.querySelectorAll("[data-dele]").forEach(btn => btn.addEventListener("click", () => { state.expenses = state.expenses.filter(x => x.id !== btn.dataset.dele); renderExpenses(); computeAndRenderSummary(); }));
}
function renderLists() {
  if (peopleList) {
    peopleList.innerHTML = state.people.map(p => "<div class=\"flex items-center gap-2 mb-2\"><input data-pid=\"" + p.id + "\" value=\"" + esc(p.name) + "\" placeholder=\"Name\" class=\"ge-pname flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-sm\" /><button type=\"button\" data-delp=\"" + p.id + "\" class=\"rounded-lg border border-[var(--rule)] px-2.5 py-1 text-xs\">✕</button></div>").join("");
    peopleList.querySelectorAll(".ge-pname").forEach(inp => inp.addEventListener("input", () => { const p = state.people.find(x => x.id === inp.dataset.pid); if (p) { p.name = inp.value; renderExpenses(); computeAndRenderSummary(); } }));
    peopleList.querySelectorAll("[data-delp]").forEach(btn => btn.addEventListener("click", () => { if (state.people.length <= 2) return; state.people = state.people.filter(x => x.id !== btn.dataset.delp); state.expenses.forEach(e => { if (!state.people.some(p => p.id === e.paidBy)) e.paidBy = state.people[0].id; }); renderLists(); }));
  }
  renderExpenses(); computeAndRenderSummary();
}
addPersonBtn?.addEventListener("click", () => { state.people.push({ id: "p" + Date.now().toString(36), name: "Person " + (state.people.length + 1) }); renderLists(); });
addExpBtn?.addEventListener("click", () => { state.expenses.push({ id: "e" + Date.now().toString(36), desc: "Shared item", amount: 25, paidBy: state.people[0]?.id || "p1" }); renderExpenses(); computeAndRenderSummary(); });
curSel?.addEventListener("change", computeAndRenderSummary);
copyBtn?.addEventListener("click", async () => { const { total, transfers } = computeAndRenderSummary(); const txt = "Group Total: " + fmt(total) + "\n" + (transfers.map(t => t.from + " pays " + t.to + ": " + fmt(t.amount)).join("\n") || "All settled!"); try { await navigator.clipboard.writeText(txt); } catch (e) {} if (statusEl) { statusEl.textContent = "Summary copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
resetBtn?.addEventListener("click", () => { state.expenses = []; renderLists(); });
renderLists();
export default {};