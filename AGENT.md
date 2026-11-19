# AI Agent Guide - Hivly Platform

## Architecture Overview
- **Deployment**: Cloudflare Workers serving static assets from `./dist` (`wrangler.config.ts`, `pnpm run deploy`).
- **Local Dev / Daemon**: Node.js static HTTP server (`server.js`) on port 3333 managed via systemd (`hivly.service`).
- **Static Assets**: Stored in `./dist/`. Serves pre-rendered HTML, client-side JS bundles (`./dist/_astro/`), local fonts, and client engines (`./dist/js/`).
- **Engines**:
  - `dist/js/hivly-core-engine.js`: Universal client-side engine powering converters, math, dates, finance, health, cooking, tests, brain drills, play, color palette bridge, and client utilities.
  - `dist/js/hivly-game-engine.js` & `dist/js/game-engine.js`: Standalone client-side game engine powering 2048, Snake, Tic-Tac-Toe, Connect Four, Word Guess, Checkers, and Spin the Wheel on `/game/*` routes.
  - `dist/js/audio-tools-engine.js`: Web Audio API engine for audio manipulation and synthesis.
- **Styling & Theme Engine**:
  - Astro purges Tailwind CSS classes at build time. Dynamic color classes injected by scripts require explicit rules.
  - Universal color bridge: `hivly-theme-bridge` dynamically injects high-contrast color rules across all standard Tailwind shades (50-950) with `!important` priority to ensure contrast across both light and dark modes.
- **Header & Layout Conventions**:
  - Homepage (`/`) and category hubs (`/<category>/`): Sticky navigation header (`sticky top-0 z-50`).
  - Tool workspace pages (`/<category>/<tool>/`): Relative navigation header (`relative z-10`) so the header disappears when scrolling down into the tool workspace.

## Development Workflow
- Local server: `pnpm start` (or `systemctl status hivly.service`)
- Deploy to Cloudflare: `pnpm run deploy`
- All tools run 100% client-side with no server data uploads or third-party tracking.
