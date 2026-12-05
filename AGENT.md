# AI Agent Guide - Hivly Platform

## Architecture Overview
- **Deployment**: Cloudflare Workers serving static assets from `./dist` synced into `./.cloudflare/output/v1/workers/default` (`pnpm run deploy:live` via `scripts/deploy-live.mjs`, calling `cf deploy --prebuilt`). Avoid raw `cf deploy` / `cf build` (which triggers Next.js `/out` build instead of prebuilt legacy + static `./dist` + `./src/worker.js`).
  - Note: `cf deploy --prebuilt` reads Worker bindings (`ASSETS`, `SEND_EMAIL`, `CONTACT_KV`) from `.cloudflare/output/v1/workers/default/worker.config.json`. Worker secrets (`TURNSTILE_SECRET`, `BREVO_API_KEY`, `UNSUBSCRIBE_SECRET`) are managed via `cf workers secrets update`.
  - When updating Next.js pages (e.g. `app/contact/page.tsx`, `app/unsubscribe/page.tsx`), run `pnpm run build:next` and sync `out/contact`, `out/unsubscribe`, and `out/_next` into `dist/` before `pnpm run deploy:live`.
- **Local Dev / Daemon**: Node.js static HTTP server (`server.js`) on port 3333 managed via systemd (`hivly.service`).
- **Static Assets**: Stored in `./dist/`. Serves pre-rendered HTML, client-side JS bundles (`./dist/_astro/`), local fonts, and client engines (`./dist/js/`).
- **Engines**:
  - `dist/js/hivly-core-engine.js` + `dist/js/suites/*.js` (30 category modules): Modular universal client bootstrap (~47.5 KB) with shared helpers (`window.__hivlyCore`), theme toggle, reporting modal, and route-aware dynamic suite loader (`window.__hivlyEngineReady`), lazily loading per-category suites (`text.js`, `font.js`, `convert.js`, `math.js`, `date.js`, `finance.js`, `health.js`, `cook.js`, `brain.js`, `test-device.js`, `fence.js`, `tools.js`, `dev.js`, `mermaid.js`, `color.js`, `ai.js`, `time.js`, `qr.js`, `draw.js`, `play.js`, `games.js`, `excel.js`, `files.js`, `pdf.js`, `study.js`, `print.js`, `career-3d.js`, `visual-previews.js`, `dynamic-tools.js`, `common-fallbacks.js`) with zero HTML edits required.
  - `dist/js/image-tools-engine.js` + `dist/js/image-suites/*.js` (5 modules): Modular image & video bootstrap (~16.6 KB) exposing binary animated encoders (`GIF89a`, `APNG`, `Animated WebP`) and `window.__hivlyImageCore`, lazily loading `non-upload.js`, `studios-edit.js`, `studios-creative.js`, `upload-pipeline.js`, and `video.js` (`window.__hivlyImageReady`).
  - `dist/js/audio-tools-engine.js`: Web Audio API engine for audio manipulation.
  - `dist/js/game-engine.js`: Client-side game engine for 2048, Snake, Tic-Tac-Toe, and Spin the Wheel.
  - `dist/js/hivly-words.js`: Universal client-side 10,000 curated words engine (`window.HivlyWords`) with filtering, length indexing, and sorting for word games (Verbal Memory, Wordle, Hangman, Crossword Maker, Word Search).
  - `dist/js/pdf.min.js` & `dist/js/pdf.worker.min.js`: Mozilla PDF.js standalone bundles loaded lazily via `loadPdfJs()` for high-fidelity in-browser PDF page rendering without CDN dependencies.
  - `dist/js/html2canvas.min.js`: Retina-resolution DOM canvas renderer for exact 1:1 styled element PDF exports (`exportExactElementPdf`).
- **Header & Layout Conventions**:
  - Homepage (`/`) and category hubs (`/<category>/`): Sticky navigation header (`sticky top-0 z-50`).
  - Tool workspace pages (`/<category>/<tool>/`): Relative navigation header (`relative z-10`) so the header disappears when scrolling down into the tool workspace.

## Autonomous Issue Remediation Protocol
- **Immediate Action on Defect Reports**: When the user states or points out that something is wrong, broken, not working, or missing promised features, **DO NOT** stop at mere diagnosis, acknowledge without fixing, or ask for redundant permission.
- **Fix ASAP**: Immediately investigate the root cause, implement the complete fix end-to-end, verify it with automated tests/browser verification, build and deploy the changes to production, and report the resolved state with proof.
- **Zero Friction**: The user expects issues to be fixed immediately and autonomously without needing multiple round-trips.

## Development Workflow
- Local server: `pnpm start` (or `systemctl status hivly.service`)
- Deploy live (audit + `hivly.service` restart + `tests/suite.test.js` + `.cloudflare/output/v1/workers/default` sync + `cf deploy --prebuilt` + edge cache purge + live checks): `pnpm run deploy:live` (supports `--dry-run`, `--skip-tests`)
- All tools run 100% client-side with no server data uploads or third-party tracking.
