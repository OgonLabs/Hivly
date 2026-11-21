const $ = id => document.getElementById(id);
const tmplSel = $("ytd-template"), hookInp = $("ytd-hook"), bodyInp = $("ytd-body");
const chapDiv = $("ytd-chapters"), chapWarn = $("ytd-chapter-warn"), addChapBtn = $("ytd-add-chapter");
const linksDiv = $("ytd-links"), addLinkBtn = $("ytd-add-link");
const tagsInp = $("ytd-hashtags"), tagCountEl = $("ytd-hashtag-count"), tagOverEl = $("ytd-hashtag-over"), tagPrevEl = $("ytd-hashtag-preview");
const subInp = $("ytd-subscribe"), boilerInp = $("ytd-boilerplate"), discInp = $("ytd-disclosure");
const countsEl = $("ytd-counts"), prevEl = $("ytd-preview"), copyBtn = $("ytd-copy"), clearBtn = $("ytd-clear"), statusEl = $("ytd-status");
const TEMPLATES = {
  general: { hook: "Everything you need to ship faster without bloated SaaS tools.", body: "In this video we break down the exact workflow, tradeoffs, and benchmarks step by step." },
  tutorial: { hook: "Learn how to build and deploy this workflow from scratch in under 15 minutes.", body: "Prerequisites, commands, and full source links are listed below." },
  vlog: { hook: "Behind the scenes of launch week — what worked and what broke.", body: "Thanks for watching! Drop your questions in the comments." },
  review: { hook: "Hands-on benchmark after 30 days of daily real-world testing.", body: "Pros, cons, pricing breakdown, and who should skip this." },
  gaming: { hook: "Full no-commentary boss run + optimal build breakdown.", body: "Loadout, settings, and timestamps below." },
  podcast: { hook: "Deep dive conversation on engineering craft, indie tools, and longevity.", body: "Guest links, show notes, and chapter markers below." }
};
let chapters = [{ time: "00:00", title: "Intro" }, { time: "01:45", title: "Core Setup" }, { time: "06:20", title: "Benchmarks & Wrap-up" }];
let links = [{ label: "Documentation", url: "https://hivly.live" }];
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"); }
function update() {
  const hook = (hookInp?.value || "").trim(), body = (bodyInp?.value || "").trim();
  const rawTags = (tagsInp?.value || "").trim().split(/\s+/).filter(Boolean).map(t => t.startsWith("#") ? t : "#" + t);
  if (tagCountEl) tagCountEl.textContent = rawTags.length + " / 15";
  if (tagOverEl) tagOverEl.classList.toggle("hidden", rawTags.length <= 15);
  if (tagPrevEl) tagPrevEl.textContent = rawTags.slice(0, 3).join(" ");
  const validChaps = chapters.filter(c => c.time || c.title);
  const startsZero = !validChaps.length || /^0?0:00$/.test(validChaps[0].time.trim());
  if (chapWarn) chapWarn.classList.toggle("hidden", startsZero && validChaps.length >= 3);
  const sections = [];
  if (hook) sections.push(hook);
  if (body) sections.push(body);
  if (validChaps.length) sections.push("TIMESTAMPS\n" + validChaps.map(c => (c.time || "00:00") + " " + (c.title || "Chapter")).join("\n"));
  const validLinks = links.filter(l => l.label || l.url);
  if (validLinks.length) sections.push("LINKS & RESOURCES\n" + validLinks.map(l => "• " + (l.label ? l.label + ": " : "") + (l.url || "")).join("\n"));
  if (subInp?.value?.trim()) sections.push("Subscribe → " + subInp.value.trim());
  if (boilerInp?.value?.trim()) sections.push(boilerInp.value.trim());
  if (discInp?.checked || (discInp && discInp.type !== "checkbox" && discInp.value?.trim())) sections.push(discInp.type === "checkbox" ? "Disclosure: Some links above may be affiliate links at no extra cost to you." : discInp.value.trim());
  if (rawTags.length) sections.push(rawTags.slice(0, 15).join(" "));
  const out = sections.join("\n\n");
  if (prevEl) prevEl.textContent = out;
  if (countsEl) countsEl.textContent = out.length + " / 5,000 chars";
  return out;
}
function renderLists() {
  if (chapDiv) {
    chapDiv.innerHTML = chapters.map((c, i) => "<div class=\"flex gap-2 mb-1.5\"><input data-ci=\"" + i + "\" value=\"" + esc(c.time) + "\" placeholder=\"00:00\" class=\"ytd-ct w-24 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-sm font-mono\" /><input data-ci=\"" + i + "\" value=\"" + esc(c.title) + "\" placeholder=\"Chapter title\" class=\"ytd-cl flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 text-sm\" /><button type=\"button\" data-delc=\"" + i + "\" class=\"rounded-lg border border-[var(--rule)] px-2 text-xs\">✕</button></div>").join("");
    chapDiv.querySelectorAll(".ytd-ct").forEach(el => el.addEventListener("input", () => { chapters[el.dataset.ci].time = el.value; update(); }));
    chapDiv.querySelectorAll(".ytd-cl").forEach(el => el.addEventListener("input", () => { chapters[el.dataset.ci].title = el.value; update(); }));
    chapDiv.querySelectorAll("[data-delc]").forEach(b => b.addEventListener("click", () => { chapters.splice(Number(b.dataset.delc), 1); renderLists(); }));
  }
  if (linksDiv) {
    linksDiv.innerHTML = links.map((l, i) => "<div class=\"flex gap-2 mb-1.5\"><input data-li=\"" + i + "\" value=\"" + esc(l.label) + "\" placeholder=\"Label\" class=\"ytd-ll w-40 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-sm\" /><input data-li=\"" + i + "\" value=\"" + esc(l.url) + "\" placeholder=\"https://...\" class=\"ytd-lu flex-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 text-sm\" /><button type=\"button\" data-dell=\"" + i + "\" class=\"rounded-lg border border-[var(--rule)] px-2 text-xs\">✕</button></div>").join("");
    linksDiv.querySelectorAll(".ytd-ll").forEach(el => el.addEventListener("input", () => { links[el.dataset.li].label = el.value; update(); }));
    linksDiv.querySelectorAll(".ytd-lu").forEach(el => el.addEventListener("input", () => { links[el.dataset.li].url = el.value; update(); }));
    linksDiv.querySelectorAll("[data-dell]").forEach(b => b.addEventListener("click", () => { links.splice(Number(b.dataset.dell), 1); renderLists(); }));
  }
  update();
}
tmplSel?.addEventListener("change", () => { const t = TEMPLATES[(tmplSel.value || "general").toLowerCase()] || TEMPLATES.general; if (hookInp) hookInp.value = t.hook; if (bodyInp) bodyInp.value = t.body; update(); });
if (hookInp && !hookInp.value) hookInp.value = TEMPLATES.general.hook;
if (bodyInp && !bodyInp.value) bodyInp.value = TEMPLATES.general.body;
[hookInp, bodyInp, tagsInp, subInp, boilerInp, discInp].forEach(el => el?.addEventListener("input", update));
discInp?.addEventListener("change", update);
addChapBtn?.addEventListener("click", () => { chapters.push({ time: "08:00", title: "New section" }); renderLists(); });
addLinkBtn?.addEventListener("click", () => { links.push({ label: "Resource", url: "https://" }); renderLists(); });
copyBtn?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(update()); } catch (e) {} if (statusEl) { statusEl.textContent = "Description copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
clearBtn?.addEventListener("click", () => { if (hookInp) hookInp.value = ""; if (bodyInp) bodyInp.value = ""; if (tagsInp) tagsInp.value = ""; update(); });
renderLists();
export default {};