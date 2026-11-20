#!/usr/bin/env python3
"""
Splice all 216 tool handlers into /root/hivly/dist/js/hivly-core-engine.js.
"""
import shutil
import subprocess
import generate_all_handlers
import handlers_dev
import handlers_finance
import handlers_diy
import handlers_misc

ENGINE_PATH = '/root/hivly/dist/js/hivly-core-engine.js'
BACKUP_PATH = '/root/hivly/dist/js/hivly-core-engine.js.bak'

def main():
    print(f"Backing up {ENGINE_PATH} to {BACKUP_PATH}...")
    shutil.copyfile(ENGINE_PATH, BACKUP_PATH)

    with open(ENGINE_PATH, 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update executeTool empty input check so calculators and tools can run default demos
    old_check = "if (!text && !slug.includes('generator') && !slug.includes('timer') && !slug.includes('challenge')) {"
    new_check = "if (!text && !slug.includes('generator') && !slug.includes('timer') && !slug.includes('challenge') && !slug.includes('template') && !slug.includes('test') && !slug.includes('calculator') && !slug.includes('chart') && !slug.includes('builder') && !slug.includes('maker') && !slug.includes('tracker')) {"
    if old_check in content:
        content = content.replace(old_check, new_check, 1)
        print("Updated executeTool empty input check to allow calculators/tools default runs.")
    else:
        print("Note: old_check not found or already updated.")

    # 2. Prepare all handler blocks
    all_blocks = [
        "".join(generate_all_handlers.get_all_handlers()),
        handlers_dev.get_dev_handlers(),
        handlers_finance.get_finance_handlers(),
        handlers_diy.get_diy_handlers(),
        handlers_misc.get_misc_handlers()
    ]
    combined_handlers = "\n".join(all_blocks)

    # 3. Locate insertion point: right before `// 5. General Fallback`
    target = "// 5. General Fallback"
    if target not in content:
        raise ValueError(f"Could not find insertion marker '{target}' in {ENGINE_PATH}")

    parts = content.split(target, 1)
    new_content = parts[0] + "\n" + combined_handlers + "\n      " + target + parts[1]

    with open(ENGINE_PATH, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print(f"Successfully spliced all handlers into {ENGINE_PATH}!")
    print(f"New file size: {len(new_content):,} bytes")

    # 4. Verify syntax with node --check
    print("Verifying JavaScript syntax with `node --check`...")
    res = subprocess.run(["node", "--check", ENGINE_PATH], capture_output=True, text=True)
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
