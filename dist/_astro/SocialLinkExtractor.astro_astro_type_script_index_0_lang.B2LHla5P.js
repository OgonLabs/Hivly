import { p as parseSocial } from "./social-links.DM1Vp9oF.js";
const $ = id => document.getElementById(id);
const inp = $("sle-in"), statsEl = $("sle-stats"), clearBtn = $("sle-clear"), copyBtn = $("sle-copyall"), emptyEl = $("sle-empty"), groupsEl = $("sle-groups");
function extractAll() {
  const raw = inp?.value || "";
  const urlMatches = raw.match(/https?:\/\/[^\s"'<>\)]+/gi) || [];
  const byPlatform = new Map(), seen = new Set();
  for (const u of urlMatches) {
    const cleaned = u.replace(/[.,;:!?]+$/, "");
    const parsed = parseSocial(cleaned);
    if (parsed && !seen.has(parsed.canonical)) {
      seen.add(parsed.canonical);
      if (!byPlatform.has(parsed.platformName)) byPlatform.set(parsed.platformName, []);
      byPlatform.get(parsed.platformName).push(parsed.canonical);
    }
  }
  const total = seen.size;
  if (statsEl) statsEl.textContent = total ? (total + " unique social link" + (total > 1 ? "s" : "") + " across " + byPlatform.size + " platform" + (byPlatform.size > 1 ? "s" : "")) : "0 social links found";
  if (!total) { emptyEl?.classList.remove("hidden"); if (groupsEl) groupsEl.innerHTML = ""; return []; }
  emptyEl?.classList.add("hidden");
  if (groupsEl) {
    groupsEl.innerHTML = Array.from(byPlatform.entries()).map(([plat, urls]) => "<div class=\"rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-4 mb-3\"><h3 class=\"font-bold text-sm mb-2\">" + plat + " (" + urls.length + ")</h3><ul class=\"space-y-1 text-sm font-mono\">" + urls.map(u => "<li><a href=\"" + u + "\" target=\"_blank\" rel=\"noopener\" class=\"text-[var(--accent-deep)] hover:underline break-all\">" + u + "</a></li>").join("") + "</ul></div>").join("");
  }
  return Array.from(seen);
}
inp?.addEventListener("input", extractAll);
clearBtn?.addEventListener("click", () => { if (inp) inp.value = ""; extractAll(); });
copyBtn?.addEventListener("click", async () => { const all = extractAll(); if (!all.length) return; try { await navigator.clipboard.writeText(all.join("\n")); } catch (e) {} });
extractAll();
export default {};