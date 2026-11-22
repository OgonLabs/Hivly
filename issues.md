# Hivly Discovered Issues & Action Log

This document serves as the master tracking registry for defects, UI/UX regressions, broken controls, and engine conflicts discovered across Hivly tools, as well as the resolution log for completed fixes.

---

## 🟢 Resolved Issues (Release Session: 2026-11-22)

### 1. Countdown Numbers Game — Generic Textarea Replacement
- **Path**: `/brain/countdown-numbers-game/`
- **Issue**: The tool previously rendered an irrelevant generic textarea input box that had no connection to the real Countdown Numbers Game.
- **Fix**: Implemented a complete interactive game engine featuring:
  - 6 selectable number tiles (custom selection between 1–4 Large numbers [25, 50, 75, 100] and Small numbers [1–10]).
  - Random 3-digit target generation (101–999).
  - 30-second official game clock with audio tick/chime indicators.
  - Interactive arithmetic operator bench (`+`, `−`, `×`, `÷`) enforcing Countdown rules (positive integers only).
  - Step-by-step calculation history with Undo and Reset.
  - Automatic recursive target solver finding exact solutions or closest offsets.

### 2. Authentic Wordle Game
- **Path**: `/game/wordle/` and `/wordle`
- **Feature Added**: Built an authentic recreation of The New York Times Wordle:
  - 6 attempts to guess a secret 5-letter English word.
  - Exact 2-pass clue coloring: Green (correct spot), Yellow (present elsewhere, accounting for letter frequency), Gray (absent).
  - Physical keyboard typing and interactive on-screen virtual keyboard with matching key colors.
  - Daily Wordle challenge (deterministic date seed) and Unlimited Practice mode.
  - Tile flip animations and invalid word row shake animations.
  - Player statistics tracking (games played, win %, current streak, max streak, guess distribution) in `localStorage`.
  - Shareable score grid (copying standard green/yellow/dark squares for social sharing).
  - SEO structured metadata and full canonical guide at `/guides/game/wordle/`.

### 3. Fake Tweet Generator — Quality & Download Overhaul
- **Path**: `/image/fake-tweet-generator/`
- **Issue**: The preview relied on system emoji glyphs and the PNG export was captured using an unstyled `<foreignObject>` SVG container, causing downloaded images to render broken, blurry, and distorted.
- **Fix**:
  - Overhauled layout into an authentic modern Twitter/X post card with authentic typography and spacing.
  - Replaced emoji icons with official vector SVG icons (Reply, Repost, Like, Bookmark, Share, Verified blue check, Verified gold badge).
  - Added user photo upload support with immediate base64 live preview and high-quality fallback avatar.
  - Added 3 authentic Twitter themes: Dark (`#000000`), Dim (`#15202b`), and Light (`#ffffff`).
  - High-resolution canvas rendering via `html2canvas` at `scale: 3` (`image/png`), ensuring crisp, razor-sharp downloads.

### 4. Resume Builder — Skills Pill Wrapping & Clean A4 Export
- **Path**: `/resume/resume-builder/`
- **Issue**: Adding multiple long skills caused pill badges to break awkwardly inside buttons or get sliced across page breaks. Additionally, downloaded PDFs previously included the preview card's dark borders and outer drop shadows.
- **Fix**:
  - Styled skills pill badges with `display: inline-flex; white-space: nowrap; max-width: 100%; break-inside: avoid; page-break-inside: avoid;` to guarantee badge integrity.
  - Upgraded PDF exporter (`exportExactElementPdf`) to stage an off-screen pristine A4 clone (`794px × 1123px`, 0 border-radius, clean `#ffffff` background, no drop shadows, no preview borders) before rendering to canvas at `scale: 2.5`.
  - Preserved exact clickable hyperlink coordinates mapped to PDF page annotations.

### 5. Chimp Test — Tile Shrink Glitch
- **Path**: `/brain/chimp-test/`
- **Issue**: Clicking on tile 1 removed or altered the inner content, causing tiles to shrink and distort the grid layout.
- **Fix**: Styled tiles with fixed aspect ratio (`min-w-[36px] min-h-[36px] aspect-square`) and hid numbers by setting `opacity: 0` on inner `<span>` elements while keeping the button footprint stable.

### 6. Mental Math Test — Equation Overwrite & Difficulty Controls
- **Path**: `/brain/mental-math-test/`
- **Issue**: Starting the game caused the countdown timer to overwrite the math equation text inside `#math-prob-text`, and the `Easy`, `Medium`, and `Hard` buttons lacked click listeners.
- **Fix**:
  - Scoped timer updates to the header stat elements without touching the problem canvas.
  - Attached click listeners to `Easy`, `Medium`, and `Hard` buttons, scaling problem complexity (Easy: 1-digit addition/subtraction; Medium: 2-digit operations and multiplication; Hard: 2-digit multiplication and 3-operand expressions).

### 7. Engine Duplication & Dead Game / Brain Mode Buttons
- **Issue**: Duplicate engine definitions in `dist/js/hivly-core-engine.js` were overriding the feature-rich engines in `dist/js/hivly-game-engine.js`, and several tools had mode or difficulty buttons that were never wired to event listeners.
- **Fix**:
  - **Sudoku (`/game/sudoku/`)**: Removed duplicate 3-puzzle engine from `hivly-core-engine.js` so that `hivly-game-engine.js`'s dynamic generator, solver, pencil notes, hints, and difficulty selector (`Easy`, `Medium`, `Hard`, `Expert`) run without interference.
  - **Memory Match Game (`/game/memory-match/`)**: Removed duplicate fruit-only engine from `hivly-core-engine.js`, delegating full control to `hivly-game-engine.js` (supporting 4x4, 4x5, 6x6 grid sizes, moves, timer).
  - **Checkers (`/game/checkers/`)**: Attached click listeners to `vs Computer` and `2 players` buttons, and connected the difficulty selector (`Easy`, `Medium`, `Hard`) to adjust AI heuristic evaluation and search depth.
  - **Solitaire (`/game/solitaire/`)**: Attached listeners to `Draw 1` and `Draw 3` buttons, correctly managing draw count during deck cycling.
  - **Memory Match Brain (`/brain/memory-match/`)**: Wired `Easy` (6 pairs / 12 cards), `Medium` (8 pairs / 16 cards), and `Hard` (12 pairs / 24 cards) difficulty selectors.
  - **Dual N-Back (`/brain/dual-n-back/`)**: Attached listeners to `2-back`, `3-back`, and `4-back` buttons, dynamically adjusting N-back target evaluation and trial statistics.
  - **Trail Making Test (`/brain/trail-making-test/`)**: Fixed SVG line creation crash by switching to `document.createElementNS('http://www.w3.org/2000/svg', 'line')`.

### 8. Guides 302 Redirect to Homepage
- **Path**: `/guides/*` (all 904 guide pages)
- **Issue**: A legacy editorial redirect in `src/worker.js` and `server.js` was intercepting any path starting with `/guides/` and redirecting users with a 302 to the homepage `/`.
- **Fix**: Removed `/guides/` from the editorial redirect rule, enabling direct static asset delivery with HTTP 200 across all 904 tool guides.

### 9. Word Guess / Wordle Submitted Rows Deletion & Cell Selection
- **Path**: `/game/word-guess/` & `/game/wordle/`
- **Issue**: Pressing backspace could delete letters from previously submitted rows due to a duplicate un-synced engine in `hivly-core-engine.js`. Additionally, players could not click specific tiles to place letters.
- **Fix**:
  - Removed duplicate engine from `hivly-core-engine.js`.
  - Locked submitted rows permanently: Backspace strictly operates within the active `currentRow` and can never touch or clear previous rows.
  - Enabled interactive cell selection: clicking any tile in `currentRow` sets focus to that cell with a gold outline ring (`ring-2 ring-[var(--accent)] border-[var(--accent)] scale-[1.03]`).
  - Added ArrowLeft and ArrowRight keyboard navigation and user feedback toasts.

---

### 10. Overhaul 13 Remaining Generic Textarea Tools in Brain & Play
- **Paths**:
  - `/brain/auditory-reaction-time/`: Audio tone generator with ms-accurate reaction response.
  - `/brain/brain-age-test/`: Multi-drill battery calculating functional brain age against cognitive norms.
  - `/brain/color-blindness-test/`: 6-plate Ishihara pseudo-isochromatic test diagnosing Protan/Deutan deficiencies.
  - `/brain/corsi-block-test/`: 9-block spatial span tapping drill testing spatial working memory.
  - `/brain/digit-span-test/`: Miller's Law working memory drill testing sequential digit recall.
  - `/brain/hearing-age-test/`: High-frequency audio sweep (8kHz - 20kHz) diagnosing auditory age threshold.
  - `/brain/peripheral-vision-test/`: Central fixation cross with rapid peripheral dot detection across 4 visual quadrants.
  - `/brain/pitch-perception-test/`: Two-tone frequency discrimination drill measuring just-noticeable difference (JND in Hz).
  - `/brain/reading-speed-test/`: Standardized text passage with active reading timer calculating WPM and 4-question comprehension evaluation.
  - `/brain/subitizing-test/`: Flash dot array (1-9 dots for 200ms) testing instant perceptual subitizing vs counting.
  - `/brain/time-perception-test/`: 5s, 10s, 30s target interval reproduction drill measuring time compression bias.
  - `/play/love-calculator/`: Name-pair compatibility engine with affinity %, harmonic metrics, and relationship badges.
  - `/play/what-generation-am-i/`: Interactive birth year slider (1930–2026) categorizing generations (Gen Alpha to Silent) with cultural traits.
- **Fix**: Replaced generic textarea boilerplate with dedicated visual workbenches and reactive listeners in `setupVisualPreviewSuites()` in `hivly-core-engine.js`.

### 11. Dual Game Engine Conflict & Hard Mode / Difficulty Button Unresponsiveness
- **Paths**: `/game/minesweeper/`, `/game/block-puzzle/`, `/game/2048/`, `/game/tic-tac-toe/`, `/game/snake/`, `/game/connect-four/`, `/game/hangman/`
- **Issue**:
  - Both `hivly-core-engine.js` and `hivly-game-engine.js` were attaching click handlers to the same games.
  - In Minesweeper, `hivly-core-engine.js` hardcoded a 9x9 grid that overwrote `hivly-game-engine.js`'s multi-difficulty engine, causing the difficulty select (`Beginner`, `Intermediate`, `Expert`) to do nothing.
  - In Block Puzzle, the on-page controls (`Move left`, `Rotate`, `Move right`, `Hard drop`) were unhandled by the engine, leaving the Hard Drop feature non-functional.
  - In Connect Four, Tic-Tac-Toe, and Snake, duplicate listeners caused race conditions and double ticks.
- **Fix**:
  - Delegated `minesweeper`, `2048`, `tic-tac-toe`, `snake`, `connect-four`, and `hangman` cleanly to `hivly-game-engine.js` by adding early returns in `setupGamesSuite()` in `hivly-core-engine.js`.
  - In Minesweeper, changing difficulty between Beginner (9x9, 10 mines), Intermediate (16x16, 40 mines), and Expert (16x30, 99 mines) now dynamically rebuilds and resizes the board with full responsive CSS grid column layouts.
  - In Block Puzzle, added dedicated `⚡ Hard Drop` button and spacebar shortcut that drops the active tetromino to the bottom immediately and locks it, and wired all on-page buttons.

### 12. Clock & Timer Suite Unresponsiveness, Dead Buttons & Duplicate Display Rendering (Issue #28)
- **Paths**: All 15 time tools under `/time/` (`/time/timer/`, `/time/digital-clock/`, `/time/stopwatch/`, `/time/pomodoro-timer/`, `/time/alarm-clock/`, `/time/metronome/`, `/time/chess-clock/`, `/time/egg-timer/`, `/time/bomb-timer/`, `/time/sleep-timer/`, `/time/tabata-timer/`, `/time/interval-timer/`, `/time/classroom-timer/`, `/time/countdown-timer/`, `/time/world-clock/`)
- **Issue**:
  - Buttons like Start, Reset, Lap, Fullscreen, preset duration chips (e.g. 1 min, 5 min, 10 min), and mode switches (e.g. 24-hour vs 12-hour, Pomodoro Focus vs Break) were completely unresponsive or non-interactive.
  - Legacy `setupTimeSuite` overwrote child containers inside the island card, producing broken layouts, stacked duplicate `05:00` timer displays, and leaving native template buttons orphaned with no event listeners.
- **Fix**:
  - Completely refactored `setupTimeSuite(ctx)` in `dist/js/hivly-core-engine.js` to eliminate DOM destruction and bind directly to Astro pre-rendered Honeycomb elements.
  - Stopwatch: Accurately counts up to centisecond resolution with dynamic lap recording table, pause/resume, and clean reset.
  - Timer & Classroom Timer: Bound preset chips (1m, 3m, 5m, 10m, 15m, 20m, 25m), hours/minutes/seconds inputs, and audio chime notification upon completion.
  - Digital Clock: Reactive 24-hour vs 12-hour AM/PM toggling, show/hide seconds, show/hide full localized date, and fullscreen mode.
  - Pomodoro Timer: Filtered mode tabs to focus/short break/long break spans, wired session counter, skip, reset, and configurable settings prompts.
  - Alarm Clock: Live time display, HTML5 time picker arm/disarm toggle, tone selector, and preview tone via Web Audio API.
  - Metronome: BPM slider (30–300), precision tap tempo calculation, +1/-1 tempo adjustment, beats-per-bar accents, visual pulsating dots, and Web Audio click.
  - Chess Clock: Two-player responsive dual clocks with turn-switching click triggers, time increment addition per move, move counters, and tournament presets.
  - Egg Timer & Bomb Timer: Preset buttons with active state highlights, animated ticking countdowns, and alert cues.
  - Tabata & Interval Timers: Full preparation, work, rest, and multi-set phases with dynamic color-coded status banners and audio beeps.
  - World Clock: Live multi-timezone updates, add city from select dropdown with immediate local time calculation, and individual city removal.

### 13. Tool Issue Reporting Modal, Diagnostic Device Metadata Collection & Privacy Policy Disclosures (Issue #30)
- **Paths**: Machine-wide across all tool pages (`/dist/js/hivly-core-engine.js`), `/api/report`, `/privacy/`, and `/terms/`
- **Feature & Enhancements**:
  - Added an accessible "Report an issue" button across all tool pages (embedded in the action toolbar and as a discreet, accessible floating bottom pill).
  - Designed responsive `#hivly-report-modal` with category selection (broken buttons, calculation errors, layout defects, performance issues), description textarea, optional email, and honeypot anti-spam trap.
  - Transparently captured non-personally identifiable diagnostic device metadata (browser user agent, operating system, viewport, screen resolution, pixel ratio, language, touch capabilities, color scheme, tool URL, and timestamp) strictly to reproduce edge-case defects across diverse devices.
  - Included a prominent in-modal Privacy Notice and collapsible JSON preview detailing all technical metadata being transmitted.
  - Implemented `/api/report` with IP-based rate limiting (5 reports per 15 minutes), 32KB payload limits, validation, and persistent storage on disk (`data/reports/*.json`) and Cloudflare Workers edge.
  - Updated Privacy Policy (`/privacy/`) with dedicated Section 3 detailing diagnostic metadata collection, strict debugging usage, no-sale guarantee, and permanent deletion upon resolution.
  - Updated Terms of Service (`/terms/`) covering user feedback and abuse prevention.

---

## 🟡 Open Issues (Cataloged for Dedicated Implementation)

All reported and discovered tool issues and generic textarea tools have been completely resolved and verified!

