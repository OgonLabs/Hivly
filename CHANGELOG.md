# Changelog

All notable changes to the Hivly platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-11-20 04:37 IST

### Added
* Universal 578-rule high-contrast Tailwind palette engine (`hivly-theme-bridge`) covering 13 color families (slate, zinc, gray, red, rose, orange, amber, yellow, emerald, teal, blue, indigo, purple) across all standard shades (50-950) with `!important` priority.
* Comprehensive interactive client hydration across Brain, Game, Play, Device Test, Time, Color, and QR suites.

### Fixed
* Restored dynamic Tailwind CSS color utility classes purged at build time by Astro, eliminating transparent and unstyled UI elements across interactive tools.
* Fixed non-standard `:has-text(...)` DOM query in Solitaire that caused uncaught `SyntaxError` exceptions.
* Fixed SVG action buttons (Enter and Backspace) in Word Guess to support both on-screen and physical keyboard submissions.
* Corrected color contrast and state transitions for Stroop Test, Reaction Time, 2048, Tic-Tac-Toe, Connect Four, Simon, Checkers, and Trail Making Test.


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
