# Changelog

All notable changes to the Hivly platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed
* Standardized inline color rendering and state styling across dynamic tools (Stroop Test, Reaction Time, Simon, 2048, Solitaire, Minesweeper, Checkers, and Time tools) without modifying global stylesheets.
* Resolved non-standard `:has-text(...)` pseudo-class syntax error in Solitaire DOM queries.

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
