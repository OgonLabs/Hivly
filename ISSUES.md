# Hivly Engineering Issues & Resolution Playbook

This document records architectural, runtime, and integration defects discovered in Hivly, along with their root causes, fixes applied, and prevention guidelines to prevent regressions in future updates.

---

## 1. Top-Level Variable Scope & Premature Function Closure
* **Category**: Runtime / JavaScript Execution
* **Affected Files**: [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js)
* **Symptom**: Clicking theme preview cards or buttons threw `ReferenceError: ctx is not defined` and `ReferenceError: applyTheme is not defined`. Entire engine initialization halted.
* **Root Cause**:
  * An automated patch inserted new math tool additions after `setupMathSuite(ctx)` had already closed its braces.
  * When `hivly-core-engine.js` loaded, top-level evaluation encountered `if (ctx.path.includes(...))` in global scope where `ctx` was undefined.
  * This unhandled error aborted the rest of `init()`, preventing `setupGlobalUtilities()` and `mountThemeSwitcher()` from executing.
* **The Fix**:
  * Moved all tool additions inside their parent suite function before the closing braces.
  * Bound user-facing utility functions (`applyTheme`) explicitly to `window` (`window.applyTheme = applyTheme;`).
* **Prevention Rule**: Always validate new engine code in Node.js (`new Function(code)`) and verify in a headless browser (e.g. `playwright-cli open` + `playwright-cli console`) to confirm 0 unhandled console errors before shipping.

---

## 2. Unicode Surrogate-Pair Splitting in Font & Text Generators
* **Category**: Encoding / String Manipulation
* **Affected Files**: [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js) (`setupFontSuite`)
* **Symptom**: Mathematical alphanumeric text generators (bold, italic, cursive/script, gothic, double-struck) rendered replacement squares (``) or broken surrogate characters.
* **Root Cause**:
  * Mathematical alphanumeric symbols in Unicode SMP (e.g., `𝒜` `U+1D49C`) require 2 UTF-16 code units (surrogate pairs `\uD835\uDC9C`).
  * Indexing raw JavaScript strings by index (`str[offset]`) split the high surrogate from the low surrogate, generating lone surrogates that browser layout engines reject.
  * In italic style, lowercase `h` has no SMP character; it must map to Planck constant `ℎ` (`\u210E`).
* **The Fix**:
  * Replaced string-offset calculation with explicit character dictionaries and used `Array.from()` / code-point iterators to keep 32-bit characters intact.
* **Prevention Rule**: Never index raw strings containing Unicode SMP symbols with bracket access (`str[i]`). Always use `Array.from(str)` or `for (const char of str)` and verify code points in character maps.

---

## 3. Google Search Console Breadcrumbs Schema Validation Error
* **Category**: SEO / Structured Data (Schema.org)
* **Affected Files**: 148 static HTML files in [`/root/hivly/dist/`](file:///root/hivly/dist/)
* **Symptom**: Google Search Console flagged `Invalid URL in field 'id' (in 'itemListElement.item')`.
* **Root Cause**:
  * Schema.org `BreadcrumbList` JSON-LD blocks had relative URLs in `itemListElement[].item` (e.g., `"item": "/tools/"`, `"item": "/"`).
  * Google Rich Results guidelines strictly mandate fully qualified, absolute canonical URLs for the `item` / `@id` attribute.
* **The Fix**:
  * Converted all relative `"item"` URLs to absolute canonical URLs (e.g., `"item": "https://hivly.live/tools/"`, `"item": "https://hivly.live/"`).
* **Prevention Rule**: All Schema.org JSON-LD structured data fields referencing URLs must be fully qualified canonical URLs (`https://hivly.live/...`).

---

## 4. Unwanted Third-Party AdSense & Tracking Scripts
* **Category**: Security / AdSense Compliance
* **Affected Files**: All HTML files in [`/root/hivly/dist/`](file:///root/hivly/dist/)
* **Symptom**: Unknown legacy publisher ID (`ca-pub-8376121849789344`) was embedded via delayed interaction listeners across 103 HTML pages.
* **Root Cause**:
  * Legacy site templates bundled an ad-loading interaction script triggered on touch/mouse movement.
* **The Fix**:
  * Completely stripped the old script, listener blocks, and comment banners across all files.
  * Injected the user's correct publisher script (`ca-pub-4078921734446949`) cleanly into the `<head>` of all 859 pages.
* **Prevention Rule**: Run automated regex sweeps (`grep -rn "ca-pub-" dist/`) before deployments to verify only authorized client IDs exist.

---

## 5. Event Listener Duplication & 4x Multi-Rendering
* **Category**: DOM / Event Handling
* **Affected Files**: [`/root/hivly/dist/js/image-tools-engine.js`](file:///root/hivly/dist/js/image-tools-engine.js)
* **Symptom**: Image tools rendered UI cards 4 times consecutively on page load or file drops.
* **Root Cause**:
  * Re-entrant initialization calls attached drag-and-drop and file input listeners multiple times without checking if the elements were already bound.
* **The Fix**:
  * Added guard flags on interactive elements:
    ```javascript
    if (dropZone.dataset.bound) return;
    dropZone.dataset.bound = 'true';
    ```
* **Prevention Rule**: Always guard global listener registrations on persistent DOM nodes with `element.dataset.bound = 'true'`.

---

## 6. Dropzone Event Hijacking & Input Collisions Across Suites
* **Category**: Architecture / Multi-Suite Coordination
* **Affected Files**: [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js) (`setupExcelSuite`, `setupFilesSuite`)
* **Symptom**: On `/files/zip-extractor/` and `/files/zip-creator/`, dropping or selecting a ZIP file triggered Excel spreadsheet parser errors instead of unzipping.
* **Root Cause**:
  * `setupExcelSuite` checked generic selectors (`input[type="file"]`, `.border-dashed`) without validating if the current tool path was actually an Excel/CSV tool.
* **The Fix**:
  * Enforced strict context guards at the top of each suite:
    ```javascript
    const isExcel = ctx.category === 'excel' || ctx.path.includes('/excel/') || ctx.host.startsWith('excel.');
    if (!isExcel) return;
    ```
  * Bundled offline [`/root/hivly/dist/js/jszip.min.js`](file:///root/hivly/dist/js/jszip.min.js) and wired independent handlers for `setupFilesSuite`.
* **Prevention Rule**: Every domain suite in `hivly-core-engine.js` must guard execution with an explicit `isCategory` check before attaching DOM listeners.

---

## 7. Draw Suite Routing Fallback to Whiteboard
* **Category**: UI/UX / Feature Misalignment
* **Affected Files**: [`/root/hivly/dist/draw/`](file:///root/hivly/dist/draw/)
* **Symptom**: Specialized tools like Diagram Maker, Org Chart Maker, and Wireframe Tool all rendered a blank freehand drawing canvas.
* **Root Cause**:
  * The generic draw suite routed all sub-tools under `/draw/*` into the fallback HTML5 canvas whiteboard handler.
* **The Fix**:
  * Built dedicated visual element toolbars:
    * `/dev/mermaid-editor/` & `/draw/diagram-maker/`: Mermaid visual toolbar with 1-click syntax injection (nodes, decisions, cylinders, subroutines).
    * `/draw/org-chart-maker/`: Dedicated tree hierarchy generator with department tags and PNG export.
    * `/draw/wireframe-tool/`: Component blocks generator (Navbar, Hero, 3-Card Grid, Form, Footer).
* **Prevention Rule**: Do not use broad wildcard fallbacks that mask distinct tool specifications.

---

## 8. Missing Client-Side Hydration in Built Astro Output
* **Category**: Framework / Architecture Discovery
* **Affected Files**: [`/root/hivly/dist/`](file:///root/hivly/dist/)
* **Symptom**: Buttons, inputs, and forms across 750+ tools were rendered in static SSR HTML inside `<astro-island>`, but lacked hydration scripts in `dist/_astro/`.
* **Root Cause**:
  * The original Astro build produced server-rendered HTML components without active client hydration scripts in the distribution directory.
* **The Fix**:
  * Architected [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js) to query SSR DOM elements directly (`astro-island`) and bind reactive vanilla JavaScript event listeners client-side.
* **Prevention Rule**: When Astro islands lack client-bundle JS, use `hivly-core-engine.js` suites to wire vanilla listeners to the pre-rendered HTML controls.

---

## 9. Missing Handlers for Dynamic Interactive Tools
* **Category**: Feature Completeness / DOM Wiring
* **Affected Files**: [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js) (`setupDynamicToolsEngine`)
* **Symptom**: Clicking "Process" on 228 tools with `id="tool-interactive-area"` returned no output.
* **Root Cause**:
  * Tool templates included the container `<div id="tool-interactive-area">`, but `executeTool()` only handled 38 specific slugs.
* **The Fix**:
  * Implemented dedicated algorithm handlers for Dev, Finance, Health, Cook, DIY/Fence, Date/Time, Study, Resume, and QR tools.
* **Prevention Rule**: Audit newly added tools against `CHECKLIST.md` and verify that their slug is handled in `executeTool()`.

---

## 10. Math Suite Missing Dedicated Handlers
* **Category**: Feature Completeness / Math Engine
* **Affected Files**: [`/root/hivly/dist/math/`](file:///root/hivly/dist/math/)
* **Symptom**: Buttons on Scientific Calculator (44 buttons), Matrix Calculator (6 operations), Equation Solver (linear/quadratic), and Ratio Calculator did not respond to clicks.
* **Root Cause**:
  * `setupMathSuite` only implemented percentage, factorial, exponent, and GCD/LCM calculators, leaving the other 4 tools unwired.
* **The Fix**:
  * Implemented expression parser with DEG/RAD and trig functions for Scientific Calculator.
  * Implemented 2x2 matrix operations (addition, subtraction, multiplication, determinant, inverse, transpose).
  * Implemented linear and quadratic root solvers with step-by-step discriminant.
  * Implemented ratio simplifier, proportion solver ($A:B = C:?$), and scale multiplier.
* **Prevention Rule**: Always verify that every interactive button in a calculator interface has an attached event listener.

---

## 11. Missing Custom 404/500 Error Pages and Edge Redirect Trapping
* **Category**: HTTP Routing & Edge Reliability
* **Affected Files**: [`/root/hivly/dist/404.html`](file:///root/hivly/dist/404.html), [`/root/hivly/dist/500.html`](file:///root/hivly/dist/500.html), [`/root/hivly/src/worker.js`](file:///root/hivly/src/worker.js), [`/root/hivly/server.js`](file:///root/hivly/server.js)
* **Symptom**: Unmapped tool URLs returned generic plain text `404 Not Found` or empty edge responses instead of a branded, helpful error interface.
* **Root Cause**:
  1. No standalone `404.html` or `500.html` existed in `dist/`.
  2. Cloudflare Workers `env.ASSETS` binding enforces clean URLs (`html_handling: "drop-trailing-slash"`), causing `env.ASSETS.fetch('/404.html')` to return a `307 Temporary Redirect` to `/404`. If an edge worker checks `custom404.status === 200`, the redirect response causes the worker to fall back to an empty body.
  3. Non-GET/HEAD verbs and server crashes returned raw text without CSS or navigation links.
* **The Fix**:
  1. Created standalone, responsive error pages with embedded tool search, popular category cards, diagnostic pills, and action links.
  2. Deployed both flat files (`/dist/404.html`, `/dist/500.html`) and folder indexes (`/dist/404/index.html`, `/dist/500/index.html`) plus an interactive testing suite at `/dist/error/`.
  3. Added redirect-following handling in `src/worker.js` and status simulation (`?status=real`) in both Node.js and Cloudflare Workers.
* **Prevention Rule**: Always create both `/404.html` and `/404/index.html` for edge platforms with asset bindings, and verify with `curl -sS https://<domain>/missing-path` that the HTML body is rendered.

---

## 12. Dynamic Tool Fallback Defect in `setupDynamicToolsEngine` (216 Tools Affected)
* **Category**: Tool Engine & Client-Side Execution
* **Affected Files**: [`/root/hivly/dist/js/hivly-core-engine.js`](file:///root/hivly/dist/js/hivly-core-engine.js), [`/root/hivly/scripts/tools-generator/`](file:///root/hivly/scripts/tools-generator/)
* **Symptom**: Exactly 216 dynamic tools across 17 categories (AI, Dev, Finance, Construction/Fence, Brain, Health, Study, Cook, Print, Files, QR, Time) fell into `// 5. General Fallback`, outputting generic character and word counts (`Processed <slug>: Characters: X, Words: Y, Lines: Z`) instead of performing calculations or generating results.
* **Root Cause**:
  1. `setupDynamicToolsEngine` had only 49 tools explicitly mapped, leaving 216 interactive tools unhandled.
  2. The input validation guard `if (!text && !slug.includes('generator') ...)` prevented calculators, templates, and testing tools from rendering demonstration outputs when clicked empty.
* **The Fix**:
  1. Engineered modular, mathematically exact, and domain-accurate algorithm handlers for all 216 missing tools across AI (31 tools), Dev (82 tools), Finance (27 tools), Fence/DIY (27 tools), and Brain/Health/Study/Cook/Print/Misc (49 tools).
  2. Relaxed input guard to allow calculators, charts, builders, and testers to run with smart defaults.
  3. Established automated verification scripts (`test_batch_tools.cjs` and in-memory VM tests) proving 100% execution pass rate with 0 fallbacks remaining.
* **Prevention Rule**: Never rely on a generic text-statistic fallback for interactive tools. Always test the full set of registered slugs against the execution switch to verify 0 unmapped interactive tools.
