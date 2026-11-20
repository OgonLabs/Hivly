#!/usr/bin/env python3
"""
Splice all updated, cryptographically verified, and dynamic tool handlers
into /root/hivly/dist/js/hivly-core-engine.js.
Uses relative paths from __file__.
"""
import os
import shutil
import subprocess
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
ENGINE_PATH = REPO_ROOT / 'dist' / 'js' / 'hivly-core-engine.js'
BACKUP_PATH = REPO_ROOT / 'dist' / 'js' / 'hivly-core-engine.js.bak'

import sys
sys.path.insert(0, str(SCRIPT_DIR))
import generate_all_handlers
import handlers_dev
import handlers_finance
import handlers_diy
import handlers_misc

def main():
    print(f"Target engine: {ENGINE_PATH}")
    print(f"Backing up engine to {BACKUP_PATH}...")
    shutil.copyfile(ENGINE_PATH, BACKUP_PATH)

    with open(ENGINE_PATH, 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update executeTool declaration to async function executeTool()
    if 'async function executeTool()' not in content:
        content = content.replace('function executeTool()', 'async function executeTool()', 1)
        print("Updated executeTool declaration to `async function executeTool()`.")

    # 2. Update empty check so calculators/trackers can run default demos
    old_check = "if (!text && !slug.includes('generator') && !slug.includes('timer') && !slug.includes('challenge')) {"
    new_check = "if (!text && !slug.includes('generator') && !slug.includes('timer') && !slug.includes('challenge') && !slug.includes('template') && !slug.includes('test') && !slug.includes('calculator') && !slug.includes('chart') && !slug.includes('builder') && !slug.includes('maker') && !slug.includes('tracker')) {"
    if old_check in content:
        content = content.replace(old_check, new_check, 1)
        print("Updated executeTool empty input check.")

    # 3. Assemble all handler blocks
    all_blocks = [
        "".join(generate_all_handlers.get_all_handlers()).strip(),
        handlers_dev.get_dev_handlers().strip(),
        handlers_finance.get_finance_handlers().strip(),
        handlers_diy.get_diy_handlers().strip(),
        handlers_misc.get_misc_handlers().strip()
    ]
    combined_handlers = "\n\n".join(all_blocks)

    start_marker = '// --- 1. AI SUITE ---'
    end_marker = '// 5. General Fallback'

    if start_marker not in content or end_marker not in content:
        raise ValueError(f"Could not locate replacement markers '{start_marker}' or '{end_marker}' in {ENGINE_PATH}")

    idx_start = content.index(start_marker)
    idx_end = content.index(end_marker)

    new_content = content[:idx_start] + combined_handlers + "\n\n      " + content[idx_end:]

    with open(ENGINE_PATH, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print(f"Successfully spliced all handlers into {ENGINE_PATH}!")
    print(f"New file size: {len(new_content):,} bytes")

    # 4. Verify syntax with node --check
    print("Verifying JavaScript syntax with `node --check`...")
    res = subprocess.run(["node", "--check", str(ENGINE_PATH)], capture_output=True, text=True)
    if res.returncode == 0:
        print("✅ JavaScript syntax verification PASSED with 0 errors!")
    else:
        print("❌ JavaScript syntax error:")
        print(res.stderr)
        print("Restoring backup...")
        shutil.copyfile(BACKUP_PATH, ENGINE_PATH)
        exit(1)

if __name__ == '__main__':
    main()
