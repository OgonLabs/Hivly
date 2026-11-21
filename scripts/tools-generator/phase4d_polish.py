#!/usr/bin/env python3
"""
Phase 4D Polish for dist/js/hivly-core-engine.js:
1. Live keystroke reactivity + smart number extraction across all 266 #tool-interactive-area tools
2. /study/percentage-calculator/ support (3 modes)
3. Explicit IPv4/IPv6 validation feedback in /dev/* networking tools
4. Live word/character count telemetry on /resume/* copy generators
5. XSS-safe escapeHtml in /signature/email-signature-generator/
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE_JS = ROOT / "dist" / "js" / "hivly-core-engine.js"

def main():
    src = CORE_JS.read_text(encoding="utf-8")

    # 1. Add extractNum helper & live 'input' listener in setupDynamicToolsEngine
    old_dyn_head = "    async function executeTool() {\n      const text = inp ? inp.value.trim() : '';"
    new_dyn_head = """    const firstNum = (s, defVal = 0) => {
      const m = String(s || '').replace(/,/g, '').match(/-?\\d+(?:\\.\\d+)?/);
      return m ? parseFloat(m[0]) : defVal;
    };
    async function executeTool() {
      const text = inp ? inp.value.trim() : '';"""
    assert old_dyn_head in src, "old_dyn_head not found"
    src = src.replace(old_dyn_head, new_dyn_head, 1)

    # Replace brittle parseFloat(text) || N inside setupDynamicToolsEngine region
    dyn_start = src.index("function setupDynamicToolsEngine(ctx)")
    dyn_end = src.index("function setupUniversalButtonsAndForms(ctx)", dyn_start)
    dyn_chunk = src[dyn_start:dyn_end]
    dyn_chunk = re.sub(r"parseFloat\(text\)\s*\|\|\s*([0-9.]+)", r"firstNum(text, \1)", dyn_chunk)
    dyn_chunk = re.sub(r"parseInt\(text(?:\.trim\(\))?,\s*10\)\s*\|\|\s*([0-9]+)", r"Math.round(firstNum(text, \1))", dyn_chunk)

    old_dyn_tail = """    if (actBtn) actBtn.onclick = executeTool;
    if (inp) {
      inp.onkeydown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          executeTool();
        }
      };
    }"""
    new_dyn_tail = """    if (actBtn) actBtn.onclick = executeTool;
    if (inp) {
      inp.addEventListener('input', () => { executeTool(); });
      inp.onkeydown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          executeTool();
        }
      };
      if (inp.value.trim()) executeTool();
    }"""
    assert old_dyn_tail in dyn_chunk, "old_dyn_tail not found"
    dyn_chunk = dyn_chunk.replace(old_dyn_tail, new_dyn_tail, 1)
    src = src[:dyn_start] + dyn_chunk + src[dyn_end:]

    # 2. Support /study/percentage-calculator/ alongside /finance/percentage-calculator/
    src = src.replace(
        "if (cat === 'finance' || path.includes('/finance/')) {",
        "if (cat === 'finance' || path.includes('/finance/') || path.includes('/study/percentage-calculator')) {",
        1
    )

    # 3. Show clear validation message on invalid IPv4/IPv6 input in Phase 4C Dev Suite
    src = src.replace("if (base === null) return;", "if (base === null) { setDevResult('Invalid IPv4 / CIDR Input', `Enter a valid IPv4 CIDR block (got \"${cidr}\")`); return; }", 1)
    src = src.replace("if (n === null) return;", "if (n === null) { setDevResult('Invalid IPv4 Input', `Enter a valid dotted IPv4 address (got \"${inps[0]?.value || ''}\")`); return; }")
    src = src.replace("if (!exp) return;", "if (!exp) { setDevResult('Invalid IPv6 Input', `Enter a valid 128-bit IPv6 address (got \"${inps[0]?.value || ''}\")`); return; }")

    # 4. Add live word & character count badge to Resume copy generators
    old_res_map = "outBox.innerHTML = results.map(r => `<div class=\"flex items-start justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3.5 text-xs whitespace-pre-line\"><span class=\"flex-1 text-[var(--ink)]\">${escapeHtml(r)}</span><button type=\"button\" class=\"shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]\">Copy</button></div>`).join('');"
    new_res_map = "outBox.innerHTML = results.map(r => { const wc = r.trim().split(/\\s+/).length; return `<div class=\"flex items-start justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3.5 text-xs whitespace-pre-line\"><div class=\"flex-1 space-y-1.5\"><span class=\"block text-[var(--ink)]\">${escapeHtml(r)}</span><span class=\"block font-mono text-[10px] text-[var(--muted)]\">${wc} words · ${r.length} chars</span></div><button type=\"button\" class=\"shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]\">Copy</button></div>`; }).join('');"
    assert old_res_map in src, "old_res_map not found"
    src = src.replace(old_res_map, new_res_map, 1)

    # 5. Escape HTML entities in email-signature-generator
    old_sig = """      <div style="font-weight: 700; font-size: 16px; color: #111827;">${name}</div>
      <div style="color: #4b5563; font-size: 13px;">${title}</div>
      <div style="color: #2563eb; font-weight: 600; font-size: 13px;">${company}</div>"""
    new_sig = """      <div style="font-weight: 700; font-size: 16px; color: #111827;">${escapeHtml(name)}</div>
      <div style="color: #4b5563; font-size: 13px;">${escapeHtml(title)}</div>
      <div style="color: #2563eb; font-weight: 600; font-size: 13px;">${escapeHtml(company)}</div>"""
    if old_sig in src:
        src = src.replace(old_sig, new_sig, 1)

    CORE_JS.write_text(src, encoding="utf-8")
    print("Successfully applied Phase 4D polish to dist/js/hivly-core-engine.js!")

if __name__ == "__main__":
    main()
