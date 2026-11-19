# Hivly Complete User & Developer Guide

Welcome to **Hivly** (`https://hivly.live`), a fast, privacy-first suite of over 550+ browser utilities. Every tool runs 100% locally in your browser using modern Web APIs—your files, text, calculations, and inputs are never uploaded to any remote server.

---

## Table of Contents

1. [Core Principles](#core-principles)
2. [Single-Domain Architecture](#single-domain-architecture)
3. [The 11 Main Tool Suites](#the-11-main-tool-suites)
4. [Step-by-Step Usage Examples](#step-by-step-usage-examples)
5. [Offline Access & PWA Support](#offline-access--pwa-support)
6. [How to Verify Privacy Locally](#how-to-verify-privacy-locally)
7. [Development & Deployment Guide](#development--deployment-guide)

---

## Core Principles

* **100% Client-Side Processing**: Computations, conversions, media decoding, and text operations are executed entirely on your CPU/GPU using WebAssembly, Web Audio API, Canvas, and HTML5 APIs.
* **Zero Telemetry & Zero Cookies**: No third-party ad networks, no analytics trackers, no tracking pixels, and no user surveillance.
* **No Sign-Up or Paywalls**: Every tool is open, free, and unrestricted.
* **Offline-Ready**: Once loaded, tools work seamlessly without an active internet connection.

---

## Single-Domain Architecture

All tools and categories are consolidated directly under the main domain **`https://hivly.live`**:

| Route Pattern | Description | Example |
| :--- | :--- | :--- |
| `https://hivly.live/` | Main portal & universal command palette (`Ctrl+K` or `/`) | Homepage |
| `https://hivly.live/<category>/` | Category Hub directory | `https://hivly.live/dev/` |
| `https://hivly.live/<category>/<tool>/` | Full tool workspace | `https://hivly.live/text/word-counter/` |
| `https://hivly.live/<tool>/` | Transparent short-link redirect | `https://hivly.live/stopwatch/` |

> [!NOTE]
> All previous subdomains (e.g. `dev.hivly.live`, `text.hivly.live`) automatically 301 permanently redirect to the unified `https://hivly.live/<category>/<tool>/` structure.

---

## The 11 Main Tool Suites

Hivly organizes its 550+ utilities into 11 distinct pillars:

### 1. Text & Typography (`/text/`, `/font/`)
* **Key Tools**: Word Counter, Character Counter, Case Converter, Slugify Text, Find & Replace, Remove Duplicates, Bionic Reading, Text Diff Checker, Fancy Unicode Font Generators.
* **Capabilities**: Live keystroke analysis, reading time estimation, sentence/paragraph breakdowns, and one-click copy.

### 2. Developer & Network Utilities (`/dev/`)
* **Key Tools**: Base64 Encode/Decode, JSON Formatter & Validator, JWT Decoder, Regex Tester, UUID Generator, Timestamp Converter, CIDR to IP Range, DNS & WHOIS lookups, Crontab syntax generator.
* **Capabilities**: Collapsible syntax tree formatting, minification, and cryptographic hashing.

### 3. Physical & Unit Converters (`/convert/`)
* **Key Tools**: Length, Weight, Temperature, Area, Volume, Speed, Pressure, Power, Energy, Data Storage, Time, and Angle converters.
* **Capabilities**: Instant bidirectional live sync, unit swapping, precision control, and exponential formatting.

### 4. Mathematics & Formulas (`/math/`)
* **Key Tools**: Percentage Calculator (3 calculation modes), Fraction Calculator (+, −, ×, ÷ with step-by-step reduction), Quadratic Formula solver, Scientific Notation, Statistics & Standard Deviation.
* **Capabilities**: Shows exact formulas, simplified expressions, and step-by-step explanations.

### 5. Date, Time & Calendars (`/date/`, `/time/`)
* **Key Tools**: Date Difference Calculator (Days, Months/Days, Business Days), Add/Subtract Days, Age Calculator, Stopwatch with Lap times, Pomodoro Timer, Countdown Timer, World Clock.
* **Capabilities**: Millisecond timer accuracy, audio alert chime on countdown completion, and business day holiday exclusions.

### 6. Finance & Business (`/finance/`, `/invoice/`)
* **Key Tools**: Compound Interest Calculator with contribution frequency, Mortgage & Amortization Calculator, Auto Loan Calculator, Invoice Generator, Receipt Maker.
* **Capabilities**: Total interest breakdown, interactive amortization tables, and print-ready PDF invoices.

### 7. Health, Fitness & Cooking (`/health/`, `/cook/`)
* **Key Tools**: Calorie Calculator (Mifflin-St Jeor TDEE formula), BMI Calculator with health category badges, Recipe Scaler (with ingredient fraction parsing), Oven & Air Fryer converters.
* **Capabilities**: Personalized basal metabolic rate computation and fractional recipe measurement conversions.

### 8. Audio, Video & 3D (`/audio/`, `/video/`, `/3d/`)
* **Key Tools**: Audio Trimmer, Volume Booster, Audio Speed Changer, Video Compressor, Video to GIF, 3D Model Viewer (GLB, GLTF, STL, OBJ).
* **Capabilities**: Web Audio API waveform visualization, pure in-browser PCM export, and Three.js 3D viewport controls.

### 9. Images, Canvas & Color (`/image/`, `/color/`, `/draw/`)
* **Key Tools**: Image Compressor, Resizer, Image Cropper, Color Picker, Palette Generator, Contrast Checker (WCAG compliance), Whiteboard & Mind Map.
* **Capabilities**: Client-side Canvas manipulation, WebP/PNG/JPEG compression slider, and SVG exporting.

### 10. Spreadsheets, PDF & Files (`/pdf/`, `/excel/`, `/files/`, `/qr/`)
* **Key Tools**: PDF Merge, PDF Split, PDF Rotate, CSV to JSON, Excel to CSV, File Checksum (SHA-256 / MD5), QR Code Generator & Scanner.
* **Capabilities**: Zero-server file reading via FileReader API, drag-and-drop batch processing, and high-density SVG/PNG QR generation.

### 11. Games, Brain & Interactive (`/game/`, `/brain/`, `/test/`, `/play/`)
* **Key Tools**: 2048, Snake, Tic-Tac-Toe, Reaction Time Test, Mouse Click CPS Test, Aim Trainer, Spin the Wheel, Decision Matrix, Random Team Picker.
* **Capabilities**: Responsive canvas rendering, keyboard navigation, high score persistence in `localStorage`.

---

## Step-by-Step Usage Examples

### Example A: Counting Words & Reading Time
1. Navigate to [`https://hivly.live/text/word-counter/`](https://hivly.live/text/word-counter/).
2. Paste or type your draft into the text area.
3. Observe live counter metrics: word count, character count, sentence count, paragraph count, and estimated reading time.
4. Click **Try a sample** to view example statistics or **Clear** to reset.

### Example B: Calculating Compound Interest
1. Navigate to [`https://hivly.live/finance/compound-interest-calculator/`](https://hivly.live/finance/compound-interest-calculator/).
2. Enter initial investment principal (e.g. `$10,000`), annual rate (e.g. `7%`), investment duration in years, and optional monthly contribution.
3. The engine automatically outputs your total accumulated balance, total contributions, and total earned interest.

### Example C: Generating a QR Code
1. Navigate to [`https://hivly.live/qr/qr-code-generator/`](https://hivly.live/qr/qr-code-generator/).
2. Enter any URL or plain text in the input field.
3. Select desired resolution or error correction level.
4. Click **Download QR Code (PNG)** to save the rendered image directly to your device.

---

## Offline Access & PWA Support

Hivly is packaged as a Progressive Web App (PWA):
1. **Desktop Chrome / Edge**: Click the install icon in the address bar or the **Install Hivly** toast at the bottom of the screen.
2. **Mobile Safari (iOS)**: Tap the **Share** button, then select **Add to Home Screen**.
3. **Android Chrome**: Tap the menu (three dots) and select **Install app**.
4. Once cached, all tools function completely offline without an internet connection.

---

## How to Verify Privacy Locally

You do not have to take our word for it—you can verify that your data never leaves your device:
1. Open any tool page (e.g. [`https://hivly.live/dev/base64-encode-decode/`](https://hivly.live/dev/base64-encode-decode/)).
2. Open your browser Developer Tools (`F12` or right-click -> **Inspect**).
3. Switch to the **Network** tab.
4. Paste confidential text, upload a test file, or run a calculation.
5. Notice that **zero outbound HTTP requests** are fired while using the tool. All processing happens in local memory.

---

## Development & Deployment Guide

### Local Development
```bash
# Clone the repository
git clone https://github.com/Fire162/hivly.git
cd hivly

# Install dependencies
pnpm install

# Start local preview server on port 3333
pnpm start
```

### Deploy to Cloudflare Workers
```bash
# Deploy static assets and edge router
pnpm run deploy
```
