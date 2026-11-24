# AI Agent Guide - Hivly Platform

## Architecture Overview
- **Deployment**: Cloudflare Workers serving static assets from `./dist` (`wrangler.config.ts`, `pnpm run deploy`).
- **Local Dev / Daemon**: Node.js static HTTP server (`server.js`) on port 3333 managed via systemd (`hivly.service`).
- **Static Assets**: Stored in `./dist/`. Serves pre-rendered HTML, client-side JS bundles (`./dist/_astro/`), local fonts, and client engines (`./dist/js/`).
- **Engines**:
  - `dist/js/hivly-core-engine.js`: Universal client-side engine powering converters, math, dates, finance, health, cooking, tests, fence, fonts, PDF manipulation, and utilities.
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
- Deploy to Cloudflare: `pnpm run deploy`
- All tools run 100% client-side with no server data uploads or third-party tracking.
