const $ = id => document.getElementById(id);
const inp = $("mrt-input"), prev = $("mrt-preview"), copyBtn = $("mrt-copy"), copyHtmlBtn = $("mrt-copy-html"), clearBtn = $("mrt-clear"), statusEl = $("mrt-status");
function mdToHtml(md) {
  let esc = String(md || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  esc = esc.replace(/```([\s\S]*?)```/g, (_, c) => "<pre><code>" + c.trim() + "</code></pre>");
  const lines = esc.split(/\r?\n/), out = [];
  let inUl = false, inOl = false;
  const closeLists = () => { if (inUl) { out.push("</ul>"); inUl = false; } if (inOl) { out.push("</ol>"); inOl = false; } };
  const inline = s => s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "<a href=\"$2\" target=\"_blank\" rel=\"noopener\">$1</a>");
  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln) { closeLists(); continue; }
    if (ln.startsWith("<pre>")) { closeLists(); out.push(raw); continue; }
    const hm = ln.match(/^(#{1,6})\s+(.*)$/);
    if (hm) { closeLists(); const lv = hm[1].length; out.push("<h" + lv + ">" + inline(hm[2]) + "</h" + lv + ">"); continue; }
    if (/^>\s?/.test(ln)) { closeLists(); out.push("<blockquote>" + inline(ln.replace(/^>\s?/, "")) + "</blockquote>"); continue; }
    if (/^[-*+]\s+/.test(ln)) { if (inOl) { out.push("</ol>"); inOl = false; } if (!inUl) { out.push("<ul>"); inUl = true; } out.push("<li>" + inline(ln.replace(/^[-*+]\s+/, "")) + "</li>"); continue; }
    if (/^\d+\.\s+/.test(ln)) { if (inUl) { out.push("</ul>"); inUl = false; } if (!inOl) { out.push("<ol>"); inOl = true; } out.push("<li>" + inline(ln.replace(/^\d+\.\s+/, "")) + "</li>"); continue; }
    if (/^(-{3,}|\*{3,})$/.test(ln)) { closeLists(); out.push("<hr />"); continue; }
    closeLists(); out.push("<p>" + inline(ln) + "</p>");
  }
  closeLists();
  return out.join("\n");
}
function update() { const html = mdToHtml(inp?.value || ""); if (prev) prev.innerHTML = html || "<p class=\"text-[var(--muted)]\">Formatted preview will appear here…</p>"; return html; }
if (inp && !inp.value) inp.value = "# Project Update\n\nHere is a **quick summary** of today's release:\n\n- Zero-upload client modules\n- Clean *rich-text* clipboard export\n- Direct HTML snippet copy";
inp?.addEventListener("input", update);
copyBtn?.addEventListener("click", async () => { const html = update(); try { if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([prev?.innerText || ""], { type: "text/plain" }) })]); else await navigator.clipboard.writeText(prev?.innerText || ""); } catch (e) {} if (statusEl) { statusEl.textContent = "Copied formatted text!"; setTimeout(() => statusEl.textContent = "", 1500); } });
copyHtmlBtn?.addEventListener("click", async () => { const html = update(); try { await navigator.clipboard.writeText(html); } catch (e) {} if (statusEl) { statusEl.textContent = "HTML copied!"; setTimeout(() => statusEl.textContent = "", 1500); } });
clearBtn?.addEventListener("click", () => { if (inp) inp.value = ""; update(); });
update();
export default {};