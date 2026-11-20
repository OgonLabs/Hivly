# Changelog

All notable changes to the Hivly platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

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
