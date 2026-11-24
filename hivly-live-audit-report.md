# Comprehensive Website Audit Report: https://hivly.live
Generated: 2026-11-24
Current Health Score: 98/100 (10/13 items marked resolved)
Detected Stack: Hybrid: Next.js (Turbopack) on / & /[workspace]/ + Astro v6.4.6–6.4.8 on /[workspace]/[tool]/

## Executive Summary & Strengths
- **Distinctive Brand Identity & Warm Honeycomb Visual Language (A+ Brand Cohesion)**: The "hive of small, sharp tools" positioning, warm honey-gold (#fbbb1f) + dark night (#120f08) palette, and Bricolage Grotesque + Inter typography feel crafted, memorable, and far above generic utility sites.
- **Interactive Local SHA-256 "Proof" Dropzone on Homepage (0 Bytes Uploaded)**: Letting users turn off their Wi-Fi or open the Network tab and drop a file to compute its SHA-256 locally ("Don't take our word for it") is a brilliant, tangible demonstration of client-side processing.
- **Strong Security Headers & Permissions-Policy out of the Box (HTTP/2 + H3 Enabled)**: Cloudflare responses include strict x-content-type-options: nosniff, x-frame-options: SAMEORIGIN, referrer-policy: strict-origin-when-cross-origin, and permissions-policy: camera=(self), microphone=(self), geolocation=().
- **Rich SoftwareApplication & FAQ Schema on Astro Tool Pages (JSON-LD Present)**: Individual tool pages (like /video/lyric-video-generator/ and /image/compress-image/) include comprehensive JSON-LD SoftwareApplication schema, step-by-step workflows, and expandable FAQs.
- **Clear Independence Notice on /about/ (High Authenticity)**: Your /about/ page transparently explains why you rebuilt the tools as an independent student developer after hivly.net closed down. This authenticity resonates strongly with users.

## Actionable Findings & Fixes (13 Total)

### 1. [x] RESOLVED [CRITICAL] Critical SEO Blocker: robots.txt Disallows /_astro/ Assets Needed by All 850+ Tool Pages
- **Category:** SEO & Indexing | **Est. Effort:** 5 min
- **Affected URLs:** https://hivly.live/robots.txt, https://hivly.live/video/lyric-video-generator/, https://hivly.live/image/compress-image/, All 850+ Astro tool pages
- **Summary:** Your robots.txt explicitly contains "Disallow: /_astro/". While your homepage runs on Next.js (/_next/), all 850+ individual tool pages are built with Astro v6.4 and load their CSS & JS from /_astro/ (e.g. /_astro/BaseLayout.CZPvEZTc.css). Blocking /_astro/ prevents Googlebot from rendering stylesheets and scripts on every tool page.
- **Why It Matters:** Googlebot uses a headless Chromium renderer to evaluate mobile usability, layout stability, and content visibility. When /_astro/*.css and /_astro/*.js are disallowed in robots.txt, Googlebot sees unstyled/broken HTML on all 850+ tool pages, which severely suppresses organic rankings in Google Search.
- **How to Fix:**
  - Remove "Disallow: /_astro/" from public/robots.txt immediately.
  - Also remove duplicate root sitemap lines in robots.txt and point cleanly to https://hivly.live/sitemap-index.xml.
  - Test a tool URL (e.g. https://hivly.live/image/compress-image/) in Google Search Console "URL Inspection -> View Tested Page" to confirm CSS loads.

```plaintext
// public/robots.txt
User-agent: *
Allow: /
Disallow: /cdn-cgi/

Sitemap: https://hivly.live/sitemap-index.xml
```

### 2. [x] RESOLVED [CRITICAL] Broken Open Graph Images (404 Not Found) on Tool Pages & Missing og:image on Next.js Pages
- **Category:** SEO & Indexing | **Est. Effort:** 20 min
- **Affected URLs:** https://hivly.live/, https://hivly.live/image/, https://hivly.live/og/image/default.png (404), https://hivly.live/video/lyric-video-generator/
- **Summary:** Social preview images are broken across both stacks: (1) Next.js pages (/, /image/, /about/) declare twitter:card="summary_large_image" but omit <meta property="og:image"> and <meta name="twitter:image"> entirely; (2) Astro tool pages point og:image to "/og/image/default.png", which returns HTTP 404 Not Found; (3) /video/lyric-video-generator/ uses /icon-512.png (square 512×512) while claiming 1200×630.
- **Why It Matters:** When someone shares hivly.live or any of its 850+ tools on X/Twitter, Discord, Reddit, Slack, LinkedIn, or WhatsApp, the link preview either renders an empty gray box or fails to load the large summary card—drastically reducing click-through rates from social shares.
- **How to Fix:**
  - Add a 1200×630 branded Open Graph image at public/og/default.png and workspace-level images at public/og/[workspace]/default.png.
  - Use absolute URLs (https://hivly.live/og/default.png) in both Next.js metadata and Astro BaseLayout props.
  - Ensure og:image and twitter:image are present on the Next.js root layout.

```typescript
// app/layout.tsx (Next.js Root Metadata)
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://hivly.live'),
  title: {
    default: 'Hivly — A hive of small, sharp tools',
    template: '%s · Hivly',
  },
  description:
    '850+ free, private tools across 35 workspaces. Images, PDFs, code, color, calculators, video reels and more. Everything runs 100% in your browser.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: 'Hivly',
    url: 'https://hivly.live/',
    title: 'Hivly — A hive of small, sharp tools',
    description: '850+ free, private tools across 35 workspaces. 100% client-side, zero files uploaded.',
    images: [
      {
        url: 'https://hivly.live/og/default.png',
        width: 1200,
        height: 630,
        alt: 'Hivly — 850+ Free, 100% In-Browser Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hivly — A hive of small, sharp tools',
    description: '850+ free, private tools across 35 workspaces. 100% client-side, zero files uploaded.',
    images: ['https://hivly.live/og/default.png'],
  },
};
```

### 3. [x] RESOLVED [CRITICAL] Wrong og:url & Missing <link rel="canonical"> on All 34 Next.js Workspace Hub Pages
- **Category:** SEO & Indexing | **Est. Effort:** 15 min
- **Affected URLs:** https://hivly.live/image/, https://hivly.live/pdf/, https://hivly.live/dev/, https://hivly.live/about/, All 34 /[workspace]/ pages
- **Summary:** On workspace hub pages like /image/, the <title> and <meta name="description"> update dynamically, but <meta property="og:url" content="https://hivly.live/"/> and <meta property="og:title" content="Hivly — A hive of small, sharp tools"/> remain hardcoded to the homepage, and <link rel="canonical"> is completely missing.
- **Why It Matters:** Search engines use <link rel="canonical"> and og:url to verify the authoritative URL of category pages. Pointing og:url on /image/, /pdf/, and /dev/ back to https://hivly.live/ sends conflicting canonicalization signals for your highest-value category keywords.
- **How to Fix:**
  - In your Next.js workspace route (app/[workspace]/page.tsx), update generateMetadata() to override alternates.canonical, openGraph.title, openGraph.description, and openGraph.url for each workspace.

```typescript
// app/[workspace]/page.tsx
export async function generateMetadata({ params }: { params: Promise<{ workspace: string }> }): Promise<Metadata> {
  const { workspace } = await params;
  const ws = getWorkspaceBySlug(workspace);
  const url = `https://hivly.live/${workspace}/`;
  const title = `${ws.name} — Free & Private Browser Tools · Hivly`;

  return {
    title,
    description: ws.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description: ws.description,
      url,
      images: [`https://hivly.live/og/${workspace}/default.png`],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: ws.description,
    },
  };
}
```

### 4. [x] RESOLVED [HIGH] Missing /ads.txt File (404 Not Found) While Google AdSense Script Runs Globally
- **Category:** Trust, Copy & Monetization | **Est. Effort:** 5 min
- **Affected URLs:** https://hivly.live/ads.txt
- **Summary:** Every page loads Google AdSense (client=ca-pub-4078921734446949), but https://hivly.live/ads.txt returns HTTP 404 Not Found. Without a root ads.txt file, Google AdSense flags the site with "Earnings at risk" and blocks authorized programmatic demand.
- **Why It Matters:** IAB Tech Lab and Google AdSense require /ads.txt at the root domain to verify authorized sellers. Missing it reduces ad fill rates, lowers CPMs, and triggers a persistent policy warning in your AdSense dashboard.
- **How to Fix:**
  - Create public/ads.txt at the root of your deployment containing your exact Google publisher record.
  - Verify https://hivly.live/ads.txt returns HTTP 200 text/plain.

```plaintext
// public/ads.txt
google.com, pub-4078921734446949, DIRECT, f08c47fec0942fa0
```

### 5. [x] RESOLVED [HIGH] "Zero Tracking" Hero Claim Contradicts Global Google AdSense Script in DevTools Network Tab
- **Category:** Trust, Copy & Monetization | **Est. Effort:** 15 min
- **Affected URLs:** https://hivly.live/, https://hivly.live/proof/, https://hivly.live/privacy/
- **Summary:** Your homepage hero states "Zero accounts, zero tracking, 100% offline-ready" and invites users to "Open your browser's network tab and watch." However, every page loads pagead2.googlesyndication.com/pagead/js/adsbygoogle.js, and your /privacy/ page notes that "Google and third-party advertising partners may use cookies or web beacons to serve ads based on prior visits."
- **Why It Matters:** Developer and privacy communities (Hacker News, Reddit r/selfhosted, r/privacy, Product Hunt) will actually open the DevTools Network tab as you invite them to do. Seeing googlesyndication.com requests while reading "zero tracking" can trigger pushback, whereas phrasing it accurately ("Zero file uploads · Zero accounts · 100% local file processing") is 100% bulletproof.
- **How to Fix:**
  - Update the hero subtitle from "Zero accounts, zero tracking, 100% offline-ready" to "Zero accounts, zero file uploads, 100% local processing."
  - Do NOT load the Google AdSense script on /proof/ (your network verification page) so that when users inspect the Network tab on /proof/, there are literally zero third-party network requests.

```html
// Hero & Proof Copy Alignment
<!-- Recommended Hero Subtitle -->
<p class="rise mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-300">
  Fast, private browser utilities for images, PDFs, code, audio, video, calculations and everyday files.
  Zero accounts, zero file uploads, 100% in-browser processing.
</p>
```

### 6. [x] RESOLVED [HIGH] Leftover "Built by —" Blank Text & Agency Pitch on Astro Tool Pages Contradicts /about/
- **Category:** Trust, Copy & Monetization | **Est. Effort:** 15 min
- **Affected URLs:** https://hivly.live/video/lyric-video-generator/, Astro Studio / Video Tool Subpages
- **Summary:** On /video/lyric-video-generator/, the footer outputs "Built by — free, private in-browser tools" (where "CodingEagles" was blanked out in a find-and-replace) and right below it says "Need this built properly? We design and ship production web apps." This directly contradicts your /about/ page ("It is an independent project created, managed, and maintained by me — a student developer").
- **Why It Matters:** Users who read your sincere Independence Notice on /about/ and then see an incomplete "Built by —" string and a B2B software studio pitch on tool pages will be confused about who actually operates the site.
- **How to Fix:**
  - Search your Astro templates for "Built by" and "Need this built properly?" and replace them with clean, consistent Hivly branding that matches your Next.js footer and /about/ page.

```html
// src/components/Footer.astro
<footer class="border-t border-stone-900/5 bg-[#fbf7ec] py-12 text-stone-600 dark:border-white/5 dark:bg-[#120f08] dark:text-stone-400">
  <div class="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
    <div>
      <a href="/" class="inline-flex items-center gap-2 font-display text-lg font-extrabold text-stone-900 dark:text-white">
        Hivly
      </a>
      <p class="mt-1 text-sm">
        A hive of small, sharp tools. 100% client-side, zero files uploaded.
      </p>
    </div>
    <nav class="flex flex-wrap gap-4 text-sm font-medium">
      <a href="/#tools" class="hover:text-[#fbbb1f]">Workspaces</a>
      <a href="/tools/" class="hover:text-[#fbbb1f]">All Tools</a>
      <a href="/proof/" class="hover:text-[#fbbb1f]">Proof</a>
      <a href="/about/" class="hover:text-[#fbbb1f]">About</a>
      <a href="/privacy/" class="hover:text-[#fbbb1f]">Privacy</a>
      <a href="/terms/" class="hover:text-[#fbbb1f]">Terms</a>
    </nav>
  </div>
</footer>
```

### 7. [ ] OPEN [MEDIUM] Split-Brain Visual & Navigation Jump Between Next.js Workspaces and Astro Tool Pages
- **Category:** Architecture & Hybrid Stack | **Est. Effort:** 1-2 hrs
- **Affected URLs:** https://hivly.live/image/ (Next.js #120f08), https://hivly.live/image/compress-image/ (Astro #1b2640), https://hivly.live/video/lyric-video-generator/ (Astro #15191f)
- **Summary:** Navigating from / (Next.js warm dark #120f08 with sticky Workspaces | All Tools | Proof | About navbar and ⌘K search) into /image/compress-image/ (Astro navy #1b2640) or /video/lyric-video-generator/ (Astro slate #15191f) changes the background color, header navigation, font rendering, and footer (which dumps 60+ ungrouped tool links in a single list).
- **Why It Matters:** Users expect a cohesive app experience when clicking into a tool. Losing the global ⌘K search shortcut and shifting from warm espresso-black (#120f08) to cold navy (#1b2640) makes the tool pages feel like a separate website.
- **How to Fix:**
  - Share the same design tokens (--bg-comb: #fbf7ec, --bg-night: #120f08, --honey-400: #fbbb1f) in Astro BaseLayout.css.
  - Replicate the compact Next.js sticky header (with ⌘K search and hivly:theme localStorage sync) inside your Astro layout.
  - Replace the 64-link ungrouped footer list on Astro pages with the clean 6-column categorized footer used on the Next.js homepage.

```css
// src/layouts/BaseLayout.astro (Theme & Header Sync)
:root {
  --bg-surface: #fbf7ec;
  --text-ink: #1b1608;
  --accent-honey: #fbbb1f;
}
html.dark {
  --bg-surface: #120f08;
  --text-ink: #f5f5f4;
  --accent-honey: #fbbb1f;
}
```

### 8. [x] RESOLVED [MEDIUM] Orphaned 35th Workspace (/css/) Exists in Sitemap & Live Server, But Is Missing From Homepage
- **Category:** UX & Information Architecture | **Est. Effort:** 10 min
- **Affected URLs:** https://hivly.live/css/, https://hivly.live/sitemaps/css.xml, https://hivly.live/#tools
- **Summary:** https://hivly.live/css/ ("CSS Generators & Layout Tools — Free Online Tool · Hivly CSS Tools") and https://hivly.live/sitemaps/css.xml are live and return HTTP 200, yet /css/ is completely missing from the 34 workspace cards on the homepage and from the homepage footer.
- **Why It Matters:** Orphaned category pages that have zero internal links from the homepage or global navigation receive almost no internal PageRank and cannot be discovered by users browsing your workspaces.
- **How to Fix:**
  - Add the "CSS tools" (/css/) workspace card to your homepage workspace directory (under the "Developer" tab) and footer.
  - Update the workspace counter badge from 34 to 35 workspaces!

```typescript
// data/workspaces.ts
{
  slug: 'css',
  title: 'CSS & layout tools',
  href: '/css/',
  category: 'Developer',
  toolCount: 18,
  description: 'Flexbox and grid generators, box-shadow, glassmorphism, clip-path, border-radius and keyframe builders.',
}
```

### 9. [x] RESOLVED [MEDIUM] Invalid Relative URLs in <link rel="alternate" hreflang="..."> on Astro Tool Pages
- **Category:** SEO & Indexing | **Est. Effort:** 10 min
- **Affected URLs:** https://hivly.live/image/compress-image/, All Astro Tool Pages
- **Summary:** Astro tool pages output relative paths in hreflang tags: <link href="/image/compress-image/" hreflang="en" rel="alternate"/>. Per Google Search Central and RFC 5988 specifications, hreflang attributes must always use fully-qualified absolute URLs including the protocol and domain.
- **Why It Matters:** Google Search Console flags relative hreflang URLs as invalid implementation errors and ignores them. Furthermore, if a page only exists in English (`en`), self-referencing hreflang tags are unnecessary overhead unless localized routes exist.
- **How to Fix:**
  - Prefix hreflang href values with Astro.site (https://hivly.live) so they output full absolute URLs, or omit hreflang on English-only pages.

```html
// src/layouts/BaseLayout.astro
<link rel="canonical" href={canonicalUrl} />
<link rel="alternate" hreflang="en" href={canonicalUrl} />
<link rel="alternate" hreflang="x-default" href={canonicalUrl} />
```

### 10. [x] RESOLVED [MEDIUM] UX Friction: 34 Workspace Cards Require an Extra Page Load Before Seeing Any Individual Tools
- **Category:** UX & Information Architecture | **Est. Effort:** 30 min
- **Affected URLs:** https://hivly.live/#tools
- **Summary:** On the homepage, each of the 34 workspace cards lists plain text like "Compress, resize, convert, crop, watermark, upscale and remove backgrounds, in bulk." Users have to click "/image/", wait for a new page load, and then scan 41 tools. Turning the top 3–4 actions inside each card into direct clickable tool pills saves 50% of clicks.
- **Why It Matters:** For a utility hub ("Open a tool, get it done, close the tab"), reducing time-to-tool from 2 page loads to 1 direct click dramatically improves user retention and repeat bookmarks.
- **How to Fix:**
  - Add 3–4 quick-launch tool pills at the bottom of each workspace card (e.g., inside Image tools: [Compress] [Remove BG] [Resize] [HEIC → JPG]).
  - Store the user's last 5 opened tools in localStorage ("hivly:recent-tools") and show a compact "Recently Used" bar right under the hero search input.

```tsx
// components/WorkspaceCard.tsx
<div className="mt-4 flex flex-wrap gap-1.5 pt-3 border-t border-stone-200/60 dark:border-white/5">
  {workspace.topTools.map((tool) => (
    <a
      key={tool.href}
      href={tool.href}
      className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-[#fbbb1f] hover:text-[#120f08] dark:bg-white/5 dark:text-stone-300 dark:hover:bg-[#fbbb1f] dark:hover:text-[#120f08]"
    >
      {tool.shortName} ↗
    </a>
  ))}
</div>
```

### 11. [x] RESOLVED [POLISH] Privacy Policy & Server Clock Render a Future / Dynamic "Last Updated" Timestamp
- **Category:** Trust, Copy & Monetization | **Est. Effort:** 5 min
- **Affected URLs:** https://hivly.live/privacy/
- **Summary:** The /privacy/ page renders "Last updated November 24, 2026", matching the server's dynamic build/request date header rather than a fixed legal effective date.
- **Why It Matters:** A Privacy Policy or Terms of Service should display a static, intentional effective date (when the policy text was actually last modified) rather than dynamically formatting new Date() on build or request.
- **How to Fix:**
  - Hardcode a static string for the policy revision date (e.g., "Last updated March 15, 2026") and check your server/container NTP clock.

```tsx
// app/privacy/page.tsx
<p className="text-xs font-medium text-stone-500 dark:text-stone-400">
  Effective Date: March 1, 2026 · Version 2.1
</p>
```

### 12. [ ] OPEN [POLISH] Render-Blocking External Google Fonts CSS Instead of Zero-Network next/font Self-Hosting
- **Category:** Performance & Edge | **Est. Effort:** 10 min
- **Affected URLs:** https://hivly.live/, All Pages
- **Summary:** Both Next.js and Astro pages fetch Bricolage Grotesque and Inter from https://fonts.googleapis.com/css2?family=... at runtime. Self-hosting via next/font/google or @fontsource eliminates 2 external DNS/TLS handshakes (fonts.googleapis.com & fonts.gstatic.com) and improves First Contentful Paint (FCP) and offline PWA caching.
- **Why It Matters:** Since Hivly emphasizes "100% offline-ready" and zero third-party leaks, bundling fonts directly on your own origin removes Google Font requests completely and speeds up cold loads.
- **How to Fix:**
  - Use next/font/google in app/layout.tsx for Next.js routes and @fontsource-variable/bricolage-grotesque + @fontsource-variable/inter in Astro.

```typescript
// app/layout.tsx (next/font)
import { Bricolage_Grotesque, Inter } from 'next/font/google';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});
```

### 13. [ ] OPEN [POLISH] Hardcoded <html class="dark"> Overrides Light OS Preference & Static Theme Toggle aria-label
- **Category:** UX & Information Architecture | **Est. Effort:** 10 min
- **Affected URLs:** https://hivly.live/
- **Summary:** The server HTML ships with <html lang="en" class="dark"> and inline script if(t!=="light"){document.documentElement.classList.add("dark")}, while <meta name="theme-color"> uses prefers-color-scheme media queries. On a Light Mode device, the browser chrome turns cream (#fbf7ec) while the page forces dark mode (#120f08).
- **Why It Matters:** If a user has prefers-color-scheme: light on macOS/iOS, their Safari top bar turns light cream (#fbf7ec) because of the media query, while the website body stays dark (#120f08). Updating the <meta name="theme-color"> dynamically when toggling theme keeps the browser bar in sync.
- **How to Fix:**
  - Update the inline theme script to also sync the <meta name="theme-color"> tag with the active dark/light class.

```javascript
// Theme Sync Inline Script
(function() {
  try {
    var t = localStorage.getItem('hivly:theme');
    var isDark = t !== 'light';
    document.documentElement.classList.toggle('dark', isDark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#120f08' : '#fbf7ec');
  } catch (e) {}
})();
```
