#!/usr/bin/env python3
"""
Phase 6 Repo Hygiene, Link Integrity & Sitemap Generator:
1. Full canonical OSI MIT LICENSE
2. Fix 3 POPULAR_TOOLS 404s across error/404/500 pages
3. Strip dead /(image|pdf)/(de|fr|es)/... links & Cloudflare /cdn-cgi/ artifacts across dist/**/*.html
4. Regenerate dist/sitemap.xml, dist/sitemap-index.xml, and dist/sitemaps/*.xml from actual live dist/ pages
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"

MIT_LICENSE = """MIT License

Copyright (c) 2026 Fire162 / Hivly Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""

def main():
    # 1. Write canonical MIT LICENSE
    (ROOT / "LICENSE").write_text(MIT_LICENSE, encoding="utf-8")

    # 2. Clean dead links & Cloudflare email-protection / beacon scripts across all HTML files
    html_updated = 0
    for html_file in DIST.rglob("*.html"):
        orig = html_file.read_text(encoding="utf-8")
        txt = orig

        # Popular tools 404 replacements
        txt = txt.replace('"/pdf/pdf-to-word/"', '"/pdf/pdf-to-text/"')
        txt = txt.replace('"/image/image-compressor/"', '"/image/compress-image/"')
        txt = txt.replace('"/color/color-palette-generator/"', '"/color/palette-generator/"')

        # Strip <link rel="alternate" hreflang="de|fr|es" ...> pointing to non-existent localized paths
        txt = re.sub(r'<link\b[^>]*hreflang=["\'](?:de|fr|es)["\'][^>]*>', '', txt)
        # Strip <a> switcher items pointing to /(image|pdf)/(de|fr|es)/...
        txt = re.sub(r'<li>\s*<a\b[^>]*href=["\']/(?:image|pdf)/(?:de|fr|es)/[^"\']*["\'][^>]*>[\s\S]*?</a>\s*</li>', '', txt)
        txt = re.sub(r'<a\b[^>]*href=["\']/(?:image|pdf)/(?:de|fr|es)/[^"\']*["\'][^>]*>[\s\S]*?</a>', '', txt)

        # Strip Cloudflare /cdn-cgi/ mangled links & scripts
        txt = re.sub(r'<script\b[^>]*src=["\'][^"\']*/cdn-cgi/[^"\']*["\'][^>]*></script>', '', txt)
        txt = re.sub(r'<a\b[^>]*href=["\']/cdn-cgi/l/email-protection[^"\']*["\'][^>]*>[\s\S]*?</a>', 'hello@hivly.live', txt)

        if txt != orig:
            html_file.write_text(txt, encoding="utf-8")
            html_updated += 1

    # 3. Regenerate sitemaps from actual non-error pages in dist/
    skip_top = {"_astro", "assets", "js", "sitemaps", "404", "500", "error", "cdn-cgi"}
    by_cluster: dict[str, list[str]] = {"root": ["https://hivly.live/"]}

    for idx_file in sorted(DIST.rglob("index.html")):
        rel = idx_file.relative_to(DIST)
        parts = rel.parts[:-1]  # strip index.html
        if not parts:
            continue
        top = parts[0]
        if top in skip_top:
            continue
        # Skip redirect stub pages
        head_sample = idx_file.read_text(encoding="utf-8")[:600]
        if 'http-equiv="refresh"' in head_sample.lower():
            continue
        loc = "https://hivly.live/" + "/".join(parts) + "/"
        if len(parts) == 1 and top in {"about", "contact", "privacy", "terms", "proof"}:
            by_cluster["root"].append(loc)
        else:
            by_cluster.setdefault(top, []).append(loc)

    sitemaps_dir = DIST / "sitemaps"
    sitemaps_dir.mkdir(parents=True, exist_ok=True)
    all_urls: list[tuple[str, str, str]] = []

    for cluster, urls in sorted(by_cluster.items()):
        entries = []
        for u in urls:
            is_hub = u == "https://hivly.live/" or u.count("/") == 4
            prio = "1.0" if u == "https://hivly.live/" else ("0.8" if is_hub else "0.7")
            freq = "daily" if u == "https://hivly.live/" else "weekly"
            entries.append(f"  <url>\n    <loc>{u}</loc>\n    <changefreq>{freq}</changefreq>\n    <priority>{prio}</priority>\n  </url>")
            all_urls.append((u, freq, prio))
        xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(entries) + "\n</urlset>\n"
        (sitemaps_dir / f"{cluster}.xml").write_text(xml, encoding="utf-8")

    # Root comprehensive sitemap.xml
    root_entries = [f"  <url>\n    <loc>{u}</loc>\n    <changefreq>{freq}</changefreq>\n    <priority>{prio}</priority>\n  </url>" for u, freq, prio in all_urls]
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(root_entries) + "\n</urlset>\n",
        encoding="utf-8"
    )

    # Sitemap index
    idx_entries = [f"  <sitemap>\n    <loc>https://hivly.live/sitemaps/{c}.xml</loc>\n  </sitemap>" for c in sorted(by_cluster.keys())]
    (DIST / "sitemap-index.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(idx_entries) + "\n</sitemapindex>\n",
        encoding="utf-8"
    )

    print(f"Phase 6 complete: updated {html_updated} HTML files, wrote MIT LICENSE, and indexed {len(all_urls)} live URLs across {len(by_cluster)} sitemaps!")

if __name__ == "__main__":
    main()
