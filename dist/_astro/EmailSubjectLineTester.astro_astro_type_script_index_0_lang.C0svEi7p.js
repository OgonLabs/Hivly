const $ = id => document.getElementById(id);
const subInp = $("est-subject"), preInp = $("est-preheader"), copyBtn = $("est-copy"), clearBtn = $("est-clear");
const statusEl = $("est-status"), scoreEl = $("est-score"), barEl = $("est-score-bar");
const charsEl = $("est-chars"), wordsEl = $("est-words"), emojiEl = $("est-emoji");
const findingsEl = $("est-findings"), emptyEl = $("est-empty"), tipsCard = $("est-tips-card"), tipsEl = $("est-tips");
const pvGS = $("est-pv-gmail-sub"), pvGP = $("est-pv-gmail-pre"), pvOS = $("est-pv-outlook-sub"), pvOP = $("est-pv-outlook-pre"), pvMS = $("est-pv-mobile-sub"), pvMP = $("est-pv-mobile-pre");
const SPAM_WORDS = ["free", "act now", "urgent", "guaranteed", "winner", "click here", "100%", "limited time", "cash", "risk-free", "buy now"];
function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function update() {
  const sub = (subInp?.value || "").trim();
  const pre = (preInp?.value || "").trim();
  const chars = sub.length, words = sub ? sub.split(/\s+/).length : 0;
  const emojis = (sub.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length;
  if (charsEl) charsEl.textContent = String(chars);
  if (wordsEl) wordsEl.textContent = String(words);
  if (emojiEl) emojiEl.textContent = String(emojis);
  if (pvGS) pvGS.textContent = trunc(sub || "Your March invoice is ready", 60);
  if (pvGP) pvGP.textContent = trunc(pre || " — Download your PDF copy in one click", 70);
  if (pvOS) pvOS.textContent = trunc(sub || "Your March invoice is ready", 54);
  if (pvOP) pvOP.textContent = trunc(pre || "Download your PDF copy in one click", 65);
  if (pvMS) pvMS.textContent = trunc(sub || "Your March invoice is ready", 36);
  if (pvMP) pvMP.textContent = trunc(pre || "Download your PDF copy in one click", 48);
  if (!sub) {
    if (scoreEl) scoreEl.textContent = "—";
    if (barEl) barEl.style.width = "0%";
    if (emptyEl) emptyEl.classList.remove("hidden");
    if (findingsEl) findingsEl.innerHTML = "";
    if (tipsCard) tipsCard.classList.add("hidden");
    return;
  }
  if (emptyEl) emptyEl.classList.add("hidden");
  let score = 70; const findings = [], tips = [];
  if (chars >= 28 && chars <= 50) { score += 18; findings.push("Ideal length (" + chars + " chars) — fits mobile & desktop inboxes."); }
  else if (chars < 20) { score -= 12; findings.push("Short subject (" + chars + " chars) — add concrete context."); tips.push("Aim for 30–50 characters so recipients immediately see the value."); }
  else if (chars > 60) { score -= 15; findings.push("Long subject (" + chars + " chars) — truncates on mobile (>36 chars)."); tips.push("Move secondary details into the preheader text."); }
  else { score += 8; findings.push("Good desktop length (" + chars + " chars), slightly trimmed on small phones."); }
  const letters = sub.replace(/[^A-Za-z]/g, "");
  const capsRatio = (letters.match(/[A-Z]/g) || []).length / Math.max(1, letters.length);
  if (capsRatio > 0.45 && chars > 6) { score -= 20; findings.push("Heavy ALL-CAPS usage triggers spam filters."); tips.push("Use sentence case instead of uppercase."); }
  if ((sub.match(/!/g) || []).length > 1) { score -= 10; findings.push("Multiple exclamation marks reduce trust."); }
  const hits = SPAM_WORDS.filter(w => sub.toLowerCase().includes(w));
  if (hits.length) { score -= hits.length * 12; findings.push("Spam trigger phrase(s): " + hits.join(", ")); tips.push("Replace promotional buzzwords with specific outcomes or dates."); }
  else { score += 8; findings.push("Zero common spam-filter trigger phrases."); }
  if (/\d/.test(sub)) { score += 4; findings.push("Specific number/date increases open-rate clarity."); }
  if (pre.length >= 25 && pre.length <= 90) { score += 6; findings.push("Preheader complements subject line (" + pre.length + " chars)."); }
  else if (!pre) { tips.push("Add a 40–80 character preheader."); }
  score = Math.max(5, Math.min(100, score));
  if (scoreEl) scoreEl.textContent = String(score);
  if (barEl) barEl.style.width = score + "%";
  if (findingsEl) findingsEl.innerHTML = findings.map(f => "<li class=\"text-sm py-1\">" + f.replace(/</g, "&lt;") + "</li>").join("");
  if (tipsCard && tipsEl) {
    tipsCard.classList.toggle("hidden", tips.length === 0);
    tipsEl.innerHTML = tips.map(t => "<li class=\"text-sm py-0.5\">" + t.replace(/</g, "&lt;") + "</li>").join("");
  }
}
subInp?.addEventListener("input", update); preInp?.addEventListener("input", update);
copyBtn?.addEventListener("click", async () => { if (!subInp?.value) return; try { await navigator.clipboard.writeText(subInp.value); } catch (e) {} if (statusEl) { statusEl.textContent = "Copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
clearBtn?.addEventListener("click", () => { if (subInp) subInp.value = ""; if (preInp) preInp.value = ""; update(); });
update();
export default {};