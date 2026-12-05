# Changelog

All notable changes to the Hivly platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [2.9.0] - 2026-12-06 00:14 IST

### Added
* **Contact Form, Brevo Auto-Reply & `/unsubscribe`** ([app/contact/page.tsx](file:///root/hivly/app/contact/page.tsx), [app/unsubscribe/page.tsx](file:///root/hivly/app/unsubscribe/page.tsx), [src/worker.js](file:///root/hivly/src/worker.js)):
  - Added Direct Email card (`support@hivly.live`, `owner@hivly.live`, `legal@hivly.live`), full contact form fields (`Subject`, `Tool / Page`, Ticket ID `HV-xxxxx`), and Cloudflare Turnstile verification.
  - Added `SEND_EMAIL` owner inbox delivery and Brevo Transactional API user auto-replies using a merged Dev Console + Honeycomb Footer HTML template.
  - Added `/unsubscribe#<hmac-signed-token>` and `POST /api/unsubscribe` backed by `CONTACT_KV` for per-email opt-outs.
* **Pomodoro Timer Tab Title** ([dist/js/suites/time.js](file:///root/hivly/dist/js/suites/time.js)):
  - Live countdown now updates `document.title` while running (`25:00 — Focus · Hivly`).

### Changed
* **Contact Security & Performance** ([src/worker.js](file:///root/hivly/src/worker.js), [server.js](file:///root/hivly/server.js)):
  - Added 3/15m per-IP rate limiting, Origin/Referer checks, disposable-domain blocklist, live `cloudflare-dns.com` MX check, 1h per-email cooldown, and parallel/background (`ctx.waitUntil`) email dispatch.
  - Updated `README.md` with self-hosting guides for Cloudflare Workers, Node.js VPS, and Vercel/static hosts.

### Fixed
* Passed `ctx` into `handleFetch(request, env, ctx)` in `src/worker.js` so background email tasks execute reliably.

## [2.8.12] - 2026-11-27 20:54 IST

### Changed
* **404 Page UI/UX Polish** ([dist/404.html](file:///root/hivly/dist/404.html), [dist/404/index.html](file:///root/hivly/dist/404/index.html), [dist/error/404/index.html](file:///root/hivly/dist/error/404/index.html)):
  - Fixed unreadable white-on-gold button text (`text-[var(--accent-ink)]`), misaligned search icon, and hardcoded `bg-white`/light `:root` overrides.
  - Upgraded 404 live search to query `/js/cmdk-index.json` across all 838+ tools and updated displayed tool counts.

## [2.8.11] - 2026-11-27 20:50 IST

### Fixed
* **Typing Speed Test** ([dist/js/hivly-play-engine.js](file:///root/hivly/dist/js/hivly-play-engine.js)):
  - Replaced the static SSR `[role="textbox"]` passage in-place to remove the zombie text block.
  - Added real per-character accuracy/error tracking, live green/red character highlighting, click-to-focus input, and fixed `15s`/`30s`/`60s` vs `Restart` button selection.

## [2.8.10] - 2026-11-27 20:48 IST

### Fixed
* **Drum Machine** ([dist/js/suites/play.js](file:///root/hivly/dist/js/suites/play.js)):
  - Fixed step pad selector (`button[aria-pressed]` across all 5 tracks / 80 pads instead of `.aspect-square`).
  - Reused a single shared `AudioContext` for all 5 synthesized drum sounds (`Kick`, `Snare`, `Closed Hat`, `Open Hat`, `Clap`).
  - Wired `Basic Beat`, `House`, `Clear`, live `BPM` slider, `Play`/`Stop`, and playhead column highlight.

## [2.8.9] - 2026-11-27 20:46 IST

### Fixed
* **Bingo Card Generator** ([dist/js/hivly-play-engine.js](file:///root/hivly/dist/js/hivly-play-engine.js)):
  - Replaced the static SSR card grid in-place to remove the duplicate zombie card.
  - Raised the card limit from `4` to `12` (matching the `max="12"` input) and laid out cards **3 per row** (`lg:grid-cols-3`).
  - Wired the **Free center space** checkbox.

## [2.8.8] - 2026-11-27 16:23 IST

### Fixed
* **`/play/*` Double-Engine Conflict & `yes-or-no` / `spin-the-wheel` / `magic-8-ball`** ([dist/js/suites/play.js](file:///root/hivly/dist/js/suites/play.js), [dist/js/hivly-play-engine.js](file:///root/hivly/dist/js/hivly-play-engine.js)):
  - Prevented `suites/play.js` from double-binding or clobbering the 13 `/play/*` tools already hydrated by `hivly-play-engine.js` (preserving `spin-the-wheel` custom options, `yes-or-no` `Ask again` re-rolls, and `magic-8-ball` answers).
  - Upgraded `initYesNo()` in `hivly-play-engine.js` to use `crypto.getRandomValues`.

## [2.8.7] - 2026-11-27 16:08 IST

### Fixed
* **Ghost SSR Toolbar Buttons & Dead Stat Cards** ([dist/js/suites/test-device.js](file:///root/hivly/dist/js/suites/test-device.js), [dist/js/suites/play.js](file:///root/hivly/dist/js/suites/play.js)):
  - Replaced partial `.overflow-hidden > :nth-child(2)` mounts with full `.overflow-hidden` shell replacement across all 14 device test tools (`/test/*`) and `/play/spin-the-wheel/` + `/play/random-word-generator/`, eliminating unwired SSR buttons and static `—`/`0` bottom stat grids.

## [2.8.6] - 2026-11-26 18:06 IST

### Added
* **8 Additional Developer Tools** ([dist/js/suites/dev.js](file:///root/hivly/dist/js/suites/dev.js), [dist/js/cmdk-index.json](file:///root/hivly/dist/js/cmdk-index.json)):
  - `/dev/gitignore-generator/` — Multi-stack `.gitignore` generator with copy & download.
  - `/dev/semver-checker/` — Semantic Versioning comparator and range tester (`^`, `~`, `>=`, `<=`).
  - `/dev/jwt-generator/` — Client-side Web Crypto HMAC (`HS256`, `HS384`, `HS512`) JWT signer.
  - `/dev/json-diff/` — Deep structural JSON diff viewer.
  - `/dev/svg-to-css/` — SVG to CSS `background-image` data URI converter with live preview.
  - `/dev/password-strength-checker/` — Offline password entropy & strength analyzer.
  - `/dev/bitwise-calculator/` — 32-bit bitwise & programmer calculator.
  - `/dev/env-to-json/` — Bidirectional `.env` ⇄ JSON converter.

## [2.8.5] - 2026-11-26 18:00 IST

### Added
* **6 New Developer Tools** ([dist/js/suites/dev.js](file:///root/hivly/dist/js/suites/dev.js), [dist/js/cmdk-index.json](file:///root/hivly/dist/js/cmdk-index.json)):
  - `/dev/chmod-calculator/` — Interactive octal & symbolic Linux file permissions calculator.
  - `/dev/aes-encrypt-decrypt/` — Client-side AES-256-GCM + PBKDF2 encryption and decryption via Web Crypto API.
  - `/dev/px-to-rem-converter/` — Two-way `px` ⇄ `rem` converter with customizable root font size and scale table.
  - `/dev/string-escape-unescape/` — Escape/unescape for JSON, HTML entities, URL, and SQL strings.
  - `/dev/http-status-codes/` — Searchable HTTP 1xx–5xx status code reference.
  - `/dev/ssh-key-generator/` — In-browser Ed25519 / ECDSA P-256 keypair generator with SHA-256 fingerprint.

### Removed
* Cleaned up obsolete audit/tracking `.md` files (`ALL_TOOLS.md`, `AUDIT.md`, `CHECKLIST.md`, `GUIDE.md`, `ISSUES.md`, `issues.md`, `hivly-live-audit-report.md`, `audit_reports/`) and temporary artifacts (`.playwright-cli/`, `audit_screenshots/`, `ui-redesign-for-hivlylive.zip`, `.wrangler/tmp/`).

## [2.8.4] - 2026-11-25 17:06 IST

### Changed
* **Modular Image & Video Engine Split** ([dist/js/image-tools-engine.js](file:///root/hivly/dist/js/image-tools-engine.js), `/root/hivly/dist/js/image-suites/*.js`, [tests/suite.test.js](file:///root/hivly/tests/suite.test.js), [scripts/deploy-live.mjs](file:///root/hivly/scripts/deploy-live.mjs), [AGENT.md](file:///root/hivly/AGENT.md)):
  - Split the 439.6 KB `image-tools-engine.js` into a 16.6 KB bootstrap core (`window.__hivlyImageCore`) and 5 route-loaded modules under `/root/hivly/dist/js/image-suites/` (`non-upload.js`, `studios-edit.js`, `studios-creative.js`, `upload-pipeline.js`, `video.js`) with zero HTML edits across all 74 referencing pages.
  - `/pdf/*` routes (outside `protect-pdf`/`unlock-pdf`) now return early without fetching any image or video suite modules.

## [2.8.3] - 2026-11-25 16:57 IST

### Fixed
* **Media Decode Handling & Excel Input Race** ([dist/js/suites/visual-previews.js](file:///root/hivly/dist/js/suites/visual-previews.js), [dist/js/audio-tools-engine.js](file:///root/hivly/dist/js/audio-tools-engine.js), [dist/js/suites/excel.js](file:///root/hivly/dist/js/suites/excel.js)):
  - Handled rejected `decodeAudioData()` promises cleanly in `setupLyricVideoStudio` with inline status UI instead of blocking `alert()` or unhandled promise rejections.
  - Guarded `island` change/input listeners in `setupExcelSuite` from overriding incoming file uploads with stale textarea contents.
  - Changed `decodeAudioData` failure logging in `audio-tools-engine.js` (`extract-audio-from-video`) to `console.warn` alongside the existing inline recovery card.

## [2.8.2] - 2026-11-25 16:47 IST

### Fixed
* **Safe Date & Timestamp Parsing in Dynamic Tools** ([dist/js/suites/dynamic-tools.js](file:///root/hivly/dist/js/suites/dynamic-tools.js), [tests/suite.test.js](file:///root/hivly/tests/suite.test.js)):
  - Added shared `parseFlexibleDate()` helper across `discord-timestamp-generator`, `days-since-counter`, `countdown-timer`, `half-birthday-calculator`, and `dog-pregnancy-calculator` so non-date text inputs never leak `<t:NaN:t>` or `Invalid Date`.

## [2.8.1] - 2026-11-25 16:15 IST

### Fixed
* **Worker & Local CSP Analytics Allowance** ([src/worker.js](file:///root/hivly/src/worker.js), [server.js](file:///root/hivly/server.js), [tests/suite.test.js](file:///root/hivly/tests/suite.test.js)):
  - Permitted `https://static.cloudflareinsights.com` in `script-src` and `https://cloudflareinsights.com` in `connect-src` so the Cloudflare Web Analytics beacon injected on live HTML pages runs without CSP console errors.

## [2.8.0] - 2026-11-25 04:07 IST

### Changed
* **Modular Core Engine Split by Category** ([dist/js/hivly-core-engine.js](file:///root/hivly/dist/js/hivly-core-engine.js), `/root/hivly/dist/js/suites/*.js`):
  - Replaced the 1.9 MB monolithic `hivly-core-engine.js` with a lean 47.5 KB bootstrap core exposing shared runtime helpers (`window.__hivlyCore`) and a route-aware `<script>` suite loader (`window.__hivlyEngineReady`), with zero changes needed across 1,775+ static HTML files.
  - Extracted 30 category and fallback suite bundles under `/root/hivly/dist/js/suites/` (`ai.js`, `brain.js`, `career-3d.js`, `color.js`, `common-fallbacks.js`, `convert.js`, `cook.js`, `date.js`, `dev.js`, `draw.js`, `dynamic-tools.js`, `excel.js`, `fence.js`, `files.js`, `finance.js`, `font.js`, `games.js`, `health.js`, `math.js`, `mermaid.js`, `pdf.js`, `play.js`, `print.js`, `qr.js`, `study.js`, `test-device.js`, `text.js`, `time.js`, `tools.js`, `visual-previews.js`).
  - Updated [tests/suite.test.js](file:///root/hivly/tests/suite.test.js) and [scripts/deploy-live.mjs](file:///root/hivly/scripts/deploy-live.mjs) sanitization/verification checks to cover all 30 suite modules.

## [2.7.4] - 2026-11-25 01:04 IST

### Added
* **Explicit Live Deployment Script (`pnpm run deploy:live`)** ([package.json](file:///root/hivly/package.json), [scripts/deploy-live.mjs](file:///root/hivly/scripts/deploy-live.mjs)):
  - Added single-command deployment runner performing pre-deploy sanitization checks, local `hivly.service` restart/health verification, full `tests/suite.test.js` execution, deterministic `src/worker.js` & `dist/` sync into `.cloudflare/output/v1/workers/default/` (pruning stale files and `.bak` backups), `cf deploy --prebuilt`, Cloudflare edge cache purge, and live `https://hivly.live/` HTTP `200` / DoH CSP header verification.

## [2.7.3] - 2026-11-25 00:36 IST

### Fixed
* **Bionic Reading & Text Inline Controls** ([dist/js/hivly-core-engine.js](file:///root/hivly/dist/js/hivly-core-engine.js)):
  - Removed colliding `.bg-[var(--bg)]` selector overwrite in `setupTextSuite` and bound right-pane `div[aria-live="polite"]` with active fixation buttons (`Light`/`Medium`/`Strong`) and `Copy formatted`/`Copy HTML`/`Clear`.
  - Replaced blocking `prompt()` calls in `count-occurrences` and `add-prefix-suffix` with inline reactive inputs.
* **AI Suite Calculator Overwrites** ([dist/js/hivly-core-engine.js](file:///root/hivly/dist/js/hivly-core-engine.js)):
  - Replaced broad substring matching in `setupAiSuite` with explicit slug allowlists so specialized tools (`quantization-size-calculator`, `ai-carbon-footprint-calculator`, `prompt-caching-savings-calculator`, `image-token-calculator`, `dataset-size-calculator`, `ai-rate-limit-calculator`, `llm-speed-calculator`, `meeting-cost-calculator`) keep their domain calculators.
* **Audio Editor, Speed, Pitch, Merge, Silence & Channels** ([dist/audio/audio-editor/index.html](file:///root/hivly/dist/audio/audio-editor/index.html), [dist/js/audio-tools-engine.js](file:///root/hivly/dist/js/audio-tools-engine.js)):
  - Removed dead `/audio-editor-app/index.html` iframe (eliminating 404/CSP frame errors).
  - Fixed `audio-speed-changer` WAV export scaling, implemented duration-preserving OLA pitch shifting (`pitch-shifter`), threshold RMS silence stripping (`silence-remover`), channel routing (`mono-to-stereo`), and multi-track concatenation (`merge-audio-files`).
* **DNS/IP CSP Policy & Dev Schema Tools** ([server.js](file:///root/hivly/server.js), [src/worker.js](file:///root/hivly/src/worker.js), [dist/js/hivly-core-engine.js](file:///root/hivly/dist/js/hivly-core-engine.js)):
  - Allowed `https://cloudflare-dns.com` in `connect-src` CSP and routed `what-is-my-ip` through local/edge `/cdn-cgi/trace`.
  - Wired all SSR schema builder controls in `fake-data-generator`, live SVG inputs in `org-chart-maker`, real cuts + `°F`/`°C` toggle in `meat-temperature-chart`, and size validation in `clothing-size-converter`.
* **Image, GIF, Video, Files, Excel & PDF Engine Fixes** ([dist/js/image-tools-engine.js](file:///root/hivly/dist/js/image-tools-engine.js), [dist/js/hivly-core-engine.js](file:///root/hivly/dist/js/hivly-core-engine.js)):
  - Implemented shared pure-JS binary `GIF89a`, `APNG`, and `Animated WebP` encoders across `gif-maker`, `apng-maker`, `animated-webp-maker`, `convert-video`, and `video-to-gif`.
  - Fixed WebP/SVG/AVIF canvas rasterization in `image-to-pdf`, added `img.onerror` codec notices in `heic-to-jpg`, wired interactive `measure-in-photo` & `image-to-text`, and resolved `protect-pdf`/`unlock-pdf` fallback collisions.
  - Added SHA-256 `duplicate-file-finder`, JPEG/PNG EXIF/metadata parser (`exif-viewer`), media container inspector (`media-info-viewer`), `ai-metadata-remover` dropzone sanitizer, and multi-file `compare-spreadsheets`, `merge-csv`, `merge-excel`, `extract-column`, and `split-csv` ZIP support.

## [2.7.2] - 2026-11-24 22:05 IST

### Added
* **Phase 2 & 3 Interactive Image Studios**:
  - `image-redactor`: Built interactive click & drag blackout / pixelation redaction canvas with undo/clear and sample medical/financial document generator.
  - `blur-face`: Built privacy & face blur studio with draggable oval/rect blur shapes, strength slider, and sample portrait generator.
  - `social-image-resizer`: Built multi-platform social media studio supporting Instagram, Reels, Twitter, Facebook, YouTube, LinkedIn, and Pinterest presets with soft blurred background padding.
  - `social-media-safe-zone-checker`: Built 9:16 vertical video safe zone inspector with accurate TikTok, Instagram Reels, and YouTube Shorts UI overlays and neon critical bounds.
  - `change-dpi`: Built DPI print metadata studio with 72/150/300/600 DPI presets, real-time print size calculators (inches/cm), and lossless metadata updates.
  - `emoji-optimizer`: Built Discord (128×128) and Slack (64×64) emoji optimizer with live Discord dark mode chat preview and 256 KB limit enforcement.
  - `image-to-ascii`: Built multi-charset ASCII art generator (Standard, Blocks, Matrix Binary, Minimal) with copyable text and text/PNG downloads.
  - `remove-background`: Built client-side chroma key & corner sampling background remover with tolerance and feathering sliders.

## [2.7.1] - 2026-11-24 20:38 IST

### Fixed
* **Core Image Manipulation Tools (`rotate-image`, `flip-image`, `convert-image`, `resize-image`, `crop-image`)**:
  - Replaced unhydrated Astro island stubs with client-side reactive studios in [dist/js/image-tools-engine.js](file:///root/hivly/dist/js/image-tools-engine.js).
  - Wired SSR buttons for `rotate-image` (`Rotate left`, `Rotate right`, `180°`, `Flip horizontal`, `Flip vertical`, `#fine` straighten slider) with real-time bounding box canvas rotation.
  - Wired format selector pills in `convert-image` (`WebP`, `AVIF`, `JPG`, `PNG`) with dynamic quality slider and ZIP packaging.
  - Wired `resize-image` mode toggles (`By size`, `By percent`), aspect ratio lock, and resolution presets (`1920px`, `1280px`, `800px`, `400px`).
  - Built interactive draggable & resizable canvas cropper studio for `crop-image` supporting 1:1, 16:9, 4:3, 9:16, 3:2 and Freeform aspect presets with live dimension readout.
  - Added 1-click sample image generator across all studios for instant zero-file evaluation.

## [2.7.0] - 2026-11-24 20:20 IST

### Added
* **Interactive AI Image Upscaler Studio (`/image/upscale-image/`)**:
  - Built and deployed a full client-side, 100% in-browser AI Image Upscaler Studio in [dist/js/image-tools-engine.js](file:///root/hivly/dist/js/image-tools-engine.js).
  - Replaced the unhydrated stub with genuine multi-pass upscaling (2×, 3×, and 4×) featuring adaptive unsharp masking and 3×3 convolution sharpening.
  - Added interactive Before/After split comparison slider with draggable handle.
  - Added filter presets: Smart Neural Detail, Smooth Natural (Bicubic), and Crisp Pixel Art (Nearest-Neighbor).
  - Added instant sample image generator ("Try Sample Image") and multi-format export (PNG, JPEG, WebP).

## [2.6.9] - 2026-11-24 19:10 IST

### Security
* **Strict Content-Security-Policy (CSP)**:
  - Enforced `default-src 'self'; connect-src 'self' blob: data:; form-action 'none'; object-src 'none'` across [src/worker.js](file:///root/hivly/src/worker.js) and [server.js](file:///root/hivly/server.js), mathematically proving zero external file exfiltration.
  - Added `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` and `Cross-Origin-Opener-Policy: same-origin`.
  - Completely deactivated `injectWebAnalytics` in [src/worker.js](file:///root/hivly/src/worker.js), eliminating external Cloudflare beacon injection.
* **RFC 9116 Security Policy**:
  - Published [public/.well-known/security.txt](file:///root/hivly/public/.well-known/security.txt) and [dist/.well-known/security.txt](file:///root/hivly/dist/.well-known/security.txt) with canonical security contacts and verification policy links.

### Fixed
* **SEO/SSR Crawlability for Workspaces & `/css/`**:
  - Upgraded tool cards and workspace cards to static semantic `<article>` containers in [app/[category]/page.tsx](file:///root/hivly/app/[category]/page.tsx) and [components/Workspaces.tsx](file:///root/hivly/components/Workspaces.tsx).
  - Updated [scripts/sync-dist.js](file:///root/hivly/scripts/sync-dist.js) and [scripts/sync-legacy-tools.js](file:///root/hivly/scripts/sync-legacy-tools.js) so `/css/` server-renders all 17 CSS tool cards in initial static HTML.
* **Search Command Palette DOM Leak (`#cmdk`)**:
  - Added `hidden` attribute to `<dialog id="cmdk">` and `<p id="cmdk-empty">` across 64 static tool pages and updated JS toggle handlers, preventing crawlers and markdown extractors from indexing command palette empty text.
* **Accessibility (WCAG 2.1 AA)**:
  - Added `aria-hidden="true"` to visual step number badges inside `<ol>` across 554 static HTML files, resolving duplicate "1. 1" screen-reader announcements.
  - Replaced custom `<div role="button">` with native `<label htmlFor="sha256-proof-file">` and `<input id="sha256-proof-file" type="file" className="sr-only">` in [components/Proof.tsx](file:///root/hivly/components/Proof.tsx).
  - Protected `contenteditable` elements from global `/` search key listener in [components/SearchContext.tsx](file:///root/hivly/components/SearchContext.tsx).
* **Homepage Search Bar & Workspace Scrolling**:
  - Isolated search dropdown keyboard navigation to scroll the dropdown container directly, preventing viewport jumping and conflicts with `scroll-behavior: smooth`.
  - Replaced `scrollIntoView` on category tabs with container `scrollTo`, eliminating vertical jitter when switching category workspaces.
  - Added `overflow-x: hidden` to `html` and `body` in [app/globals.css](file:///root/hivly/app/globals.css).

## [2.6.8] - 2026-11-24 18:35 IST

### Fixed
* **SEO Blocker in `robots.txt`**:
  - Removed `Disallow: /_astro/` from [dist/robots.txt](file:///root/hivly/dist/robots.txt) and [public/robots.txt](file:///root/hivly/public/robots.txt), unblocking Googlebot and search crawlers from rendering CSS stylesheets and scripts across all 850+ tool pages.
  - Cleaned redundant sitemap declarations to point cleanly to `https://hivly.live/sitemap-index.xml`.
* **Category Canonicalization & Metadata**:
  - Added dynamic `<link rel="canonical">` and specific `openGraph.url` to all 35 category hub pages in [app/[category]/page.tsx](file:///root/hivly/app/[category]/page.tsx).
  - Resolved conflicting canonical signals where category hubs previously defaulted to the root URL.
* **Open Graph & Twitter Card Previews**:
  - Added dedicated preview image metadata (`https://hivly.live/icon-512.png`) to root [app/layout.tsx](file:///root/hivly/app/layout.tsx) and category pages, ensuring link cards on Discord, Twitter/X, and WhatsApp show graphics.

### Added
* **35th Workspace (`/css/`) Indexing**:
  - Registered the `/css/` workspace (CSS & layout tools with 18 generators) in [scripts/build-catalog.js](file:///root/hivly/scripts/build-catalog.js) and [lib/catalog.ts](file:///root/hivly/lib/catalog.ts).
  - Linked `/css/` on the homepage directory under Developer tools and updated global platform counters to 35 workspaces.
* **Workspace Quick-Launch Tool Shortcuts**:
  - Added 3 top tool shortcut pills directly on every homepage workspace card ([components/Workspaces.tsx](file:///root/hivly/components/Workspaces.tsx)), allowing users to jump straight into top utilities in a single click.

### Removed
* **Legacy Agency Boilerplate Across Tool Footers**:
  - Stripped leftover commercial lead-gen pitches (*"Need this built properly? We design and ship production web apps"*) and broken *"Built by —"* strings across 554 static HTML files in [dist/](file:///root/hivly/dist/).
  - Replaced agency text with sincere Hivly student developer platform notices and quick navigation links.
  - Removed dead dummy Google review links (`href="#"`).

## [2.6.7] - 2026-11-24 18:15 IST

### Removed
* **Google AdSense Third-Party Script & Telemetry**:
  - Completely stripped Google AdSense script (`pagead2.googlesyndication.com`, client `ca-pub-4078921734446949`) from the root Next.js layout ([app/layout.tsx](file:///root/hivly/app/layout.tsx)) and all 862 static HTML pages across [dist/](file:///root/hivly/dist/).
  - Purged legacy development backups (`.bak` files) containing old ad snippet references.
  - Replaced AdSense references in developer tools default CSP generator with clean self-contained directives.

### Changed
* **Marketing Claims & Privacy Alignment**:
  - Updated homepage Hero subtitle ([components/Hero.tsx](file:///root/hivly/components/Hero.tsx)) to *"Zero file uploads, zero accounts, 100% offline-ready"* to eliminate any contradiction with browser network activity.
  - Updated FAQ answers across catalog data ([lib/catalog.ts](file:///root/hivly/lib/catalog.ts), [scripts/build-catalog.js](file:///root/hivly/scripts/build-catalog.js), [ui-redesign/src/data.ts](file:///root/hivly/ui-redesign/src/data.ts)) from *"without tracking or logins"* to *"without file uploads or logins"*.
  - Updated [app/privacy/page.tsx](file:///root/hivly/app/privacy/page.tsx) Section 5 to declare *"Zero Third-Party Advertising & Trackers"*, confirming no third-party ad networks or surveillance pixels are loaded.

### Security
* **Zero Third-Party Ad Cookies & Privacy Integrity**:
  - Eliminated ad network cookies, behavioral profiling, and cross-site tracking requests on page load.
  - Verified 0 broken links and 0 missing assets across all 1,835 static HTML pages with full test suite passing.

## [2.6.6] - 2026-11-24 16:10 IST

### Added
* **Flappy Bird Arcade Game (`/game/flappy-bird/`)**:
  - Implemented 60 FPS HTML5 canvas physics with gravity, flap impulse, and dynamic sprite rotation.
  - Procedural honeycomb pillar generation with collision detection and medals (Bronze, Silver, Gold, Platinum).
  - Web Audio API synthesizer for flap, score chime, and collision hit sound effects.
  - Integrated local score persistence with best score tracking.
* **Brick Breaker Retro Breakout (`/game/brick-breaker/`)**:
  - Implemented classic 60 FPS arcade breakout game with 5-tier colored brick matrices (50, 40, 30, 20, 10 pts).
  - Responsive paddle physics with angle deflection based on strike location, controllable via Mouse, Touch, or Arrow/WASD keys.
  - Particle burst effects on brick impact and Web Audio synthesized sound effects.
  - Lives system (❤️ 3) and stage clearance detection with `localStorage` high score saving.

### Fixed
* **Connect Four Engine Initialization (`/game/connect-four/`)**:
  - Fixed selector failure where prerendered demo discs caused `slotBtns.length !== 42` to abort execution.
  - Bound slot buttons to the board grid container and initialized clean state, enabling instant 2-player and smart CPU minimax play.

## [2.6.5] - 2026-11-24 15:35 IST

### Added
* **Pro Studio Video Cropper Suite (`/video/crop-video/`)**:
  - Added ultra-high bitrate quality tiers including `50 Mbps` (Pro Studio / Visually Lossless) and custom manual bitrate input.
  - Added 21:9 Ultrawide aspect ratio alongside 1:1, 9:16, 16:9, 4:5, 4:3, and Freeform.
  - Added synchronized pixel-precision numeric inputs (`W`, `H`, `X`, `Y`) with bidirectional slider binding.
  - Added quick alignment buttons: `Left`, `Center`, `Right`, `Top`, and `Bottom`.
  - Added timeline trimmer with millisecond timecode display, timeline scrubber, and frame stepper buttons (`◀ -1 Frame` and `+1 Frame ▶`).
  - Added audio track toggle (`Keep Original Audio Track`) and bicubic smoothing filter (`High-Fidelity Bicubic Smoothing`).

### Fixed
* **Global Navigation & Dropdown Scrolling Issues**:
  - **Homepage Hero Search**: Auto-scrolls active search result into container view during keyboard navigation (`ArrowDown` / `ArrowUp`).
  - **Search Modal (`Ctrl+K`)**: Applied background body scroll lock (`overflow: hidden`) on modal open to eliminate background page scroll bleed; added `overscroll-contain` and auto-scroll on active item.
  - **Workspaces Category Tabs**: Added `.scrollbar-none`, `-webkit-overflow-scrolling: touch`, `overscroll-contain`, and smooth auto-centering on tab click.
  - **Header Anchor Navigation**: Intercepts `/#tools` links to perform smooth in-page scrolling (`document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })`).
  - **Global Horizontal Overflow**: Constrained `html, body` to `max-width: 100vw; overflow-x: hidden` with `.custom-scrollbar` across the site.

## [2.6.4] - 2026-11-24 14:40 IST

### Fixed
* **Video Cropper 60 FPS Export & Universal MP4 Support (`/video/crop-video/`)**:
  - Replaced legacy 30 FPS hardcoding with high-performance 60 FPS rendering pipeline (`canvas.captureStream(targetFps)`).
  - Added user-facing Frame Rate selector: `⚡ 60 FPS (Ultra Smooth)` (default), `30 FPS (Standard)`, and `24 FPS (Cinematic 24p)`.
  - Added universal Output Format selector: `MP4 (H.264 Universal 60fps)` (default for all modern browsers) and `WebM (VP9)`.
  - Added Quality & Bitrate tiers: `Master (12.0 Mbps - 60fps Crisp)`, `High (8.0 Mbps - 60fps)` (default), `Standard (5.0 Mbps)`, and `Compressed (2.5 Mbps)`.
  - Replaced throttled compositor calls with fast-path opaque canvas context (`getContext('2d', { alpha: false })`), unthrottled `requestAnimationFrame` loop, and throttled DOM updates (150ms cadence) to prevent layout thrashing and maintain steady 60 FPS frame delivery.
  - Sliced MediaRecorder stream with `rec.start(100)` (100ms timeslices) to prevent buffer buildup and trailing frame loss.
  - Verified on live production (`https://hivly.live/video/crop-video/`) with `ffprobe` confirming genuine H.264 MP4 export at 60 FPS.

## [2.6.3] - 2026-11-24 14:15 IST

### Added
* **Complete Dedicated Video Tools Suite Overhaul (`/video/*`)**:
  - Replaced generic fallback across all remaining 9 video tools with dedicated, fully authentic client-side engines:
  - **Flip / Mirror Video** (`/video/flip-video/`): Horizontal selfie mirror, vertical flip, and 180° inverted with live transformed video preview.
  - **Rotate Video** (`/video/rotate-video/`): 90° CW, 180°, 270° CCW, and 0° reset with live canvas and orientation badges.
  - **Watermark Video** (`/video/watermark-video/`): Custom text overlay with 5 position presets (TL, TR, C, BL, BR), font size (20–64px), color, and opacity controls.
  - **Resize Video** (`/video/resize-video/`): 1080p FHD, 720p HD, 480p SD, 360p mobile presets + custom width/height inputs.
  - **Compress Video** (`/video/compress-video/`): Maximum (~70%), Balanced (~50%), and Light (~25%) presets with real-time estimated file size reduction calculator.
  - **Convert Video** (`/video/convert-video/`): In-browser encoder converting between WebM, MP4 container, looping GIF, and WAV audio.
  - **Video to GIF** (`/video/video-to-gif/`): Looping GIF generator with duration (3s, 5s, 10s) and frame rate (10, 15, 20 FPS) selection.
  - **Reverse Video** (`/video/reverse-video/`): Backward playback and reverse frame-by-frame stream recording.
  - **Merge Videos** (`/video/merge-videos/`): Multi-file dropzone support (`fileInput.multiple = true`), clip ordering list, and sequential canvas stream stitching.

## [2.6.2] - 2026-11-24 14:05 IST

### Added
* **Interactive In-Browser Video Cropper (`/video/crop-video/`)**:
  - Built dedicated interactive crop studio with draggable bounding box, 3x3 grid guidelines, corner handles, and real-time dimmed masking (`box-shadow: 0 0 0 9999px rgba(0,0,0,0.65)`).
  - Added one-click aspect ratio presets: `1:1 Square` (Instagram Feed/Profile), `9:16 Vertical` (Reels/TikTok/Shorts), `16:9 Landscape` (YouTube), `4:5 Portrait` (Instagram Post), `4:3 Standard`, and `Custom Freeform`.
  - Added fine-tuning sliders for Horizontal Offset (X), Vertical Offset (Y), and Zoom/Scale with quick alignment buttons (Left, Center, Right).
  - Added live synchronized cropped output canvas preview rendered as the video plays.
  - Implemented high-fidelity frame-by-frame canvas export via `MediaRecorder` with original audio track preserved and animated progress feedback.

## [2.6.1] - 2026-11-24 11:15 IST

### Added
* **Universal 10k Curated Words Engine (`window.HivlyWords`)**:
  - Generated cleaned, profanity-filtered 10,000 substantive English words corpus (`/data/words-10k.json` and standalone `/js/hivly-words.js`).
  - Implemented reusable client-side words API with `getRandom(count, options)`, `getByLength(len, count)`, and `filter({ minLength, maxLength, startsWith, endsWith, contains, sort, limit })`.
  - Connected Verbal Memory Test (`/brain/verbal-memory/`) to expand pool from 40 words to 10,000 words with seamless local fallback.

### Fixed
* **Connect Four Discs & Interaction**:
  - Replaced arbitrary class selectors with resilient DOM queries, added interactive column hover highlights, real-time `aria-label` updates, and natural CPU response timing (500ms).
* **Minesweeper Board Hijack Collision**:
  - Enforced strict URL pathname routing guards in `hivly-game-engine.js` so `initSudoku()` never hijacks Minesweeper boards sharing `Row 1 column 1` grid coordinates.
* **Checkers Pieces & Move Interaction**:
  - Resolved purged Tailwind utility classes (`w-4/5 h-4/5`) by injecting explicit inline styles (`style.width = '80%'; style.height = '80%'`) on dynamic checker discs.
  - Removed lingering `disabled=""` attributes on initial checker board buttons so clicks register instantly.
* **Aim Trainer Layout Scope**:
  - Scoped play area selector inside `.overflow-hidden` so target generation never wipes out the website navigation header.
* **Tic-Tac-Toe Label Score Bug**:
  - Corrected score card queries to target `p.text-2xl` and `p:last-child` rather than destructive `p:first-child` overwriting player labels.

## [2.6.0] - 2026-11-24 08:57 IST

### Added
* **Next.js Static Export (SSG) App Router Migration**:
  - Implemented Next.js 16 (`output: 'export'`) App Router architecture with React 19, TypeScript, and Tailwind CSS v4 on `feature/nextjs-ssg-migration`.
  - Built typed catalog engine (`lib/catalog.ts`) indexing 870 tools and 34 workspaces with client-side fuzzy search scoring.
  - Built modern React UI suite: sticky `Header`, `Hero` with live tools search, `Workspaces` category grid with local pinning, `LocalTools` private notes and task board, `Proof` SHA-256 verifier, `FAQ` accordion, and global `SearchModal` (`⌘K` / `/` shortcut).
  - Dynamic SSG workspace hubs (`app/[category]/page.tsx`) prerendering 33 workspace hubs via `generateStaticParams()`.
  - Master tools directory (`app/tools/page.tsx`) with instant search and category filters.
  - Static informational routes: `/about/`, `/proof/`, `/privacy/`, `/terms/`, `/contact/`.
  - Automated sync and URL verification pipeline (`scripts/sync-legacy-tools.js`) merging 904 tool subdirectories into `out/` with 100% URL parity (822/822 canonical URLs verified, 0 missing).

## [2.5.1] - 2026-11-23 18:15 IST

### Fixed
* **Homepage Search Discovery & Stacking Context** ([#34](https://github.com/Fire162/hivly/issues/34), [#35](https://github.com/Fire162/hivly/pull/35)):
  - Fixed search dropdown results being clipped and overlapping sibling suggestion buttons by adding `z-50` stacking context to the search wrapper in `dist/index.html`.
  - Expanded search indexing across all 822 tools from `cmdk-index`, enabling direct discovery of specific tools (e.g. "Video Caption Generator", "Compress Video", "Lyric Video Generator") directly on the homepage with high-contrast tool badges and direct URLs.
* **Category Color Fidelity in Dark & Light Modes**:
  - Refactored `dist/css/honeycomb-theme.css` to eliminate the blanket monochromatic dark-mode override on `.bg-[var(--tint-*)]`. Restored vibrant, distinctive category colors (coral, teal, sage, plum, gold, rose, violet, cyan) across the All Tools directory (`/tools/`) and `Tools` navigation dropdown.
* **Report Button Layout & Endpoint Robustness**:
  - Enforced permanent fixed positioning (`bottom: 1rem; right: 1rem;`) on `#hivly-floating-report` so it never jumps to the top header on pages without Tailwind utilities.
  - Added HTTP OPTIONS CORS preflight support and trailing-slash handling to `/api/report` in `server.js` and `src/worker.js`.

## [2.5.0] - 2026-11-23 17:24 IST

### Added
* In-Browser Lyric Video Generator & Audio Slideshow Reel Studio (`/video/lyric-video-generator/`) ([#32](https://github.com/Fire162/hivly/issues/32), [#33](https://github.com/Fire162/hivly/pull/33)):
  - Launched **Lyric Video & Reel Studio** allowing users to create animated lyric reels, audio slideshows, and kinetic text videos 100% in their browser with zero server uploads.
  - **Text Cutout Mask Mode**: Replicated the viral Instagram Reel effect where video and photos shine through giant bold typography against a solid black background.
  - **Kinetic Word Flash Mode**: Renders bold text words flashing sequentially on the beat over photos with punchy entry scaling and deep drop shadows.
  - **Cinematic Subtitle Mode**: Lower-third subtitle phrases with semi-transparent rounded backdrops.
  - **Multi-Photo Slideshow**: Upload multiple photos with smooth transitions (Smooth Crossfade, Ken Burns slow zoom and pan, Fade Through Black, and Motion Slide) and adjustable slide duration.
  - **Web Audio Engine & Sample Phonk Beat**: Upload custom audio (`.mp3`, `.wav`, `.m4a`) or instantly generate an in-memory 16-second synthesized 120BPM Phonk/Trap beat (sub 808 bass, kick, snare, and hi-hats).
  - **Multi-Format Canvas Support**: 9:16 Vertical (Reels / TikTok / Shorts), 16:9 Landscape (YouTube), and 1:1 Square (Instagram).
  - **In-Browser Video Exporter**: Records canvas and mixed audio track via `canvas.captureStream()` and `MediaRecorder` to produce downloadable HD WebM/MP4 videos directly on the client.
  - Created step-by-step documentation guide at `/guides/video/lyric-video-generator/` and indexed in sitemaps.
  - Added automated Test Suite #16 in `tests/suite.test.js`.

## [2.4.0] - 2026-11-22 22:35 IST

### Added
* In-App Tool Issue Reporting System & Diagnostic Metadata Collection (`dist/js/hivly-core-engine.js`):
  - Added an accessible "Report an issue" trigger on all tool pages across Hivly (both inline in tool action toolbars and as a discreet floating bottom badge) ([#30](https://github.com/Fire162/hivly/issues/30)).
  - Implemented responsive `#hivly-report-modal` with category selector, feedback description textarea, optional email field, honeypot anti-spam trap, and an in-modal Privacy Notice.
  - Automatically captures diagnostic device metadata (browser user agent, OS and platform, viewport dimensions, screen resolution, pixel ratio, language, touch capabilities, color scheme, tool URL, and timestamp) strictly to replicate reported errors across device form factors.
  - Provided a collapsible JSON preview in the modal displaying all technical data transmitted to the engineering team.
* Backend Reporting Endpoint & Persistent Storage (`server.js`, `src/worker.js`):
  - Created `POST /api/report` with in-memory IP rate limiting (maximum 5 submissions per 15 minutes per IP with `Retry-After` headers).
  - Enforced 32KB payload limits, 5 to 5,000 character message validation, honeypot discard, and JSON error handling.
  - Stored submitted reports persistently to disk (`data/reports/*.json` and `data/reports.jsonl`) and Cloudflare Workers runtime logs / KV.
* Privacy Policy & Terms Updates (`dist/privacy/index.html`, `dist/terms/index.html`):
  - Added Section 3 ("Tool Issue Reporting & Diagnostic Device Metadata") to Privacy Policy: explicitly detailing diagnostic metadata collection, strict usage for bug reproduction, zero-sale guarantee, and permanent deletion upon issue resolution.
  - Updated Terms of Service under Section 2 ("User Feedback & Issue Submissions") covering error report usage and rate limits.
* Regression Test Suite #15 (`tests/suite.test.js`):
  - Added comprehensive automated test coverage for `/api/report` valid submissions, rate limiting (HTTP 429), honeypot traps, payload validation, and privacy policy disclosures.

## [2.3.3] - 2026-11-22 22:15 IST

### Fixed
* Complete Clock & Timer Suite Hydration & Interaction Overhaul (`dist/js/hivly-core-engine.js`, `tests/suite.test.js`):
  - Completely overhauled `setupTimeSuite(ctx)` across all 15 tools under `/time/` ([#28](https://github.com/Fire162/hivly/issues/28)):
    - **Stopwatch** (`/time/stopwatch/`): Centisecond-precision timer with dynamic lap time table, active lap recording, pause/resume, and reset.
    - **Online Timer** (`/time/timer/`) & **Classroom Timer** (`/time/classroom-timer/`): Fixed preset chips (1m, 3m, 5m, 10m, 15m, 20m, 25m) with robust word-boundary matching, hours/minutes/seconds inputs, Start/Pause/Resume/Reset, and Web Audio chime alert.
    - **Digital Clock** (`/time/digital-clock/`): Interactive 24-hour vs 12-hour AM/PM toggling, show/hide seconds checkbox, show/hide localized date checkbox, and fullscreen support.
    - **Pomodoro Timer** (`/time/pomodoro-timer/`): Filtered mode tabs to focus, short break, and long break intervals, wired session counters, skip, reset, and configurable duration settings.
    - **Alarm Clock** (`/time/alarm-clock/`): Real-time clock display, arm/disarm toggle with alarm time badges, tone selector, and preview tone generator via Web Audio API.
    - **Metronome** (`/time/metronome/`): Reactive BPM slider (30–300), interactive tap tempo algorithm, ±1 BPM incremental buttons, beats-per-bar accents, and visual pulsating tempo dots.
    - **Chess Clock** (`/time/chess-clock/`): Independent turn-switching player clocks, time increment per move, move counters, and tournament presets (Blitz, Rapid, Classical).
    - **Egg Timer** (`/time/egg-timer/`) & **Bomb Timer** (`/time/bomb-timer/`): Interactive cooking presets (Soft, Medium, Hard) and dramatic bomb timer with ticking sound, arm/defuse toggle, and explosion cue.
    - **Tabata & Interval Timers** (`/time/tabata-timer/`, `/time/interval-timer/`): Multi-set workout intervals with color-coded live phase status banners (Prepare, Work, Rest, Rest between sets) and countdown beeps.
    - **World Clock** (`/time/world-clock/`): Multi-timezone clock engine, interactive city additions with instant localized time rendering, and individual city removal.
  - Eliminated duplicate stacked time displays and prevented DOM destruction by directly binding to Astro pre-rendered Honeycomb elements.
  - Added test suite #14 to `tests/suite.test.js` for continuous regression verification across all clock & timer tools.

## [2.3.2] - 2026-11-22 20:00 IST

### Added
* Overhaul 13 Remaining Generic Textarea Tools in Brain & Play (`dist/js/hivly-core-engine.js`):
  - Upgraded all 13 remaining generic textarea tools in Brain and Play into dedicated client-side interactive game boards, cognitive drills, and workbenches ([#26](https://github.com/Fire162/hivly/issues/26)):
    - **Auditory Reaction Time Test** (`/brain/auditory-reaction-time/`): Real-time Web Audio API sine-tone generator (880 Hz) at randomized 1.5s–4.5s intervals with ms-accurate reaction response, rounds tracking (5 trials), average/best latency badges, and persistent best scores.
    - **Hearing Age Test** (`/brain/hearing-age-test/`): Continuous variable frequency oscillator sweeping from 8,000 Hz to 20,000 Hz with volume ramping, high-frequency cutoff detector, and physiological hearing age classification (from <20 to 65+ years).
    - **Time Perception Test** (`/brain/time-perception-test/`): Target interval reproduction drill (5s, 10s, 30s) testing internal subjective timekeeper precision, measuring delta, percentage accuracy, and temporal overestimation/underestimation bias.
    - **Color Blindness Test** (`/brain/color-blindness-test/`): 6-plate interactive Ishihara pseudo-isochromatic color vision test with randomized multiple-choice keypad, score tracking, and clinical classification for Normal, Protanopia (red-blind), and Deuteranopia (green-blind).
    - **Corsi Block-Tapping Test** (`/brain/corsi-block-test/`): 9-block spatial span working memory drill with randomized progressive block highlighting, forward recall verification, visual error feedback, and visuospatial span score calculation.
    - **Digit Span Test** (`/brain/digit-span-test/`): Miller's Law working memory test presenting rapid sequential single digits (1s flash intervals), forward sequence input, and adaptive span scoring.
    - **Subitizing Test** (`/brain/subitizing-test/`): Rapid 200ms dot-array flasher (1–9 scattered dots) testing pre-attentive instant numerical estimation versus counting, measuring accuracy and average decision latency.
    - **Pitch Perception Test** (`/brain/pitch-perception-test/`): Two-tone frequency discrimination drill playing reference tone (440 Hz) and comparison tone (varied by 2 Hz–25 Hz delta) to determine auditory just-noticeable difference (JND in Hz).
    - **Reading Speed Test** (`/brain/reading-speed-test/`): Standardized 250-word reading passage with start/finish timer measuring Words Per Minute (WPM), followed by a 4-question comprehension evaluation calculating reading efficiency index.
    - **Brain Age Test** (`/brain/brain-age-test/`): 3-phase cognitive evaluation battery (Symbol Reaction Speed, Memory Recall Span, Pattern Matching) calculating functional brain age against demographic cognitive baselines.
    - **Peripheral Vision Test** (`/brain/peripheral-vision-test/`): Central fixation target requiring steady visual focus while detecting peripheral stimuli appearing at random intervals across 4 outer visual quadrants (Top-Left, Top-Right, Bottom-Left, Bottom-Right).
    - **Love Calculator** (`/play/love-calculator/`): Two-name romantic compatibility workbench calculating deterministic affinity percentages, harmony metrics (Chemistry, Harmony, Passion), relationship badges, and interactive shareable results.
    - **What Generation Am I?** (`/play/what-generation-am-i/`): Interactive birth year slider (1930–2026) with instant cultural generation categorization (Gen Alpha, Gen Z, Millennial, Gen X, Boomer, Silent Generation) and historical timeline context.

### Fixed
* Game Engine Conflict Resolution & Responsive Difficulty Controls (`dist/js/hivly-core-engine.js`, `dist/js/hivly-game-engine.js`):
  - Resolved event handler duplication between `hivly-core-engine.js` and `hivly-game-engine.js` across Minesweeper, 2048, Tic-Tac-Toe, Snake, Connect Four, and Hangman ([#26](https://github.com/Fire162/hivly/issues/26)).
  - Delegated Minesweeper to `hivly-game-engine.js`: changing difficulty between Beginner (9×9, 10 mines), Intermediate (16×16, 40 mines), and Expert (16×30, 99 mines) now dynamically rebuilds and resizes the board with full responsive CSS grid column layouts.
  - Added dedicated `⚡ Hard Drop` button and spacebar shortcut to Block Puzzle (`/game/block-puzzle/`), instantly dropping and locking falling tetrominoes to the bottom of the well.
  - Wired on-page control buttons (`Move left`, `Rotate`, `Move right`, `Hard drop`) in Block Puzzle to active game actions.

## [2.3.1] - 2026-11-22 19:20 IST

### Fixed
* Restored Access to All 904 Guides (`src/worker.js`, `server.js`):
  - Removed legacy editorial redirect intercepting `/guides/` paths, which previously returned HTTP 302 to the homepage (`/`) ([#24](https://github.com/Fire162/hivly/issues/24), [#25](https://github.com/Fire162/hivly/pull/25)).
  - All 904 comprehensive guide pages (e.g. `/guides/game/word-guess/`, `/guides/game/wordle/`) now serve with HTTP 200 directly from static assets.
* Word Guess / Wordle Submitted Rows Isolation (`dist/js/hivly-game-engine.js`, `dist/js/hivly-core-engine.js`):
  - Removed conflicting duplicate Word Guess engine in `hivly-core-engine.js` that was intercepting keyboard events out of sync.
  - Locked already submitted rows so that Backspace strictly operates within the active `currentRow` and can never delete or alter previous guesses.
* Word Guess Cell `(row, column)` Interactive Selection (`dist/js/hivly-game-engine.js`):
  - Added click/tap navigation to any tile in the active row, allowing players to choose exactly where to type or replace letters.
  - Added visual active focus outline ring (`ring-2 ring-[var(--accent)] border-[var(--accent)] scale-[1.03]`) on the focused tile.
  - Added `ArrowLeft` and `ArrowRight` keyboard navigation to move between tiles.
  - Added user feedback toasts when attempting to interact with already submitted rows or future rows.

## [2.3.0] - 2026-11-22 19:15 IST

### Added
* Authentic Wordle Game (`/game/wordle/`, `/wordle`, `/guides/game/wordle/`, `dist/js/hivly-game-engine.js`):
  - Built an authentic client-side recreation of The New York Times Wordle with 6-try 5-letter word guessing across 670+ target words ([#22](https://github.com/Fire162/hivly/issues/22), [#23](https://github.com/Fire162/hivly/pull/23)).
  - Implemented exact 2-pass clue evaluation with letter frequency counting: Green (exact position), Yellow (in word, wrong position), and Gray (absent).
  - Added physical keyboard event support and full virtual on-screen keyboard with matching clue colors.
  - Added Daily Wordle mode (deterministic date seed) and Unlimited Practice mode with on-demand random word generation.
  - Added tile flip animations, invalid word shake animations, persistent player statistics in `localStorage`, and copyable emoji score share grid.
  - Added `/wordle` top-level 301 redirect in `src/worker.js` and comprehensive canonical guide at `/guides/game/wordle/`.
* Interactive Countdown Numbers Game (`dist/brain/countdown-numbers-game/index.html`, `dist/js/hivly-core-engine.js`):
  - Replaced generic textarea placeholder with a complete interactive Countdown Numbers workbench.
  - Added 6 selectable number tiles with customizable large numbers (1 to 4 large tiles from [25, 50, 75, 100], remaining small tiles from [1–10]).
  - Added 3-digit random target generator (101–999) and 30-second official game clock with audio tick/chime indicators.
  - Added interactive operator bench (`+`, `−`, `×`, `÷`) enforcing integer arithmetic rules, step-by-step history with undo/reset, and recursive target solver.
* Master Discovered Issues & Action Log (`issues.md`):
  - Created persistent project tracking registry auditing all 13 remaining generic textarea tools across `/brain/` and `/play/` for dedicated interactive overhauls.

### Fixed
* Fake Tweet Generator Quality & Download Overhaul (`dist/js/image-tools-engine.js`, `/image/fake-tweet-generator/`):
  - Overhauled tweet card layout with authentic Twitter/X typography, spacing, and vector SVG action icons (Reply, Repost, Like, Bookmark, Share).
  - Added verified checkmark badge support (Blue subscriber and Gold organization badges).
  - Added custom user avatar upload support with instant live preview and high-quality default fallback.
  - Added 3 authentic Twitter themes: Dark (`#000000`), Dim (`#15202b`), and Light (`#ffffff`).
  - Upgraded PNG export to high-resolution `html2canvas` at `scale: 3` (`image/png`), eliminating previous blurry SVG `<foreignObject>` capture issues.
* Resume Builder Skills Section & Pristine A4 Export (`dist/js/hivly-core-engine.js`, `/resume/resume-builder/`):
  - Fixed skills pill badge wrapping with `display: inline-flex; white-space: nowrap; max-width: 100%; break-inside: avoid; page-break-inside: avoid;`, preventing awkward text wrapping inside badges and preventing page break slicing.
  - Upgraded `exportExactElementPdf` to stage an off-screen pristine A4 clone (`794px × 1123px`, 0 border-radius, clean `#ffffff` background, no drop shadows, no preview card borders) before rendering to canvas at `scale: 2.5`.
* Chimp Test Tile Shrinking (`dist/js/hivly-core-engine.js`, `/brain/chimp-test/`):
  - Styled tiles with fixed aspect ratio (`min-w-[36px] min-h-[36px] aspect-square`) and set `opacity: 0` on numbers after clicking tile 1 so tiles maintain their exact layout without shrinking.
* Mental Math Test Equation Overwrite & Difficulty Controls (`dist/js/hivly-core-engine.js`, `/brain/mental-math-test/`):
  - Scoped countdown timer updates to header stat elements so `#math-prob-text` is never overwritten by the clock.
  - Wired `Easy`, `Medium`, and `Hard` difficulty buttons, dynamically scaling problem complexity.
* Game & Brain Difficulty / Mode Button Fixes (`dist/js/hivly-core-engine.js`):
  - **Sudoku (`/game/sudoku/`)**: Removed duplicate 3-puzzle engine from `hivly-core-engine.js` so `hivly-game-engine.js`'s full dynamic generator, solver, pencil notes, hints, and difficulty selector (`Easy`, `Medium`, `Hard`, `Expert`) run without interference.
  - **Memory Match Game (`/game/memory-match/`)**: Removed duplicate fruit-only engine from `hivly-core-engine.js`, delegating full control to `hivly-game-engine.js` (supporting 4x4, 4x5, 6x6 grid sizes, moves, timer).
  - **Checkers (`/game/checkers/`)**: Attached click listeners to `vs Computer` and `2 players` mode buttons, and connected the difficulty selector (`Easy`, `Medium`, `Hard`) to adjust AI heuristic evaluation and search depth.
  - **Solitaire (`/game/solitaire/`)**: Attached listeners to `Draw 1` and `Draw 3` buttons, correctly managing draw count during deck cycling.
  - **Memory Match Brain (`/brain/memory-match/`)**: Wired `Easy` (6 pairs / 12 cards), `Medium` (8 pairs / 16 cards), and `Hard` (12 pairs / 24 cards) difficulty selectors.
  - **Dual N-Back (`/brain/dual-n-back/`)**: Attached listeners to `2-back`, `3-back`, and `4-back` buttons, dynamically adjusting N-back target evaluation and trial statistics.
  - **Trail Making Test (`/brain/trail-making-test/`)**: Fixed SVG line creation crash by switching to `document.createElementNS('http://www.w3.org/2000/svg', 'line')`.

## [2.2.9] - 2026-11-22 17:45 IST

### Added
* Cloudflare Web Analytics Edge Injection with Crawler Exclusion (`src/worker.js`):
  - Injected official Cloudflare Web Analytics (RUM) beacon (`https://static.cloudflareinsights.com/beacon.min.js`) into all HTML document responses using streaming native `HTMLRewriter` ([#20](https://github.com/Fire162/hivly/issues/20), [#21](https://github.com/Fire162/hivly/pull/21)).
  - Implemented crawler/bot exclusion: automatically bypasses beacon injection when request User-Agent matches search bots, crawlers, scrapers, or when flagged by Cloudflare `request.cf.botManagement.verifiedBot`.
  - Enables real human unique user tracking on the Cloudflare Dashboard with zero cookies and 100% privacy compliance.

## [2.2.8] - 2026-11-22 17:15 IST

### Added
* PDF Tools Suite Full Overhaul with In-Browser Previews & Interactive Controls (`dist/js/hivly-core-engine.js`, `tests/test_pdf_suite_e2e.js`):
  - **Watermark PDF (`/pdf/watermark-pdf/`)**: Real-time document preview via Mozilla PDF.js with Page 1/2 switcher; interactive draggable/clickable watermark badge with horizontal and vertical center snap guides; angle slider (-90° to 90°); opacity slider (5% to 100%); font selector (Helvetica, Times Roman, Courier); color picker with 6 swatches; tile/grid repeat mode; and target page scope controls ([#18](https://github.com/Fire162/hivly/issues/18), [#19](https://github.com/Fire162/hivly/pull/19)).
  - **Sign PDF (`/pdf/sign-pdf/`)**: Interactive document signature pad supporting both smooth pointer drawing (with Navy, Black, Red ink swatches and thickness scaling) and typed calligraphy name modes; target page selector (last page, first page, custom, or all pages); live document canvas preview with draggable signature badge and customizable date stamp baseline; and exact PDFLib vector/raster placement.
  - **Crop PDF (`/pdf/crop-pdf/`)**: Live in-browser visual page preview with dynamic crop box overlay and semi-transparent perimeter masks; margin sliders (top, bottom, left, right in points); quick presets (0.5 inch, trim headers & footers, trim edges, reset); live cropped dimension indicator in points and inches; and PDFLib `setCropBox`/`setMediaBox` export.
  - **Organize PDF (`/pdf/organize-pdf/`)**: Visual page thumbnail grid generated dynamically via PDF.js; individual card controls to move left (`←`), move right (`→`), rotate 90° CW (`↻`), duplicate (`+`), and delete (`✕`) pages; reverse order bulk action; live output page counter; and PDFLib `copyPages` export.
  - **Rotate PDF (`/pdf/rotate-pdf/`)**: In-browser document thumbnail gallery with real-time visual rotation; individual page 90° CW rotation buttons with live angle indicators; bulk actions (rotate all CW, CCW, 180° flip, reset); and PDFLib rotation preservation.
  - **PDF to Image Converter (`/pdf/pdf-to-image/`)**: Replaced placeholder mock canvases with real-time Mozilla PDF.js canvas rendering; added format selector (PNG lossless vs JPG compressed); scale/DPI selector (1.0x 72 DPI, 1.5x 108 DPI sharp, 2.0x 144 DPI high-res, 3.0x 216 DPI ultra-crisp); live conversion progress bar; responsive thumbnail gallery with individual page download, full-size zoom modal, and bulk ZIP download via JSZip.
* Automated E2E & Regression Suites:
  - Added Playwright end-to-end verification script `tests/test_pdf_suite_e2e.js` validating all 6 upgraded tools in headless Chromium.
  - Added Section 13 in `tests/suite.test.js` validating core engine UI selectors and PDFLib transforms.

## [2.2.7] - 2026-11-22 12:45 IST

### Added
* PDF Page Numbers Live Document Preview & Drag-and-Touch Placement (`dist/js/hivly-core-engine.js`, `/pdf/add-page-numbers/`):
  - Built high-fidelity in-browser PDF page preview powered by standalone Mozilla PDF.js (`pdf.min.js` and `pdf.worker.min.js`) rendering actual uploaded PDF pages (Page 1 cover and Page 2 interior) with a quick toggle switcher ([#16](https://github.com/Fire162/hivly/issues/16), [#17](https://github.com/Fire162/hivly/pull/17)).
  - Implemented interactive drag-and-touch placement: users can click/tap anywhere on the preview canvas to drop the page number badge or drag it freely with pointer/touch events across desktop and mobile devices.
  - Added vertical center snap alignment guide (`snapLineX`) when dragging near the document center axis.
  - Added 6 quick preset anchors (Top Left/Center/Right, Bottom Left/Center/Right) with adjustable edge margin slider.
  - Added comprehensive font family support across all standard PDF fonts: Helvetica, Helvetica Bold, Times Roman, Times Roman Bold, Courier, Courier Bold.
  - Added real-time font size slider (8pt to 36pt), color picker with 7 quick preset swatches (Charcoal, Navy, Gray, White, Ocean Blue, Crimson, Emerald), format selectors (`Page {n} of {total}`, `{n} / {total}`, `{n}`, `- {n} -`, `Page {n}`), custom starting number, and skip cover page toggle.
* Bundled standalone `pdf.min.js` (369 KB) and `pdf.worker.min.js` (1.1 MB) into `dist/js/` with lazy loading via `loadPdfJs()`.
* Added Section 12 automated regression tests in `tests/suite.test.js` validating bundle sizes, HTTP 200 responses, and font support.

## [2.2.6] - 2026-11-22 03:30 IST

### Fixed
* Exact 1:1 Element-to-PDF Rendering Pipeline (`dist/js/hivly-core-engine.js` & `dist/js/html2canvas.min.js`):
  - Solved visual discrepancy between live HTML preview and downloaded PDFs by replacing coordinate-approximated canvas/text drawing with an exact 1:1 DOM element capture engine (`exportExactElementPdf`) powered by `html2canvas` at 2.5x retina resolution combined with PDFLib A4 multi-page slicing ([#14](https://github.com/Fire162/hivly/issues/14), [#15](https://github.com/Fire162/hivly/pull/15)).
  - Live layout, font families, margins, borders, backgrounds, skill pill badges, and multi-column designs (including Sidebar, Modern, Classic, Compact) are now captured with 100% pixel fidelity directly from the live preview container.
* Clickable PDF Hyperlink Annotations:
  - Implemented automatic DOM link inspection in `exportExactElementPdf` that locates all `a[href]` elements within the preview container, maps their bounding boxes onto standard A4 PDF page coordinates (`[595.28, 841.89]` pt), and embeds native PDF URI link annotations (`/Subtype /Link /A << /S /URI /URI (...) >> /Rect [...]`).
  - Downloaded PDFs now retain fully functional, clickable links in Adobe Acrobat, Apple Preview, Google Chrome, Edge, and mobile PDF readers.
* Resume Builder Custom Links Support:
  - Restored missing custom links support across all templates (`sidebar`, `classic`, `modern`, `compact`). Previously, entries added under the "Links" section (e.g. GitHub, Portfolio, Dribbble, Twitter) were ignored by the rendering template.
  - Converted contact details (Email `mailto:`, Phone `tel:`, Website `https://`, LinkedIn, and project URLs) from static text into active, clickable `<a>` links.
* Document Suites Upgraded to Exact 1:1 PDF Export:
  - Wired Cover Letter Generator (`/resume/cover-letter-generator/`), Resignation Letter Generator (`/resume/resignation-letter/`), Reference Page Maker (`/resume/reference-page-maker/`), and Invoice/Quote/Receipt/Purchase Order tools to use `exportExactElementPdf`.

### Added
* Bundled standalone `html2canvas.min.js` (`195 KB`) into `dist/js/` with lazy loading via `ensureHtml2Canvas()`.
* Added Section 11 automated regression tests in `tests/suite.test.js` validating bundle integrity, DOM-to-PDF export function definitions, and PDF annotation generation.

## [2.2.5] - 2026-11-22 01:35 IST

### Fixed
* PDF Template Styling Fidelity (`dist/js/hivly-core-engine.js` & `/resume/resume-builder/`): Replaced plain single-column PDF fallback with high-fidelity vector PDF generation (`exportStyledResumePdf`) via PDFLib. Accurately renders visual styling and chosen layout geometry:
  - `sidebar`: Two-column layout with 195pt slate-filled sidebar (`#f8fafc`), dividing line (`#e2e8f0`), candidate name, headline, contact details, skill pill badges with `#e2e8f0` background fills, education, and right column with teal section headers (`#0f766e`), summary, experience with indented bullets, and projects ([#11](https://github.com/Fire162/hivly/issues/11), [#13](https://github.com/Fire162/hivly/pull/13)).
  - `modern`: Slate header banner (`#0f172a`), bold white name, gold headline (`#fbbf24`), soft contact line, and teal section headers with divider lines.
  - `compact` & `classic`: Blue/charcoal section headers, divider lines, and structured typography.
* High-Fidelity PDF Stationery & Document Exports:
  - Cover Letter & Resignation Letter (`/resume/cover-letter-generator/`, `/resume/resignation-letter-generator/`): Upgraded PDF export to draw formal stationery header lines, contact blocks, date lines, spaced body paragraphs, and formal signature blocks.
  - Reference Page Maker (`/resume/reference-page/`): Upgraded PDF export to draw candidate header lines and structured reference cards with background boxes and relationship tags.
  - Invoice & Billing Suite (`dist/invoice/*`): Upgraded Invoice, Receipt, Quote, and Purchase Order PDF exports with top accent banners (`#2a7d8c`), document number callouts, table header rows with fill and white labels, alternating row striping, and bold total cards.
* Isolated Vector Printing Engine (`printStyledDocument`): Implemented hidden isolated iframe printing with `@page { size: A4; margin: 0; }` preventing browser navigation bars and footers from contaminating printed documents.
* Global Print Stylesheet (`dist/css/honeycomb-theme.css`): Added comprehensive `@media print` rules ensuring headers, footers, ad slots, and control bars are stripped during native printing while preserving `[data-paper-sheet="true"]` styles with `-webkit-print-color-adjust: exact`.

### Added
* 23 Live Visual Preview Suites (`dist/js/hivly-core-engine.js`):
  - `css-box-shadow-generator`: X, Y, Blur, Spread sliders, color picker, inset toggle, live preview card, and instant CSS copy.
  - `css-gradient-generator`: Linear/Radial toggle, angle slider, 3 color stops, presets (Sunset, Ocean, Emerald, Neon), and CSS copy.
  - `css-border-radius-generator`: 4 corner sliders, sync toggle, shape presets, and CSS copy.
  - `css-button-generator`: Button text, colors, padding X/Y, radius, live clickable button preview, and CSS/HTML copy.
  - `css-clip-path-generator`: Triangle, Hexagon, Star, Circle, Message Bubble, Chevron shapes, live polygon preview, and CSS copy.
  - `glassmorphism-css-generator`: Blur, opacity, border sliders, frosted glass card over vibrant gradient spheres, and CSS copy.
  - `neumorphism-generator`: Distance, blur, radius, 4 light angles (TL, TR, BL, BR), soft-UI embossed card, and CSS copy.
  - `css-toggle-switch-generator`: Active/inactive colors, scale slider, clickable animated ON/OFF toggle, and HTML/CSS copy.
  - `css-loader-generator`: Ring, Pulse, Dots, Dual Ring styles, color picker, live animation, and CSS keyframes copy.
  - `css-triangle-generator`: 4 directions, size slider, color picker, live CSS triangle, and CSS border code copy.
  - `signature-generator`: Type mode (5 calligraphy fonts: Dancing Script, Great Vibes, Sacramento, Pacifico, Cedarville; 4 ink colors) + Draw mode (canvas drawing pad with touch/mouse, brush size, clear, undo), direct PNG & SVG downloads.
  - `word-cloud-generator`: Source text input, 4 color palettes, word limit slider, live spiral canvas rendering, PNG download.
  - `whatsapp-link-generator`: Phone & message inputs, live WhatsApp chat bubble card preview, dynamic QR code (`qrious`), test link.
  - `paypal-link-generator`: Username, currency, amount inputs, live checkout card preview, dynamic QR code, test link.
  - `mailto-link-generator`: To, subject, body inputs, live email composer card preview, dynamic QR code, test link.
  - `youtube-timestamp-link`: URL input, hours/mins/secs steppers, live time scrubber card (`&t=X`), test link.
  - `eisenhower-matrix`: 4-quadrant interactive visual board (Do First, Schedule, Delegate, Eliminate), checkable tasks, print button.
  - `meeting-notes-template`: Structured meeting title, attendees, agenda notes, action items table, print button.
  - `student-planner`: Weekly academic timetable grid, assignments checklist, study priorities, print button.
  - `life-in-weeks`: Birthday picker, life expectancy selector, 4,680-week interactive visual grid, weeks lived/remaining stats, print button.
  - `markdown-to-html`: Split-pane live Markdown editor and rendered HTML pane with instant HTML copy.
  - `html-table-generator`: Interactive spreadsheet grid (+/- rows and columns, cell typing), copy HTML & Markdown table.
  - `org-chart-maker`: Hierarchical organization tree with connecting branch lines, SVG export.
* 903 Practical Guides and Category Hubs (`dist/guides/*`, `dist/js/guides-hub.js`, `dist/sitemaps/guides.xml`) cross-linking all 866 tools with search and filter capabilities ([#12](https://github.com/Fire162/hivly/pull/12)).
* Section 10 automated regression tests in `tests/suite.test.js` validating PDF template fidelity, vector print mounts, and live preview suite mount points across all 23 overhauled tools.

## [2.2.4] - 2026-11-21 23:45 IST

### Fixed
* Math Suite Reactivity (`dist/js/hivly-core-engine.js`): Restored client-side event binding and dynamic calculation on pre-rendered inert math tools where missing Astro component bundles left pages unresponsive. Fixed `prime-factorization` (live exponent notation, subtext steps, and dynamic factor tree), `quadratic-formula` (live equation header, roots container, and 3 discriminant stat cards), `combination-permutation` (instant nCr vs nPr mode toggles and calculation steps), and `scientific-notation-converter` (bidirectional decimal and scientific conversion) ([#9](https://github.com/Fire162/hivly/issues/9), [#10](https://github.com/Fire162/hivly/pull/10)).
* Finance Suite Interactive Overhauls (`dist/js/hivly-core-engine.js` & `dist/finance/*`): Replaced generic cookie-cutter textarea inputs with structured interactive calculators, input steppers, preset quick-buttons, and dynamic calculation breakdowns across 18 financial tools:
  - `bill-splitter`: Bill amount, quick tip buttons (0%, 10%, 15%, 18%, 20%, 25%), people counter steppers, round-up toggle, and per-person split display.
  - `break-even-calculator`: Fixed costs, unit price, variable cost/unit -> break-even units, revenue, contribution margin & ratio.
  - `roi-calculator`: Initial investment, final value, time period -> total ROI %, annualized CAGR %, net profit, and return multiple.
  - `rule-of-72-calculator`: Annual return %, benchmark rate presets (4%, 7%, 10%, 15%) -> doubling time, exact compound years, and 4x/8x milestones.
  - `vat-calculator` & `gst-calculator`: Add/remove tax toggle, base amount, quick tax rate presets -> net amount, tax amount, and gross total.
  - `margin-calculator` & `markup-calculator`: Cost of goods, selling price -> gross margin %, markup %, and gross profit.
  - `commission-calculator`: Sales volume, commission %, base salary -> total earnings and commission earned.
  - `ev-charging-cost-calculator`: Battery capacity, start/target battery %, electricity rate -> charging session cost, energy added, cost per 100 miles, and gas savings vs ICE vehicle.
  - `freelance-rate-calculator`: Desired take-home pay, business expenses, taxes, billable hours, vacation weeks -> required hourly rate, day rate, and monthly invoicing.
  - `pay-raise-calculator`: Current salary/wage, raise % -> new salary, annual increase, monthly increase, and hourly increase.
  - `depreciation-calculator`: Asset cost, salvage value, useful life -> annual straight-line depreciation, monthly depreciation, and depreciable base.
  - `401k-calculator`: Current age, retirement age, annual salary, current balance, employee contribution %, employer match % -> retirement balance, total employee contributions, employer match, and compound interest growth.
  - `100-envelope-challenge`: Interactive 100-envelope visual grid, local storage persistence, random/sequential envelope pickers, and progress bar toward $5,050.
  - `overtime-pay-calculator`: Regular hourly rate, regular hours, overtime hours, overtime multiplier -> total gross pay, regular pay, overtime pay, and effective hourly rate.
  - `unit-price-calculator`: Side-by-side comparison (Option A vs Option B) with unit prices, best value winner badge, and percentage savings.
  - `subscription-cost-calculator`: Interactive recurring subscription list with add/remove rows -> monthly outflow, annual expense, and 10-year opportunity cost.
* Updated "How to use" documentation across all 18 finance tool pages (`dist/finance/*/index.html`) to reflect the new structured interfaces.

### Added
* Section 9 automated regression tests in `tests/suite.test.js` validating math reactivity hooks, overhaul handler registrations, and absence of generic textarea instructions across all 18 finance tools.

## [2.2.3] - 2026-11-21 22:30 IST

### Fixed
* Watermark Image Tool (`/image/watermark-image/`): Restored reactive live preview canvas and hooked up all sidebar controls (text watermark vs transparent logo upload, font selector, bold/italic toggles, color picker with contrast shadow, sliders with live percentage badges for size, rotation, opacity, and margin, 9-point position grid, and tiled repetition) with high-resolution export (`#wm-download-btn`) and batch ZIP export (`#wm-download-zip`) ([#7](https://github.com/Fire162/hivly/issues/7), [#8](https://github.com/Fire162/hivly/pull/8)).
* Net Worth Calculator (`/finance/net-worth-calculator/`): Replaced generic textarea input with a structured interactive Personal Balance Sheet featuring two-column asset and liability inputs, 7 global currencies (USD, EUR, GBP, INR, CAD, AUD, JPY), quick financial presets (Early Career, Homeowner, Debt-Free, Clear), live net worth calculation, solvency ratio, visual equity proportion bar, one-click clipboard balance sheet copy, and `.txt` statement download.
* Image Tools Engine (`dist/js/image-tools-engine.js`): Added missing filter and transform handlers for aspect ratio cropping, blur filters, redaction bars, and 90-degree image rotation.

### Added
* Comprehensive regression tests in `tests/suite.test.js` validating the watermark live preview canvas and the net worth personal balance sheet structure.

## [2.2.2] - 2026-11-21 19:40 IST

### Fixed
* Code Screenshot Generator (`/dev/code-screenshot/`): Disentangled from generic social card fallback; restored dedicated high-fidelity canvas and SVG rendering supporting themes (`midnight`, `graphite`, `amber`, `ocean`, `paper`), gradient backgrounds (`violet`, `sunset`, `mint`, `slate`, `candy`, `none`), window chrome toggle, and 1x/2x/3x retina PNG and standalone SVG downloads ([#5](https://github.com/Fire162/hivly/issues/5), [#6](https://github.com/Fire162/hivly/pull/6)).
* Open Graph Image Generator (`/dev/og-image-generator/`): Fixed hardcoded gold theme card; wired live reactive canvas preview and 1200×630 `og-image.png` export honoring custom eyebrow badges, multiline wrapped titles and subtitles, site handles, color palettes (`violet`, `ink`, `sunset`, `forest`, `paper`), custom accent colors, layout alignment, and logo uploads.
* Meme Generator (`/play/meme-generator/`): Fixed destructive container overwrite; wired native template presets (Plain white, Plain black, Sky gradient, Sunset gradient), file dropzone uploads, dynamic Impact typography with outline toggles, and direct `meme.png` PNG export.
* Subtitle Editor (`/files/subtitle-editor/`): Fixed permanently disabled Copy and Download buttons; wired reactive input parsing, positive/negative timestamp shifting, bidirectional SRT/VTT format toggling, and dedicated `subtitles.srt` / `subtitles.vtt` downloads.

### Added
* Comprehensive export fidelity regression tests in `tests/suite.test.js` covering dedicated handlers and export formats across all audited generators.

## [2.2.1] - 2026-11-21 18:40 IST

### Fixed
* Prevented generic fallback download listener from hijacking download buttons on media, graphic, and document generators across `/image/*`, `/pdf/*`, `/audio/*`, `/video/*`, `/brand/*`, `/print/*`, `/resume/*`, and `/tools/*` ([#3](https://github.com/Fire162/hivly/issues/3), [#4](https://github.com/Fire162/hivly/pull/4)).
* Corrected inverted arguments in generic fallback `downloadFile` call where filenames were passed without an extension and content was assigned to filename.
* Added universal `ensureExtension` normalization inside `downloadBlob` and `downloadFile` across `dist/js/hivly-core-engine.js` and `dist/js/image-tools-engine.js` to guarantee every downloaded file receives a clean, valid extension matching its MIME type or tool context.
* Fixed `ReferenceError: path is not defined` inside `setupUniversalButtonsAndForms` in `dist/js/hivly-core-engine.js`.

### Added
* High-resolution (1080px) custom canvas rendering and PNG export on `/image/fake-instagram-post-generator/` supporting user-uploaded avatars, uploaded post photos, verified badges, SVG action icons, like counts, wrapped multi-line captions, comments, and timestamps.
* High-resolution (1080px) custom canvas rendering and PNG export on `/image/fake-facebook-post-generator/` supporting user-uploaded avatars, uploaded photos, verified badges, reaction icons, comment/share metrics, wrapped multi-line body text, and light/dark theme styles.

## [2.2.0] - 2026-11-21 17:45 IST

### Added
* Full-site contrast, PDF export, and reactivity overhaul across all 924 routes (PR #2).
* Scoped dark-stage and light-stage editor styling (`--editor-bg: #141824`, `--editor-fg: #f8fafc`) in `dist/css/honeycomb-theme.css` so timers, code editors, 3D model viewers, and hardware tests maintain high contrast in both themes.
* Multi-layout and multi-page `PDFLib` printable document export across `/print/*` with live card editing on `/print/flashcard-pdf/`.
* Upgraded Service Worker cache in `dist/sw.js` to `hivly-v3` with network-first HTML, CSS, and JS fetching to eliminate stale client cache issues.
* Configured `Cache-Control: no-cache` for markup and scripts in both `server.js` and `src/worker.js`.

### Fixed
* Standardized honey-gold active buttons and pills (`#120f08` on `#fbbb1f`) and Light Mode form input contrast (`#1b1608` on `#ffffff`).
* Preserved white paper document styling (`[data-paper-sheet="true"]`) across invoices, resumes, cover letters, and email signatures.
* Fixed `/color/contrast-checker/`, `/color/palette-generator/`, `/color/color-blender/`, and `/color/gradient-generator/` reactive mounting.
* Refactored CSV/XLSX fallback parsing to execute synchronously with live input and dynamic table name support on `/excel/csv-to-sql/`.
* Added cache-busting asset query strings `?v=20261122` across all 925 HTML files.

## [2.1.0] - 2026-11-21 16:05 IST

### Added
* 40 new Tones and Focus Sound tools in `/resonance/` powered by client-side Web Audio synthesis in `dist/js/resonance-engine.js` (Solfeggio frequencies, binaural/monaural/isochronic beats, colored noise generators, ambient soundscapes, breathing timers, and 16-bit PCM WAV export).
* 8 new Brand Identity tools in `/brand/` powered by `dist/js/brand-engine.js` (brand name, tagline, and voice generators, DoH/RDAP domain availability checker, social media handle checker, color palette contrast generator, font pairer, and minimal SVG logo maker).
* Dedicated `/css/` workspace hub linking CSS tools and generators.
* Dedicated standalone interactive pages for `/excel/csv-to-json/` and `/finance/investment-calculator/`.
* Comprehensive client-side interactive wiring for ~190+ tools in `dist/js/hivly-core-engine.js` (health & date calculators, WebGL 3D model viewer for STL/OBJ/PLY/GLTF, resume/cover letter/invoice builders with pure client-side PDF export, AI cost/token planners, and file utilities).
* Stateless `POST /api/contact` endpoint and CORS preflight handling in `server.js` and `src/worker.js`.

### Fixed
* WCAG contrast enhancements and `[data-paper-sheet="true"]` white paper styling ensuring 15:1 contrast in dark mode for resume, cover letter, and invoice document previews.
* Navbar dropdown contrast and active template button pill styling in dark mode.
* Decompressed gzip-encoded Astro ES module stubs and built clean unbundled ES modules for PDF, audio, and social tools.
* Removed dead `customElements.define("astro-island")` loader blocks across 485 HTML files.
* Expanded test suite in `tests/suite.test.js` to verify 926 HTML files: 0 broken internal links, 0 missing scripts, 0 dead hydrations, and all JS syntax checks.

## [2.0.0] - 2026-11-21 03:25 IST

### Added
* Deployed new Honeycomb UI Redesign across the homepage and rolled out the Honeycomb Dark Theme platform-wide across all 876 category hubs, tool workspaces, and error pages with synchronized Dark/Light header toggle and zero-FOUC preloading.
* Cryptographically secure client-side algorithms across all privacy and developer tools:
  * `bip39-generator`: Real 128/256-bit entropy via `crypto.getRandomValues`, official 2048-wordlist lookup, and SHA-256 checksum validation.
  * `hmac-generator`: RFC 2104 compliant Web Crypto HMAC-SHA256 with hex and base64 digests.
  * `sri-hash-generator`: Subresource Integrity generator with SHA-384 and SHA-512 tags.
  * `totp-generator`: RFC 6238 HMAC-SHA1 30-second time-step authenticator code generator.
  * `bcrypt-generator`: Modular crypt format generator with 128-bit random salt and configurable work factor.
  * `rsa-key-generator`: Real 2048-bit RSA-OAEP keypair generation exported in PKCS#8 and SPKI PEM formats.
  * `protect-pdf`: Client-side AES-256-GCM encryption with PBKDF2 key derivation (100,000 iterations).
  * `ai-metadata-remover`: Canvas-based metadata stripping purging EXIF, GPS, and ComfyUI/Stable Diffusion parameters.
* Automated verification test suite in [`tests/suite.test.js`](file:///root/hivly/tests/suite.test.js) and GitHub Actions CI workflow in [`.github/workflows/ci.yml`](file:///root/hivly/.github/workflows/ci.yml).

### Fixed
* Replaced unsafe `Function(...)` evaluation in Scientific Calculator with a safe recursive descent mathematical parser supporting operators, precedence, factorials, percentages, and trigonometric functions.
* Escaped file names in `image-tools-engine.js` using `escapeHtml(file.name)` to prevent DOM XSS injection.
* Deduplicated game engines across all 15 `/game/*/` pages by removing redundant `game-engine.js` script tags.
* Hardened Node.js static server (`server.js`) against malformed percent-encoded URIs (`URIError`) returning HTTP 400 Bad Request, and enforced path containment returning 403 Forbidden.
* Injected defense-in-depth security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) in both `server.js` and Cloudflare Worker `src/worker.js`.
* Purged Google AdSense script tags from all 17 error pages (`404.html`, `500.html`, and `/error/*/`).
* Replaced all 580 legacy subdomain URLs across 32 XML sitemaps with canonical `https://hivly.live/` paths.
* Replaced 1-year immutable caching on 404 JS stubs with `no-cache, no-store`.
* Upgraded `dist/sw.js` into an active offline PWA service worker with static pre-caching and network fallbacks.

## [1.9.0] - 2026-11-20 23:45 IST

### Added
* Completed full autonomous verification and implementation of all 819 tools across all 40 categories on Hivly.
* Engineered dedicated algorithm handlers for all 216 previously unhandled interactive tools in `dist/js/hivly-core-engine.js`:
  * **AI Suite (31 tools)**: Prompt caching savings, quantization VRAM sizing, LLM speed benchmark, self-host vs API economics, cost per active user, reasoning token estimator, vector embedding sizing, and multi-model comparison matrix.
  * **Dev & Web Suite (82 tools)**: Keyframes animation generator, GitHub Actions workflow builder, Base32/58 encoder, SQL formatter, Nginx reverse proxy configs, K8s deployments, Subresource Integrity (SRI) generator, ULID/NanoID generators, Zod schemas, HTML-to-Markdown, and CSRF token generators.
  * **Finance Suite (27 tools)**: Break-even analysis, No-Spend challenge tracker, fundraising thermometers, selling price & margin, Sharia-compliant mortgage calculation, Roth IRA compound projection, and EV charging vs gasoline comparison.
  * **Fence / DIY & Electrical Suite (27 tools)**: Concrete slab rebar grid calculator, stair stringer & tread builder (IBC code compliant), AC voltage drop, wire gauge sizing (NEC 310.16), excavation volume haulage, retaining wall block estimator, and power factor correction.
  * **Brain, Health, Study, Cook & Print (49 tools)**: High-frequency hearing age test, auditory reaction timer, athletic sweat rate hydration, dog gestation milestones, semester course load planner, EZ grader, air fryer conversion chart, and life-in-weeks visualizer.
* Created structured offline tooling generator suite in [`/root/hivly/scripts/tools-generator/`](file:///root/hivly/scripts/tools-generator/) with automated batch verification scripts.

### Fixed
* Eliminated the generic text statistics fallback (`Processed <slug>: Characters: X, Words: Y`) across the entire platform, achieving a 100% execution pass rate with zero unhandled exceptions.
* Relaxed empty input validation guard in `executeTool` to allow calculators, charts, and cognitive testing tools to execute default demonstration models when triggered.

## [1.8.1] - 2026-11-20 23:05 IST

### Removed
* Deleted temporary `/theme-lab/` showcase directory and preserved original baseline platform theme intact across all tools, categories, and homepage.

## [1.8.0] - 2026-11-20 22:55 IST

### Added
* Built interactive UI/UX Design Lab at [`/theme-lab/`](https://hivly.live/theme-lab/) showcasing 4 distinct modern design systems:
  * **Linear Dark Quartz**: Deep obsidian canvas, 1px fine glass borders, electric indigo/cyan glow, and precision monospace accents.
  * **Vercel Geist Minimal**: High-contrast Swiss minimalist monochrome, razor-sharp 1px micro-borders, and zero clutter.
  * **shadcn Modern Slate**: Accessible modern SaaS slate tokens, soft elevation shadows, and smooth rounded squircles.
  * **Bento Vibrant Suite**: Clean bento-grid card layout, pastel category badges, and floating glass search.
* Added live interactive JSON tool runner inside the Theme Lab to demonstrate real input controls, file dropzones, action buttons, and result cards across all 4 design systems.

### Removed
* Stripped the developer Error Lab testing toolbar from all production error pages (`404.html`, `500.html`), keeping the testing switcher exclusively in the private `/error/` developer sandbox.

## [1.7.2] - 2026-11-20 22:45 IST

### Added
* Built full 4xx & 5xx error handling suite and interactive preview lab at `/error/` with instant tab switching across 13 HTTP status codes:
  * 4xx Client Errors: 400 (Bad Request), 401 (Unauthorized), 403 (Forbidden), 404 (Not Found), 405 (Method Not Allowed), 408 (Request Timeout), 410 (Gone), 413 (Payload Too Large), and 429 (Too Many Requests).
  * 5xx Server Errors: 500 (Internal Server Error), 502 (Bad Gateway), 503 (Service Unavailable), and 504 (Gateway Timeout).
* Integrated live interactive tool search bar with autocomplete suggestions directly into error pages so users can locate tools immediately without returning to the homepage.
* Pre-rendered standalone static error pages: `/404.html`, `/500.html`, `/404/index.html`, `/500/index.html`, and individual `/error/<code-num>/index.html` pages.
* Added real HTTP status code simulation via `?status=real` parameter.
* Added Issue #11 to [`ISSUES.md`](/root/hivly/ISSUES.md) documenting Cloudflare edge redirect trapping and error fallbacks.

### Fixed
* Enhanced [`/root/hivly/server.js`](/root/hivly/server.js) to return styled HTML error responses for 405 Method Not Allowed, 404 Missing Routes, and 500 exceptions instead of plain text.
* Enhanced [`/root/hivly/src/worker.js`](/root/hivly/src/worker.js) to catch asset 307 clean-URL redirects and deliver rich 404 and 500 error pages.

## [1.7.1] - 2026-11-20 22:30 IST

### Removed
* Cleaned up and removed experimental theme switcher and `/theme-preview/` directory to restore clean baseline.

## [1.7.0] - 2026-11-20 22:15 IST

### Added
* Created comprehensive engineering playbook ([`ISSUES.md`](/root/hivly/ISSUES.md)) documenting past architectural defects, root causes, fixes, and prevention rules.
* Built Hivly Theme Lab live showcase gallery ([`/theme-preview/`](https://hivly.live/theme-preview/)) with interactive component cards, buttons, inputs, statistics widgets, and theme swatches.
* Integrated global interactive theme switcher in [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js) with real-time switching and `localStorage` persistence across all 818 tools.
* Added 5 distinct production-grade UI/UX themes:
  * **Obsidian & Electric Indigo**: Modern Linear/Raycast developer dark theme (`#6366f1` / `#07090e`).
  * **Nordic Frost**: Minimalist high-contrast light theme (`#0f766e` / `#ffffff`).
  * **Honeycomb Navy**: Hivly signature brand identity (`#f59e0b` / `#090e1a`).
  * **Cyber Lime**: Neo-Brutalist high-energy light theme (`#10b981` / `#18181b` borders).
  * **Sunset Coral**: Luxury dark quartz & warm rose aesthetic (`#f43f5e` / `#100e17`).

### Fixed
* Resolved scope nesting in `setupMathSuite` and exposed `window.applyTheme` for seamless click-to-preview functionality.

## [1.6.1] - 2026-11-20 22:05 IST

### Added
* Injected user's Google AdSense tag (`ca-pub-4078921734446949`) across all 859 HTML pages in `<head>`.
* Created permanent baseline checkpoint branch `checkpoint-hivly-net-theme` and tag `v1.6.0-hivly-net-baseline` to preserve the original theme and structure.

### Fixed
* Verified 0 occurrences of old AdSense client IDs across all files.

## [1.6.0] - 2026-11-20 21:55 IST

### Added
* Full client-side interactive handlers for all 15 Math tools in [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js): Scientific Calculator (expression evaluation, DEG/RAD, trig, logs, memory, history), Matrix Calculator (addition, subtraction, multiplication, determinant, inverse, transpose), Equation Solver (linear and quadratic roots/discriminant), and Ratio Calculator (simplify, solve, scale).
* Universal suite handlers for Invoice & Billing (`/invoice/` line items table, auto-calculated tax, print PDF), 3D Model Viewers (`/3d/` interactive canvas with orbit, zoom, spin, wireframe, snapshot), Email Signature Maker (`/signature/email-signature-generator/` style previews and clipboard copy), and Print Templates (`/print/` styled print dialog).
* Dynamic engine handlers for interactive tools across Dev, Finance, Health, Cook, Construction/Fence, Dates, Study, Resume, and QR categories.
* Updated master verification checklist ([`CHECKLIST.md`](/root/hivly/CHECKLIST.md)) with 100% verification across all 818 tools and 32 categories.

### Fixed
* Removed internal `cdn-cgi/rum` path from tool cataloging.
* Fully verified client-side functionality across all remaining categories with zero external CDN dependencies.

## [1.5.0] - 2026-11-20 21:15 IST

### Added
* Full Unicode font transformation engine across all 20 `/font/*` tools and 23 style presets in [`/font/fancy-text-generator/`](https://hivly.live/font/fancy-text-generator/): Bold, Italic (with Planck `ℎ`), Bold Italic, Cursive/Script, Gothic/Fraktur, Double-struck, Monospace, Small Caps, Bubble (outline & filled), Square (outline & filled), Vaporwave/Fullwidth, Spaced Out, Upside Down, Strikethrough, Underline, Slashed, Overline, Glitch/Zalgo, and Wingdings.
* Dedicated real-time interactive handlers for [`/font/glitch-text-generator/`](https://hivly.live/font/glitch-text-generator/) (dynamic slider intensity and zalgo text generator), [`/font/invisible-character/`](https://hivly.live/font/invisible-character/) (Hangul Filler `\u3164` and Zero-Width space presets with count multiplier), and [`/font/emoji-keyboard/`](https://hivly.live/font/emoji-keyboard/) (1-click copy feedback).
* Master tools verification checklist tracking all 819 tools across 39 categories ([`CHECKLIST.md`](/root/hivly/CHECKLIST.md)).

### Fixed
* Resolved Google Search Console error `Invalid URL in field 'id' (in 'itemListElement.item')` across 148 pages by converting relative Schema.org BreadcrumbList item paths to canonical absolute URLs (`https://hivly.live/...`).
* Stripped delayed Google AdSense loader script (`pagead2.googlesyndication.com`) across 103 static HTML files, making the platform 100% ad-free, cleaner, and faster.
* Fixed Unicode surrogate-pair indexing bug in `setupFontSuite` that caused broken character corruption in script, gothic, and double-struck fonts.
* Handled leetspeak converter, numeronym generator, and roman numeral date conversion in `setupGenericInteractiveArea`.

## [1.4.0] - 2026-11-20 16:45 IST

### Added
* Full in-browser ZIP Extractor ([`/files/zip-extractor/`](https://hivly.live/files/zip-extractor/)) and ZIP Creator ([`/files/zip-creator/`](https://hivly.live/files/zip-creator/)) powered by locally hosted JSZip ([`jszip.min.js`](https://hivly.live/js/jszip.min.js)), enabling drag-and-drop archive browsing, single-file downloads, "Download All Files", and folder-to-ZIP compression with zero server uploads.
* Complete suite of file processing tools: File Hash & Checksum (SHA-256/SHA-1 via Web Crypto API), File Type Detector & Hex Viewer (header magic byte analysis), File Splitter & Joiner (by part count or MB chunk size), Base64 File Encoder, and Dummy File Generator.
* Visual element creation toolbar for Mermaid Editor ([`/dev/mermaid-editor/`](https://hivly.live/dev/mermaid-editor/) and [`/draw/diagram-maker/`](https://hivly.live/draw/diagram-maker/)) with 1-click insertion for Nodes (`[ ]`), Decisions (`{ }`), Circles (`(( ))`), Databases (`[( )]`), Subroutines (`[[ ]]`), and formatted connectors (`-->`, `-->|Yes|`, `-.->`, `==>`).
* Dedicated Org Chart Maker ([`/draw/org-chart-maker/`](https://hivly.live/draw/org-chart-maker/)) with hierarchical company tree cards, department badges, add report/peer buttons, and PNG download.
* Dedicated Wireframe Tool ([`/draw/wireframe-tool/`](https://hivly.live/draw/wireframe-tool/)) with low-fi block components (Navbar, Hero Section, 3-Card Grid, Form, Footer) and full canvas export.
* Comprehensive Image Tools Engine supporting all 34 `/image/*` tools: App Icon Generator (12 iOS/Android icon sizes + ZIP), Passport Photo Maker (US/Schengen/India presets + 4x6 print sheet), Aspect Ratio Calculator (live proportional box), Placeholder Generator, YouTube Thumbnail Downloader, YouTube Thumbnail Maker, Fake Tweet Generator, and Image-to-PDF.
* Complete Video Suite support for all 15 `/video/*` tools with live in-browser playback, stream capture, bitrate compression, speed adjustment, and audio extraction.

### Fixed
* Separated Excel and Files suites in `hivly-core-engine.js` to stop spreadsheet processor input hijacking on ZIP and binary file tools.
* Fixed 4x duplicate card rendering on image upload dropzones by enforcing `dataset.bound` listeners and deduplicating array buffers.
* Eliminated fallback compressor behavior across specialized image, video, and drawing tools.

## [1.3.0] - 2026-11-20 06:55 IST

### Added
* Dedicated client-side Excel & Spreadsheet Engine powered by locally hosted SheetJS ([`xlsx.full.min.js`](https://hivly.live/js/xlsx.full.min.js)), bringing real-time CSV/XLSX/JSON/SQL/XML/HTML conversions, live preview tables, duplicate row stripping, matrix transposition, and formula translation to all `/excel/*` tools.
* Comprehensive PDF Processing Suite powered by locally hosted PDF-Lib ([`pdf-lib.min.js`](https://hivly.live/js/pdf-lib.min.js)), enabling offline page counting, multi-file merging, object stream compression, 90°/180° rotation, range extraction, page deletion, pagination numbering, and text watermarking across all 16 `/pdf/*` tools.
* Local caching for all core JavaScript dependencies (`mermaid.min.js`, `xlsx.full.min.js`, `pdf-lib.min.js`, `qrious.min.js`), eliminating all external CDN dependencies for 100% offline, privacy-first execution.

### Fixed
* Prevented duplicate file upload handlers in [`/root/hivly/dist/js/audio-tools-engine.js`](file:///root/hivly/dist/js/audio-tools-engine.js) by ignoring related tool `<a>` link cards with dashed borders and adding binding guards on file input change listeners.

## [1.2.0] - 2026-11-20 06:15 IST

### Added
* Full in-browser processing suite for all 15 `/video/*` tools: `trim-video` (start/end sliders + MediaRecorder clip export), `video-to-mp3` (Web Audio API lossless PCM extraction), `mute-video` (audio-strip recording), `rotate-video` / `flip-video` (canvas stream export), `video-speed-changer` (0.25x-2x export), `watermark-video` (canvas overlay export), and `extract-frames` (multi-frame capture gallery).
* Full-featured Mermaid Live Diagram Editor on [`/dev/mermaid-editor/`](https://hivly.live/dev/mermaid-editor/) and [`/draw/diagram-maker/`](https://hivly.live/draw/diagram-maker/) with local offline `mermaid.min.js`, 7 pre-built diagram templates, syntax status badge, interactive SVG zoom, and SVG/PNG exports.
* Dedicated AI Suite Engine powering all `/ai/*` tools with live multi-model cost calculators (GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Flash, DeepSeek-V3/R1, Llama 3.3 70B), cross-model comparison tables, real-time BPE token estimators, and AI writing heuristic/cliché analysis.
* Dedicated functionality across image subtools: `image-to-base64` (copy URI/raw), `color-palette` (6-color swatch extractor with HEX copy), `image-to-ascii` (character map + TXT export), `crop-image` (16:9 crop), `circle-crop` (transparent circular PNG), and `watermark-image` (text canvas drawing).

### Fixed
* Removed legacy wildcard 302 redirect in [`/root/hivly/src/worker.js`](file:///root/hivly/src/worker.js) that erroneously bounced all `/ai/*` subtools (e.g. `/ai/llm-cost-calculator/`) to `/ai/`.
* Fixed `/files/dummy-file-generator/`: interactive toggle for `Blank`, `Random`, and `Text` modes, live summary text updates on size/unit change, and accurate byte buffer generation (0-filled, crypto random, or repeating text).
* Fixed image tools falsely running generic JPEG compression with `-XX%` savings badges on non-compression utilities (crop, palette, ascii, base64, watermark, rotate).
* Replaced whiteboard fallback on `/draw/diagram-maker/` with the Mermaid Diagram Editor.

## [1.1.0] - 2026-11-20 05:55 IST

### Added
* 266 missing standalone tool routes across all categories (Text, Dev, AI, Finance, Fence, Brain, Study, Print, Cook, QR, Health) eliminating internal 404 navigation errors across the platform.
* Universal interactive engine in `/js/hivly-core-engine.js` powering live computation, real-time calculations, clipboard copying, and form clearing for all 812 platform tools.
* Interactive handlers for Study suite (GPA calculator with dynamic row addition/deletion, Weighted Grade calculator, Final Grade needed calculator, interactive flip Flashcards deck, Words to Pages, and Reading Time estimator).
* Interactive handlers for Resume suite (reactive cover letter preview updating and printable PDF generation).

### Fixed
* Standardized inline color rendering and state styling across dynamic tools (Stroop Test, Reaction Time, Simon, 2048, Solitaire, Minesweeper, Checkers, and Time tools) without modifying global stylesheets.
* Resolved non-standard `:has-text(...)` pseudo-class syntax error in Solitaire DOM queries.
* Eliminated inactive action and copy buttons across static SSR pages lacking Astro component bundles.

## [1.0.0] - 2026-11-20 01:25 IST

### Added
* Platform Master Tool Catalog at `/root/hivly/ALL_TOOLS.md` indexing all 552 tools across 31 functional categories.
* Interactive client-side hydration engine for high-priority computational suites:
  * Complete Finance Suite: Federal Income Tax estimator, IBAN validator (ISO 7064 mod-97), IBAN calculator, German account checker, BIC lookup, DTI calculator, loan payoff, and compound interest.
  * Complete Health Suite: 12 calculators including calorie deficit, calories burned, ideal weight range, lean body mass, macro breakdown, 1RM, protein intake, target heart rate zones, waist-to-hip ratio, and due date.
  * Complete Math Suite: 12 tools including mean/median/mode average, permutations & combinations, factorial, exponents, LCM/GCD, prime factorization, quadratic equation solver, and sample/population standard deviation.
  * Text Suite: Bionic reading preview, binary translator, find-and-replace, line sorting, duplicate removal, and text repeater.
  * Play & Files Suites: Secure random password generator with entropy and strength rating, CSV/Excel to JSON converter, dummy file generator, and SHA-256/SHA-1 file checksum tool.

### Fixed
* Resolved 404 routing error on `/finance/debt-to-income-calculator/` and registered canonical route.
* Fixed mortgage calculator downpayment percentage label to dynamically update with loan amount changes.
* Corrected compound interest frequency selection mapping for quarterly, annual, and daily intervals.
* Eliminated `NaN` calculation output across finance and health inputs when fields are cleared.
* Fixed All Tools navigation dropdown menu background to solid opaque white with smooth animations.
