// Cloudflare Worker for Hivly (Supports Root & Multi-Subdomain Routing)
const TOOL_MAP = {
  "3d-model-viewer": "3d",
  "glb-viewer": "3d",
  "gltf-viewer": "3d",
  "obj-viewer": "3d",
  "ply-viewer": "3d",
  "stl-viewer": "3d",
  "audio-converter": "audio",
  "audio-editor": "audio",
  "audio-fade": "audio",
  "audio-speed-changer": "audio",
  "bass-booster": "audio",
  "change-audio-volume": "audio",
  "extract-audio-from-video": "audio",
  "merge-audio-files": "audio",
  "mono-to-stereo": "audio",
  "online-voice-recorder": "audio",
  "pitch-shifter": "audio",
  "reverse-audio": "audio",
  "ringtone-maker": "audio",
  "silence-remover": "audio",
  "trim-audio-online": "audio",
  "aim-trainer": "brain",
  "chimp-test": "brain",
  "dual-n-back": "brain",
  "memory-match": "game",
  "mental-math-test": "brain",
  "number-memory": "brain",
  "reaction-time": "brain",
  "schulte-table": "brain",
  "sequence-memory": "brain",
  "simon": "brain",
  "spatial-reasoning-test": "brain",
  "stroop-test": "brain",
  "trail-making-test": "brain",
  "verbal-memory": "brain",
  "visual-memory": "brain",
  "cmyk-converter": "color",
  "color-blender": "color",
  "color-blindness-simulator": "color",
  "color-harmony": "color",
  "color-mixer": "color",
  "color-names": "color",
  "color-picker": "color",
  "contrast-checker": "color",
  "gradient-generator": "color",
  "hex-to-rgb": "color",
  "image-color-extractor": "color",
  "palette-generator": "color",
  "random-color-generator": "color",
  "rgb-to-hex": "color",
  "shades-and-tints": "color",
  "angle-converter": "convert",
  "area-converter": "convert",
  "data-storage-converter": "convert",
  "energy-converter": "convert",
  "fuel-economy-converter": "convert",
  "length-converter": "convert",
  "number-base-converter": "convert",
  "power-converter": "convert",
  "pressure-converter": "convert",
  "roman-numeral-converter": "convert",
  "speed-converter": "convert",
  "temperature-converter": "convert",
  "time-converter": "convert",
  "volume-converter": "convert",
  "weight-converter": "convert",
  "air-fryer-converter": "cook",
  "baking-pan-converter": "cook",
  "butter-converter": "cook",
  "coffee-to-water-ratio": "cook",
  "cups-to-grams-converter": "cook",
  "ingredient-substitutions": "cook",
  "meat-temperature-chart": "cook",
  "ml-to-cups": "cook",
  "oven-temperature-converter": "cook",
  "pizza-dough-calculator": "cook",
  "recipe-scaler": "cook",
  "rice-to-water-ratio": "cook",
  "slow-cooker-converter": "cook",
  "tablespoons-to-cups": "cook",
  "turkey-cooking-time": "cook",
  "add-subtract-days": "date",
  "age-calculator": "health",
  "birthday-countdown": "date",
  "business-days-calculator": "date",
  "chinese-zodiac": "date",
  "date-difference-calculator": "date",
  "day-of-week-calculator": "date",
  "day-of-year": "date",
  "days-in-month": "date",
  "days-until-calculator": "date",
  "leap-year-calculator": "date",
  "moon-phase-calculator": "date",
  "time-duration-calculator": "date",
  "week-number-calculator": "date",
  "zodiac-sign-calculator": "date",
  "base64-encode-decode": "dev",
  "bimi-record-generator": "dev",
  "case-converter": "text",
  "cidr-to-ip-range": "dev",
  "cname-lookup": "dev",
  "code-formatter": "dev",
  "code-screenshot": "dev",
  "css-generator": "dev",
  "dkim-checker": "dev",
  "dkim-record-generator": "dev",
  "dmarc-checker": "dev",
  "dmarc-record-generator": "dev",
  "dns-lookup": "dev",
  "fake-data-generator": "dev",
  "hash-generator": "dev",
  "htaccess-redirect-generator": "dev",
  "htpasswd-generator": "dev",
  "ip-blacklist-check": "dev",
  "ip-subnet-calculator": "dev",
  "ip-to-binary": "dev",
  "ipv4-to-ipv6": "dev",
  "ipv6-cidr-to-range": "dev",
  "ipv6-compress": "dev",
  "ipv6-expand": "dev",
  "ipv6-range-to-cidr": "dev",
  "ipv6-to-ipv4": "dev",
  "json-formatter": "dev",
  "json-schema-viewer": "dev",
  "json-visualizer": "dev",
  "jwt-decoder": "dev",
  "local-ipv6-generator": "dev",
  "mac-address-generator": "dev",
  "mac-address-lookup": "dev",
  "markdown-editor": "dev",
  "mermaid-editor": "dev",
  "mx-lookup": "dev",
  "ns-lookup": "dev",
  "og-image-generator": "dev",
  "openapi-viewer": "dev",
  "punycode-converter": "dev",
  "qr-code-generator": "qr",
  "raid-calculator": "dev",
  "regex-tester": "dev",
  "reverse-dns-lookup": "dev",
  "robots-txt-generator": "dev",
  "spf-checker": "dev",
  "spf-record-generator": "dev",
  "svg-viewer": "dev",
  "token-generator": "dev",
  "txt-lookup": "dev",
  "url-encode-decode": "dev",
  "uuid-generator": "dev",
  "what-is-my-ip": "dev",
  "yaml-json-converter": "dev",
  "diagram-maker": "draw",
  "drawing-board": "draw",
  "flowchart-maker": "draw",
  "mind-map-maker": "draw",
  "whiteboard": "draw",
  "wireframe-tool": "draw",
  "compare-spreadsheets": "excel",
  "csv-to-excel": "excel",
  "csv-to-sql": "excel",
  "csv-to-xml": "excel",
  "excel-formula-translator": "excel",
  "excel-to-csv": "excel",
  "excel-to-html": "excel",
  "excel-to-json": "excel",
  "extract-column": "excel",
  "json-to-excel": "excel",
  "merge-csv": "excel",
  "merge-excel": "excel",
  "remove-duplicate-rows": "excel",
  "split-csv": "excel",
  "transpose-data": "excel",
  "aluminum-fence-calculator": "fence",
  "chain-link-fence-calculator": "fence",
  "concrete-per-post-calculator": "fence",
  "deck-board-calculator": "fence",
  "fence-cost-estimator": "fence",
  "fence-material-calculator": "fence",
  "fence-post-spacing-calculator": "fence",
  "fence-stain-calculator": "fence",
  "gravel-calculator": "fence",
  "mulch-calculator": "fence",
  "picket-spacing-calculator": "fence",
  "privacy-fence-calculator": "fence",
  "vinyl-fence-calculator": "fence",
  "wood-fence-calculator": "fence",
  "base64-file-encoder": "files",
  "dummy-file-generator": "files",
  "duplicate-file-finder": "files",
  "exif-viewer": "files",
  "favicon-generator": "files",
  "file-hash-checksum": "files",
  "file-splitter": "files",
  "file-type-detector": "files",
  "filename-sanitizer": "files",
  "line-ending-converter": "files",
  "media-info-viewer": "files",
  "metadata-remover": "files",
  "subtitle-editor": "files",
  "zip-creator": "files",
  "zip-extractor": "files",
  "apr-calculator": "finance",
  "auto-loan-calculator": "finance",
  "calculate-iban": "finance",
  "cd-calculator": "finance",
  "check-account-number": "finance",
  "compound-interest-calculator": "finance",
  "credit-card-payoff-calculator": "finance",
  "debt-payoff-calculator": "finance",
  "discount-calculator": "finance",
  "down-payment-calculator": "finance",
  "find-bic": "finance",
  "income-tax-calculator": "finance",
  "inflation-calculator": "finance",
  "investment-return-calculator": "finance",
  "loan-calculator": "finance",
  "mortgage-calculator": "finance",
  "percentage-calculator": "study",
  "refinance-calculator": "finance",
  "retirement-calculator": "finance",
  "salary-calculator": "finance",
  "sales-tax-calculator": "finance",
  "savings-goal-calculator": "finance",
  "tip-calculator": "finance",
  "validate-iban": "finance",
  "ascii-art-generator": "font",
  "bold-text-generator": "font",
  "bubble-text-generator": "font",
  "cursive-text-generator": "font",
  "emoji-keyboard": "font",
  "fancy-text-generator": "font",
  "glitch-text-generator": "font",
  "gothic-text-generator": "font",
  "invisible-character": "font",
  "italic-text-generator": "font",
  "small-caps-generator": "font",
  "square-text-generator": "font",
  "strikethrough-text-generator": "font",
  "upside-down-text-generator": "font",
  "vaporwave-text-generator": "font",
  "wingdings-translator": "font",
  "2048": "game",
  "block-puzzle": "game",
  "checkers": "game",
  "connect-four": "game",
  "crossword-maker": "game",
  "hangman": "game",
  "minesweeper": "game",
  "nonogram": "game",
  "snake": "game",
  "solitaire": "game",
  "sudoku": "game",
  "tic-tac-toe": "game",
  "word-guess": "game",
  "word-search": "game",
  "bmi-calculator": "health",
  "bmr-calculator": "health",
  "body-fat-calculator": "health",
  "calorie-calculator": "health",
  "calorie-deficit-calculator": "health",
  "calories-burned-calculator": "health",
  "due-date-calculator": "health",
  "ideal-weight-calculator": "health",
  "lean-body-mass-calculator": "health",
  "macro-calculator": "health",
  "one-rep-max-calculator": "health",
  "ovulation-calculator": "health",
  "pace-calculator": "health",
  "pregnancy-weight-gain-calculator": "health",
  "protein-intake-calculator": "health",
  "target-heart-rate-calculator": "health",
  "tdee-calculator": "health",
  "waist-to-hip-ratio-calculator": "health",
  "water-intake-calculator": "health",
  "add-text-to-photo": "image",
  "animated-webp-maker": "image",
  "apng-maker": "image",
  "app-icon-generator": "image",
  "aspect-ratio-calculator": "image",
  "blur-face": "image",
  "change-dpi": "image",
  "circle-crop": "image",
  "color-palette": "image",
  "compress-image": "image",
  "convert-image": "image",
  "crop-image": "image",
  "emoji-optimizer": "image",
  "fake-facebook-post-generator": "image",
  "fake-instagram-post-generator": "image",
  "fake-tweet-generator": "image",
  "flip-image": "image",
  "gif-maker": "image",
  "heic-to-jpg": "image",
  "html-to-image": "image",
  "image-redactor": "image",
  "image-to-ascii": "image",
  "image-to-base64": "image",
  "image-to-pdf": "image",
  "image-to-text": "image",
  "instagram-grid-splitter": "image",
  "measure-in-photo": "image",
  "mobile-wallpaper-generator": "image",
  "passport-photo-maker": "image",
  "placeholder-image-generator": "image",
  "remove-background": "image",
  "remove-gif-background": "image",
  "resize-image": "image",
  "rotate-image": "image",
  "social-image-resizer": "image",
  "social-media-safe-zone-checker": "image",
  "svg-to-png": "image",
  "upscale-image": "image",
  "watermark-image": "image",
  "youtube-thumbnail-downloader": "image",
  "youtube-thumbnail-maker": "image",
  "invoice-generator": "invoice",
  "purchase-order-generator": "invoice",
  "quote-generator": "invoice",
  "receipt-generator": "invoice",
  "average-calculator": "math",
  "combination-permutation": "math",
  "equation-solver": "math",
  "exponent-calculator": "math",
  "factorial-calculator": "math",
  "fraction-calculator": "math",
  "lcm-gcd-calculator": "math",
  "matrix-calculator": "math",
  "prime-factorization": "math",
  "quadratic-formula": "math",
  "ratio-calculator": "math",
  "scientific-calculator": "math",
  "scientific-notation-converter": "math",
  "standard-deviation-calculator": "math",
  "add-page-numbers": "pdf",
  "compress-pdf": "pdf",
  "crop-pdf": "pdf",
  "delete-pages": "pdf",
  "extract-pages": "pdf",
  "merge-pdf": "pdf",
  "organize-pdf": "pdf",
  "pdf-to-image": "pdf",
  "pdf-to-text": "pdf",
  "protect-pdf": "pdf",
  "rotate-pdf": "pdf",
  "sign-pdf": "pdf",
  "split-pdf": "pdf",
  "unlock-pdf": "pdf",
  "watermark-pdf": "pdf",
  "bingo-card-generator": "play",
  "coin-flip": "play",
  "dice-roller": "play",
  "drum-machine": "play",
  "magic-8-ball": "play",
  "meme-generator": "play",
  "password-generator": "play",
  "random-list-shuffler": "play",
  "random-name-picker": "play",
  "random-number-generator": "play",
  "random-team-generator": "play",
  "random-word-generator": "play",
  "spin-the-wheel": "play",
  "typing-speed-test": "play",
  "yes-or-no": "play",
  "chore-chart": "print",
  "daily-planner": "print",
  "flashcard-pdf": "print",
  "graph-paper": "print",
  "habit-tracker": "print",
  "handwriting-practice-paper": "print",
  "isometric-graph-paper": "print",
  "lined-paper": "print",
  "monthly-planner": "print",
  "multiplication-chart": "print",
  "music-staff-paper": "print",
  "printable-calendar": "print",
  "printable-certificate": "print",
  "to-do-list": "print",
  "weekly-planner": "print",
  "barcode-generator": "qr",
  "batch-qr-scanner": "qr",
  "bulk-qr-code-generator": "qr",
  "custom-qr": "qr",
  "email-qr": "qr",
  "event-qr": "qr",
  "location-qr": "qr",
  "phone-qr": "qr",
  "qr-code-scanner": "qr",
  "qr-with-logo": "qr",
  "sms-qr": "qr",
  "vcard-qr-code": "qr",
  "wifi-qr-code": "qr",
  "action-verbs": "resume",
  "ats-resume-checker": "resume",
  "cover-letter-generator": "resume",
  "cv-maker": "resume",
  "linkedin-summary-generator": "resume",
  "reference-page-maker": "resume",
  "resignation-letter": "resume",
  "resume-builder": "resume",
  "resume-bullet-points": "resume",
  "resume-headline-generator": "resume",
  "resume-keyword-scanner": "resume",
  "resume-objective-generator": "resume",
  "resume-skills-generator": "resume",
  "resume-summary-generator": "resume",
  "resume-templates": "resume",
  "email-signature-generator": "signature",
  "annotated-bibliography": "study",
  "citation-generator": "study",
  "final-grade-calculator": "study",
  "flashcards": "study",
  "gpa-calculator": "study",
  "grade-calculator": "study",
  "grade-converter": "study",
  "in-text-citation": "study",
  "random-group-generator": "study",
  "reading-level-checker": "study",
  "reading-time-calculator": "study",
  "study-planner": "study",
  "study-timer": "study",
  "words-to-pages": "study",
  "battery-test": "test",
  "click-speed-test": "test",
  "double-click-test": "test",
  "fps-test": "test",
  "gamepad-tester": "test",
  "internet-speed-test": "test",
  "keyboard-test": "test",
  "microphone-test": "test",
  "monitor-test": "test",
  "mouse-test": "test",
  "refresh-rate-test": "test",
  "screen-resolution": "test",
  "speaker-test": "test",
  "touchscreen-test": "test",
  "webcam-test": "test",
  "binary-translator": "text",
  "bionic-reading": "text",
  "character-counter": "text",
  "find-and-replace-text": "text",
  "lorem-ipsum-generator": "text",
  "morse-code-translator": "text",
  "remove-duplicate-lines": "text",
  "remove-line-breaks": "text",
  "reverse-text": "text",
  "slugify-text": "text",
  "sort-lines-alphabetically": "text",
  "text-diff-checker": "text",
  "text-repeater": "text",
  "word-counter": "text",
  "alarm-clock": "time",
  "bomb-timer": "time",
  "chess-clock": "time",
  "classroom-timer": "time",
  "countdown-timer": "time",
  "digital-clock": "time",
  "egg-timer": "time",
  "interval-timer": "time",
  "metronome": "time",
  "pomodoro-timer": "time",
  "sleep-timer": "time",
  "stopwatch": "time",
  "tabata-timer": "time",
  "timer": "time",
  "world-clock": "time",
  "ai-chat-exporter": "tools",
  "ai-text-cleaner": "tools",
  "ai-writing-checker": "tools",
  "audiogram-maker": "tools",
  "baby-name-generator": "tools",
  "best-time-to-post-calculator": "tools",
  "browser-fingerprint-checker": "tools",
  "chart-maker": "tools",
  "clean-url-tracking": "tools",
  "contract-generator": "tools",
  "creator-earnings-calculator": "tools",
  "decision-matrix": "tools",
  "device-mockup-generator": "tools",
  "dictation-notepad": "tools",
  "email-subject-line-tester": "tools",
  "engagement-rate-calculator": "tools",
  "follower-milestone-calculator": "tools",
  "gantt-chart-maker": "tools",
  "group-expense-splitter": "tools",
  "headline-analyzer": "tools",
  "hive-board": "tools",
  "honeycomb-photo-grid": "tools",
  "instagram-bio-generator": "tools",
  "instagram-carousel-preview": "tools",
  "instagram-line-break-generator": "tools",
  "json-prompt-generator": "tools",
  "letterhead-generator": "tools",
  "link-in-bio-generator": "tools",
  "markdown-to-rich-text": "tools",
  "meeting-agenda-maker": "tools",
  "meeting-minutes-generator": "tools",
  "meeting-timezone-planner": "tools",
  "my-hive": "tools",
  "negative-prompt-generator": "tools",
  "notepad": "tools",
  "prompt-permutation-generator": "tools",
  "prompt-template-filler": "tools",
  "quote-image-maker": "tools",
  "screen-recorder": "tools",
  "screenshot-annotator": "tools",
  "secret-santa-generator": "tools",
  "social-media-link-analyzer": "tools",
  "social-media-link-extractor": "tools",
  "social-post-preview": "tools",
  "sponsored-post-rate-calculator": "tools",
  "swarm": "tools",
  "teleprompter": "tools",
  "text-splitter-for-ai": "tools",
  "text-to-handwriting": "tools",
  "text-to-speech": "tools",
  "thread-splitter": "tools",
  "tier-list-maker": "tools",
  "time-card-calculator": "tools",
  "tournament-bracket-generator": "tools",
  "transcript-cleaner": "tools",
  "twitch-earnings-calculator": "tools",
  "username-generator": "tools",
  "video-caption-generator": "tools",
  "wedding-hashtag-generator": "tools",
  "word-cloud-generator": "tools",
  "writing-prompt-generator": "tools",
  "writing-style-checker": "tools",
  "youtube-chapter-generator": "tools",
  "youtube-description-generator": "tools",
  "compress-video": "video",
  "convert-video": "video",
  "crop-video": "video",
  "extract-frames": "video",
  "flip-video": "video",
  "merge-videos": "video",
  "mute-video": "video",
  "resize-video": "video",
  "reverse-video": "video",
  "rotate-video": "video",
  "trim-video": "video",
  "video-speed-changer": "video",
  "video-to-gif": "video",
  "video-to-mp3": "video",
  "watermark-video": "video"
};
const CATEGORIES = new Set(["3d", "about", "ai", "audio", "brain", "brand", "color", "contact", "convert", "cook", "date", "dev", "draw", "excel", "fence", "files", "finance", "font", "game", "health", "image", "invoice", "math", "pdf", "play", "print", "privacy", "proof", "qr", "resonance", "resume", "signature", "study", "terms", "test", "text", "time", "tools", "video"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    // 1. Determine subdomain (e.g. 'audio.hivly.live' -> 'audio')
    let subdomain = '';
    if (hostname.endsWith('.hivly.live')) {
      const prefix = hostname.slice(0, -'.hivly.live'.length);
      const parts = prefix.split('.');
      if (parts.length === 1 && parts[0] !== 'www') {
        subdomain = parts[0];
      }
    }

    // 2. Robots.txt and Sitemaps routing
    if (pathname === '/robots.txt') {
      return env.ASSETS.fetch(new Request(new URL('/robots.txt', request.url), request));
    }
    if (pathname === '/sitemap.xml') {
      if (subdomain && CATEGORIES.has(subdomain)) {
        return env.ASSETS.fetch(new Request(new URL('/sitemaps/' + subdomain + '.xml', request.url), request));
      }
      return env.ASSETS.fetch(new Request(new URL('/sitemap-index.xml', request.url), request));
    }
    if (pathname === '/sitemap-index.xml' || pathname === '/sitemap-all.xml' || pathname.startsWith('/sitemaps/')) {
      return env.ASSETS.fetch(new Request(new URL(pathname, request.url), request));
    }

    // 3. Editorial legacy redirects
    if (
      pathname.startsWith('/blog/') ||
      pathname.startsWith('/guides/') ||
      pathname.startsWith('/recipes/') ||
      pathname.startsWith('/author/')
    ) {
      return Response.redirect(new URL('/', request.url), 302);
    }
    if (pathname !== '/ai/' && pathname.startsWith('/ai/')) {
      return Response.redirect(new URL('/ai/', request.url), 302);
    }

    // 4. Static asset direct match (CSS, JS, images, fonts, icons)
    if (
      pathname.startsWith('/_astro/') ||
      pathname.startsWith('/js/') ||
      pathname.startsWith('/assets/') ||
      pathname.startsWith('/images/') ||
      pathname.endsWith('.png') ||
      pathname.endsWith('.ico') ||
      pathname.endsWith('.svg') ||
      pathname.endsWith('.webmanifest') ||
      pathname === '/sw.js'
    ) {
      const resp = await env.ASSETS.fetch(request);
      if (resp.status === 404 && pathname.startsWith('/_astro/') && pathname.endsWith('.js')) {
        return new Response('export default function() { return function() {}; }; export const client = {};', {
          headers: {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'public, max-age=31536000, immutable'
          }
        });
      }
      if (resp.status === 404 && pathname.startsWith('/_astro/') && pathname.endsWith('.css')) {
        return env.ASSETS.fetch(new Request(new URL('/_astro/BaseLayout.CZPvEZTc.css', request.url), request));
      }
      return resp;
    }

    // 5. Subdomain-First Architecture: Redirect tool and category paths on root domain to their dedicated subdomains
    if (!subdomain) {
      const nonToolPages = new Set(['about', 'contact', 'privacy', 'terms', 'robots.txt', 'sitemap.xml', 'sitemap-index.xml', 'sitemap-all.xml', 'sitemaps', 'manifest.webmanifest', 'sw.js', 'proof', 'ai', 'brand', 'resonance']);
      const clean = pathname.replace(/^\/+|\/+$/g, '');
      const segments = clean.split('/');
      const first = segments[0];

      if (first && CATEGORIES.has(first) && !nonToolPages.has(first)) {
        const subPath = segments.slice(1).join('/');
        const dest = `https://${first}.hivly.live/${subPath ? subPath + '/' : ''}`;
        return Response.redirect(dest, 301);
      }

      if (segments.length === 1 && segments[0] && TOOL_MAP[segments[0]]) {
        const cat = TOOL_MAP[segments[0]];
        const dest = `https://${cat}.hivly.live/${segments[0]}/`;
        return Response.redirect(dest, 301);
      }
    }

    // 5. Subdomain routing (e.g. audio.hivly.live)
    if (subdomain && CATEGORIES.has(subdomain)) {
      // Subdomain root: audio.hivly.live/ -> serve /audio/index.html
      if (pathname === '/' || pathname === '') {
        const targetUrl = new URL('/' + subdomain + '/', request.url);
        return env.ASSETS.fetch(new Request(targetUrl, request));
      }

      // Subdomain tool path: audio.hivly.live/audio-fade/ -> /audio/audio-fade/
      const cleanPath = pathname.replace(/^\/+|\/+$/g, '');
      if (cleanPath) {
        // If it already includes the category prefix (e.g. /audio/audio-fade)
        if (cleanPath.startsWith(subdomain + '/')) {
          return env.ASSETS.fetch(new Request(new URL('/' + cleanPath + '/', request.url), request));
        }
        // If it's a direct tool slug on the subdomain (e.g. /audio-fade)
        const targetUrl = new URL('/' + subdomain + '/' + cleanPath + '/', request.url);
        const resp = await env.ASSETS.fetch(new Request(targetUrl, request));
        if (resp.status !== 404) {
          return resp;
        }
      }
    }

    // 5. Default asset fetch (handles root domain hivly.live and category subfolders)
    let response = await env.ASSETS.fetch(request);
    if (response.status !== 404) {
      return response;
    }

    // 6. Transparent tool slug fallback on root domain (e.g. hivly.live/stopwatch -> /time/stopwatch/)
    const trimmed = pathname.replace(/^\/+|\/+$/g, '');
    if (trimmed && !trimmed.includes('/')) {
      const category = TOOL_MAP[trimmed];
      if (category) {
        const targetUrl = new URL('/' + category + '/' + trimmed + '/', request.url);
        return env.ASSETS.fetch(new Request(targetUrl, request));
      }
    }

    return response;
  }
};
