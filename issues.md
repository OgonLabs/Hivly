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

## 🟡 Open Issues (Cataloged for Dedicated Implementation)

The following 13 tools currently display a generic textarea input instead of a custom interactive drill or game board. They should each be overhauled with dedicated interactive interfaces:

1. **Auditory Reaction Time Test** (`/brain/auditory-reaction-time/`):
   - Current: Generic textarea.
   - Required: Pure audio tone generator at random intervals (1–5 seconds) with millisecond-accuracy reaction time measurement on keypress/tap.

2. **Brain Age Test** (`/brain/brain-age-test/`):
   - Current: Generic textarea.
   - Required: Multi-drill cognitive test battery (processing speed, short-term memory, reaction time) calculating an estimated brain age score against baseline norms.

3. **Color Blindness Test** (`/brain/color-blindness-test/`):
   - Current: Generic textarea.
   - Required: Interactive Ishihara-style pseudo-isochromatic plates testing Red-Green (Protan/Deutan) and Blue-Yellow (Tritan) deficiencies with multiple choice input.

4. **Corsi Block-Tapping Test** (`/brain/corsi-block-test/`):
   - Current: Generic textarea.
   - Required: 9-block spatial span test flashing random sequences of increasing length, measuring forward and backward spatial working memory span.

5. **Digit Span Test** (`/brain/digit-span-test/`):
   - Current: Generic textarea.
   - Required: Sequential number presentation drill testing forward and backward auditory digit recall span (Miller's Law $7 \pm 2$).

6. **Hearing Age Test** (`/brain/hearing-age-test/`):
   - Current: Generic textarea.
   - Required: Frequency sweep generator (8,000 Hz to 20,000 Hz) to determine high-frequency hearing cutoff and approximate physiological hearing age.

7. **Peripheral Vision Test** (`/brain/peripheral-vision-test/`):
   - Current: Generic textarea.
   - Required: Central fixation point requiring continuous focus while detecting peripheral flashing stimuli at varying visual angles.

8. **Pitch Perception Test** (`/brain/pitch-perception-test/`):
   - Current: Generic textarea.
   - Required: Two-tone frequency discrimination drill testing just-noticeable difference (JND) in Hertz between successive tones.

9. **Reading Speed & Comprehension Test** (`/brain/reading-speed-test/`):
   - Current: Generic textarea.
   - Required: Standardized reading passage with start/stop timer calculating Words Per Minute (WPM), followed by a 4-question comprehension quiz.

10. **Subitizing Test** (`/brain/subitizing-test/`):
    - Current: Generic textarea.
    - Required: Rapid visual dot array flashes (1 to 9 dots for 200ms) testing instant quantity perception vs. counting.

11. **Time Perception Test** (`/brain/time-perception-test/`):
    - Current: Generic textarea.
    - Required: Target interval reproduction drill (e.g. estimate 5s, 10s, 30s without a clock) measuring overestimation/underestimation bias.

12. **Love Calculator** (`/play/love-calculator/`):
    - Current: Generic textarea.
    - Required: Two-name romantic compatibility calculation with affinity percentages, astrological resonance, and fun relationship metrics.

13. **What Generation Am I?** (`/play/what-generation-am-i/`):
    - Current: Generic textarea.
    - Required: Birth year selector providing instant generational categorization (Gen Alpha, Gen Z, Millennial, Gen X, Boomer, Silent) with cultural timeline milestones and traits.
