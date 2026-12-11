// Cloudflare Worker for Hivly (Supports Root & Multi-Subdomain Routing)
const TOOL_MAP = {
  "100-envelope-challenge": "finance",
  "174hz-solfeggio-tone": "resonance",
  "2048": "game",
  "285hz-solfeggio-tone": "resonance",
  "396hz-solfeggio-tone": "resonance",
  "3d-model-viewer": "3d",
  "4-7-8-breathing-timer": "resonance",
  "401k-calculator": "finance",
  "417hz-solfeggio-tone": "resonance",
  "432hz-tone-generator": "resonance",
  "440hz-a4-tuning-fork": "resonance",
  "528hz-tone-generator": "resonance",
  "639hz-solfeggio-tone": "resonance",
  "741hz-solfeggio-tone": "resonance",
  "852hz-solfeggio-tone": "resonance",
  "963hz-solfeggio-tone": "resonance",
  "ac-power-calculator": "fence",
  "action-verbs": "resume",
  "add-line-numbers": "text",
  "add-page-numbers": "pdf",
  "add-prefix-suffix": "text",
  "add-subtract-days": "date",
  "add-text-to-photo": "image",
  "adhd-focus-modulation": "resonance",
  "age-calculator": "date",
  "ai-agent-conversation-cost-calculator": "ai",
  "ai-carbon-footprint-calculator": "ai",
  "ai-chat-exporter": "tools",
  "ai-chatbot-cost-calculator": "ai",
  "ai-coding-cost-calculator": "ai",
  "ai-cost-per-user-calculator": "ai",
  "ai-glossary": "ai",
  "ai-gpu-cost-calculator": "ai",
  "ai-metadata-remover": "files",
  "ai-model-comparison": "ai",
  "ai-rate-limit-calculator": "ai",
  "ai-readability-checker": "ai",
  "ai-roi-calculator": "ai",
  "ai-spending-forecast": "ai",
  "ai-subscription-cost-calculator": "ai",
  "ai-text-cleaner": "tools",
  "ai-token-counter": "ai",
  "ai-vs-human-writing-calculator": "ai",
  "ai-writing-checker": "tools",
  "ai-writing-heuristic-checker": "ai",
  "aim-trainer": "brain",
  "air-fryer-converter": "cook",
  "air-fryer-cooking-times-chart": "cook",
  "alarm-clock": "time",
  "alpha-waves-relaxation": "resonance",
  "aluminum-fence-calculator": "fence",
  "ambient-drone-pad": "resonance",
  "angle-converter": "convert",
  "animated-webp-maker": "image",
  "annotated-bibliography": "study",
  "api-response-formatter": "dev",
  "apng-maker": "image",
  "app-icon-generator": "image",
  "apr-calculator": "finance",
  "area-converter": "convert",
  "ascii-art-generator": "font",
  "ascii-converter": "dev",
  "aspect-ratio-calculator": "image",
  "assignment-tracker": "study",
  "ats-resume-checker": "resume",
  "audio-converter": "audio",
  "audio-editor": "audio",
  "audio-fade": "audio",
  "audio-speed-changer": "audio",
  "audiogram-maker": "tools",
  "auditory-reaction-time": "brain",
  "auto-loan-calculator": "finance",
  "average-calculator": "math",
  "baby-name-generator": "tools",
  "baking-pan-converter": "cook",
  "baking-substitutions-chart": "cook",
  "barcode-generator": "qr",
  "base32-base58-encoder": "dev",
  "base64-encode-decode": "dev",
  "base64-file-encoder": "files",
  "bass-booster": "audio",
  "batch-qr-scanner": "qr",
  "battery-life-calculator": "fence",
  "battery-test": "test",
  "bcrypt-generator": "dev",
  "best-time-to-post-calculator": "tools",
  "beta-waves-focus": "resonance",
  "bill-payment-tracker": "finance",
  "bill-splitter": "finance",
  "bimi-record-generator": "dev",
  "binary-translator": "text",
  "binaural-beats-generator": "resonance",
  "bingo-card-generator": "play",
  "bionic-reading": "text",
  "bip39-generator": "dev",
  "birthday-countdown": "date",
  "block-puzzle": "game",
  "blood-pressure-log": "health",
  "blood-sugar-log": "health",
  "blue-violet-noise-generator": "resonance",
  "blur-face": "image",
  "bmi-calculator": "health",
  "bmr-calculator": "health",
  "body-doubling-timer": "print",
  "body-fat-calculator": "health",
  "body-measurement-tracker": "health",
  "bold-text-generator": "font",
  "bomb-timer": "time",
  "box-breathing-4-4-4-4": "resonance",
  "brain-age-test": "brain",
  "brand-color-palette-generator": "brand",
  "brand-font-pairing-studio": "brand",
  "brand-name-generator": "brand",
  "brand-voice-style-guide": "brand",
  "break-even-calculator": "finance",
  "brick-calculator": "fence",
  "brown-noise-generator": "resonance",
  "browser-fingerprint-checker": "tools",
  "bubble-text-generator": "font",
  "bulk-qr-code-generator": "qr",
  "business-days-calculator": "date",
  "butter-converter": "cook",
  "caesar-cipher": "dev",
  "calculate-iban": "finance",
  "calorie-calculator": "health",
  "calorie-deficit-calculator": "health",
  "calories-burned-calculator": "health",
  "capacitor-code-calculator": "fence",
  "case-converter": "dev",
  "cd-calculator": "finance",
  "chain-link-fence-calculator": "fence",
  "change-audio-volume": "audio",
  "change-dpi": "image",
  "character-counter": "text",
  "chart-maker": "tools",
  "chatgpt-plus-vs-api-calculator": "ai",
  "check-account-number": "finance",
  "checkers": "game",
  "chess-clock": "time",
  "chimp-test": "brain",
  "chinese-zodiac": "date",
  "chore-chart": "print",
  "cidr-to-ip-range": "dev",
  "circle-crop": "image",
  "citation-generator": "study",
  "classroom-timer": "time",
  "clean-url-tracking": "tools",
  "click-speed-test": "test",
  "clothing-size-converter": "convert",
  "cmyk-converter": "color",
  "cname-lookup": "dev",
  "code-formatter": "dev",
  "code-screenshot": "dev",
  "coffee-shop-murmur": "resonance",
  "coffee-to-water-ratio": "cook",
  "coherent-breathing-5-5": "resonance",
  "coin-flip": "play",
  "color-blender": "color",
  "color-blindness-simulator": "color",
  "color-blindness-test": "brain",
  "color-harmony": "color",
  "color-mixer": "color",
  "color-names": "color",
  "color-palette": "image",
  "color-picker": "color",
  "combination-permutation": "math",
  "commission-calculator": "finance",
  "compare-spreadsheets": "excel",
  "compare-two-lists": "text",
  "compound-interest-calculator": "finance",
  "compress-image": "image",
  "compress-pdf": "pdf",
  "compress-video": "video",
  "concrete-per-post-calculator": "fence",
  "connect-four": "game",
  "context-window-planner": "ai",
  "contract-generator": "tools",
  "contrast-checker": "color",
  "convert-image": "image",
  "convert-video": "video",
  "cookie-consent-generator": "dev",
  "cornell-notes-template": "study",
  "corsi-block-test": "brain",
  "count-occurrences": "text",
  "count-pdf-pages": "pdf",
  "countdown-numbers-game": "brain",
  "countdown-timer": "date",
  "cover-letter-generator": "resume",
  "cpi-inflation-calculator": "finance",
  "crackling-fireplace-sound": "resonance",
  "creator-earnings-calculator": "tools",
  "credit-card-payoff-calculator": "finance",
  "credit-card-validator": "finance",
  "cron-expression-builder": "dev",
  "crop-image": "image",
  "crop-pdf": "pdf",
  "crop-video": "video",
  "crossword-maker": "game",
  "csp-generator": "dev",
  "csrf-token-generator": "dev",
  "css-border-radius-generator": "dev",
  "css-box-shadow-generator": "dev",
  "css-button-generator": "dev",
  "css-clip-path-generator": "dev",
  "css-filter-generator": "dev",
  "css-flexbox-generator": "dev",
  "css-generator": "dev",
  "css-gradient-generator": "dev",
  "css-grid-generator": "dev",
  "css-keyframes-generator": "dev",
  "css-loader-generator": "dev",
  "css-scrollbar-generator": "dev",
  "css-text-shadow-generator": "dev",
  "css-toggle-switch-generator": "dev",
  "css-transform-generator": "dev",
  "css-triangle-generator": "dev",
  "csv-to-excel": "excel",
  "csv-to-json": "excel",
  "csv-to-sql": "excel",
  "csv-to-sql-advanced": "dev",
  "csv-to-xml": "excel",
  "cubic-bezier-generator": "dev",
  "cups-to-grams-converter": "cook",
  "curl-to-code": "dev",
  "cursive-text-generator": "font",
  "custom-qr": "qr",
  "cv-maker": "resume",
  "daily-planner": "print",
  "data-storage-converter": "convert",
  "database-migration-generator": "dev",
  "dataset-size-calculator": "ai",
  "date-difference-calculator": "date",
  "day-of-week-calculator": "date",
  "day-of-year": "date",
  "days-in-month": "date",
  "days-since-counter": "date",
  "days-until-calculator": "date",
  "debt-payoff-calculator": "finance",
  "debt-snowball-avalanche-calculator": "finance",
  "debt-snowball-tracker": "finance",
  "debt-to-income-calculator": "finance",
  "decision-matrix": "tools",
  "deck-board-calculator": "fence",
  "delete-pages": "pdf",
  "delta-waves-sleep": "resonance",
  "depreciation-calculator": "finance",
  "device-mockup-generator": "tools",
  "diagram-maker": "draw",
  "dice-roller": "play",
  "dictation-notepad": "tools",
  "digit-span-test": "brain",
  "digital-clock": "time",
  "digital-planner-generator": "print",
  "discord-timestamp-generator": "dev",
  "discount-calculator": "finance",
  "dkim-checker": "dev",
  "dkim-record-generator": "dev",
  "dmarc-checker": "dev",
  "dmarc-record-generator": "dev",
  "dns-lookup": "dev",
  "docker-compose-builder": "dev",
  "docker-run-to-compose": "dev",
  "document-token-cost-estimator": "ai",
  "dog-pregnancy-calculator": "health",
  "domain-availability-checker": "brand",
  "dopamine-menu-builder": "print",
  "double-click-test": "test",
  "down-payment-calculator": "finance",
  "drawing-board": "draw",
  "drum-machine": "play",
  "drywall-calculator": "fence",
  "dual-n-back": "brain",
  "due-date-calculator": "health",
  "dummy-file-generator": "files",
  "duplicate-file-finder": "files",
  "egg-timer": "time",
  "eisenhower-matrix": "print",
  "electricity-cost-calculator": "fence",
  "email-qr": "qr",
  "email-signature-generator": "signature",
  "email-subject-line-tester": "tools",
  "embedding-cost-calculator": "ai",
  "emoji-keyboard": "font",
  "emoji-optimizer": "image",
  "energy-converter": "convert",
  "engagement-rate-calculator": "tools",
  "epoch-unix-timestamp-converter": "dev",
  "equation-solver": "math",
  "erd-generator": "dev",
  "ev-charging-cost-calculator": "finance",
  "event-qr": "qr",
  "excavation-calculator": "fence",
  "excel-formula-translator": "excel",
  "excel-to-csv": "excel",
  "excel-to-html": "excel",
  "excel-to-json": "excel",
  "exif-viewer": "files",
  "exponent-calculator": "math",
  "extract-audio-from-video": "audio",
  "extract-column": "excel",
  "extract-emails": "text",
  "extract-frames": "video",
  "extract-numbers": "text",
  "extract-pages": "pdf",
  "extract-urls": "text",
  "ez-grader": "study",
  "factorial-calculator": "math",
  "fake-data-generator": "dev",
  "fake-facebook-post-generator": "image",
  "fake-instagram-post-generator": "image",
  "fake-tweet-generator": "image",
  "fancy-text-generator": "font",
  "favicon-generator": "files",
  "fence-cost-estimator": "fence",
  "fence-material-calculator": "fence",
  "fence-post-spacing-calculator": "fence",
  "fence-stain-calculator": "fence",
  "file-hash-checksum": "files",
  "file-splitter": "files",
  "file-type-detector": "files",
  "filename-sanitizer": "files",
  "final-grade-calculator": "study",
  "find-and-replace-text": "text",
  "find-bic": "finance",
  "fine-tuning-cost-calculator": "ai",
  "flashcard-pdf": "print",
  "flashcards": "study",
  "flip-image": "image",
  "flip-video": "video",
  "flooring-calculator": "fence",
  "flowchart-maker": "draw",
  "follower-milestone-calculator": "tools",
  "fps-test": "test",
  "fraction-calculator": "math",
  "freelance-rate-calculator": "finance",
  "frequency-sweep-chirp": "resonance",
  "fuel-economy-converter": "convert",
  "fundraising-thermometer": "finance",
  "gamepad-tester": "test",
  "gamma-waves-cognition": "resonance",
  "gantt-chart-maker": "tools",
  "gas-mark-converter": "cook",
  "gif-maker": "image",
  "gift-wrap-calculator": "print",
  "github-actions-generator": "dev",
  "glassmorphism-css-generator": "dev",
  "glb-viewer": "3d",
  "glitch-text-generator": "font",
  "gltf-viewer": "3d",
  "gothic-text-generator": "font",
  "gpa-calculator": "study",
  "grade-calculator": "study",
  "grade-converter": "study",
  "gradient-generator": "color",
  "graph-paper": "print",
  "graphql-playground": "dev",
  "gravel-calculator": "fence",
  "green-noise-generator": "resonance",
  "grey-noise-generator": "resonance",
  "grill-temperature-converter": "cook",
  "group-expense-splitter": "tools",
  "gst-calculator": "finance",
  "habit-tracker": "print",
  "half-birthday-calculator": "date",
  "handwriting-practice-paper": "print",
  "hangman": "game",
  "hash-generator": "dev",
  "hashtag-generator": "qr",
  "headline-analyzer": "tools",
  "hearing-age-test": "brain",
  "heic-to-jpg": "image",
  "hex-to-rgb": "color",
  "hex-to-text": "dev",
  "hive-board": "tools",
  "hmac-generator": "dev",
  "honeycomb-photo-grid": "tools",
  "htaccess-redirect-generator": "dev",
  "html-entity-encoder": "dev",
  "html-table-generator": "dev",
  "html-to-image": "image",
  "html-to-markdown": "dev",
  "htpasswd-generator": "dev",
  "iban-generator": "finance",
  "ideal-weight-calculator": "health",
  "image-color-extractor": "color",
  "image-redactor": "image",
  "image-to-ascii": "image",
  "image-to-base64": "image",
  "image-to-pdf": "image",
  "image-to-text": "image",
  "image-token-calculator": "ai",
  "in-text-citation": "study",
  "income-tax-calculator": "finance",
  "inflation-calculator": "finance",
  "ingredient-substitutions": "cook",
  "instagram-bio-generator": "tools",
  "instagram-carousel-preview": "tools",
  "instagram-grid-splitter": "image",
  "instagram-line-break-generator": "tools",
  "instant-pot-cooking-times-chart": "cook",
  "insulation-calculator": "fence",
  "internet-speed-test": "test",
  "interval-timer": "time",
  "investment-calculator": "finance",
  "investment-return-calculator": "finance",
  "invisible-character": "font",
  "invoice-generator": "invoice",
  "ip-blacklist-check": "dev",
  "ip-subnet-calculator": "dev",
  "ip-to-binary": "dev",
  "ipv4-to-ipv6": "dev",
  "ipv6-cidr-to-range": "dev",
  "ipv6-compress": "dev",
  "ipv6-expand": "dev",
  "ipv6-range-to-cidr": "dev",
  "ipv6-to-ipv4": "dev",
  "ira-calculator": "finance",
  "islamic-mortgage-calculator": "finance",
  "isochronic-tones-generator": "resonance",
  "isometric-graph-paper": "print",
  "italic-text-generator": "font",
  "json-formatter": "dev",
  "json-prompt-generator": "tools",
  "json-schema-viewer": "dev",
  "json-to-excel": "excel",
  "json-to-go": "dev",
  "json-to-json-schema": "dev",
  "json-to-toml": "dev",
  "json-to-typescript": "dev",
  "json-to-xml": "dev",
  "json-to-zod": "dev",
  "json-visualizer": "dev",
  "jwt-decoder": "dev",
  "k8s-yaml-generator": "dev",
  "keyboard-test": "test",
  "kitchen-conversion-chart": "cook",
  "lcm-gcd-calculator": "math",
  "lean-body-mass-calculator": "health",
  "leap-year-calculator": "date",
  "led-resistor-calculator": "fence",
  "leetspeak-converter": "font",
  "length-converter": "convert",
  "letterhead-generator": "tools",
  "life-in-weeks": "print",
  "line-ending-converter": "files",
  "lined-paper": "print",
  "link-in-bio-generator": "tools",
  "linkedin-summary-generator": "resume",
  "list-to-comma": "text",
  "llm-cost-calculator": "ai",
  "llm-speed-calculator": "ai",
  "loan-calculator": "finance",
  "local-ipv6-generator": "dev",
  "location-qr": "qr",
  "lorem-ipsum-generator": "text",
  "love-calculator": "play",
  "lumber-calculator": "fence",
  "mac-address-generator": "dev",
  "mac-address-lookup": "dev",
  "macro-calculator": "health",
  "macro-tracker": "health",
  "magic-8-ball": "play",
  "mailto-link-generator": "qr",
  "margin-calculator": "finance",
  "markdown-editor": "dev",
  "markdown-table-generator": "dev",
  "markdown-to-html": "dev",
  "markdown-to-rich-text": "tools",
  "markup-calculator": "finance",
  "matrix-calculator": "math",
  "measure-in-photo": "image",
  "meat-temperature-chart": "cook",
  "media-info-viewer": "files",
  "medication-schedule": "health",
  "meeting-agenda-maker": "tools",
  "meeting-cost-calculator": "ai",
  "meeting-minutes-generator": "tools",
  "meeting-notes-template": "print",
  "meeting-timezone-planner": "tools",
  "meme-generator": "play",
  "memory-match": "brain",
  "mental-math-test": "brain",
  "merge-audio-files": "audio",
  "merge-csv": "excel",
  "merge-excel": "excel",
  "merge-pdf": "pdf",
  "merge-videos": "video",
  "mermaid-editor": "dev",
  "meta-tag-generator": "dev",
  "metadata-remover": "files",
  "metronome": "time",
  "microphone-test": "test",
  "military-time-converter": "date",
  "mind-map-maker": "draw",
  "minesweeper": "game",
  "minimal-logo-mark-maker": "brand",
  "ml-to-cups": "cook",
  "mobile-wallpaper-generator": "image",
  "model-switch-savings-calculator": "ai",
  "monaural-beats-generator": "resonance",
  "monitor-test": "test",
  "mono-to-stereo": "audio",
  "monthly-planner": "print",
  "moon-phase-calculator": "date",
  "morse-code-translator": "text",
  "mortgage-calculator": "finance",
  "mouse-test": "test",
  "moving-checklist": "study",
  "mulch-calculator": "fence",
  "multiplication-chart": "print",
  "music-staff-paper": "print",
  "mute-video": "video",
  "mx-lookup": "dev",
  "my-hive": "tools",
  "nanoid-generator": "dev",
  "negative-prompt-generator": "tools",
  "net-worth-calculator": "finance",
  "neumorphism-generator": "dev",
  "nginx-config-generator": "dev",
  "no-spend-challenge-tracker": "finance",
  "nonogram": "game",
  "notepad": "tools",
  "ns-lookup": "dev",
  "number-base-converter": "convert",
  "number-memory": "brain",
  "number-to-words-converter": "convert",
  "numeronym-generator": "font",
  "obj-viewer": "3d",
  "ocean-waves-generator": "resonance",
  "octal-converter": "dev",
  "og-image-generator": "dev",
  "ohms-law-calculator": "fence",
  "one-rep-max-calculator": "health",
  "online-voice-recorder": "audio",
  "open-graph-generator": "dev",
  "openapi-viewer": "dev",
  "org-chart-maker": "draw",
  "organize-pdf": "pdf",
  "oven-temperature-chart": "cook",
  "oven-temperature-converter": "cook",
  "overtime-pay-calculator": "finance",
  "ovulation-calculator": "health",
  "pace-calculator": "health",
  "paint-calculator": "fence",
  "palette-generator": "color",
  "party-drink-calculator": "cook",
  "passport-photo-maker": "image",
  "password-generator": "play",
  "paver-calculator": "fence",
  "pay-raise-calculator": "finance",
  "paypal-link-generator": "qr",
  "pdf-to-image": "pdf",
  "pdf-to-text": "pdf",
  "percentage-calculator": "finance",
  "peripheral-vision-test": "brain",
  "pet-age-calculator": "date",
  "pgp-tool": "dev",
  "phone-number-parser": "dev",
  "phone-qr": "qr",
  "picket-spacing-calculator": "fence",
  "pink-noise-generator": "resonance",
  "pitch-perception-test": "brain",
  "pitch-shifter": "audio",
  "pizza-dough-calculator": "cook",
  "placeholder-image-generator": "image",
  "ply-viewer": "3d",
  "pomodoro-timer": "time",
  "power-converter": "convert",
  "power-factor-calculator": "fence",
  "pregnancy-weight-gain-calculator": "health",
  "pressure-converter": "convert",
  "prime-factorization": "math",
  "printable-calendar": "print",
  "printable-certificate": "print",
  "privacy-fence-calculator": "fence",
  "privacy-policy-generator": "dev",
  "prompt-caching-savings-calculator": "ai",
  "prompt-permutation-generator": "tools",
  "prompt-template-filler": "tools",
  "prompt-token-estimator": "ai",
  "protect-pdf": "pdf",
  "protein-intake-calculator": "health",
  "punycode-converter": "dev",
  "purchase-order-generator": "invoice",
  "pure-tone-generator": "resonance",
  "qr-code-generator": "dev",
  "qr-code-scanner": "qr",
  "qr-with-logo": "qr",
  "quadratic-formula": "math",
  "quantization-size-calculator": "ai",
  "query-plan-analyzer": "dev",
  "quote-generator": "invoice",
  "quote-image-maker": "tools",
  "raid-calculator": "dev",
  "rain-sound-generator": "resonance",
  "random-color-generator": "color",
  "random-group-generator": "study",
  "random-list-shuffler": "play",
  "random-name-picker": "play",
  "random-number-generator": "play",
  "random-team-generator": "play",
  "random-word-generator": "play",
  "ratio-calculator": "math",
  "reaction-time": "brain",
  "reading-level-checker": "study",
  "reading-log": "study",
  "reading-speed-test": "brain",
  "reading-time-calculator": "study",
  "reasoning-token-cost-calculator": "ai",
  "rebar-calculator": "fence",
  "receipt-generator": "invoice",
  "recipe-scaler": "cook",
  "reference-page-maker": "resume",
  "refinance-calculator": "finance",
  "refresh-rate-test": "test",
  "regex-explainer": "dev",
  "regex-tester": "dev",
  "remove-accents": "text",
  "remove-background": "image",
  "remove-duplicate-lines": "text",
  "remove-duplicate-rows": "excel",
  "remove-duplicate-words": "text",
  "remove-emojis": "text",
  "remove-empty-lines": "text",
  "remove-extra-spaces": "text",
  "remove-gif-background": "image",
  "remove-line-breaks": "text",
  "remove-numbers": "text",
  "remove-punctuation": "text",
  "resignation-letter": "resume",
  "resistance-calculator": "fence",
  "resistor-color-code-calculator": "fence",
  "resize-image": "image",
  "resize-video": "video",
  "rest-api-tester": "dev",
  "resume-builder": "resume",
  "resume-bullet-points": "resume",
  "resume-headline-generator": "resume",
  "resume-keyword-scanner": "resume",
  "resume-objective-generator": "resume",
  "resume-skills-generator": "resume",
  "resume-summary-generator": "resume",
  "resume-templates": "resume",
  "retaining-wall-calculator": "fence",
  "retirement-calculator": "finance",
  "reverse-audio": "audio",
  "reverse-dns-lookup": "dev",
  "reverse-text": "text",
  "reverse-video": "video",
  "rgb-to-hex": "color",
  "rice-to-water-ratio": "cook",
  "ring-size-converter": "convert",
  "ringtone-maker": "audio",
  "robots-txt-generator": "dev",
  "roi-calculator": "finance",
  "roman-numeral-converter": "convert",
  "roman-numeral-date": "font",
  "roofing-calculator": "fence",
  "rotate-image": "image",
  "rotate-pdf": "pdf",
  "rotate-video": "video",
  "rsa-key-generator": "dev",
  "rule-of-72-calculator": "finance",
  "rum": "cdn-cgi",
  "salary-calculator": "finance",
  "sales-tax-calculator": "finance",
  "savings-goal-calculator": "finance",
  "schema-markup-generator": "dev",
  "schulte-table": "brain",
  "schumann-resonance-7-83hz": "resonance",
  "scientific-calculator": "math",
  "scientific-notation-converter": "math",
  "screen-recorder": "tools",
  "screen-resolution": "test",
  "screenshot-annotator": "tools",
  "secret-santa-generator": "tools",
  "security-txt-generator": "dev",
  "self-host-vs-api-calculator": "ai",
  "selling-price-calculator": "finance",
  "semester-planner": "study",
  "seo-tags-generator": "dev",
  "sequence-memory": "brain",
  "shades-and-tints": "color",
  "shoe-size-converter": "convert",
  "sign-pdf": "pdf",
  "signature-generator": "signature",
  "silence-remover": "audio",
  "simon": "brain",
  "singing-bowl-synthesizer": "resonance",
  "sinking-funds-tracker": "finance",
  "sleep-cycle-calculator": "health",
  "sleep-timer": "time",
  "slow-cooker-converter": "cook",
  "slugify-text": "text",
  "small-caps-generator": "font",
  "sms-qr": "qr",
  "snake": "game",
  "social-handle-checker": "brand",
  "social-image-resizer": "image",
  "social-media-link-analyzer": "tools",
  "social-media-link-extractor": "tools",
  "social-media-safe-zone-checker": "image",
  "social-post-preview": "tools",
  "sod-calculator": "fence",
  "solitaire": "game",
  "sort-lines-alphabetically": "text",
  "spatial-reasoning-test": "brain",
  "speaker-test": "test",
  "speed-converter": "convert",
  "spf-checker": "dev",
  "spf-record-generator": "dev",
  "spin-the-wheel": "play",
  "split-csv": "excel",
  "split-pdf": "pdf",
  "sponsored-post-rate-calculator": "tools",
  "sql-formatter-advanced": "dev",
  "sql-to-orm": "dev",
  "square-text-generator": "font",
  "sri-hash-generator": "dev",
  "stair-calculator": "fence",
  "standard-deviation-calculator": "math",
  "stl-viewer": "3d",
  "stopwatch": "time",
  "strikethrough-text-generator": "font",
  "string-obfuscator": "dev",
  "strip-html-tags": "text",
  "stroop-test": "brain",
  "student-planner": "print",
  "study-planner": "study",
  "study-timer": "study",
  "subitizing-test": "brain",
  "subscription-cost-calculator": "finance",
  "subtitle-editor": "files",
  "sudoku": "game",
  "sunrise-sunset-widget": "time",
  "svg-to-png": "image",
  "svg-viewer": "dev",
  "swarm": "tools",
  "sweat-rate-calculator": "health",
  "tabata-timer": "time",
  "tablespoons-to-cups": "cook",
  "tagline-slogan-generator": "brand",
  "target-heart-rate-calculator": "health",
  "task-breakdown-tool": "print",
  "tdee-calculator": "health",
  "teacher-planner": "print",
  "teleprompter": "tools",
  "temperature-converter": "convert",
  "terms-of-service-generator": "dev",
  "terraform-snippet-generator": "dev",
  "text-diff-checker": "text",
  "text-repeater": "text",
  "text-splitter-for-ai": "tools",
  "text-to-handwriting": "tools",
  "text-to-nato-alphabet": "text",
  "text-to-speech": "tools",
  "theta-waves-meditation": "resonance",
  "thread-splitter": "tools",
  "thunderstorm-ambience": "resonance",
  "tic-tac-toe": "game",
  "tier-list-maker": "tools",
  "tile-calculator": "fence",
  "time-blindness-visualizer": "print",
  "time-card-calculator": "tools",
  "time-converter": "convert",
  "time-duration-calculator": "date",
  "time-perception-test": "brain",
  "timer": "time",
  "tip-calculator": "finance",
  "to-do-list": "print",
  "token-counter": "dev",
  "token-generator": "dev",
  "topsoil-calculator": "fence",
  "totp-generator": "dev",
  "touchscreen-test": "test",
  "tournament-bracket-generator": "tools",
  "trail-making-test": "brain",
  "transcript-cleaner": "tools",
  "transpose-data": "excel",
  "trim-audio-online": "audio",
  "trim-video": "video",
  "turkey-cooking-time": "cook",
  "twitch-earnings-calculator": "tools",
  "txt-lookup": "dev",
  "typing-speed-test": "play",
  "ulid-generator": "dev",
  "unit-price-calculator": "finance",
  "unlock-pdf": "pdf",
  "upscale-image": "image",
  "upside-down-text-generator": "font",
  "url-encode-decode": "dev",
  "url-parser": "dev",
  "user-agent-parser": "dev",
  "username-generator": "tools",
  "utm-builder": "dev",
  "uuid-generator": "dev",
  "validate-iban": "finance",
  "vaporwave-text-generator": "font",
  "vat-calculator": "finance",
  "vcard-qr-code": "qr",
  "verbal-memory": "brain",
  "video-caption-generator": "tools",
  "video-speed-changer": "video",
  "video-to-gif": "video",
  "video-editor": "video",
  "video-to-mp3": "video",
  "vinyl-fence-calculator": "fence",
  "visual-memory": "brain",
  "voice-agent-cost-calculator": "ai",
  "voltage-drop-calculator": "fence",
  "volume-converter": "convert",
  "waist-to-hip-ratio-calculator": "health",
  "wallpaper-calculator": "fence",
  "water-intake-calculator": "health",
  "watermark-image": "image",
  "watermark-pdf": "pdf",
  "watermark-video": "video",
  "watts-amps-volts-calculator": "fence",
  "webcam-test": "test",
  "websocket-tester": "dev",
  "wedding-hashtag-generator": "tools",
  "week-number-calculator": "date",
  "weekly-planner": "print",
  "weight-converter": "convert",
  "what-generation-am-i": "play",
  "what-is-my-ip": "dev",
  "whatsapp-link-generator": "qr",
  "white-noise-generator": "resonance",
  "whiteboard": "draw",
  "wifi-qr-code": "qr",
  "wind-trees-ambience": "resonance",
  "wingdings-translator": "font",
  "wire-gauge-calculator": "fence",
  "wireframe-tool": "draw",
  "wood-fence-calculator": "fence",
  "word-cloud-generator": "tools",
  "word-counter": "text",
  "word-frequency-counter": "text",
  "word-guess": "game",
  "word-scrambler": "text",
  "word-search": "game",
  "wordle": "game",
  "words-to-pages": "study",
  "world-clock": "time",
  "wrap-text": "text",
  "writing-prompt-generator": "tools",
  "writing-style-checker": "tools",
  "xml-sitemap-generator": "dev",
  "xml-validator": "dev",
  "yaml-json-converter": "dev",
  "yaml-validator": "dev",
  "year-progress": "date",
  "yes-or-no": "play",
  "youtube-chapter-generator": "tools",
  "youtube-description-generator": "tools",
  "youtube-thumbnail-downloader": "image",
  "youtube-thumbnail-maker": "image",
  "youtube-timestamp-link": "qr",
  "zip-creator": "files",
  "zip-extractor": "files",
  "zodiac-sign-calculator": "date"
};
const CATEGORIES = new Set(["3d", "about", "ai", "audio", "brain", "brand", "color", "contact", "convert", "cook", "css", "date", "dev", "draw", "excel", "fence", "files", "finance", "font", "game", "health", "image", "invoice", "math", "pdf", "play", "print", "privacy", "proof", "qr", "resonance", "resume", "signature", "study", "terms", "test", "text", "time", "tools", "video"]);

const RUM_SITE_TOKEN = "3fb837b3f5d84b468e07c455dc44c2c2";
const ALLOWED_ORIGINS = new Set([
  'https://hivly.live',
  'https://www.hivly.live',
  'http://localhost:3333',
  'http://127.0.0.1:3333'
]);

function isAllowedOrigin(raw) {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    if (ALLOWED_ORIGINS.has(parsed.origin)) return true;
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function withSecurityHeaders(response) {
  if (!response) return response;
  const newHeaders = new Headers(response.headers);
  newHeaders.set('X-Content-Type-Options', 'nosniff');
  newHeaders.set('X-Frame-Options', 'SAMEORIGIN');
  newHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  newHeaders.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  newHeaders.set('Cross-Origin-Opener-Policy', 'same-origin');
  newHeaders.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()');
  newHeaders.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net https://static.cloudflareinsights.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' blob: data: https:; media-src 'self' blob: data:; worker-src 'self' blob:; connect-src 'self' blob: data: https://cloudflare-dns.com https://cloudflareinsights.com https://cdn.jsdelivr.net https://api.iconify.design https://tessdata.projectnaptha.com https://huggingface.co https://*.hf.co https://*.huggingface.co https://docs.google.com https://*.googleusercontent.com; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none';");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}

export default {
  async fetch(request, env, ctx) {
    try {
      const resp = await this.handleFetch(request, env, ctx);
      return withSecurityHeaders(resp);
    } catch (err) {
      return withSecurityHeaders(new Response('500 Internal Server Error', { status: 500 }));
    }
  },

  async handleFetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;

    if (hostname === 'www.hivly.live') {
      url.hostname = 'hivly.live';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // 0. Contact & Report endpoints, plus CORS preflight
    if ((pathname === '/api/report' || pathname === '/api/report/') && request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400'
        }
      });
    }
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
    }
    if ((pathname === '/api/unsubscribe' || pathname === '/api/unsubscribe/') && request.method === 'POST') {
      const origin = request.headers.get('origin') || '';
      if (!isAllowedOrigin(origin)) {
        return new Response(JSON.stringify({ ok: false, error: 'Forbidden origin.' }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      const body = await request.json().catch(() => ({}));
      const token = String(body.token || '').trim();
      const action = body.action === 'resubscribe' ? 'resubscribe' : 'unsubscribe';
      if (!token || !token.includes('.') || !env || !env.UNSUBSCRIBE_SECRET || !env.CONTACT_KV) {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired unsubscribe request.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      try {
        const [b64, sigHex] = token.split('.');
        const key = await crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(env.UNSUBSCRIBE_SECRET),
          { name: 'HMAC', hash: 'SHA-256' },
          false,
          ['verify']
        );
        const sigBytes = new Uint8Array((sigHex.match(/.{1,2}/g) || []).map((b) => parseInt(b, 16)));
        const valid = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(b64));
        if (!valid) {
          return new Response(JSON.stringify({ ok: false, error: 'Invalid signature.' }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
        }
        const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4);
        const meta = JSON.parse(atob(padded));
        const targetEmail = String(meta.email || '').toLowerCase();
        if (!targetEmail) {
          return new Response(JSON.stringify({ ok: false, error: 'Malformed metadata.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
        }
        const kvKey = `unsub:email:${targetEmail}`;
        if (action === 'resubscribe') {
          await env.CONTACT_KV.delete(kvKey);
        } else {
          await env.CONTACT_KV.put(kvKey, JSON.stringify({ email: targetEmail, at: new Date().toISOString() }));
        }
        return new Response(JSON.stringify({ ok: true, email: targetEmail, action }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      } catch (err) {
        console.error('Unsubscribe error:', err);
        return new Response(JSON.stringify({ ok: false, error: 'Failed to process preference.' }), { status: 500, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
    }

    if (pathname === '/api/contact' && request.method === 'POST') {
      try {
      const origin = request.headers.get('origin') || '';
      const referer = request.headers.get('referer') || '';
      if (!isAllowedOrigin(origin) || !isAllowedOrigin(referer)) {
        return new Response(JSON.stringify({ ok: false, error: 'Forbidden origin.' }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }

      const clientIp = request.headers.get('cf-connecting-ip') ||
                       (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
      const now = Date.now();
      const windowMs = 15 * 60 * 1000;
      const maxRequests = 3;
      if (!globalThis.__workerContactLimits) globalThis.__workerContactLimits = new Map();
      const limits = globalThis.__workerContactLimits;
      if (limits.size > 1000) {
        for (const [k, v] of limits.entries()) {
          if (now > v.resetTime) limits.delete(k);
        }
      }
      const record = limits.get(clientIp) || { count: 0, resetTime: now + windowMs };
      if (now > record.resetTime) {
        record.count = 0;
        record.resetTime = now + windowMs;
      }
      if (record.count >= maxRequests) {
        const retryAfter = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
        return new Response(JSON.stringify({
          ok: false,
          error: 'Too many messages sent. Please wait a few minutes before trying again.'
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Retry-After': String(retryAfter)
          }
        });
      }

      const payload = await request.json().catch(() => ({}));
      if (payload.website) {
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      if (typeof payload.loadedAt === 'number' && (now - payload.loadedAt) < 2000) {
        return new Response(JSON.stringify({ ok: false, error: 'Please wait a moment before submitting.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      if (!payload.name || !payload.email || !payload.message) {
        return new Response(JSON.stringify({ ok: false, error: 'Please fill in your name, email and message.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      const safeEmail = String(payload.email).replace(/[\r\n]/g, '').trim().slice(0, 160);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(safeEmail)) {
        return new Response(JSON.stringify({ ok: false, error: 'Please enter a valid email address.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }

      const emailDomain = safeEmail.split('@')[1].toLowerCase();
      const disposableDomains = new Set([
        'mailinator.com', 'tempmail.com', 'temp-mail.org', 'guerrillamail.com',
        '10minutemail.com', 'yopmail.com', 'trashmail.com', 'throwawaymail.com',
        'getnada.com', 'sharklasers.com', 'dispostable.com', 'maildrop.cc'
      ]);
      if (disposableDomains.has(emailDomain)) {
        return new Response(JSON.stringify({ ok: false, error: 'Please use a real email address instead of a disposable inbox.' }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }

      const allowedReasons = new Set(['bug', 'request', 'partnership', 'other']);
      const safeReason = allowedReasons.has(String(payload.reason)) ? String(payload.reason) : 'other';

      const [turnstileOk, mxOk] = await Promise.all([
        (async () => {
          if (!env || !env.TURNSTILE_SECRET) return true;
          const token = String(payload.turnstileToken || '').trim();
          if (!token) return 'Please complete the verification checkbox.';
          const params = new URLSearchParams({
            secret: env.TURNSTILE_SECRET,
            response: token,
          });
          if (clientIp && clientIp !== 'unknown') params.set('remoteip', clientIp);
          const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params,
          });
          const verifyData = await verifyRes.json().catch(() => ({ success: false }));
          if (!verifyData.success) {
            console.error('Turnstile failed:', verifyData['error-codes'] || verifyData);
            return 'Verification failed (please re-check the box and try again).';
          }
          return true;
        })(),
        (async () => {
          try {
            const mxRes = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(emailDomain)}&type=MX`, {
              headers: { Accept: 'application/dns-json' },
            });
            const mxData = await mxRes.json().catch(() => null);
            if (mxData && mxData.Status === 3) {
              return 'That email domain does not exist. Please check for typos.';
            }
          } catch { /* DoH lookup failure should not block valid submissions */ }
          return true;
        })(),
      ]);

      if (turnstileOk !== true) {
        return new Response(JSON.stringify({ ok: false, error: turnstileOk }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      if (mxOk !== true) {
        return new Response(JSON.stringify({ ok: false, error: mxOk }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }

      record.count++;
      limits.set(clientIp, record);

      const safeName = String(payload.name).replace(/[\r\n]/g, ' ').trim().slice(0, 120);
      const safeSubject = String(payload.subject || '').replace(/[\r\n]/g, ' ').trim().slice(0, 140) || 'Support Request';
      const safeTool = String(payload.tool || '').replace(/[\r\n]/g, ' ').trim().slice(0, 120) || 'hivly.live/contact/';
      const safeMessage = String(payload.message).slice(0, 5000);
      const ticketId = `HV-${Math.floor(10000 + Math.random() * 90000)}`;
      const reasonLabels = {
        bug: 'Report a Bug / Tool Snag',
        request: 'Request a New Tool',
        partnership: 'Press & Partnerships',
        other: 'Something Else',
      };
      const reasonLabel = reasonLabels[safeReason] || 'General';
      const country = (request.cf && request.cf.country) ? ` (${request.cf.country})` : '';
      const ipLabel = `${clientIp}${country}`;
      const ua = request.headers.get('user-agent') || 'Unknown';
      const browserMatch = ua.match(/(Edg|Chrome|Firefox|Safari|OPR)\/([\d.]+)/);
      const osMatch = ua.match(/(Windows NT [\d.]+|Mac OS X [\d_]+|Android [\d.]+|iPhone OS [\d_]+|Linux)/);
      const browser = [
        browserMatch ? `${browserMatch[1] === 'Edg' ? 'Edge' : browserMatch[1]} ${browserMatch[2].split('.')[0]}` : 'Browser',
        osMatch ? osMatch[1].replace(/_/g, '.') : 'Unknown OS',
      ].join(' · ');
      const receivedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';

      let unsubUrl = 'https://hivly.live/unsubscribe';
      if (env && env.UNSUBSCRIBE_SECRET) {
        try {
          const metaJson = JSON.stringify({ email: safeEmail.toLowerCase(), domain: emailDomain, ticketId, ts: now });
          const b64 = btoa(metaJson).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
          const key = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(env.UNSUBSCRIBE_SECRET),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
          );
          const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(b64));
          const sigHex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
          unsubUrl = `https://hivly.live/unsubscribe#${b64}.${sigHex}`;
        } catch { /* fallback to base url */ }
      }

      const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const defangUrls = (s) => String(s).replace(/https?:\/\//gi, (m) => (m.toLowerCase() === 'https://' ? 'hxxps://' : 'hxxp://'));
      const buildDevConsoleEmail = (mode) => {
        const isInbox = mode === 'inbox';
        const first = safeName.split(/\s+/)[0] || safeName;
        const heading = isInbox ? `${escHtml(safeName)} needs a hand` : `Thanks ${escHtml(first)}, we're on it`;
        const intro = isInbox
          ? `A message just landed through the contact form on hivly.live. Hit reply and it goes straight to ${escHtml(safeName)}.`
          : `Your request is in the hive. A real person reads every message, and replies usually arrive within 24 hours.`;
        const msgText = isInbox ? safeMessage : defangUrls(safeMessage.slice(0, 400)) + (safeMessage.length > 400 ? '\n…' : '');
        const rowsList = isInbox
          ? [
              ['ticket', escHtml(ticketId)],
              ['from', escHtml(safeName)],
              ['email', `<a href="mailto:${escHtml(safeEmail)}" style="color:#b45309;text-decoration:underline;">${escHtml(safeEmail)}</a>`],
              ['subject', escHtml(safeSubject)],
              ['reason', escHtml(reasonLabel)],
              ['tool', escHtml(safeTool)],
              ['ip', escHtml(ipLabel)],
              ['browser', escHtml(browser)],
              ['received', escHtml(receivedAt)],
            ]
          : [
              ['ticket', escHtml(ticketId)],
              ['subject', escHtml(safeSubject)],
              ['topic', escHtml(reasonLabel)],
              ['submitted_ip', escHtml(ipLabel)],
              ['device', escHtml(browser)],
              ['received', escHtml(receivedAt)],
            ];
        const rowsHtml = rowsList.map(([k, v]) => `
          <tr>
            <td valign="top" width="120" style="padding:4px 0;font:500 13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#8a7a52;">${k}</td>
            <td valign="top" width="16" style="padding:4px 0;font:500 13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#dfd7c5;">:</td>
            <td valign="top" style="padding:4px 0;font:500 13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#1b1608;word-break:break-word;">${v}</td>
          </tr>`).join('');
        const ctaHref = isInbox
          ? `mailto:${escHtml(safeEmail)}?subject=${encodeURIComponent(`Re: ${safeSubject} [${ticketId}]`)}`
          : 'https://hivly.live/';
        const ctaLabel = isInbox ? `$ reply --to ${escHtml(safeEmail)}` : '$ open hivly.live';
        const preheader = isInbox
          ? `${escHtml(reasonLabel)} · ${escHtml(safeSubject)} — from ${escHtml(safeName)}`
          : `Ticket ${escHtml(ticketId)} is open. We'll reply soon.`;

        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${isInbox ? `New support request ${escHtml(ticketId)}` : `We received your request ${escHtml(ticketId)}`}</title>
</head>
<body style="margin:0;padding:0;background:#f3ecdb;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ecdb;">
<tr><td align="center" style="padding:32px 16px 40px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fbf7ec;border:2px solid #1b1608;border-radius:12px;">
    <tr><td style="background:#1b1608;border-radius:9px 9px 0 0;padding:12px 18px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="62" style="font:400 14px/1 Inter,Arial,sans-serif;letter-spacing:3px;"><span style="color:#fbbb1f;">&#9679;</span><span style="color:#b45309;">&#9679;</span><span style="color:#5b4f33;">&#9679;</span></td>
        <td style="font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#dfd7c5;">hivly / support / ${escHtml(ticketId)}.json</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:28px 30px 8px;">
      <div style="font:500 13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#8a7a52;">$ hivly support --${isInbox ? 'inbox' : 'receipt'}</div>
      <h1 style="margin:12px 0 10px;font:800 26px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;letter-spacing:-0.5px;color:#1b1608;"><span style="color:#b45309;">&gt;</span> ${heading}</h1>
      <p style="margin:0;font:400 14px/1.7 Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#5b4f33;">${intro}</p>
    </td></tr>
    <tr><td style="padding:16px 30px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #dfd7c5;border-radius:8px;">
        <tr><td style="padding:14px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:18px 30px 6px;">
      <div style="font:500 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#8a7a52;margin-bottom:10px;">// ${isInbox ? 'their message' : 'what you sent us'}</div>
      <div style="background:#1b1608;border-radius:8px;padding:18px 20px;font:400 13.5px/1.75 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#f5efe0;white-space:pre-wrap;word-break:break-word;">${escHtml(msgText)}</div>
    </td></tr>
    <tr><td style="padding:22px 30px 26px;">
      <a href="${ctaHref}" style="display:inline-block;background:#fbbb1f;border:2px solid #1b1608;color:#1b1608;font:700 13px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;padding:13px 20px;border-radius:8px;text-decoration:none;">${ctaLabel}</a>
    </td></tr>
    <tr><td style="padding:14px 30px;border-top:1px dashed #dfd7c5;font:400 11px/1.7 ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace;color:#8a7a52;">
      exit 0 &middot; ${escHtml(receivedAt)} &middot; 0 bytes uploaded
    </td></tr>
  </table>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;">
    <tr><td style="padding:24px 8px 0;" align="center">
      <div style="font-size:13px;letter-spacing:14px;color:#c9bc9c;line-height:1;">&#9675;&#11041;&#11041;&#9675;</div>
      <p style="margin:12px 0 0;font-family:Inter,Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#7a6f52;">
        You're receiving this because you wrote to us through hivly.live.<br>
        Like every Hivly tool, we keep this lean &mdash; your message is only ever used to answer it.
      </p>
      <p style="margin:12px 0 0;font-family:Inter,Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;">
        <a href="mailto:support@hivly.live" style="color:#b45e09;text-decoration:underline;">Reply</a>
        <span style="color:#7a6f52;">&nbsp;&middot;&nbsp;</span>
        <a href="https://hivly.live" style="color:#b45e09;text-decoration:underline;">hivly.live</a>
        <span style="color:#7a6f52;">&nbsp;&middot;&nbsp;</span>
        <a href="${escHtml(isInbox ? 'https://hivly.live/contact/' : unsubUrl)}" style="color:#7a6f52;text-decoration:underline;">Unsubscribe</a>
      </p>
      <p style="margin:14px 0 4px;font-family:Inter,Arial,Helvetica,sans-serif;font-size:11px;line-height:16px;color:#7a6f52;">
        Hivly &mdash; a hive of small, sharp tools &middot; 850+ tools &middot; 0 bytes uploaded
      </p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
      };

      const bgTasks = [];

      if (env && env.SEND_EMAIL) {
        const sendInboxTask = (async () => {
          try {
            const { EmailMessage } = await import('cloudflare:email');
            const msgId = `<${crypto.randomUUID()}@hivly.live>`;
            const boundary = `----=_Hivly_${crypto.randomUUID().replace(/-/g, '')}`;
            const inboxHtml = buildDevConsoleEmail('inbox');
            const raw = [
              `From: Hivly Contact <contact@hivly.live>`,
              `To: abhinavmaurya6672@gmail.com`,
              `Reply-To: ${safeName} <${safeEmail}>`,
              `Subject: [${ticketId}] ${safeSubject} — from ${safeName}`,
              `Message-ID: ${msgId}`,
              `MIME-Version: 1.0`,
              `Content-Type: multipart/alternative; boundary="${boundary}"`,
              ``,
              `--${boundary}`,
              `Content-Type: text/plain; charset=utf-8`,
              ``,
              `Ticket: ${ticketId}`,
              `From: ${safeName} <${safeEmail}>`,
              `Subject: ${safeSubject}`,
              `Reason: ${reasonLabel}`,
              `Tool: ${safeTool}`,
              `IP: ${ipLabel}`,
              `Browser: ${browser}`,
              `Received: ${receivedAt}`,
              ``,
              safeMessage,
              ``,
              `--${boundary}`,
              `Content-Type: text/html; charset=utf-8`,
              ``,
              inboxHtml,
              ``,
              `--${boundary}--`,
            ].join('\r\n');
            const message = new EmailMessage('contact@hivly.live', 'abhinavmaurya6672@gmail.com', raw);
            await env.SEND_EMAIL.send(message);
          } catch (err) {
            console.error('SEND_EMAIL failed:', err);
          }
        })();
        bgTasks.push(sendInboxTask);
      }

      // Auto-reply via Brevo Transactional API (only if recipient/domain is not unsubscribed or on 1h cooldown)
      if (env && env.BREVO_API_KEY) {
        const sendReplyTask = (async () => {
          try {
            let blocked = false;
            if (env.CONTACT_KV) {
              const [emUnsub, cooled] = await Promise.all([
                env.CONTACT_KV.get(`unsub:email:${safeEmail.toLowerCase()}`),
                env.CONTACT_KV.get(`cool:${safeEmail.toLowerCase()}`),
              ]);
              blocked = Boolean(emUnsub || cooled);
            }
            if (!blocked) {
              const replyHtml = buildDevConsoleEmail('reply');
              const r = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                  'api-key': env.BREVO_API_KEY,
                },
                body: JSON.stringify({
                  sender: { name: 'Hivly Support', email: 'support@hivly.live' },
                  to: [{ email: safeEmail, name: safeName }],
                  replyTo: { name: 'Hivly Support', email: 'support@hivly.live' },
                  subject: `We received your request [${ticketId}] — ${safeSubject}`,
                  htmlContent: replyHtml,
                  textContent: `Thanks ${safeName}, we received your message (${ticketId}) via hivly.live/contact/.\n\nUnsubscribe: ${unsubUrl}`,
                }),
              });
              if (r.ok) {
                if (env.CONTACT_KV) {
                  await env.CONTACT_KV.put(`cool:${safeEmail.toLowerCase()}`, '1', { expirationTtl: 3600 });
                }
              } else {
                console.error('Brevo auto-reply failed:', r.status, await r.text().catch(() => ''));
              }
            }
          } catch (err) {
            console.error('Auto-reply task failed:', err);
          }
        })();
        bgTasks.push(sendReplyTask);
      }

      if (bgTasks.length > 0) {
        const runAll = Promise.allSettled(bgTasks);
        if (ctx && typeof ctx.waitUntil === 'function') {
          ctx.waitUntil(runAll);
        } else {
          await runAll;
        }
      }

      return new Response(JSON.stringify({ ok: true, ticketId }), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      } catch (err) {
        console.error('POST /api/contact unhandled error:', err);
        return new Response(JSON.stringify({ ok: false, error: `Server error: ${err && err.message ? err.message : String(err)}` }), { status: 500, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
    }

    if ((pathname === '/api/report' || pathname === '/api/report/') && request.method === 'POST') {
      const clientIp = request.headers.get('cf-connecting-ip') ||
                       (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
      const now = Date.now();
      const windowMs = 15 * 60 * 1000;
      const maxRequests = 5;

      if (!globalThis.__workerReportLimits) globalThis.__workerReportLimits = new Map();
      const limits = globalThis.__workerReportLimits;
      if (limits.size > 1000) {
        for (const [k, v] of limits.entries()) {
          if (now > v.resetTime) limits.delete(k);
        }
      }
      const record = limits.get(clientIp) || { count: 0, resetTime: now + windowMs };
      if (now > record.resetTime) {
        record.count = 0;
        record.resetTime = now + windowMs;
      }
      if (record.count >= maxRequests) {
        const retryAfter = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
        return new Response(JSON.stringify({
          ok: false,
          error: 'Too many reports submitted. Please wait a few minutes before submitting another report.'
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Retry-After': String(retryAfter),
            'Access-Control-Allow-Origin': '*'
          }
        });
      }

      const payload = await request.json().catch(() => ({}));
      if (payload.website) {
        return new Response(JSON.stringify({ ok: true, id: 'rep_accepted' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }

      const message = typeof payload.message === 'string' ? payload.message.trim() : '';
      if (!message || message.length < 5) {
        return new Response(JSON.stringify({ ok: false, error: 'Please describe the issue with at least 5 characters.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      if (message.length > 5000) {
        return new Response(JSON.stringify({ ok: false, error: 'Message cannot exceed 5000 characters.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }

      record.count++;
      limits.set(clientIp, record);

      const reportId = `rep_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const reportRecord = {
        id: reportId,
        createdAt: new Date().toISOString(),
        category: String(payload.category || 'other').slice(0, 100),
        message: message,
        email: typeof payload.email === 'string' ? payload.email.trim().slice(0, 254) : '',
        toolUrl: typeof payload.metadata?.url === 'string' ? payload.metadata.url.slice(0, 500) : '',
        toolPath: typeof payload.metadata?.pathname === 'string' ? payload.metadata.pathname.slice(0, 200) : '',
        deviceMetadata: {
          userAgent: String(payload.metadata?.userAgent || '').slice(0, 500),
          platform: String(payload.metadata?.platform || '').slice(0, 100),
          screenResolution: String(payload.metadata?.screenResolution || '').slice(0, 50),
          viewport: String(payload.metadata?.viewport || '').slice(0, 50),
          devicePixelRatio: Number(payload.metadata?.devicePixelRatio) || 1,
          language: String(payload.metadata?.language || '').slice(0, 50),
          colorScheme: String(payload.metadata?.colorScheme || '').slice(0, 20),
          timezone: String(payload.metadata?.timezone || '').slice(0, 100),
          touchSupport: Boolean(payload.metadata?.touchSupport),
          connectionType: String(payload.metadata?.connectionType || '').slice(0, 50)
        }
      };

      if (env && (env.REPORTS_KV || env.CONTACT_KV)) {
        try {
          const kv = env.REPORTS_KV || env.CONTACT_KV;
          await kv.put(`report:${reportId}`, JSON.stringify(reportRecord), { expirationTtl: 60 * 86400 * 90 });
        } catch (_) {}
      }

      if (env && env.SEND_EMAIL) {
        const sendReportEmail = (async () => {
          try {
            const { EmailMessage } = await import('cloudflare:email');
            const msgId = `<${crypto.randomUUID()}@hivly.live>`;
            const safeCat = reportRecord.category.replace(/[\r\n]/g, ' ');
            const safePath = (reportRecord.toolPath || reportRecord.toolUrl || 'unknown').replace(/[\r\n]/g, ' ');
            const safeReply = reportRecord.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reportRecord.email)
              ? reportRecord.email.replace(/[\r\n]/g, '')
              : '';
            const bodyText = [
              `Tool Issue Report (${reportId})`,
              `Time: ${reportRecord.createdAt}`,
              `Category: ${safeCat}`,
              `Tool: ${reportRecord.toolUrl || safePath}`,
              `User Email: ${safeReply || '(not provided)'}`,
              ``,
              `Message:`,
              reportRecord.message,
              ``,
              `Device:`,
              `UA: ${reportRecord.deviceMetadata.userAgent}`,
              `Screen: ${reportRecord.deviceMetadata.screenResolution} | Viewport: ${reportRecord.deviceMetadata.viewport} | Lang: ${reportRecord.deviceMetadata.language}`
            ].join('\r\n');
            const headers = [
              `From: Hivly Reports <contact@hivly.live>`,
              `To: abhinavmaurya6672@gmail.com`,
              ...(safeReply ? [`Reply-To: ${safeReply}`] : []),
              `Subject: [Hivly Report ${reportId}] ${safeCat} on ${safePath}`,
              `Message-ID: ${msgId}`,
              `MIME-Version: 1.0`,
              `Content-Type: text/plain; charset=UTF-8`,
              ``,
              bodyText
            ].join('\r\n');
            await env.SEND_EMAIL.send(new EmailMessage('contact@hivly.live', 'abhinavmaurya6672@gmail.com', headers));
          } catch (err) {
            console.error('Report SEND_EMAIL failed:', err);
          }
        })();
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(sendReportEmail);
        else await sendReportEmail;
      }

      console.log('[HIVLY_TOOL_REPORT]', JSON.stringify(reportRecord));

      return new Response(JSON.stringify({ ok: true, id: reportId }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // 1. Inbound Subdomain Consolidation: 301 redirect any subdomain to single domain hivly.live
    if (hostname.endsWith('.hivly.live')) {
      const prefix = hostname.slice(0, -'.hivly.live'.length);
      const parts = prefix.split('.');
      if (parts.length === 1 && parts[0] !== 'www') {
        const sub = parts[0];
        const cleanPath = pathname.replace(/^\/+|\/+$/g, '');
        let targetPath = '';
        if (CATEGORIES.has(sub)) {
          if (cleanPath.startsWith(sub + '/')) {
            targetPath = '/' + cleanPath + '/';
          } else if (cleanPath) {
            targetPath = '/' + sub + '/' + cleanPath + '/';
          } else {
            targetPath = '/' + sub + '/';
          }
        } else if (sub === 'tools' && cleanPath) {
          targetPath = '/tools/' + cleanPath + '/';
        } else {
          targetPath = pathname;
        }
        return Response.redirect(`https://hivly.live${targetPath}`, 301);
      }
    }

    // 2. Robots.txt, Security.txt and Sitemaps routing (Single Domain)
    if (pathname === '/.well-known/security.txt') {
      const secText = "Contact: https://hivly.live/contact/\nExpires: 2027-12-31T23:59:59.000Z\nPreferred-Languages: en\nCanonical: https://hivly.live/.well-known/security.txt\nPolicy: https://hivly.live/proof/\n";
      return new Response(secText, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    }
    if (pathname === '/robots.txt') {
      return env.ASSETS.fetch(new Request(new URL('/robots.txt', request.url), request));
    }
    if (pathname === '/sitemap.xml' || pathname === '/sitemap-all.xml') {
      return env.ASSETS.fetch(new Request(new URL('/sitemap.xml', request.url), request));
    }
    if (pathname === '/sitemap-index.xml' || pathname.startsWith('/sitemaps/')) {
      return env.ASSETS.fetch(new Request(new URL(pathname, request.url), request));
    }

    // 2b. Aliases & legacy tool mappings
    if (pathname === '/investment-calculator' || pathname === '/investment-calculator/') {
      return Response.redirect('https://hivly.live/finance/investment-calculator/', 301);
    }
    if (pathname === '/csv-to-json' || pathname === '/csv-to-json/') {
      return Response.redirect('https://hivly.live/excel/csv-to-json/', 301);
    }
    if (pathname === '/$' || pathname === '/&' || pathname === '/$/' || pathname === '/&/') {
      return Response.redirect('https://hivly.live/', 301);
    }
    const nestedLocale = pathname.match(/^\/([a-z0-9-]+)\/(?:de|fr|es|pt|hi|ja|ko|zh)\/\1\/([a-z0-9-]+)\/?$/);
    if (nestedLocale) {
      const targetCat = TOOL_MAP[nestedLocale[2]] || nestedLocale[1];
      return Response.redirect(`https://hivly.live/${targetCat}/${nestedLocale[2]}/`, 301);
    }
    if (pathname === '/dti-calculator' || pathname === '/dti-calculator/' || pathname === '/finance/dti-calculator' || pathname === '/finance/dti-calculator/') {
      return Response.redirect('https://hivly.live/finance/debt-to-income-calculator/', 301);
    }

    // 3. Editorial legacy redirects
    if (
      pathname.startsWith('/blog/') ||
      pathname.startsWith('/recipes/') ||
      pathname.startsWith('/author/')
    ) {
      return Response.redirect(new URL('/', request.url), 302);
    }

    // 4. Static asset direct match (CSS, JS, images, fonts, icons)
    if (
      pathname.startsWith('/_astro/') ||
      pathname.startsWith('/js/') ||
      pathname.startsWith('/assets/') ||
      pathname.startsWith('/images/') ||
      pathname.endsWith('.css') ||
      pathname.endsWith('.png') ||
      pathname.endsWith('.ico') ||
      pathname.endsWith('.svg') ||
      pathname.endsWith('.webmanifest') ||
      pathname === '/sw.js'
    ) {
      const resp = await env.ASSETS.fetch(request);
      if (pathname.startsWith('/js/') || pathname.startsWith('/css/') || pathname === '/sw.js') {
        const freshHeaders = new Headers(resp.headers);
        freshHeaders.set('Cache-Control', 'no-cache');
        return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: freshHeaders });
      }
      return resp;
    }

    // 5. Direct error code simulation if requested with ?status=real
    const errorMatch = pathname.match(/^\/error\/(\d{3})\/?$/);
    if (errorMatch && url.searchParams.get('status') === 'real') {
      const statusCode = parseInt(errorMatch[1], 10);
      const errorPage = await env.ASSETS.fetch(new Request(new URL(`/error/${statusCode}/index.html`, request.url), request));
      if (errorPage.status === 200) {
        return new Response(errorPage.body, {
          status: statusCode,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache'
          }
        });
      }
    }

    // 5b. Canonical trailing-slash & root-slug 301 consolidation (prevents Cloudflare Assets 307)
    const trimmedEarly = pathname.replace(/^\/+|\/+$/g, '');
    if (trimmedEarly && !trimmedEarly.includes('/') && TOOL_MAP[trimmedEarly] && !pathname.startsWith('/_')) {
      return Response.redirect(`https://hivly.live/${TOOL_MAP[trimmedEarly]}/${trimmedEarly}/${url.search}`, 301);
    }
    if (
      pathname !== '/' &&
      !pathname.endsWith('/') &&
      !pathname.includes('.') &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith('/cdn-cgi/') &&
      !pathname.startsWith('/_next/') &&
      !pathname.startsWith('/_astro/')
    ) {
      return Response.redirect(`https://hivly.live${pathname}/${url.search}`, 301);
    }

    // 6. Default asset fetch (Single Domain: hivly.live)
    let response = await env.ASSETS.fetch(request);
    if (response.status !== 404) {
      const ct = response.headers.get('Content-Type') || '';
      if (ct.includes('text/html') && typeof HTMLRewriter !== 'undefined') {
        return new HTMLRewriter()
          .on('head', {
            element(el) {
              el.append('<script src="/js/hivly-i18n.js?v=20261130c" defer></script>', { html: true });
            }
          })
          .transform(response);
      }
      return response;
    }

    // 7. Root tool slug 301 redirect to canonical /<category>/<tool>/
    const trimmed = pathname.replace(/^\/+|\/+$/g, '');
    if (trimmed && !trimmed.includes('/')) {
      const category = TOOL_MAP[trimmed];
      if (category) {
        return Response.redirect(`https://hivly.live/${category}/${trimmed}/`, 301);
      }
    }

    // 8. Custom 404 fallback for missing pages
    let custom404 = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
    if (custom404.status === 301 || custom404.status === 302 || custom404.status === 307 || custom404.status === 308) {
      const loc = custom404.headers.get('Location') || '/404/';
      custom404 = await env.ASSETS.fetch(new Request(new URL(loc, request.url)));
    }
    if (custom404.status === 200) {
      return new Response(custom404.body, {
        status: 404,
        statusText: 'Not Found',
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache'
        }
      });
    }

    return response;
  } catch (err) {
    let custom500 = await env.ASSETS.fetch(new Request(new URL('/500', request.url))).catch(() => null);
    if (custom500 && (custom500.status === 301 || custom500.status === 302 || custom500.status === 307 || custom500.status === 308)) {
      const loc = custom500.headers.get('Location') || '/500/';
      custom500 = await env.ASSETS.fetch(new Request(new URL(loc, request.url))).catch(() => null);
    }
    if (custom500 && custom500.status === 200) {
      return new Response(custom500.body, {
        status: 500,
        statusText: 'Internal Server Error',
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache'
        }
      });
    }
    return new Response('500 Internal Server Error', { status: 500 });
  }
}
};
