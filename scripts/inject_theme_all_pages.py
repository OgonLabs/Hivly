#!/usr/bin/env python3
"""
Batch inject Honeycomb Dark Theme stylesheet and zero-FOUC preloader
across all 876 HTML pages in /root/hivly/dist/.
"""
import os
import glob
from pathlib import Path

DIST_DIR = Path(__file__).resolve().parent.parent / 'dist'

INLINE_SCRIPT = '<script>try{var t=localStorage.getItem("hivly:theme");if(t!=="light")document.documentElement.classList.add("dark");}catch(e){}</script>'
LINK_CSS = '<link rel="stylesheet" href="/css/honeycomb-theme.css"/>'

def process_file(html_path):
    # Skip the redesigned homepage which is already standalone React
    if str(html_path) == str(DIST_DIR / 'index.html'):
        return False

    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()

    changed = False

    # 1. Ensure class="dark" on <html>
    if '<html lang="en">' in content:
        content = content.replace('<html lang="en">', '<html lang="en" class="dark">', 1)
        changed = True
    elif '<html lang="en" ' in content and 'class="' not in content[:content.find('>')]:
        content = content.replace('<html lang="en" ', '<html lang="en" class="dark" ', 1)
        changed = True
    elif '<html ' in content and 'class="dark"' not in content[:content.find('>')]:
        content = content.replace('<html ', '<html class="dark" ', 1)
        changed = True

    # 2. Inject stylesheet and preloader in <head> if not already present
    if '/css/honeycomb-theme.css' not in content:
        injection = f'{INLINE_SCRIPT}{LINK_CSS}'
        if '</head>' in content:
            content = content.replace('</head>', f'{injection}</head>', 1)
            changed = True
        elif '<head>' in content:
            content = content.replace('<head>', f'<head>{injection}', 1)
            changed = True

    if changed:
        with open(html_path, 'w', encoding='utf-8') as f:
            f.write(content)
        return True

    return False

def main():
    html_files = glob.glob(f"{DIST_DIR}/**/*.html", recursive=True)
    print(f"Total HTML files found in dist/: {len(html_files)}")

    updated = 0
    for path in html_files:
        if process_file(path):
            updated += 1

    print(f"Successfully injected Honeycomb theme into {updated} pages!")

if __name__ == '__main__':
    main()
