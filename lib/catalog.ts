// Auto-generated Hivly Tools Catalog
export type CategoryId = "media" | "dev" | "calc" | "docs" | "life" | "fun";

export interface Category {
  id: CategoryId;
  label: string;
  hue: string;
}

export const categories: Category[] = [
  { id: "media", label: "Files & media", hue: "amber" },
  { id: "dev", label: "Developer", hue: "sky" },
  { id: "calc", label: "Calculators", hue: "emerald" },
  { id: "docs", label: "Docs & writing", hue: "violet" },
  { id: "life", label: "Everyday life", hue: "rose" },
  { id: "fun", label: "Play & focus", hue: "orange" },
];

export interface Workspace {
  slug: string;
  name: string;
  desc: string;
  tools: number;
  href: string;
  cat: CategoryId;
  icon: string;
  keywords: string;
}

export const workspaces: Workspace[] = [
  {
    "slug": "image",
    "name": "Image tools",
    "desc": "Compress, resize, convert, crop, watermark, upscale and remove backgrounds, in bulk.",
    "cat": "media",
    "icon": "Image",
    "keywords": "photo jpg png webp compress resize crop convert background upscale",
    "tools": 48,
    "href": "/image/"
  },
  {
    "slug": "pdf",
    "name": "PDF tools",
    "desc": "Merge, split, compress, protect, unlock, sign and convert PDFs to and from images.",
    "cat": "docs",
    "icon": "FileText",
    "keywords": "merge split sign unlock protect document pdf compress",
    "tools": 23,
    "href": "/pdf/"
  },
  {
    "slug": "dev",
    "name": "Developer & network",
    "desc": "JSON, Base64, JWT, regex, UUID, hashes, subnet calculators, DNS, MX and SPF/DKIM/DMARC.",
    "cat": "dev",
    "icon": "Code2",
    "keywords": "json base64 jwt regex uuid hash dns format validate subnet ipv6 curl api",
    "tools": 156,
    "href": "/dev/"
  },
  {
    "slug": "css",
    "name": "CSS & layout tools",
    "desc": "Flexbox and grid generators, box-shadow, glassmorphism, clip-path, border-radius and keyframe builders.",
    "cat": "dev",
    "icon": "Code2",
    "keywords": "css flexbox grid box-shadow keyframes animation glassmorphism styling layout",
    "tools": 18,
    "href": "/css/"
  },
  {
    "slug": "color",
    "name": "Color tools",
    "desc": "Build palettes, check contrast, blend and convert, and generate gradients.",
    "cat": "dev",
    "icon": "Palette",
    "keywords": "palette contrast hex rgb gradient design color hsl",
    "tools": 16,
    "href": "/color/"
  },
  {
    "slug": "qr",
    "name": "QR code tools",
    "desc": "Styled QR codes for links, WiFi and contacts. Scan from camera or image, or work in bulk.",
    "cat": "dev",
    "icon": "QrCode",
    "keywords": "qr scan wifi barcode generate custom download",
    "tools": 19,
    "href": "/qr/"
  },
  {
    "slug": "finance",
    "name": "Finance calculators",
    "desc": "Mortgage, loan, retirement and savings math, VAT and GST, margins, payroll and IBAN tools.",
    "cat": "calc",
    "icon": "Landmark",
    "keywords": "loan mortgage tax vat gst retirement savings payroll money interest roi",
    "tools": 57,
    "href": "/finance/"
  },
  {
    "slug": "health",
    "name": "Health calculators",
    "desc": "BMI, calories, macros, body fat, pregnancy and fitness numbers, metric or imperial.",
    "cat": "calc",
    "icon": "HeartPulse",
    "keywords": "bmi calories macros fitness body fat diet bmr pace",
    "tools": 28,
    "href": "/health/"
  },
  {
    "slug": "files",
    "name": "File tools",
    "desc": "View and remove EXIF, strip metadata, check hashes, edit subtitles, make favicons, find duplicates.",
    "cat": "media",
    "icon": "FolderSearch",
    "keywords": "exif metadata hash subtitles favicon duplicates split srt file",
    "tools": 20,
    "href": "/files/"
  },
  {
    "slug": "excel",
    "name": "Excel tools",
    "desc": "Translate formulas between languages, convert Excel to and from CSV, JSON and HTML, merge workbooks.",
    "cat": "docs",
    "icon": "Sheet",
    "keywords": "spreadsheet csv xlsx formula merge sheet workbook",
    "tools": 17,
    "href": "/excel/"
  },
  {
    "slug": "text",
    "name": "Text tools",
    "desc": "Count words, change case, sort and dedupe lines, find and replace, and diff two texts.",
    "cat": "docs",
    "icon": "Type",
    "keywords": "word count case diff dedupe sort replace character lines",
    "tools": 35,
    "href": "/text/"
  },
  {
    "slug": "time",
    "name": "Timers & clocks",
    "desc": "Countdown timer, stopwatch, Pomodoro, alarm clock, world clock, metronome and intervals.",
    "cat": "life",
    "icon": "Timer",
    "keywords": "countdown stopwatch pomodoro alarm clock metronome timezone clock",
    "tools": 16,
    "href": "/time/"
  },
  {
    "slug": "audio",
    "name": "Audio tools",
    "desc": "Edit, trim, convert, merge and record audio, and change volume, with nothing uploaded.",
    "cat": "media",
    "icon": "AudioLines",
    "keywords": "mp3 wav trim record sound convert merge waveform",
    "tools": 19,
    "href": "/audio/"
  },
  {
    "slug": "video",
    "name": "Video tools",
    "desc": "Compress, convert, trim, mute, rotate and resize video, or turn it into a GIF. No watermark.",
    "cat": "media",
    "icon": "Video",
    "keywords": "mp4 gif compress trim mute rotate movie subtitles reel lyric",
    "tools": 20,
    "href": "/video/"
  },
  {
    "slug": "resonance",
    "name": "Tones & focus sounds",
    "desc": "Pure tones, binaural beats, noise colours and nature loops, generated live for focus and sleep.",
    "cat": "fun",
    "icon": "Waves",
    "keywords": "binaural noise sleep focus relax white noise rain brown noise ambient",
    "tools": 40,
    "href": "/resonance/"
  },
  {
    "slug": "resume",
    "name": "Resume & CV",
    "desc": "Build a resume or CV, check it against ATS, pick a template, and draft a cover letter.",
    "cat": "docs",
    "icon": "FileUser",
    "keywords": "cv job ats cover letter career template resume",
    "tools": 15,
    "href": "/resume/"
  },
  {
    "slug": "fence",
    "name": "Fence tools",
    "desc": "Draw a fence and get an instant materials list and cost, plus wood, vinyl and chain-link calculators.",
    "cat": "calc",
    "icon": "Ruler",
    "keywords": "diy build wood vinyl chain link materials fence posts pickets",
    "tools": 43,
    "href": "/fence/"
  },
  {
    "slug": "test",
    "name": "Device tests",
    "desc": "Test your webcam, microphone, speakers, keyboard, mouse, dead pixels and internet speed.",
    "cat": "dev",
    "icon": "Webcam",
    "keywords": "webcam microphone speaker keyboard mouse pixel speed test audio latency",
    "tools": 16,
    "href": "/test/"
  },
  {
    "slug": "font",
    "name": "Fancy text & fonts",
    "desc": "Turn plain text into bold, cursive, gothic, bubble, glitch and upside-down fonts, plus emoji and ASCII art.",
    "cat": "fun",
    "icon": "Sparkles",
    "keywords": "cursive bio instagram emoji ascii unicode fancy bold gothic",
    "tools": 20,
    "href": "/font/"
  },
  {
    "slug": "convert",
    "name": "Unit converters",
    "desc": "Length, weight, temperature, volume, speed, data, pressure and more, plus number bases and Roman numerals.",
    "cat": "calc",
    "icon": "ArrowLeftRight",
    "keywords": "length weight temperature kg lbs miles roman numerals currency speed volume",
    "tools": 19,
    "href": "/convert/"
  },
  {
    "slug": "play",
    "name": "Fun & random",
    "desc": "Spin a wheel, pick names, build teams, roll dice, flip a coin, make memes and test your typing.",
    "cat": "fun",
    "icon": "Dices",
    "keywords": "wheel random picker dice coin meme typing coin flip spinner",
    "tools": 17,
    "href": "/play/"
  },
  {
    "slug": "draw",
    "name": "Whiteboard & diagrams",
    "desc": "Sketch on an infinite whiteboard, make flowcharts, wireframes and mind maps, export PNG or SVG.",
    "cat": "docs",
    "icon": "PenTool",
    "keywords": "flowchart mind map sketch draw diagram whiteboard wireframe",
    "tools": 7,
    "href": "/draw/"
  },
  {
    "slug": "invoice",
    "name": "Invoice & billing",
    "desc": "Make invoices, receipts, quotes and purchase orders with your logo and a clean PDF.",
    "cat": "docs",
    "icon": "Receipt",
    "keywords": "receipt quote purchase order freelance bill invoice tax total",
    "tools": 4,
    "href": "/invoice/"
  },
  {
    "slug": "signature",
    "name": "Email signatures",
    "desc": "Build a polished, email-safe signature with your details, layout and colour, then copy it.",
    "cat": "docs",
    "icon": "PenLine",
    "keywords": "gmail outlook email footer signature html branded",
    "tools": 3,
    "href": "/signature/"
  },
  {
    "slug": "3d",
    "name": "3D model viewers",
    "desc": "Open and inspect GLB, glTF, STL, OBJ and PLY models. Orbit, zoom, wireframe and screenshot.",
    "cat": "media",
    "icon": "Box",
    "keywords": "glb gltf stl obj ply model viewer 3d mesh render",
    "tools": 7,
    "href": "/3d/"
  },
  {
    "slug": "brain",
    "name": "Brain games & tests",
    "desc": "Reaction time, memory span, focus and logic games that run in your browser.",
    "cat": "fun",
    "icon": "Brain",
    "keywords": "reaction memory iq focus train chimp visual memory sequence",
    "tools": 27,
    "href": "/brain/"
  },
  {
    "slug": "study",
    "name": "Student & study",
    "desc": "Cite in APA, MLA, Chicago and Harvard, GPA and grade calculators, flashcards and a study timer.",
    "cat": "life",
    "icon": "GraduationCap",
    "keywords": "citation apa mla gpa grade flashcards school study bibliography",
    "tools": 21,
    "href": "/study/"
  },
  {
    "slug": "date",
    "name": "Date calculators",
    "desc": "Exact age, days between dates, business days, ISO week numbers and what falls on any date.",
    "cat": "life",
    "icon": "CalendarDays",
    "keywords": "age days between business week calendar countdown date span",
    "tools": 21,
    "href": "/date/"
  },
  {
    "slug": "math",
    "name": "Math calculators",
    "desc": "Scientific calculator plus fractions, percentages, ratios, averages, equations and LCM/GCD.",
    "cat": "calc",
    "icon": "Calculator",
    "keywords": "percentage fraction scientific algebra gcd lcm math solver",
    "tools": 15,
    "href": "/math/"
  },
  {
    "slug": "print",
    "name": "Printables",
    "desc": "Print-ready calendars, planners, graph and lined paper, to-do lists, flashcards and certificates.",
    "cat": "life",
    "icon": "Printer",
    "keywords": "planner calendar paper certificate pdf printable grid lines",
    "tools": 26,
    "href": "/print/"
  },
  {
    "slug": "cook",
    "name": "Cooking & kitchen",
    "desc": "Convert cups to grams by ingredient, scale recipes, change oven temperatures, find substitutions.",
    "cat": "life",
    "icon": "ChefHat",
    "keywords": "recipe cups grams oven baking substitute grams cups ounces",
    "tools": 23,
    "href": "/cook/"
  },
  {
    "slug": "game",
    "name": "Browser games",
    "desc": "Play Sudoku, 2048, Minesweeper, memory match, tic-tac-toe and Connect Four, or build a word search.",
    "cat": "fun",
    "icon": "Gamepad2",
    "keywords": "sudoku 2048 minesweeper puzzle word search 2048 snake tic tac toe",
    "tools": 28,
    "href": "/game/"
  },
  {
    "slug": "brand",
    "name": "Brand name tools",
    "desc": "Generate brandable names, then check domains and social handles, a palette and a tagline.",
    "cat": "dev",
    "icon": "Tag",
    "keywords": "startup name domain logo tagline handle brand domain availability",
    "tools": 8,
    "href": "/brand/"
  },
  {
    "slug": "ai",
    "name": "AI cost calculators",
    "desc": "Price LLM and API calls, count tokens, plan context windows and compare models, with live prices.",
    "cat": "dev",
    "icon": "Cpu",
    "keywords": "llm gpt claude tokens api pricing openai context llm speed roi",
    "tools": 33,
    "href": "/ai/"
  },
  {
    "slug": "tools",
    "name": "Standalone & studio tools",
    "desc": "Feature-packed private tools: lyric video studio, screen recorder, caption generator, and mockups.",
    "cat": "media",
    "icon": "Wrench",
    "keywords": "video caption lyric video honeycomb photo grid swarm board mockup studio",
    "tools": 68,
    "href": "/tools/"
  },
  {
    "slug": "recovery",
    "name": "File recovery",
    "desc": "Repair corrupt PDFs, strip damaged headers, and salvage readable images and data locally in your browser.",
    "cat": "docs",
    "icon": "ShieldCheck",
    "keywords": "recover repair corrupt pdf image jpeg png salvage xref eof",
    "tools": 7,
    "href": "/recovery/"
  }
];

export interface ToolItem {
  t: "tool" | "page";
  label: string;
  sub: string;
  url: string;
  kw: string;
}

export const ALL_TOOLS: ToolItem[] = [
  {
    "t": "tool",
    "label": "Pro Video Editor (NLE)",
    "sub": "Video tools",
    "url": "/video/video-editor/",
    "kw": "video editor premiere nle multi-track lumetri color grading webcodecs 4k export"
  },
  {
    "t": "tool",
    "label": "My Hive",
    "sub": "Hivly · All tools",
    "url": "/tools/my-hive/",
    "kw": "my hive pin the tools you use into your own honeycomb start page, saved on this device."
  },
  {
    "t": "tool",
    "label": "Hive Board",
    "sub": "Hivly · All tools",
    "url": "/tools/hive-board/",
    "kw": "hive board a private board of small cells: sticky notes, checklists, a timer and a quick calculator."
  },
  {
    "t": "tool",
    "label": "Honeycomb Photo Grid",
    "sub": "Hivly · All tools",
    "url": "/tools/honeycomb-photo-grid/",
    "kw": "honeycomb photo grid drop photos and arrange them into a honeycomb or bento collage, then download a png."
  },
  {
    "t": "tool",
    "label": "Swarm",
    "sub": "Hivly · All tools",
    "url": "/tools/swarm/",
    "kw": "swarm paste a long list and run one action across every line at once, then copy the result."
  },
  {
    "t": "tool",
    "label": "Notepad",
    "sub": "Hivly · All tools",
    "url": "/tools/notepad/",
    "kw": "notepad a clean notepad that saves as you type, right here in your browser. no account."
  },
  {
    "t": "tool",
    "label": "Text to Speech",
    "sub": "Hivly · All tools",
    "url": "/tools/text-to-speech/",
    "kw": "text to speech type or paste text and have your browser read it aloud, with adjustable voice and speed."
  },
  {
    "t": "tool",
    "label": "Screen Recorder",
    "sub": "Hivly · All tools",
    "url": "/tools/screen-recorder/",
    "kw": "screen recorder record your screen, or a single window or tab, and save the video. nothing is uploaded."
  },
  {
    "t": "tool",
    "label": "Chart Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/chart-maker/",
    "kw": "chart maker enter a few numbers and get a clean bar, line or pie chart to download as png or svg."
  },
  {
    "t": "tool",
    "label": "Dictation Notepad",
    "sub": "Hivly · All tools",
    "url": "/tools/dictation-notepad/",
    "kw": "dictation notepad speak and watch your words appear as text, transcribed on your own device. no upload, no limit."
  },
  {
    "t": "tool",
    "label": "Device Mockup Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/device-mockup-generator/",
    "kw": "device mockup generator drop in a screenshot and frame it in a phone, tablet, laptop or browser window, ready to export."
  },
  {
    "t": "tool",
    "label": "Screenshot Annotator",
    "sub": "Hivly · All tools",
    "url": "/tools/screenshot-annotator/",
    "kw": "screenshot annotator draw arrows and boxes, blur out details, and add text on a screenshot, then download it."
  },
  {
    "t": "tool",
    "label": "Text to Handwriting",
    "sub": "Hivly · All tools",
    "url": "/tools/text-to-handwriting/",
    "kw": "text to handwriting turn typed text into a realistic handwritten note, with a paper style and ink colour you choose. pdf converter assignments change notes"
  },
  {
    "t": "tool",
    "label": "Browser Fingerprint Checker",
    "sub": "Hivly · All tools",
    "url": "/tools/browser-fingerprint-checker/",
    "kw": "browser fingerprint checker see exactly what your browser reveals about your device, all checked locally with nothing sent anywhere. canvas webgl canvas noise anti detect privacy"
  },
  {
    "t": "tool",
    "label": "Engagement Rate Calculator",
    "sub": "Hivly · All tools",
    "url": "/tools/engagement-rate-calculator/",
    "kw": "engagement rate calculator type in your followers, likes and comments to get your engagement rate, no account lookup needed."
  },
  {
    "t": "tool",
    "label": "Video Caption Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/video-caption-generator/",
    "kw": "video caption generator auto-transcribe a short clip and burn the captions straight into the video, done on your device."
  },
  {
    "t": "tool",
    "label": "Thread Splitter",
    "sub": "Hivly · All tools",
    "url": "/tools/thread-splitter/",
    "kw": "thread splitter paste a long post and split it into numbered, limit-safe chunks for x, threads or bluesky."
  },
  {
    "t": "tool",
    "label": "Best Time to Post Calculator",
    "sub": "Hivly · All tools",
    "url": "/tools/best-time-to-post-calculator/",
    "kw": "best time to post calculator find good posting windows for each platform, converted to your own local time."
  },
  {
    "t": "tool",
    "label": "Creator Earnings Estimator",
    "sub": "Hivly · All tools",
    "url": "/tools/creator-earnings-calculator/",
    "kw": "creator earnings estimator estimate a creator income range on tiktok, youtube or instagram from your followers and views, with editable rate assumptions."
  },
  {
    "t": "tool",
    "label": "Contract & NDA Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/contract-generator/",
    "kw": "contract & nda generator fill in the blanks on a freelance agreement or simple nda and export it as a pdf."
  },
  {
    "t": "tool",
    "label": "Social Media Link Extractor",
    "sub": "Hivly · All tools",
    "url": "/tools/social-media-link-extractor/",
    "kw": "social media link extractor paste any text or html and pull out every instagram, x, tiktok, youtube, linkedin and other profile link, grouped by platform."
  },
  {
    "t": "tool",
    "label": "Social Media Link Analyzer",
    "sub": "Hivly · All tools",
    "url": "/tools/social-media-link-analyzer/",
    "kw": "social media link analyzer paste a social url to see its platform, username and canonical profile link, or type a handle to get matching profile links everywhere."
  },
  {
    "t": "tool",
    "label": "Instagram Carousel Preview",
    "sub": "Hivly · All tools",
    "url": "/tools/instagram-carousel-preview/",
    "kw": "instagram carousel preview drop your own images to preview an instagram carousel: swipe dots, crop guides, grid thumbnail and caption truncation. nothing is uploaded."
  },
  {
    "t": "tool",
    "label": "JSON Prompt Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/json-prompt-generator/",
    "kw": "json prompt generator build a clean, structured json prompt for ai video and image models from simple form fields, then copy or download it."
  },
  {
    "t": "tool",
    "label": "Letterhead Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/letterhead-generator/",
    "kw": "letterhead generator build a branded business letter with your logo and download it as a clean pdf, entirely in your browser."
  },
  {
    "t": "tool",
    "label": "Prompt Permutation Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/prompt-permutation-generator/",
    "kw": "prompt permutation generator expand a prompt with brace groups into every combination, supporting both midjourney commas and stable diffusion wildcard pipes."
  },
  {
    "t": "tool",
    "label": "Word Cloud Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/word-cloud-generator/",
    "kw": "word cloud generator paste text and get a word cloud image sized by how often each word appears, then download it as a clean png with no watermark."
  },
  {
    "t": "tool",
    "label": "AI Text Cleaner",
    "sub": "Hivly · All tools",
    "url": "/tools/ai-text-cleaner/",
    "kw": "ai text cleaner strip invisible zero-width characters and normalize quotes and dashes in text pasted from ai tools."
  },
  {
    "t": "tool",
    "label": "AI Writing-Tell Checker",
    "sub": "Hivly · All tools",
    "url": "/tools/ai-writing-checker/",
    "kw": "ai writing-tell checker paste your own writing and highlight the overused words and phrases that make text read as ai-generated, so you know what to rewrite."
  },
  {
    "t": "tool",
    "label": "Prompt Template Filler",
    "sub": "Hivly · All tools",
    "url": "/tools/prompt-template-filler/",
    "kw": "prompt template filler paste a prompt template with {{variable}} placeholders, fill each one in a labelled input, and copy the finished prompt."
  },
  {
    "t": "tool",
    "label": "AI Text Splitter",
    "sub": "Hivly · All tools",
    "url": "/tools/text-splitter-for-ai/",
    "kw": "ai text splitter split a very long document or code into ordered chunks that fit under a character limit so you can paste it into chatgpt or claude across several messages."
  },
  {
    "t": "tool",
    "label": "Follower Milestone Predictor",
    "sub": "Hivly · All tools",
    "url": "/tools/follower-milestone-calculator/",
    "kw": "follower milestone predictor predict the date you will hit a follower or subscriber milestone from your current count and growth rate."
  },
  {
    "t": "tool",
    "label": "Sponsored Post Rate Calculator",
    "sub": "Hivly · All tools",
    "url": "/tools/sponsored-post-rate-calculator/",
    "kw": "sponsored post rate calculator estimate a fair price to charge a brand per sponsored post from your followers, engagement, platform, and niche, with the full formula shown."
  },
  {
    "t": "tool",
    "label": "Twitch Earnings Calculator",
    "sub": "Hivly · All tools",
    "url": "/tools/twitch-earnings-calculator/",
    "kw": "twitch earnings calculator estimate a twitch streamer's monthly and yearly income from subs, bits, ads, and tips, with every rate editable."
  },
  {
    "t": "tool",
    "label": "YouTube Chapter Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/youtube-chapter-generator/",
    "kw": "youtube chapter generator build a correctly formatted youtube chapters block and check it against youtube's four rules before you paste it."
  },
  {
    "t": "tool",
    "label": "URL Tracking Cleaner",
    "sub": "Hivly · All tools",
    "url": "/tools/clean-url-tracking/",
    "kw": "url tracking cleaner paste one or many links and strip utm, fbclid, gclid and other tracking parameters, all in your browser."
  },
  {
    "t": "tool",
    "label": "Secret Santa Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/secret-santa-generator/",
    "kw": "secret santa generator draw a secret santa gift exchange with no email and no sign up, set exclusion rules, then reveal on screen or hand out per-person secret links."
  },
  {
    "t": "tool",
    "label": "Username Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/username-generator/",
    "kw": "username generator generate batches of aesthetic, cute, gamer, and cottagecore username ideas from word banks and pattern templates, with a copy button on each."
  },
  {
    "t": "tool",
    "label": "Wedding Hashtag Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/wedding-hashtag-generator/",
    "kw": "wedding hashtag generator turn the couple's names into dozens of ready-to-use wedding hashtags, grouped playful and classic, with one-tap copy."
  },
  {
    "t": "tool",
    "label": "Meeting Minutes Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/meeting-minutes-generator/",
    "kw": "meeting minutes generator fill in a structured meeting form and export clean minutes as a pdf or copy them as plain text, all in your browser."
  },
  {
    "t": "tool",
    "label": "Negative Prompt Builder",
    "sub": "Hivly · All tools",
    "url": "/tools/negative-prompt-generator/",
    "kw": "negative prompt builder build a tailored negative prompt for stable diffusion, sdxl, pony, or flux by toggling token chips, then copy the string."
  },
  {
    "t": "tool",
    "label": "Social Post Preview",
    "sub": "Hivly · All tools",
    "url": "/tools/social-post-preview/",
    "kw": "social post preview type a caption once and see exactly where instagram, tiktok, linkedin, x, facebook, and youtube cut it off behind a \"see more\" fold."
  },
  {
    "t": "tool",
    "label": "Teleprompter",
    "sub": "Hivly · All tools",
    "url": "/tools/teleprompter/",
    "kw": "teleprompter paste a script and it scrolls up the screen at a steady, adjustable pace for reading on camera."
  },
  {
    "t": "tool",
    "label": "Quote Image Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/quote-image-maker/",
    "kw": "quote image maker turn any quote into a share-ready image with picked backgrounds and fonts, no photo upload needed."
  },
  {
    "t": "tool",
    "label": "Tier List Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/tier-list-maker/",
    "kw": "tier list maker build an s/a/b/c/d tier list from text or your own images, then export it as a png. nothing is uploaded."
  },
  {
    "t": "tool",
    "label": "Time Card Calculator",
    "sub": "Hivly · All tools",
    "url": "/tools/time-card-calculator/",
    "kw": "time card calculator add clock-in, clock-out, and break times for each day to get daily and weekly hours, with optional pay."
  },
  {
    "t": "tool",
    "label": "Tournament Bracket Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/tournament-bracket-generator/",
    "kw": "tournament bracket generator build a single-elimination bracket from a name list, click to advance winners live, and download it as a png."
  },
  {
    "t": "tool",
    "label": "Baby Name Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/baby-name-generator/",
    "kw": "baby name generator generate baby name shortlists from a curated bank, filtered by gender, first letter, syllables, and style, with a saved favorites list."
  },
  {
    "t": "tool",
    "label": "Headline Analyzer",
    "sub": "Hivly · All tools",
    "url": "/tools/headline-analyzer/",
    "kw": "headline analyzer score a blog title or email subject line in your browser, with a full breakdown of length, word balance, sentiment, and phrasing."
  },
  {
    "t": "tool",
    "label": "Instagram Bio Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/instagram-bio-generator/",
    "kw": "instagram bio generator assemble a ready-to-paste multi-line instagram bio by picking a vibe and adding your details, with a live character count against the 150 limit."
  },
  {
    "t": "tool",
    "label": "Instagram Line Break Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/instagram-line-break-generator/",
    "kw": "instagram line break generator add real line breaks and blank lines to instagram captions that stay in place when you paste."
  },
  {
    "t": "tool",
    "label": "Decision Matrix Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/decision-matrix/",
    "kw": "decision matrix maker compare options against weighted criteria, score each one, and get a ranked recommendation, with a simple pros and cons mode too."
  },
  {
    "t": "tool",
    "label": "Writing Prompt Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/writing-prompt-generator/",
    "kw": "writing prompt generator generate random creative-writing prompts by genre, from full story scenarios to first lines and character seeds, and save the ones you like."
  },
  {
    "t": "tool",
    "label": "Transcript Cleaner",
    "sub": "Hivly · All tools",
    "url": "/tools/transcript-cleaner/",
    "kw": "transcript cleaner paste a raw meeting or video transcript and strip the filler words, timestamps and speaker labels to get clean, readable text."
  },
  {
    "t": "tool",
    "label": "Email Subject Line Tester",
    "sub": "Hivly · All tools",
    "url": "/tools/email-subject-line-tester/",
    "kw": "email subject line tester check an email subject line for length, spam-trigger words and emoji, and see how it looks in the inbox before you send."
  },
  {
    "t": "tool",
    "label": "Writing Style Checker",
    "sub": "Hivly · All tools",
    "url": "/tools/writing-style-checker/",
    "kw": "writing style checker paste your writing and see the passive voice, long sentences, adverbs and hard words highlighted, with a readability grade. free, no sign up."
  },
  {
    "t": "tool",
    "label": "YouTube Description Generator",
    "sub": "Hivly · All tools",
    "url": "/tools/youtube-description-generator/",
    "kw": "youtube description generator build a full youtube description with a hook, chapters, links and hashtags, see the character count, and copy it in one click."
  },
  {
    "t": "tool",
    "label": "Markdown to Rich Text",
    "sub": "Hivly · All tools",
    "url": "/tools/markdown-to-rich-text/",
    "kw": "markdown to rich text paste markdown from chatgpt or claude and copy it as formatted text that pastes cleanly into google docs, gmail and word."
  },
  {
    "t": "tool",
    "label": "Meeting Time-Zone Planner",
    "sub": "Hivly · All tools",
    "url": "/tools/meeting-timezone-planner/",
    "kw": "meeting time-zone planner add everyone's cities and see a color-coded grid of their working hours, so you can pick a meeting time that works for the whole team."
  },
  {
    "t": "tool",
    "label": "Group Expense Splitter",
    "sub": "Hivly · All tools",
    "url": "/tools/group-expense-splitter/",
    "kw": "group expense splitter split shared costs across a group and get the simplest set of payments to settle up. no account, nothing uploaded."
  },
  {
    "t": "tool",
    "label": "Gantt Chart Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/gantt-chart-maker/",
    "kw": "gantt chart maker turn a list of tasks with start and end dates into a clean project timeline, then download it as an image. free, no sign up."
  },
  {
    "t": "tool",
    "label": "AI Chat Exporter",
    "sub": "Hivly · All tools",
    "url": "/tools/ai-chat-exporter/",
    "kw": "ai chat exporter turn a chatgpt or claude conversation into a clean pdf or markdown file you can save or share, without a screenshot."
  },
  {
    "t": "tool",
    "label": "Meeting Agenda Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/meeting-agenda-maker/",
    "kw": "meeting agenda maker build a clear meeting agenda with timed items and export it as a pdf. it works out the schedule and end time for you."
  },
  {
    "t": "tool",
    "label": "Link-in-Bio Page Builder",
    "sub": "Hivly · All tools",
    "url": "/tools/link-in-bio-generator/",
    "kw": "link-in-bio page builder build a link-in-bio landing page and download it as a single html file you can host anywhere. no account, no monthly fee."
  },
  {
    "t": "tool",
    "label": "Audiogram Maker",
    "sub": "Hivly · All tools",
    "url": "/tools/audiogram-maker/",
    "kw": "audiogram maker turn a short audio clip into a shareable video with an animated waveform over your image. no upload, no watermark, no account."
  },
  {
    "t": "tool",
    "label": "Compress",
    "sub": "Image tools",
    "url": "/image/compress-image/",
    "kw": "compress image reduce size shrink optimize jpeg smaller kb"
  },
  {
    "t": "tool",
    "label": "Resize",
    "sub": "Image tools",
    "url": "/image/resize-image/",
    "kw": "resize image scale dimensions pixels width height aspect ratio resizer bulk multiple images batch percent zip"
  },
  {
    "t": "tool",
    "label": "Crop",
    "sub": "Image tools",
    "url": "/image/crop-image/",
    "kw": "crop image trim cut aspect ratio resizer bulk preset 16:9 4:5 1:1 9:16 instagram"
  },
  {
    "t": "tool",
    "label": "Convert",
    "sub": "Image tools",
    "url": "/image/convert-image/",
    "kw": "convert image png jpg webp avif heic format change"
  },
  {
    "t": "tool",
    "label": "Remove BG",
    "sub": "Image tools",
    "url": "/image/remove-background/",
    "kw": "remove bg image transparent cutout bg erase bulk background remover batch background removal png zip"
  },
  {
    "t": "tool",
    "label": "GIF BG Remover",
    "sub": "Image tools",
    "url": "/image/remove-gif-background/",
    "kw": "gif bg remover image transparent gif"
  },
  {
    "t": "tool",
    "label": "Blur Face",
    "sub": "Image tools",
    "url": "/image/blur-face/",
    "kw": "blur face image censor redact hide pixelate anonymize"
  },
  {
    "t": "tool",
    "label": "Image to Text",
    "sub": "Image tools",
    "url": "/image/image-to-text/",
    "kw": "image to text image ocr extract text scan read"
  },
  {
    "t": "tool",
    "label": "Palette",
    "sub": "Image tools",
    "url": "/image/color-palette/",
    "kw": "palette image colors dominant from photo logo"
  },
  {
    "t": "tool",
    "label": "Upscale",
    "sub": "Image tools",
    "url": "/image/upscale-image/",
    "kw": "upscale image enlarge enhance hd 2x bigger"
  },
  {
    "t": "tool",
    "label": "Rotate",
    "sub": "Image tools",
    "url": "/image/rotate-image/",
    "kw": "rotate image flip turn orientation"
  },
  {
    "t": "tool",
    "label": "Flip",
    "sub": "Image tools",
    "url": "/image/flip-image/",
    "kw": "flip image mirror images horizontally vertically whole batch"
  },
  {
    "t": "tool",
    "label": "Image to Base64",
    "sub": "Image tools",
    "url": "/image/image-to-base64/",
    "kw": "image to base64 image encode data uri copy ready css snippet"
  },
  {
    "t": "tool",
    "label": "Watermark",
    "sub": "Image tools",
    "url": "/image/watermark-image/",
    "kw": "watermark image logo stamp brand overlay images in bulk batch png zip text"
  },
  {
    "t": "tool",
    "label": "GIF Maker",
    "sub": "Image tools",
    "url": "/image/gif-maker/",
    "kw": "gif maker image video to gif animated"
  },
  {
    "t": "tool",
    "label": "WebP Maker",
    "sub": "Image tools",
    "url": "/image/animated-webp-maker/",
    "kw": "webp maker image webp animation"
  },
  {
    "t": "tool",
    "label": "APNG Maker",
    "sub": "Image tools",
    "url": "/image/apng-maker/",
    "kw": "apng maker image animated png"
  },
  {
    "t": "tool",
    "label": "HTML to Image",
    "sub": "Image tools",
    "url": "/image/html-to-image/",
    "kw": "html to image image screenshot render webpage"
  },
  {
    "t": "tool",
    "label": "Image to PDF",
    "sub": "Image tools",
    "url": "/image/image-to-pdf/",
    "kw": "image to pdf image jpg to pdf photos pdf"
  },
  {
    "t": "tool",
    "label": "HEIC to JPG",
    "sub": "Image tools",
    "url": "/image/heic-to-jpg/",
    "kw": "heic to jpg image convert iphone photos png bulk"
  },
  {
    "t": "tool",
    "label": "SVG to PNG",
    "sub": "Image tools",
    "url": "/image/svg-to-png/",
    "kw": "svg to png image rasterize size trace back"
  },
  {
    "t": "tool",
    "label": "Measure",
    "sub": "Image tools",
    "url": "/image/measure-in-photo/",
    "kw": "measure image set known length object scale"
  },
  {
    "t": "tool",
    "label": "Aspect Ratio",
    "sub": "Image tools",
    "url": "/image/aspect-ratio-calculator/",
    "kw": "aspect ratio image lock matching width height presets included"
  },
  {
    "t": "tool",
    "label": "YT Thumbnail",
    "sub": "Image tools",
    "url": "/image/youtube-thumbnail-downloader/",
    "kw": "yt thumbnail image grab video every size link"
  },
  {
    "t": "tool",
    "label": "Fake Tweet",
    "sub": "Image tools",
    "url": "/image/fake-tweet-generator/",
    "kw": "fake tweet image build style card export png mockups parody"
  },
  {
    "t": "tool",
    "label": "Fake Instagram Post",
    "sub": "Image tools",
    "url": "/image/fake-instagram-post-generator/",
    "kw": "fake instagram post image instagram ig post maker mockup feed caption likes verified export png parody"
  },
  {
    "t": "tool",
    "label": "Fake Facebook Post",
    "sub": "Image tools",
    "url": "/image/fake-facebook-post-generator/",
    "kw": "fake facebook post image facebook fb post maker mockup status reactions likes comments shares export png parody"
  },
  {
    "t": "tool",
    "label": "Circle Crop",
    "sub": "Image tools",
    "url": "/image/circle-crop/",
    "kw": "circle crop image image rounded square exported transparent png"
  },
  {
    "t": "tool",
    "label": "Add Text",
    "sub": "Image tools",
    "url": "/image/add-text-to-photo/",
    "kw": "add text image captions overlays exported full resolution"
  },
  {
    "t": "tool",
    "label": "Passport Photo",
    "sub": "Image tools",
    "url": "/image/passport-photo-maker/",
    "kw": "passport photo image crop specs india export"
  },
  {
    "t": "tool",
    "label": "Image to ASCII",
    "sub": "Image tools",
    "url": "/image/image-to-ascii/",
    "kw": "image to ascii image turn photo text art copy save"
  },
  {
    "t": "tool",
    "label": "Change DPI",
    "sub": "Image tools",
    "url": "/image/change-dpi/",
    "kw": "change dpi image set image printing without changing pixels"
  },
  {
    "t": "tool",
    "label": "Safe Zones",
    "sub": "Image tools",
    "url": "/image/social-media-safe-zone-checker/",
    "kw": "safe zones image preview tiktok reels shorts over vertical image"
  },
  {
    "t": "tool",
    "label": "Grid Splitter",
    "sub": "Image tools",
    "url": "/image/instagram-grid-splitter/",
    "kw": "grid splitter image slice image seamless wide swipeable carousel panels"
  },
  {
    "t": "tool",
    "label": "Placeholder Image",
    "sub": "Image tools",
    "url": "/image/placeholder-image-generator/",
    "kw": "placeholder image image generate dummy png size custom colors text"
  },
  {
    "t": "tool",
    "label": "App Icon",
    "sub": "Image tools",
    "url": "/image/app-icon-generator/",
    "kw": "app icon image turn image every ios android size zipped"
  },
  {
    "t": "tool",
    "label": "Wallpaper",
    "sub": "Image tools",
    "url": "/image/mobile-wallpaper-generator/",
    "kw": "wallpaper image build phone true device resolution gradient solid text"
  },
  {
    "t": "tool",
    "label": "YT Thumbnail Maker",
    "sub": "Image tools",
    "url": "/image/youtube-thumbnail-maker/",
    "kw": "yt thumbnail maker image design 1280 720 own background headline"
  },
  {
    "t": "tool",
    "label": "Emoji Resizer",
    "sub": "Image tools",
    "url": "/image/emoji-optimizer/",
    "kw": "emoji resizer image crop image 128 discord slack file size shown"
  },
  {
    "t": "tool",
    "label": "Redact",
    "sub": "Image tools",
    "url": "/image/image-redactor/",
    "kw": "redact image blur pixelate black out private parts photo strip"
  },
  {
    "t": "tool",
    "label": "Social Resizer",
    "sub": "Image tools",
    "url": "/image/social-image-resizer/",
    "kw": "social resizer image fit instagram story facebook youtube sizes blurred background"
  },
  {
    "t": "tool",
    "label": "Merge",
    "sub": "PDF tools",
    "url": "/pdf/merge-pdf/",
    "kw": "merge pdf combine join together"
  },
  {
    "t": "tool",
    "label": "Split",
    "sub": "PDF tools",
    "url": "/pdf/split-pdf/",
    "kw": "split pdf separate extract pages divide"
  },
  {
    "t": "tool",
    "label": "Compress",
    "sub": "PDF tools",
    "url": "/pdf/compress-pdf/",
    "kw": "compress pdf reduce size shrink under kb smaller"
  },
  {
    "t": "tool",
    "label": "PDF to Image",
    "sub": "PDF tools",
    "url": "/pdf/pdf-to-image/",
    "kw": "pdf to image pdf pdf to jpg png export pages"
  },
  {
    "t": "tool",
    "label": "Protect",
    "sub": "PDF tools",
    "url": "/pdf/protect-pdf/",
    "kw": "protect pdf password encrypt lock secure"
  },
  {
    "t": "tool",
    "label": "Unlock",
    "sub": "PDF tools",
    "url": "/pdf/unlock-pdf/",
    "kw": "unlock pdf remove password decrypt"
  },
  {
    "t": "tool",
    "label": "Sign",
    "sub": "PDF tools",
    "url": "/pdf/sign-pdf/",
    "kw": "sign pdf signature fill esign form"
  },
  {
    "t": "tool",
    "label": "Rotate",
    "sub": "PDF tools",
    "url": "/pdf/rotate-pdf/",
    "kw": "rotate pdf turn sideways upside down pages right way save"
  },
  {
    "t": "tool",
    "label": "Delete Pages",
    "sub": "PDF tools",
    "url": "/pdf/delete-pages/",
    "kw": "delete pages pdf remove unwanted number keep rest"
  },
  {
    "t": "tool",
    "label": "Extract Pages",
    "sub": "PDF tools",
    "url": "/pdf/extract-pages/",
    "kw": "extract pages pdf pull selected fresh pdf order choose"
  },
  {
    "t": "tool",
    "label": "Organize",
    "sub": "PDF tools",
    "url": "/pdf/organize-pdf/",
    "kw": "organize pdf drag page thumbnails reorder drop pages don need rearrange rotate delete"
  },
  {
    "t": "tool",
    "label": "Page Numbers",
    "sub": "PDF tools",
    "url": "/pdf/add-page-numbers/",
    "kw": "page numbers pdf stamp pick position style start number"
  },
  {
    "t": "tool",
    "label": "Watermark",
    "sub": "PDF tools",
    "url": "/pdf/watermark-pdf/",
    "kw": "watermark pdf stamp text confidential across every page"
  },
  {
    "t": "tool",
    "label": "Crop",
    "sub": "PDF tools",
    "url": "/pdf/crop-pdf/",
    "kw": "crop pdf trim margins off every page live preview"
  },
  {
    "t": "tool",
    "label": "PDF to Text",
    "sub": "PDF tools",
    "url": "/pdf/pdf-to-text/",
    "kw": "pdf to text pdf pull selectable out copy save txt"
  },
  {
    "t": "tool",
    "label": "Page Counter",
    "sub": "PDF tools",
    "url": "/pdf/count-pdf-pages/",
    "kw": "page counter pdf many pdfs total"
  },
  {
    "t": "tool",
    "label": "JSON Formatter",
    "sub": "Developer & network tools",
    "url": "/dev/json-formatter/",
    "kw": "json formatter dev beautify validate prettify pretty"
  },
  {
    "t": "tool",
    "label": "Code Formatter",
    "sub": "Developer & network tools",
    "url": "/dev/code-formatter/",
    "kw": "code formatter dev beautify prettify pretty print"
  },
  {
    "t": "tool",
    "label": "YAML ⇄ JSON",
    "sub": "Developer & network tools",
    "url": "/dev/yaml-json-converter/",
    "kw": "yaml ⇄ json dev yaml json convert"
  },
  {
    "t": "tool",
    "label": "JSON Schema",
    "sub": "Developer & network tools",
    "url": "/dev/json-schema-viewer/",
    "kw": "json schema dev schema explore"
  },
  {
    "t": "tool",
    "label": "Markdown",
    "sub": "Developer & network tools",
    "url": "/dev/markdown-editor/",
    "kw": "markdown dev md preview"
  },
  {
    "t": "tool",
    "label": "Mermaid",
    "sub": "Developer & network tools",
    "url": "/dev/mermaid-editor/",
    "kw": "mermaid dev diagram flowchart"
  },
  {
    "t": "tool",
    "label": "OpenAPI",
    "sub": "Developer & network tools",
    "url": "/dev/openapi-viewer/",
    "kw": "openapi dev swagger api spec"
  },
  {
    "t": "tool",
    "label": "SVG Viewer",
    "sub": "Developer & network tools",
    "url": "/dev/svg-viewer/",
    "kw": "svg viewer dev preview vector"
  },
  {
    "t": "tool",
    "label": "Base64",
    "sub": "Developer & network tools",
    "url": "/dev/base64-encode-decode/",
    "kw": "base64 dev encode decode"
  },
  {
    "t": "tool",
    "label": "URL Encode",
    "sub": "Developer & network tools",
    "url": "/dev/url-encode-decode/",
    "kw": "url encode dev percent encode uri"
  },
  {
    "t": "tool",
    "label": "Case Convert",
    "sub": "Developer & network tools",
    "url": "/dev/case-converter/",
    "kw": "case convert dev uppercase lowercase camel snake kebab title"
  },
  {
    "t": "tool",
    "label": "JWT Decoder",
    "sub": "Developer & network tools",
    "url": "/dev/jwt-decoder/",
    "kw": "jwt decoder dev token decode json web token"
  },
  {
    "t": "tool",
    "label": "Epoch",
    "sub": "Developer & network tools",
    "url": "/dev/epoch-unix-timestamp-converter/",
    "kw": "epoch dev convert timestamps dates back seconds millis"
  },
  {
    "t": "tool",
    "label": "Regex Tester",
    "sub": "Developer & network tools",
    "url": "/dev/regex-tester/",
    "kw": "regex tester dev regular expression match pattern"
  },
  {
    "t": "tool",
    "label": "QR Code",
    "sub": "Developer & network tools",
    "url": "/dev/qr-code-generator/",
    "kw": "qr code dev qr barcode"
  },
  {
    "t": "tool",
    "label": "Token Gen",
    "sub": "Developer & network tools",
    "url": "/dev/token-generator/",
    "kw": "token gen dev random secret api key password"
  },
  {
    "t": "tool",
    "label": "Hash Gen",
    "sub": "Developer & network tools",
    "url": "/dev/hash-generator/",
    "kw": "hash gen dev md5 sha256 sha1 checksum"
  },
  {
    "t": "tool",
    "label": "UUID Gen",
    "sub": "Developer & network tools",
    "url": "/dev/uuid-generator/",
    "kw": "uuid gen dev guid unique id v4"
  },
  {
    "t": "tool",
    "label": "Fake Data",
    "sub": "Developer & network tools",
    "url": "/dev/fake-data-generator/",
    "kw": "fake data dev mock test data json csv sql seed faker"
  },
  {
    "t": "tool",
    "label": "Token Counter",
    "sub": "Developer & network tools",
    "url": "/dev/token-counter/",
    "kw": "token counter dev count tokens gpt claude gemini estimate api cost"
  },
  {
    "t": "tool",
    "label": "Discord Time",
    "sub": "Developer & network tools",
    "url": "/dev/discord-timestamp-generator/",
    "kw": "discord time dev codes every style live previews"
  },
  {
    "t": "tool",
    "label": "Code Image",
    "sub": "Developer & network tools",
    "url": "/dev/code-screenshot/",
    "kw": "code image dev carbon code image highlight share png"
  },
  {
    "t": "tool",
    "label": "CSS Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-generator/",
    "kw": "css generator dev gradient box shadow border radius glassmorphism text shadow"
  },
  {
    "t": "tool",
    "label": "Glassmorphism",
    "sub": "Developer & network tools",
    "url": "/dev/glassmorphism-css-generator/",
    "kw": "glassmorphism dev frosted glass blur tint saturation border live preview"
  },
  {
    "t": "tool",
    "label": "OG Image",
    "sub": "Developer & network tools",
    "url": "/dev/og-image-generator/",
    "kw": "og image dev social card twitter preview 1200 630 og"
  },
  {
    "t": "tool",
    "label": "JSON Graph",
    "sub": "Developer & network tools",
    "url": "/dev/json-visualizer/",
    "kw": "json graph dev graph tree node visualize explore"
  },
  {
    "t": "tool",
    "label": "Subnet",
    "sub": "Developer & network tools",
    "url": "/dev/ip-subnet-calculator/",
    "kw": "subnet dev network broadcast host range mask wildcard cidr"
  },
  {
    "t": "tool",
    "label": "CIDR ↔ Range",
    "sub": "Developer & network tools",
    "url": "/dev/cidr-to-ip-range/",
    "kw": "cidr ↔ range dev block first last count ranges back"
  },
  {
    "t": "tool",
    "label": "IP to Binary",
    "sub": "Developer & network tools",
    "url": "/dev/ip-to-binary/",
    "kw": "ip to binary dev ipv4 integer hex back again"
  },
  {
    "t": "tool",
    "label": "IPv4 → IPv6",
    "sub": "Developer & network tools",
    "url": "/dev/ipv4-to-ipv6/",
    "kw": "ipv4 → ipv6 dev mapped compatible 6to4 forms address"
  },
  {
    "t": "tool",
    "label": "IPv6 → IPv4",
    "sub": "Developer & network tools",
    "url": "/dev/ipv6-to-ipv4/",
    "kw": "ipv6 → ipv4 dev extract embedded mapped 6to4 address"
  },
  {
    "t": "tool",
    "label": "IPv6 Compress",
    "sub": "Developer & network tools",
    "url": "/dev/ipv6-compress/",
    "kw": "ipv6 compress dev shorten long address canonical form"
  },
  {
    "t": "tool",
    "label": "IPv6 Expand",
    "sub": "Developer & network tools",
    "url": "/dev/ipv6-expand/",
    "kw": "ipv6 expand dev shortened address eight full groups"
  },
  {
    "t": "tool",
    "label": "IPv6 CIDR → Range",
    "sub": "Developer & network tools",
    "url": "/dev/ipv6-cidr-to-range/",
    "kw": "ipv6 cidr → range dev prefix first last address total count"
  },
  {
    "t": "tool",
    "label": "IPv6 Range → CIDR",
    "sub": "Developer & network tools",
    "url": "/dev/ipv6-range-to-cidr/",
    "kw": "ipv6 range → cidr dev summarize start end prefixes"
  },
  {
    "t": "tool",
    "label": "ULA Generator",
    "sub": "Developer & network tools",
    "url": "/dev/local-ipv6-generator/",
    "kw": "ula generator dev random fd00 prefix private networks rfc 4193"
  },
  {
    "t": "tool",
    "label": "MAC Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/mac-address-lookup/",
    "kw": "mac lookup dev find manufacturer behind fully offline"
  },
  {
    "t": "tool",
    "label": "MAC Generator",
    "sub": "Developer & network tools",
    "url": "/dev/mac-address-generator/",
    "kw": "mac generator dev generate random valid addresses bulk format"
  },
  {
    "t": "tool",
    "label": "RAID",
    "sub": "Developer & network tools",
    "url": "/dev/raid-calculator/",
    "kw": "raid dev usable capacity fault tolerance level"
  },
  {
    "t": "tool",
    "label": "Punycode",
    "sub": "Developer & network tools",
    "url": "/dev/punycode-converter/",
    "kw": "punycode dev convert idn domains back"
  },
  {
    "t": "tool",
    "label": "htpasswd",
    "sub": "Developer & network tools",
    "url": "/dev/htpasswd-generator/",
    "kw": "htpasswd dev bcrypt sha lines basic auth made locally"
  },
  {
    "t": "tool",
    "label": "SPF Generator",
    "sub": "Developer & network tools",
    "url": "/dev/spf-record-generator/",
    "kw": "spf generator dev build valid txt right mechanisms"
  },
  {
    "t": "tool",
    "label": "DMARC Generator",
    "sub": "Developer & network tools",
    "url": "/dev/dmarc-record-generator/",
    "kw": "dmarc generator dev build txt policy reporting"
  },
  {
    "t": "tool",
    "label": "DKIM Generator",
    "sub": "Developer & network tools",
    "url": "/dev/dkim-record-generator/",
    "kw": "dkim generator dev generate key pair dns txt locally"
  },
  {
    "t": "tool",
    "label": "BIMI Generator",
    "sub": "Developer & network tools",
    "url": "/dev/bimi-record-generator/",
    "kw": "bimi generator dev build default txt brand logo"
  },
  {
    "t": "tool",
    "label": "robots.txt",
    "sub": "Developer & network tools",
    "url": "/dev/robots-txt-generator/",
    "kw": "robots.txt dev build valid allow disallow sitemap"
  },
  {
    "t": "tool",
    "label": "htaccess Redirect",
    "sub": "Developer & network tools",
    "url": "/dev/htaccess-redirect-generator/",
    "kw": "htaccess redirect dev 301 302 www https rules"
  },
  {
    "t": "tool",
    "label": "DNS Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/dns-lookup/",
    "kw": "dns lookup dev live aaaa txt cname soa caa records"
  },
  {
    "t": "tool",
    "label": "MX Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/mx-lookup/",
    "kw": "mx lookup dev mail server records priority ttl"
  },
  {
    "t": "tool",
    "label": "NS Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/ns-lookup/",
    "kw": "ns lookup dev authoritative name servers records domain"
  },
  {
    "t": "tool",
    "label": "CNAME Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/cname-lookup/",
    "kw": "cname lookup dev host aliases chain follows"
  },
  {
    "t": "tool",
    "label": "TXT Lookup",
    "sub": "Developer & network tools",
    "url": "/dev/txt-lookup/",
    "kw": "txt lookup dev records domain spf verification included"
  },
  {
    "t": "tool",
    "label": "SPF Checker",
    "sub": "Developer & network tools",
    "url": "/dev/spf-checker/",
    "kw": "spf checker dev look validate domain record lookup count"
  },
  {
    "t": "tool",
    "label": "DMARC Checker",
    "sub": "Developer & network tools",
    "url": "/dev/dmarc-checker/",
    "kw": "dmarc checker dev fetch explain domain policy tags"
  },
  {
    "t": "tool",
    "label": "DKIM Checker",
    "sub": "Developer & network tools",
    "url": "/dev/dkim-checker/",
    "kw": "dkim checker dev fetch validate selector public key record"
  },
  {
    "t": "tool",
    "label": "Reverse DNS",
    "sub": "Developer & network tools",
    "url": "/dev/reverse-dns-lookup/",
    "kw": "reverse dns dev ptr hostname ipv4 ipv6 address resolves back"
  },
  {
    "t": "tool",
    "label": "Blacklist",
    "sub": "Developer & network tools",
    "url": "/dev/ip-blacklist-check/",
    "kw": "blacklist dev against major dnsbl spam blocklists once"
  },
  {
    "t": "tool",
    "label": "My IP",
    "sub": "Developer & network tools",
    "url": "/dev/what-is-my-ip/",
    "kw": "my ip dev current public address internet sees"
  },
  {
    "t": "tool",
    "label": "WebSocket",
    "sub": "Developer & network tools",
    "url": "/dev/websocket-tester/",
    "kw": "websocket dev connect wss endpoint send receive frames inspect close"
  },
  {
    "t": "tool",
    "label": "API Format",
    "sub": "Developer & network tools",
    "url": "/dev/api-response-formatter/",
    "kw": "api format dev detect beautify minify raw json xml"
  },
  {
    "t": "tool",
    "label": "cURL to Code",
    "sub": "Developer & network tools",
    "url": "/dev/curl-to-code/",
    "kw": "curl to code dev convert command fetch axios python requests php"
  },
  {
    "t": "tool",
    "label": "REST Tester",
    "sub": "Developer & network tools",
    "url": "/dev/rest-api-tester/",
    "kw": "rest tester dev send requests custom headers body read status timing"
  },
  {
    "t": "tool",
    "label": "GraphQL",
    "sub": "Developer & network tools",
    "url": "/dev/graphql-playground/",
    "kw": "graphql dev run queries against endpoint variables editor header support"
  },
  {
    "t": "tool",
    "label": "SQL Format",
    "sub": "Developer & network tools",
    "url": "/dev/sql-formatter-advanced/",
    "kw": "sql format dev beautify dialect keyword case indent line minify controls"
  },
  {
    "t": "tool",
    "label": "SQL to ORM",
    "sub": "Developer & network tools",
    "url": "/dev/sql-to-orm/",
    "kw": "sql to orm dev turn create table ddl prisma typeorm sequelize drizzle"
  },
  {
    "t": "tool",
    "label": "ERD",
    "sub": "Developer & network tools",
    "url": "/dev/erd-generator/",
    "kw": "erd dev turn sql create table ddl diagram relationships"
  },
  {
    "t": "tool",
    "label": "Query Plan",
    "sub": "Developer & network tools",
    "url": "/dev/query-plan-analyzer/",
    "kw": "query plan dev turn explain analyze output readable tree costly nodes"
  },
  {
    "t": "tool",
    "label": "DB Migrate",
    "sub": "Developer & network tools",
    "url": "/dev/database-migration-generator/",
    "kw": "db migrate dev diff sql schemas generate alter table"
  },
  {
    "t": "tool",
    "label": "CSV to SQL",
    "sub": "Developer & network tools",
    "url": "/dev/csv-to-sql-advanced/",
    "kw": "csv to sql dev convert typed create table insert statements column type"
  },
  {
    "t": "tool",
    "label": "Docker",
    "sub": "Developer & network tools",
    "url": "/dev/docker-compose-builder/",
    "kw": "docker dev visually build multi service yml copy download"
  },
  {
    "t": "tool",
    "label": "K8s YAML",
    "sub": "Developer & network tools",
    "url": "/dev/k8s-yaml-generator/",
    "kw": "k8s yaml dev fill form ready apply deployment service ingress manifests"
  },
  {
    "t": "tool",
    "label": "GH Actions",
    "sub": "Developer & network tools",
    "url": "/dev/github-actions-generator/",
    "kw": "gh actions dev generate workflows yml triggers runner language preset"
  },
  {
    "t": "tool",
    "label": "Terraform",
    "sub": "Developer & network tools",
    "url": "/dev/terraform-snippet-generator/",
    "kw": "terraform dev generate ready use snippets common aws gcp azure"
  },
  {
    "t": "tool",
    "label": "Nginx",
    "sub": "Developer & network tools",
    "url": "/dev/nginx-config-generator/",
    "kw": "nginx dev generate server block reverse proxy static php ssl"
  },
  {
    "t": "tool",
    "label": "Cron",
    "sub": "Developer & network tools",
    "url": "/dev/cron-expression-builder/",
    "kw": "cron dev build decode plain english read next run times"
  },
  {
    "t": "tool",
    "label": "CSS Grid Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-grid-generator/",
    "kw": "css grid generator dev build layouts visually columns rows auto tracks gaps"
  },
  {
    "t": "tool",
    "label": "CSS Flexbox Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-flexbox-generator/",
    "kw": "css flexbox generator dev set flex direction justify align wrap gap live"
  },
  {
    "t": "tool",
    "label": "CSS Transform Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-transform-generator/",
    "kw": "css transform generator dev compose translate scale rotate skew perspective sliders copy"
  },
  {
    "t": "tool",
    "label": "Cubic Bezier Generator",
    "sub": "Developer & network tools",
    "url": "/dev/cubic-bezier-generator/",
    "kw": "cubic bezier generator dev drag curve build custom easing copy timing function"
  },
  {
    "t": "tool",
    "label": "CSS Animation Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-keyframes-generator/",
    "kw": "css animation generator dev pick preset tune timing copy full"
  },
  {
    "t": "tool",
    "label": "CSS Clip-Path Generator",
    "sub": "Developer & network tools",
    "url": "/dev/css-clip-path-generator/",
    "kw": "css clip-path generator dev drag polygon vertices pick shape preset copy"
  },
  {
    "t": "tool",
    "label": "Base32 / Base58",
    "sub": "Developer & network tools",
    "url": "/dev/base32-base58-encoder/",
    "kw": "base32 / base58 dev encode decode text"
  },
  {
    "t": "tool",
    "label": "Hex ↔ Text",
    "sub": "Developer & network tools",
    "url": "/dev/hex-to-text/",
    "kw": "hex ↔ text dev convert optional spaces colons prefixes"
  },
  {
    "t": "tool",
    "label": "Octal",
    "sub": "Developer & network tools",
    "url": "/dev/octal-converter/",
    "kw": "octal dev convert text codes back byte"
  },
  {
    "t": "tool",
    "label": "ASCII Codes",
    "sub": "Developer & network tools",
    "url": "/dev/ascii-converter/",
    "kw": "ascii codes dev convert text decimal back live character lookup"
  },
  {
    "t": "tool",
    "label": "HTML Entities",
    "sub": "Developer & network tools",
    "url": "/dev/html-entity-encoder/",
    "kw": "html entities dev encode named numeric decode back text"
  },
  {
    "t": "tool",
    "label": "Scrollbar CSS",
    "sub": "Developer & network tools",
    "url": "/dev/css-scrollbar-generator/",
    "kw": "scrollbar css dev style width colours radius copy webkit firefox"
  },
  {
    "t": "tool",
    "label": "Button CSS",
    "sub": "Developer & network tools",
    "url": "/dev/css-button-generator/",
    "kw": "button css dev build solid gradient hover copy full"
  },
  {
    "t": "tool",
    "label": "Toggle Switch",
    "sub": "Developer & network tools",
    "url": "/dev/css-toggle-switch-generator/",
    "kw": "toggle switch dev make pure off copy html"
  },
  {
    "t": "tool",
    "label": "Loader CSS",
    "sub": "Developer & network tools",
    "url": "/dev/css-loader-generator/",
    "kw": "loader css dev generate spinner dots bars pulse ring keyframes"
  },
  {
    "t": "tool",
    "label": "Neumorphism",
    "sub": "Developer & network tools",
    "url": "/dev/neumorphism-generator/",
    "kw": "neumorphism dev generate neumorphic soft dual box shadow css live"
  },
  {
    "t": "tool",
    "label": "HMAC Generator",
    "sub": "Developer & network tools",
    "url": "/dev/hmac-generator/",
    "kw": "hmac generator dev message secret key hex base64"
  },
  {
    "t": "tool",
    "label": "TOTP Generator",
    "sub": "Developer & network tools",
    "url": "/dev/totp-generator/",
    "kw": "totp generator dev turn base32 2fa secret live ticking authenticator code"
  },
  {
    "t": "tool",
    "label": "RSA Key Generator",
    "sub": "Developer & network tools",
    "url": "/dev/rsa-key-generator/",
    "kw": "rsa key generator dev generate public private pair pem right"
  },
  {
    "t": "tool",
    "label": "Caesar Cipher",
    "sub": "Developer & network tools",
    "url": "/dev/caesar-cipher/",
    "kw": "caesar cipher dev shift letters amount live encode decode rot13 preset"
  },
  {
    "t": "tool",
    "label": "String Obfuscator",
    "sub": "Developer & network tools",
    "url": "/dev/string-obfuscator/",
    "kw": "string obfuscator dev reversibly obfuscate text unicode char codes keyed xor"
  },
  {
    "t": "tool",
    "label": "Border Radius",
    "sub": "Developer & network tools",
    "url": "/dev/css-border-radius-generator/",
    "kw": "border radius dev round each corner independently copy"
  },
  {
    "t": "tool",
    "label": "Box Shadow",
    "sub": "Developer & network tools",
    "url": "/dev/css-box-shadow-generator/",
    "kw": "box shadow dev stack multiple shadows copy generated"
  },
  {
    "t": "tool",
    "label": "Text Shadow",
    "sub": "Developer & network tools",
    "url": "/dev/css-text-shadow-generator/",
    "kw": "text shadow dev build single layered shadows live sample"
  },
  {
    "t": "tool",
    "label": "Gradient",
    "sub": "Developer & network tools",
    "url": "/dev/css-gradient-generator/",
    "kw": "gradient dev make linear radial conic gradients draggable stops"
  },
  {
    "t": "tool",
    "label": "Filter",
    "sub": "Developer & network tools",
    "url": "/dev/css-filter-generator/",
    "kw": "filter dev combine blur brightness colour filters value"
  },
  {
    "t": "tool",
    "label": "Triangle",
    "sub": "Developer & network tools",
    "url": "/dev/css-triangle-generator/",
    "kw": "triangle dev make pure triangles arrows direction"
  },
  {
    "t": "tool",
    "label": "BIP39 Mnemonic",
    "sub": "Developer & network tools",
    "url": "/dev/bip39-generator/",
    "kw": "bip39 mnemonic dev generate word seed phrase real checksum fully"
  },
  {
    "t": "tool",
    "label": "Bcrypt Generator",
    "sub": "Developer & network tools",
    "url": "/dev/bcrypt-generator/",
    "kw": "bcrypt generator dev generate verify real password hashes adjustable cost"
  },
  {
    "t": "tool",
    "label": "PGP Tool",
    "sub": "Developer & network tools",
    "url": "/dev/pgp-tool/",
    "kw": "pgp tool dev encrypt public key decrypt private"
  },
  {
    "t": "tool",
    "label": "CSP Generator",
    "sub": "Developer & network tools",
    "url": "/dev/csp-generator/",
    "kw": "csp generator dev toggle directives sources build header meta tag live"
  },
  {
    "t": "tool",
    "label": "security.txt Generator",
    "sub": "Developer & network tools",
    "url": "/dev/security-txt-generator/",
    "kw": "security.txt generator dev generate valid rfc 9116 simple fields"
  },
  {
    "t": "tool",
    "label": "SRI Hash Generator",
    "sub": "Developer & network tools",
    "url": "/dev/sri-hash-generator/",
    "kw": "sri hash generator dev generate sha 256 384 512 integrity hashes ready"
  },
  {
    "t": "tool",
    "label": "CSRF Token Generator",
    "sub": "Developer & network tools",
    "url": "/dev/csrf-token-generator/",
    "kw": "csrf token generator dev cryptographically random anti tokens hex base64url"
  },
  {
    "t": "tool",
    "label": "YAML Validator",
    "sub": "Developer & network tools",
    "url": "/dev/yaml-validator/",
    "kw": "yaml validator dev validate online live syntax check precise error line"
  },
  {
    "t": "tool",
    "label": "XML Validator",
    "sub": "Developer & network tools",
    "url": "/dev/xml-validator/",
    "kw": "xml validator dev validate online live well formedness check error line"
  },
  {
    "t": "tool",
    "label": "Run to Compose",
    "sub": "Developer & network tools",
    "url": "/dev/docker-run-to-compose/",
    "kw": "run to compose dev convert command yml service mapping ports volumes env"
  },
  {
    "t": "tool",
    "label": "JSON → TypeScript",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-typescript/",
    "kw": "json → typescript dev turn sample interfaces nested optional types"
  },
  {
    "t": "tool",
    "label": "JSON → Go",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-go/",
    "kw": "json → go dev generate structs tags sample"
  },
  {
    "t": "tool",
    "label": "JSON → Zod",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-zod/",
    "kw": "json → zod dev generate schema sample ready runtime validation"
  },
  {
    "t": "tool",
    "label": "JSON → JSON Schema",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-json-schema/",
    "kw": "json → json schema dev infer draft 2020 sample"
  },
  {
    "t": "tool",
    "label": "JSON → XML",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-xml/",
    "kw": "json → xml dev convert indented escaping custom root element"
  },
  {
    "t": "tool",
    "label": "JSON → TOML",
    "sub": "Developer & network tools",
    "url": "/dev/json-to-toml/",
    "kw": "json → toml dev convert object tables arrays"
  },
  {
    "t": "tool",
    "label": "Cookie Consent",
    "sub": "Developer & network tools",
    "url": "/dev/cookie-consent-generator/",
    "kw": "cookie consent dev design banner copy html css"
  },
  {
    "t": "tool",
    "label": "Privacy Policy",
    "sub": "Developer & network tools",
    "url": "/dev/privacy-policy-generator/",
    "kw": "privacy policy dev fill short form generate html text"
  },
  {
    "t": "tool",
    "label": "Terms of Service",
    "sub": "Developer & network tools",
    "url": "/dev/terms-of-service-generator/",
    "kw": "terms of service dev pick clauses need generate tos document"
  },
  {
    "t": "tool",
    "label": "HTML to Markdown",
    "sub": "Developer & network tools",
    "url": "/dev/html-to-markdown/",
    "kw": "html to markdown dev convert clean headings links lists code tables"
  },
  {
    "t": "tool",
    "label": "Markdown to HTML",
    "sub": "Developer & network tools",
    "url": "/dev/markdown-to-html/",
    "kw": "markdown to html dev convert code live rendered preview"
  },
  {
    "t": "tool",
    "label": "HTML Table",
    "sub": "Developer & network tools",
    "url": "/dev/html-table-generator/",
    "kw": "html table dev build editable grid copy code"
  },
  {
    "t": "tool",
    "label": "Markdown Table",
    "sub": "Developer & network tools",
    "url": "/dev/markdown-table-generator/",
    "kw": "markdown table dev build column alignment editable grid"
  },
  {
    "t": "tool",
    "label": "User Agent Parser",
    "sub": "Developer & network tools",
    "url": "/dev/user-agent-parser/",
    "kw": "user agent parser dev break string engine device"
  },
  {
    "t": "tool",
    "label": "URL Parser",
    "sub": "Developer & network tools",
    "url": "/dev/url-parser/",
    "kw": "url parser dev split protocol host path query params hash"
  },
  {
    "t": "tool",
    "label": "Phone Number Parser",
    "sub": "Developer & network tools",
    "url": "/dev/phone-number-parser/",
    "kw": "phone number parser dev parse 164 national format validity"
  },
  {
    "t": "tool",
    "label": "Regex Explainer",
    "sub": "Developer & network tools",
    "url": "/dev/regex-explainer/",
    "kw": "regex explainer dev explain token plain english"
  },
  {
    "t": "tool",
    "label": "ULID Generator",
    "sub": "Developer & network tools",
    "url": "/dev/ulid-generator/",
    "kw": "ulid generator dev generate timestamp sortable ulids bulk right"
  },
  {
    "t": "tool",
    "label": "Nano ID Generator",
    "sub": "Developer & network tools",
    "url": "/dev/nanoid-generator/",
    "kw": "nano id generator dev generate url safe ids custom alphabet length"
  },
  {
    "t": "tool",
    "label": "Meta Tag Generator",
    "sub": "Developer & network tools",
    "url": "/dev/meta-tag-generator/",
    "kw": "meta tag generator dev build html tags live google search snippet preview"
  },
  {
    "t": "tool",
    "label": "Open Graph Generator",
    "sub": "Developer & network tools",
    "url": "/dev/open-graph-generator/",
    "kw": "open graph generator dev generate twitter card tags live social preview"
  },
  {
    "t": "tool",
    "label": "SEO Tags Generator",
    "sub": "Developer & network tools",
    "url": "/dev/seo-tags-generator/",
    "kw": "seo tags generator dev generate full head meta canonical open graph twitter"
  },
  {
    "t": "tool",
    "label": "Schema Markup Generator",
    "sub": "Developer & network tools",
    "url": "/dev/schema-markup-generator/",
    "kw": "schema markup generator dev create org json article product faq local business"
  },
  {
    "t": "tool",
    "label": "UTM Builder",
    "sub": "Developer & network tools",
    "url": "/dev/utm-builder/",
    "kw": "utm builder dev add campaign tags url keep list links build"
  },
  {
    "t": "tool",
    "label": "XML Sitemap Generator",
    "sub": "Developer & network tools",
    "url": "/dev/xml-sitemap-generator/",
    "kw": "xml sitemap generator dev paste urls generate valid changefreq priority lastmod"
  },
  {
    "t": "tool",
    "label": "Palette",
    "sub": "Color tools",
    "url": "/color/palette-generator/",
    "kw": "palette color scheme colors swatches"
  },
  {
    "t": "tool",
    "label": "Contrast",
    "sub": "Color tools",
    "url": "/color/contrast-checker/",
    "kw": "contrast color wcag accessibility ratio aa contrast"
  },
  {
    "t": "tool",
    "label": "Gradient",
    "sub": "Color tools",
    "url": "/color/gradient-generator/",
    "kw": "gradient color css linear radial"
  },
  {
    "t": "tool",
    "label": "Blender",
    "sub": "Color tools",
    "url": "/color/color-blender/",
    "kw": "blender color mix blend interpolate steps"
  },
  {
    "t": "tool",
    "label": "Picker",
    "sub": "Color tools",
    "url": "/color/color-picker/",
    "kw": "picker color pick read hex rgb hsl hsv cmyk sample"
  },
  {
    "t": "tool",
    "label": "HEX → RGB",
    "sub": "Color tools",
    "url": "/color/hex-to-rgb/",
    "kw": "hex → rgb color convert color codes hsl hsv cmyk"
  },
  {
    "t": "tool",
    "label": "RGB → HEX",
    "sub": "Color tools",
    "url": "/color/rgb-to-hex/",
    "kw": "rgb → hex color convert values code sliders live preview"
  },
  {
    "t": "tool",
    "label": "From Image",
    "sub": "Color tools",
    "url": "/color/image-color-extractor/",
    "kw": "from image color pull dominant colors sample pixel locally"
  },
  {
    "t": "tool",
    "label": "Color Blind",
    "sub": "Color tools",
    "url": "/color/color-blindness-simulator/",
    "kw": "color blind color preview colors through protanopia deuteranopia tritanopia"
  },
  {
    "t": "tool",
    "label": "Harmony",
    "sub": "Color tools",
    "url": "/color/color-harmony/",
    "kw": "harmony color complementary analogous triadic tetradic sets base"
  },
  {
    "t": "tool",
    "label": "Shades",
    "sub": "Color tools",
    "url": "/color/shades-and-tints/",
    "kw": "shades color build even shade tint tone ramps base color"
  },
  {
    "t": "tool",
    "label": "Mixer",
    "sub": "Color tools",
    "url": "/color/color-mixer/",
    "kw": "mixer color mix colors ratio slider copy blended hex"
  },
  {
    "t": "tool",
    "label": "Names",
    "sub": "Color tools",
    "url": "/color/color-names/",
    "kw": "names color find nearest human name hex enter"
  },
  {
    "t": "tool",
    "label": "CMYK",
    "sub": "Color tools",
    "url": "/color/cmyk-converter/",
    "kw": "cmyk color convert rgb hex live sliders"
  },
  {
    "t": "tool",
    "label": "Random",
    "sub": "Color tools",
    "url": "/color/random-color-generator/",
    "kw": "random color generate colors hex rgb nearest name"
  },
  {
    "t": "tool",
    "label": "QR Generator",
    "sub": "QR code tools",
    "url": "/qr/qr-code-generator/",
    "kw": "qr generator qr make create url link text logo styled"
  },
  {
    "t": "tool",
    "label": "WiFi QR",
    "sub": "QR code tools",
    "url": "/qr/wifi-qr-code/",
    "kw": "wifi qr qr wifi network password join guest"
  },
  {
    "t": "tool",
    "label": "vCard QR",
    "sub": "QR code tools",
    "url": "/qr/vcard-qr-code/",
    "kw": "vcard qr qr contact business card save details"
  },
  {
    "t": "tool",
    "label": "Bulk QR",
    "sub": "QR code tools",
    "url": "/qr/bulk-qr-code-generator/",
    "kw": "bulk qr qr csv batch many zip tickets labels"
  },
  {
    "t": "tool",
    "label": "Custom QR",
    "sub": "QR code tools",
    "url": "/qr/custom-qr/",
    "kw": "custom qr qr pick colors rounded modules download png svg circle code generator circular frame dots"
  },
  {
    "t": "tool",
    "label": "QR + Logo",
    "sub": "QR code tools",
    "url": "/qr/qr-with-logo/",
    "kw": "qr + logo qr drop center styled code custom with colored colorful custom shaped circle generator in middle"
  },
  {
    "t": "tool",
    "label": "Email QR",
    "sub": "QR code tools",
    "url": "/qr/email-qr/",
    "kw": "email qr qr scan open pre filled subject message"
  },
  {
    "t": "tool",
    "label": "SMS QR",
    "sub": "QR code tools",
    "url": "/qr/sms-qr/",
    "kw": "sms qr qr scan start text number pre filled message"
  },
  {
    "t": "tool",
    "label": "Phone QR",
    "sub": "QR code tools",
    "url": "/qr/phone-qr/",
    "kw": "phone qr qr scan call number tap typing"
  },
  {
    "t": "tool",
    "label": "Location QR",
    "sub": "QR code tools",
    "url": "/qr/location-qr/",
    "kw": "location qr qr scan open map pin latitude longitude"
  },
  {
    "t": "tool",
    "label": "Event QR",
    "sub": "QR code tools",
    "url": "/qr/event-qr/",
    "kw": "event qr qr scan add calendar tap"
  },
  {
    "t": "tool",
    "label": "Barcode",
    "sub": "QR code tools",
    "url": "/qr/barcode-generator/",
    "kw": "barcode qr make code 128 ean upc barcodes export png"
  },
  {
    "t": "tool",
    "label": "QR Scanner",
    "sub": "QR code tools",
    "url": "/qr/qr-code-scanner/",
    "kw": "qr scanner qr read decode camera image upload scan"
  },
  {
    "t": "tool",
    "label": "Batch Reader",
    "sub": "QR code tools",
    "url": "/qr/batch-qr-scanner/",
    "kw": "batch reader qr decode many images csv export bulk read"
  },
  {
    "t": "tool",
    "label": "WhatsApp Link",
    "sub": "QR code tools",
    "url": "/qr/whatsapp-link-generator/",
    "kw": "whatsapp link qr turn number click chat pre filled message"
  },
  {
    "t": "tool",
    "label": "PayPal Link",
    "sub": "QR code tools",
    "url": "/qr/paypal-link-generator/",
    "kw": "paypal link qr build optional amount currency paid"
  },
  {
    "t": "tool",
    "label": "Mailto Link",
    "sub": "QR code tools",
    "url": "/qr/mailto-link-generator/",
    "kw": "mailto link qr build url subject bcc body html snippet"
  },
  {
    "t": "tool",
    "label": "YouTube Timestamp",
    "sub": "QR code tools",
    "url": "/qr/youtube-timestamp-link/",
    "kw": "youtube timestamp qr make starts playing exact minute second"
  },
  {
    "t": "tool",
    "label": "Hashtag Generator",
    "sub": "QR code tools",
    "url": "/qr/hashtag-generator/",
    "kw": "hashtag generator qr turn keywords set related hashtags can copy once"
  },
  {
    "t": "tool",
    "label": "Validate IBAN",
    "sub": "Finance calculators",
    "url": "/finance/validate-iban/",
    "kw": "validate iban finance check see bank code account number bic"
  },
  {
    "t": "tool",
    "label": "Calculate IBAN",
    "sub": "Finance calculators",
    "url": "/finance/calculate-iban/",
    "kw": "calculate iban finance build valid country bank code account number calculator create"
  },
  {
    "t": "tool",
    "label": "IBAN Generator",
    "sub": "Finance calculators",
    "url": "/finance/iban-generator/",
    "kw": "iban generator finance generate random valid example ibans testing demos"
  },
  {
    "t": "tool",
    "label": "Account Check",
    "sub": "Finance calculators",
    "url": "/finance/check-account-number/",
    "kw": "account check finance validate german digit"
  },
  {
    "t": "tool",
    "label": "Find BIC",
    "sub": "Finance calculators",
    "url": "/finance/find-bic/",
    "kw": "find bic finance look german bank code name"
  },
  {
    "t": "tool",
    "label": "Mortgage",
    "sub": "Finance calculators",
    "url": "/finance/mortgage-calculator/",
    "kw": "mortgage finance home loan payment"
  },
  {
    "t": "tool",
    "label": "Loan",
    "sub": "Finance calculators",
    "url": "/finance/loan-calculator/",
    "kw": "loan finance monthly payment amortization"
  },
  {
    "t": "tool",
    "label": "Auto Loan",
    "sub": "Finance calculators",
    "url": "/finance/auto-loan-calculator/",
    "kw": "auto loan finance car loan payment"
  },
  {
    "t": "tool",
    "label": "Refinance",
    "sub": "Finance calculators",
    "url": "/finance/refinance-calculator/",
    "kw": "refinance finance refi savings"
  },
  {
    "t": "tool",
    "label": "Down Payment",
    "sub": "Finance calculators",
    "url": "/finance/down-payment-calculator/",
    "kw": "down payment finance house deposit"
  },
  {
    "t": "tool",
    "label": "Compound Interest",
    "sub": "Finance calculators",
    "url": "/finance/compound-interest-calculator/",
    "kw": "compound interest finance growth investment"
  },
  {
    "t": "tool",
    "label": "Retirement",
    "sub": "Finance calculators",
    "url": "/finance/retirement-calculator/",
    "kw": "retirement finance 401k savings nest egg"
  },
  {
    "t": "tool",
    "label": "Savings Goal",
    "sub": "Finance calculators",
    "url": "/finance/savings-goal-calculator/",
    "kw": "savings goal finance target save monthly"
  },
  {
    "t": "tool",
    "label": "Fundraising Thermometer",
    "sub": "Finance calculators",
    "url": "/finance/fundraising-thermometer/",
    "kw": "fundraising thermometer finance show goal how much raised embed anywhere"
  },
  {
    "t": "tool",
    "label": "Investment Return",
    "sub": "Finance calculators",
    "url": "/finance/investment-return-calculator/",
    "kw": "investment return finance roi gains on calculator calculate rate of percentage"
  },
  {
    "t": "tool",
    "label": "CD",
    "sub": "Finance calculators",
    "url": "/finance/cd-calculator/",
    "kw": "cd finance certificate of deposit yield"
  },
  {
    "t": "tool",
    "label": "Debt Payoff",
    "sub": "Finance calculators",
    "url": "/finance/debt-payoff-calculator/",
    "kw": "debt payoff finance snowball avalanche"
  },
  {
    "t": "tool",
    "label": "Credit Card Payoff",
    "sub": "Finance calculators",
    "url": "/finance/credit-card-payoff-calculator/",
    "kw": "credit card payoff finance debt payments interest"
  },
  {
    "t": "tool",
    "label": "APR",
    "sub": "Finance calculators",
    "url": "/finance/apr-calculator/",
    "kw": "apr finance annual percentage rate interest calculator how to calculate on loan monthly payment"
  },
  {
    "t": "tool",
    "label": "Snowball vs Avalanche",
    "sub": "Finance calculators",
    "url": "/finance/debt-snowball-avalanche-calculator/",
    "kw": "snowball vs avalanche finance compare payoff plans side"
  },
  {
    "t": "tool",
    "label": "Salary",
    "sub": "Finance calculators",
    "url": "/finance/salary-calculator/",
    "kw": "salary finance hourly annual pay"
  },
  {
    "t": "tool",
    "label": "Income Tax",
    "sub": "Finance calculators",
    "url": "/finance/income-tax-calculator/",
    "kw": "income tax finance tax take home"
  },
  {
    "t": "tool",
    "label": "Sales Tax",
    "sub": "Finance calculators",
    "url": "/finance/sales-tax-calculator/",
    "kw": "sales tax finance vat tax"
  },
  {
    "t": "tool",
    "label": "Tip",
    "sub": "Finance calculators",
    "url": "/finance/tip-calculator/",
    "kw": "tip finance gratuity split bill"
  },
  {
    "t": "tool",
    "label": "Percentage",
    "sub": "Finance calculators",
    "url": "/finance/percentage-calculator/",
    "kw": "percentage finance percent of change"
  },
  {
    "t": "tool",
    "label": "Inflation",
    "sub": "Finance calculators",
    "url": "/finance/inflation-calculator/",
    "kw": "inflation finance purchasing power cpi"
  },
  {
    "t": "tool",
    "label": "CPI Inflation",
    "sub": "Finance calculators",
    "url": "/finance/cpi-inflation-calculator/",
    "kw": "cpi inflation finance money year worth another data"
  },
  {
    "t": "tool",
    "label": "Subscription Cost",
    "sub": "Finance calculators",
    "url": "/finance/subscription-cost-calculator/",
    "kw": "subscription cost finance add subscriptions real monthly yearly total"
  },
  {
    "t": "tool",
    "label": "Discount",
    "sub": "Finance calculators",
    "url": "/finance/discount-calculator/",
    "kw": "discount finance sale percent off"
  },
  {
    "t": "tool",
    "label": "Unit Price",
    "sub": "Finance calculators",
    "url": "/finance/unit-price-calculator/",
    "kw": "unit price finance compare cost find better value pack"
  },
  {
    "t": "tool",
    "label": "EV Charging Cost",
    "sub": "Finance calculators",
    "url": "/finance/ev-charging-cost-calculator/",
    "kw": "ev charging cost finance costs charge home how public rates compare"
  },
  {
    "t": "tool",
    "label": "VAT",
    "sub": "Finance calculators",
    "url": "/finance/vat-calculator/",
    "kw": "vat finance add remove reverse rates"
  },
  {
    "t": "tool",
    "label": "GST",
    "sub": "Finance calculators",
    "url": "/finance/gst-calculator/",
    "kw": "gst finance add remove reverse across five countries"
  },
  {
    "t": "tool",
    "label": "Margin",
    "sub": "Finance calculators",
    "url": "/finance/margin-calculator/",
    "kw": "margin finance gross profit cost selling price"
  },
  {
    "t": "tool",
    "label": "Markup",
    "sub": "Finance calculators",
    "url": "/finance/markup-calculator/",
    "kw": "markup finance cost price margin help"
  },
  {
    "t": "tool",
    "label": "Break-even",
    "sub": "Finance calculators",
    "url": "/finance/break-even-calculator/",
    "kw": "break-even finance units revenue contribution margin"
  },
  {
    "t": "tool",
    "label": "ROI",
    "sub": "Finance calculators",
    "url": "/finance/roi-calculator/",
    "kw": "roi finance business net gain cost return"
  },
  {
    "t": "tool",
    "label": "Commission",
    "sub": "Finance calculators",
    "url": "/finance/commission-calculator/",
    "kw": "commission finance flat tiered base reverse sales"
  },
  {
    "t": "tool",
    "label": "Selling Price",
    "sub": "Finance calculators",
    "url": "/finance/selling-price-calculator/",
    "kw": "selling price finance charge cost target margin"
  },
  {
    "t": "tool",
    "label": "Overtime Pay",
    "sub": "Finance calculators",
    "url": "/finance/overtime-pay-calculator/",
    "kw": "overtime pay finance weekly gross time half double"
  },
  {
    "t": "tool",
    "label": "Pay Raise",
    "sub": "Finance calculators",
    "url": "/finance/pay-raise-calculator/",
    "kw": "pay raise finance new salary paycheck value"
  },
  {
    "t": "tool",
    "label": "Freelance Rate",
    "sub": "Finance calculators",
    "url": "/finance/freelance-rate-calculator/",
    "kw": "freelance rate finance hourly charge once unbillable time real"
  },
  {
    "t": "tool",
    "label": "Net Worth",
    "sub": "Finance calculators",
    "url": "/finance/net-worth-calculator/",
    "kw": "net worth finance total debt asset ratio category"
  },
  {
    "t": "tool",
    "label": "Debt-to-Income",
    "sub": "Finance calculators",
    "url": "/finance/debt-to-income-calculator/",
    "kw": "debt-to-income finance front end back dti ratios thresholds"
  },
  {
    "t": "tool",
    "label": "Rule of 72",
    "sub": "Finance calculators",
    "url": "/finance/rule-of-72-calculator/",
    "kw": "rule of 72 finance years double money exact answer"
  },
  {
    "t": "tool",
    "label": "Depreciation",
    "sub": "Finance calculators",
    "url": "/finance/depreciation-calculator/",
    "kw": "depreciation finance line declining balance schedule"
  },
  {
    "t": "tool",
    "label": "Debt Snowball Tracker",
    "sub": "Finance calculators",
    "url": "/finance/debt-snowball-tracker/",
    "kw": "debt snowball tracker finance printable print blank worksheet debts balances apr payment log"
  },
  {
    "t": "tool",
    "label": "100 Envelope Challenge",
    "sub": "Finance calculators",
    "url": "/finance/100-envelope-challenge/",
    "kw": "100 envelope challenge finance printable print grid save 050 time"
  },
  {
    "t": "tool",
    "label": "Bill Payment Tracker",
    "sub": "Finance calculators",
    "url": "/finance/bill-payment-tracker/",
    "kw": "bill payment tracker finance printable print monthly checklist due date amount paid box"
  },
  {
    "t": "tool",
    "label": "Sinking Funds Tracker",
    "sub": "Finance calculators",
    "url": "/finance/sinking-funds-tracker/",
    "kw": "sinking funds tracker finance printable print sheet goals targets saved remaining monthly logs"
  },
  {
    "t": "tool",
    "label": "No-Spend Challenge",
    "sub": "Finance calculators",
    "url": "/finance/no-spend-challenge-tracker/",
    "kw": "no-spend challenge finance printable print month calendar mark days rules area"
  },
  {
    "t": "tool",
    "label": "401(k)",
    "sub": "Finance calculators",
    "url": "/finance/401k-calculator/",
    "kw": "401(k) finance project balance retirement employer match"
  },
  {
    "t": "tool",
    "label": "Bill Splitter",
    "sub": "Finance calculators",
    "url": "/finance/bill-splitter/",
    "kw": "bill splitter finance split tip tax across group evenly bigger shares"
  },
  {
    "t": "tool",
    "label": "Credit Card Validator",
    "sub": "Finance calculators",
    "url": "/finance/credit-card-validator/",
    "kw": "credit card validator finance check number luhn algorithm detect network fully"
  },
  {
    "t": "tool",
    "label": "IRA",
    "sub": "Finance calculators",
    "url": "/finance/ira-calculator/",
    "kw": "ira finance project retirement compare roth traditional after tax"
  },
  {
    "t": "tool",
    "label": "Islamic Mortgage",
    "sub": "Finance calculators",
    "url": "/finance/islamic-mortgage-calculator/",
    "kw": "islamic mortgage finance monthly payment totals riba sharia compliant home finance"
  },
  {
    "t": "tool",
    "label": "BMI",
    "sub": "Health calculators",
    "url": "/health/bmi-calculator/",
    "kw": "bmi health body mass index weight"
  },
  {
    "t": "tool",
    "label": "Body Fat",
    "sub": "Health calculators",
    "url": "/health/body-fat-calculator/",
    "kw": "body fat health percentage navy method"
  },
  {
    "t": "tool",
    "label": "Ideal Weight",
    "sub": "Health calculators",
    "url": "/health/ideal-weight-calculator/",
    "kw": "ideal weight health healthy target"
  },
  {
    "t": "tool",
    "label": "Lean Body Mass",
    "sub": "Health calculators",
    "url": "/health/lean-body-mass-calculator/",
    "kw": "lean body mass health lbm muscle"
  },
  {
    "t": "tool",
    "label": "Waist-to-Hip",
    "sub": "Health calculators",
    "url": "/health/waist-to-hip-ratio-calculator/",
    "kw": "waist-to-hip health whr"
  },
  {
    "t": "tool",
    "label": "BMR",
    "sub": "Health calculators",
    "url": "/health/bmr-calculator/",
    "kw": "bmr health basal metabolic rate"
  },
  {
    "t": "tool",
    "label": "TDEE",
    "sub": "Health calculators",
    "url": "/health/tdee-calculator/",
    "kw": "tdee health total daily energy expenditure maintenance calories"
  },
  {
    "t": "tool",
    "label": "Calorie",
    "sub": "Health calculators",
    "url": "/health/calorie-calculator/",
    "kw": "calorie health daily intake"
  },
  {
    "t": "tool",
    "label": "Macros",
    "sub": "Health calculators",
    "url": "/health/macro-calculator/",
    "kw": "macros health protein carbs fat macros"
  },
  {
    "t": "tool",
    "label": "Protein",
    "sub": "Health calculators",
    "url": "/health/protein-intake-calculator/",
    "kw": "protein health grams daily"
  },
  {
    "t": "tool",
    "label": "Water",
    "sub": "Health calculators",
    "url": "/health/water-intake-calculator/",
    "kw": "water health hydration daily"
  },
  {
    "t": "tool",
    "label": "One-Rep Max",
    "sub": "Health calculators",
    "url": "/health/one-rep-max-calculator/",
    "kw": "one-rep max health 1rm lifting strength"
  },
  {
    "t": "tool",
    "label": "Heart Rate",
    "sub": "Health calculators",
    "url": "/health/target-heart-rate-calculator/",
    "kw": "heart rate health zones cardio bpm"
  },
  {
    "t": "tool",
    "label": "Calories Burned",
    "sub": "Health calculators",
    "url": "/health/calories-burned-calculator/",
    "kw": "calories burned health exercise activity"
  },
  {
    "t": "tool",
    "label": "Running Pace",
    "sub": "Health calculators",
    "url": "/health/pace-calculator/",
    "kw": "running pace health min per mile km"
  },
  {
    "t": "tool",
    "label": "Sweat Rate",
    "sub": "Health calculators",
    "url": "/health/sweat-rate-calculator/",
    "kw": "sweat rate health fluid lost hour how much drink keep"
  },
  {
    "t": "tool",
    "label": "Calorie Deficit",
    "sub": "Health calculators",
    "url": "/health/calorie-deficit-calculator/",
    "kw": "calorie deficit health weight loss cut"
  },
  {
    "t": "tool",
    "label": "Sleep Cycle",
    "sub": "Health calculators",
    "url": "/health/sleep-cycle-calculator/",
    "kw": "sleep cycle health bedtimes wake times built around minute cycles"
  },
  {
    "t": "tool",
    "label": "Due Date",
    "sub": "Health calculators",
    "url": "/health/due-date-calculator/",
    "kw": "due date health pregnancy estimated"
  },
  {
    "t": "tool",
    "label": "Ovulation",
    "sub": "Health calculators",
    "url": "/health/ovulation-calculator/",
    "kw": "ovulation health fertility cycle"
  },
  {
    "t": "tool",
    "label": "Pregnancy Weight",
    "sub": "Health calculators",
    "url": "/health/pregnancy-weight-gain-calculator/",
    "kw": "pregnancy weight health gestational"
  },
  {
    "t": "tool",
    "label": "Dog Pregnancy",
    "sub": "Health calculators",
    "url": "/health/dog-pregnancy-calculator/",
    "kw": "dog pregnancy health whelping due date birth window week timeline dogs"
  },
  {
    "t": "tool",
    "label": "Age",
    "sub": "Health calculators",
    "url": "/health/age-calculator/",
    "kw": "age health birthday years days"
  },
  {
    "t": "tool",
    "label": "Medication Schedule",
    "sub": "Health calculators",
    "url": "/health/medication-schedule/",
    "kw": "medication schedule health printable blank pdf list every medicine dose time day"
  },
  {
    "t": "tool",
    "label": "Macro Tracker",
    "sub": "Health calculators",
    "url": "/health/macro-tracker/",
    "kw": "macro tracker health printable blank daily sheet protein carbs fat calories"
  },
  {
    "t": "tool",
    "label": "Blood Sugar Log",
    "sub": "Health calculators",
    "url": "/health/blood-sugar-log/",
    "kw": "blood sugar log health printable blank glucose date before after meals"
  },
  {
    "t": "tool",
    "label": "Blood Pressure Log",
    "sub": "Health calculators",
    "url": "/health/blood-pressure-log/",
    "kw": "blood pressure log health printable blank chart systolic diastolic pulse date"
  },
  {
    "t": "tool",
    "label": "Body Measurements",
    "sub": "Health calculators",
    "url": "/health/body-measurement-tracker/",
    "kw": "body measurements health printable blank sheet track weight date"
  },
  {
    "t": "tool",
    "label": "EXIF Viewer",
    "sub": "File tools",
    "url": "/files/exif-viewer/",
    "kw": "exif viewer files photo metadata gps location camera strip remove"
  },
  {
    "t": "tool",
    "label": "Media Info",
    "sub": "File tools",
    "url": "/files/media-info-viewer/",
    "kw": "media info files video audio codec bitrate resolution duration mp4 mkv"
  },
  {
    "t": "tool",
    "label": "File Type",
    "sub": "File tools",
    "url": "/files/file-type-detector/",
    "kw": "file type files identify unknown extension signature hex magic"
  },
  {
    "t": "tool",
    "label": "Metadata Remover",
    "sub": "File tools",
    "url": "/files/metadata-remover/",
    "kw": "metadata remover files strip clean exif pdf docx author location privacy erase delete"
  },
  {
    "t": "tool",
    "label": "AI Metadata",
    "sub": "File tools",
    "url": "/files/ai-metadata-remover/",
    "kw": "ai metadata files remove ai metadata c2pa content credentials watermark chatgpt gemini midjourney strip bulk"
  },
  {
    "t": "tool",
    "label": "File Hash",
    "sub": "File tools",
    "url": "/files/file-hash-checksum/",
    "kw": "file hash files md5 sha256 verify checksum integrity"
  },
  {
    "t": "tool",
    "label": "Duplicate Finder",
    "sub": "File tools",
    "url": "/files/duplicate-file-finder/",
    "kw": "duplicate finder files find identical copies dedupe space"
  },
  {
    "t": "tool",
    "label": "Subtitle Editor",
    "sub": "File tools",
    "url": "/files/subtitle-editor/",
    "kw": "subtitle editor files srt vtt resync shift timing convert captions"
  },
  {
    "t": "tool",
    "label": "Line Endings",
    "sub": "File tools",
    "url": "/files/line-ending-converter/",
    "kw": "line endings files crlf lf bom encoding fix windows unix"
  },
  {
    "t": "tool",
    "label": "Filename Cleaner",
    "sub": "File tools",
    "url": "/files/filename-sanitizer/",
    "kw": "filename cleaner files clean batch rename slugify unsafe characters spaces"
  },
  {
    "t": "tool",
    "label": "Favicon Gen",
    "sub": "File tools",
    "url": "/files/favicon-generator/",
    "kw": "favicon gen files ico png apple touch icon manifest from image"
  },
  {
    "t": "tool",
    "label": "Split & Join",
    "sub": "File tools",
    "url": "/files/file-splitter/",
    "kw": "split & join files split large file parts rejoin merge email limit"
  },
  {
    "t": "tool",
    "label": "Base64 File",
    "sub": "File tools",
    "url": "/files/base64-file-encoder/",
    "kw": "base64 file files encode data uri decode back"
  },
  {
    "t": "tool",
    "label": "Create ZIP",
    "sub": "File tools",
    "url": "/files/zip-creator/",
    "kw": "create zip files bundle files single device make folder online free website"
  },
  {
    "t": "tool",
    "label": "Unzip Files",
    "sub": "File tools",
    "url": "/files/zip-extractor/",
    "kw": "unzip files files open browse contents download file online free extract"
  },
  {
    "t": "tool",
    "label": "Dummy File",
    "sub": "File tools",
    "url": "/files/dummy-file-generator/",
    "kw": "dummy file files make test chosen size type generated locally"
  },
  {
    "t": "tool",
    "label": "Formula Translator",
    "sub": "Excel tools",
    "url": "/excel/excel-formula-translator/",
    "kw": "formula translator excel translate function names languages sum summe somme german french spanish separator"
  },
  {
    "t": "tool",
    "label": "Excel → CSV",
    "sub": "Excel tools",
    "url": "/excel/excel-to-csv/",
    "kw": "excel → csv excel xlsx convert export delimiter to spreadsheet trasformare in"
  },
  {
    "t": "tool",
    "label": "Excel → JSON",
    "sub": "Excel tools",
    "url": "/excel/excel-to-json/",
    "kw": "excel → json excel xlsx convert rows objects api"
  },
  {
    "t": "tool",
    "label": "Excel → HTML",
    "sub": "Excel tools",
    "url": "/excel/excel-to-html/",
    "kw": "excel → html excel xlsx markdown table convert paste"
  },
  {
    "t": "tool",
    "label": "CSV → Excel",
    "sub": "Excel tools",
    "url": "/excel/csv-to-excel/",
    "kw": "csv → excel excel xlsx convert import typed delimiter to spreadsheet workbook converter"
  },
  {
    "t": "tool",
    "label": "JSON → Excel",
    "sub": "Excel tools",
    "url": "/excel/json-to-excel/",
    "kw": "json → excel excel xlsx convert array objects workbook"
  },
  {
    "t": "tool",
    "label": "Merge Excel",
    "sub": "Excel tools",
    "url": "/excel/merge-excel/",
    "kw": "merge excel excel combine workbooks sheets stack consolidate"
  },
  {
    "t": "tool",
    "label": "Merge CSV",
    "sub": "Excel tools",
    "url": "/excel/merge-csv/",
    "kw": "merge csv excel combine multiple files aligning columns name"
  },
  {
    "t": "tool",
    "label": "Split CSV",
    "sub": "Excel tools",
    "url": "/excel/split-csv/",
    "kw": "split csv excel break smaller files rows column value"
  },
  {
    "t": "tool",
    "label": "Remove Duplicates",
    "sub": "Excel tools",
    "url": "/excel/remove-duplicate-rows/",
    "kw": "remove duplicates excel drop whole row matched key columns"
  },
  {
    "t": "tool",
    "label": "Compare Files",
    "sub": "Excel tools",
    "url": "/excel/compare-spreadsheets/",
    "kw": "compare files excel diff excel csv row cell"
  },
  {
    "t": "tool",
    "label": "Transpose",
    "sub": "Excel tools",
    "url": "/excel/transpose-data/",
    "kw": "transpose excel flip table rows become columns"
  },
  {
    "t": "tool",
    "label": "Extract Column",
    "sub": "Excel tools",
    "url": "/excel/extract-column/",
    "kw": "extract column excel pick reorder columns want out csv"
  },
  {
    "t": "tool",
    "label": "CSV → SQL",
    "sub": "Excel tools",
    "url": "/excel/csv-to-sql/",
    "kw": "csv → sql excel generate insert statements table name"
  },
  {
    "t": "tool",
    "label": "CSV → XML",
    "sub": "Excel tools",
    "url": "/excel/csv-to-xml/",
    "kw": "csv → xml excel turn clean element row"
  },
  {
    "t": "tool",
    "label": "Word Counter",
    "sub": "Text tools",
    "url": "/text/word-counter/",
    "kw": "word counter text count words sentences paragraphs reading time"
  },
  {
    "t": "tool",
    "label": "Character Counter",
    "sub": "Text tools",
    "url": "/text/character-counter/",
    "kw": "character counter text count letters characters with spaces limit twitter"
  },
  {
    "t": "tool",
    "label": "Case Converter",
    "sub": "Text tools",
    "url": "/text/case-converter/",
    "kw": "case converter text uppercase lowercase title sentence camel snake kebab"
  },
  {
    "t": "tool",
    "label": "Reverse Text",
    "sub": "Text tools",
    "url": "/text/reverse-text/",
    "kw": "reverse text text backwards flip mirror reverse string"
  },
  {
    "t": "tool",
    "label": "Slugify",
    "sub": "Text tools",
    "url": "/text/slugify-text/",
    "kw": "slugify text url slug permalink dashes lowercase"
  },
  {
    "t": "tool",
    "label": "Text Repeater",
    "sub": "Text tools",
    "url": "/text/text-repeater/",
    "kw": "text repeater text repeat duplicate string n times multiplier generator multiply lines words copy"
  },
  {
    "t": "tool",
    "label": "Bionic Reading",
    "sub": "Text tools",
    "url": "/text/bionic-reading/",
    "kw": "bionic reading text bold start each word eyes scan faster"
  },
  {
    "t": "tool",
    "label": "Find & Replace",
    "sub": "Text tools",
    "url": "/text/find-and-replace-text/",
    "kw": "find & replace text search replace regex substitute"
  },
  {
    "t": "tool",
    "label": "Remove Duplicates",
    "sub": "Text tools",
    "url": "/text/remove-duplicate-lines/",
    "kw": "remove duplicates text dedupe unique distinct lines"
  },
  {
    "t": "tool",
    "label": "Sort Lines",
    "sub": "Text tools",
    "url": "/text/sort-lines-alphabetically/",
    "kw": "sort lines text alphabetical order az sort list lines"
  },
  {
    "t": "tool",
    "label": "Remove Line Breaks",
    "sub": "Text tools",
    "url": "/text/remove-line-breaks/",
    "kw": "remove line breaks text strip newlines join paragraph one line"
  },
  {
    "t": "tool",
    "label": "Diff Checker",
    "sub": "Text tools",
    "url": "/text/text-diff-checker/",
    "kw": "diff checker text compare difference changes two texts"
  },
  {
    "t": "tool",
    "label": "Lorem Ipsum",
    "sub": "Text tools",
    "url": "/text/lorem-ipsum-generator/",
    "kw": "lorem ipsum text placeholder dummy filler text paragraphs"
  },
  {
    "t": "tool",
    "label": "Binary Translator",
    "sub": "Text tools",
    "url": "/text/binary-translator/",
    "kw": "binary translator text convert text back both ways"
  },
  {
    "t": "tool",
    "label": "Morse Translator",
    "sub": "Text tools",
    "url": "/text/morse-code-translator/",
    "kw": "morse translator text translate text back optional sound"
  },
  {
    "t": "tool",
    "label": "Remove Extra Spaces",
    "sub": "Text tools",
    "url": "/text/remove-extra-spaces/",
    "kw": "remove extra spaces text collapse double tabs tidy line ends"
  },
  {
    "t": "tool",
    "label": "Remove Empty Lines",
    "sub": "Text tools",
    "url": "/text/remove-empty-lines/",
    "kw": "remove empty lines text strip blank list collapse"
  },
  {
    "t": "tool",
    "label": "Remove Punctuation",
    "sub": "Text tools",
    "url": "/text/remove-punctuation/",
    "kw": "remove punctuation text strip commas periods quotes keeping words intact"
  },
  {
    "t": "tool",
    "label": "Remove Accents",
    "sub": "Text tools",
    "url": "/text/remove-accents/",
    "kw": "remove accents text turn accented letters plain ascii caf cafe"
  },
  {
    "t": "tool",
    "label": "Strip HTML Tags",
    "sub": "Text tools",
    "url": "/text/strip-html-tags/",
    "kw": "strip html tags text remove decode entities clean plain text"
  },
  {
    "t": "tool",
    "label": "Add Line Numbers",
    "sub": "Text tools",
    "url": "/text/add-line-numbers/",
    "kw": "add line numbers text number every custom start separator"
  },
  {
    "t": "tool",
    "label": "Remove Duplicate Words",
    "sub": "Text tools",
    "url": "/text/remove-duplicate-words/",
    "kw": "remove duplicate words text drop repeated collapse doubled"
  },
  {
    "t": "tool",
    "label": "Extract Emails",
    "sub": "Text tools",
    "url": "/text/extract-emails/",
    "kw": "extract emails text pull every email address out pasted text dedupe"
  },
  {
    "t": "tool",
    "label": "Extract URLs",
    "sub": "Text tools",
    "url": "/text/extract-urls/",
    "kw": "extract urls text find list every link pasted text deduped"
  },
  {
    "t": "tool",
    "label": "Word Frequency",
    "sub": "Text tools",
    "url": "/text/word-frequency-counter/",
    "kw": "word frequency text rank words how often they appear keyword density"
  },
  {
    "t": "tool",
    "label": "Count Occurrences",
    "sub": "Text tools",
    "url": "/text/count-occurrences/",
    "kw": "count occurrences text how often word phrase appears line"
  },
  {
    "t": "tool",
    "label": "Extract Numbers",
    "sub": "Text tools",
    "url": "/text/extract-numbers/",
    "kw": "extract numbers text pull every number out pasted text deduped sorted"
  },
  {
    "t": "tool",
    "label": "Compare Lists",
    "sub": "Text tools",
    "url": "/text/compare-two-lists/",
    "kw": "compare lists text find unique each list common both"
  },
  {
    "t": "tool",
    "label": "Wrap Text",
    "sub": "Text tools",
    "url": "/text/wrap-text/",
    "kw": "wrap text text hard fixed width word boundaries"
  },
  {
    "t": "tool",
    "label": "Prefix / Suffix",
    "sub": "Text tools",
    "url": "/text/add-prefix-suffix/",
    "kw": "prefix / suffix text text start end every line once"
  },
  {
    "t": "tool",
    "label": "Remove Numbers",
    "sub": "Text tools",
    "url": "/text/remove-numbers/",
    "kw": "remove numbers text strip digits whole out text"
  },
  {
    "t": "tool",
    "label": "Remove Emojis",
    "sub": "Text tools",
    "url": "/text/remove-emojis/",
    "kw": "remove emojis text strip flags pictographs text"
  },
  {
    "t": "tool",
    "label": "List to Comma",
    "sub": "Text tools",
    "url": "/text/list-to-comma/",
    "kw": "list to comma text turn line separated"
  },
  {
    "t": "tool",
    "label": "NATO Alphabet",
    "sub": "Text tools",
    "url": "/text/text-to-nato-alphabet/",
    "kw": "nato alphabet text spell words phonetic alfa bravo"
  },
  {
    "t": "tool",
    "label": "Word Scrambler",
    "sub": "Text tools",
    "url": "/text/word-scrambler/",
    "kw": "word scrambler text scramble letters inside each ways"
  },
  {
    "t": "tool",
    "label": "Timer",
    "sub": "Timers & clocks",
    "url": "/time/timer/",
    "kw": "timer time set timer alarm minutes seconds countdown"
  },
  {
    "t": "tool",
    "label": "Countdown",
    "sub": "Timers & clocks",
    "url": "/time/countdown-timer/",
    "kw": "countdown time count down to date event days"
  },
  {
    "t": "tool",
    "label": "Interval",
    "sub": "Timers & clocks",
    "url": "/time/interval-timer/",
    "kw": "interval time hiit tabata rounds work rest intervals"
  },
  {
    "t": "tool",
    "label": "Egg Timer",
    "sub": "Timers & clocks",
    "url": "/time/egg-timer/",
    "kw": "egg timer time boil eggs perfectly soft medium hard presets custom"
  },
  {
    "t": "tool",
    "label": "Tabata",
    "sub": "Timers & clocks",
    "url": "/time/tabata-timer/",
    "kw": "tabata time run classic protocol rounds audio cues"
  },
  {
    "t": "tool",
    "label": "Bomb Timer",
    "sub": "Timers & clocks",
    "url": "/time/bomb-timer/",
    "kw": "bomb timer time dramatic countdown ticking fuse explosive finish"
  },
  {
    "t": "tool",
    "label": "Pomodoro",
    "sub": "Timers & clocks",
    "url": "/time/pomodoro-timer/",
    "kw": "pomodoro time focus study work break 25 minutes"
  },
  {
    "t": "tool",
    "label": "Stopwatch",
    "sub": "Timers & clocks",
    "url": "/time/stopwatch/",
    "kw": "stopwatch time start stop lap elapsed time"
  },
  {
    "t": "tool",
    "label": "Classroom",
    "sub": "Timers & clocks",
    "url": "/time/classroom-timer/",
    "kw": "classroom time big friendly countdown whole room can read back"
  },
  {
    "t": "tool",
    "label": "Sleep Timer",
    "sub": "Timers & clocks",
    "url": "/time/sleep-timer/",
    "kw": "sleep timer time count down bedtime gentle alert optional fade"
  },
  {
    "t": "tool",
    "label": "Alarm Clock",
    "sub": "Timers & clocks",
    "url": "/time/alarm-clock/",
    "kw": "alarm clock time set alarm wake ring time"
  },
  {
    "t": "tool",
    "label": "World Clock",
    "sub": "Timers & clocks",
    "url": "/time/world-clock/",
    "kw": "world clock time time zones cities compare current time"
  },
  {
    "t": "tool",
    "label": "Metronome",
    "sub": "Timers & clocks",
    "url": "/time/metronome/",
    "kw": "metronome time bpm beat tempo music practice"
  },
  {
    "t": "tool",
    "label": "Digital Clock",
    "sub": "Timers & clocks",
    "url": "/time/digital-clock/",
    "kw": "digital clock time big fullscreen hour time seconds date"
  },
  {
    "t": "tool",
    "label": "Chess Clock",
    "sub": "Timers & clocks",
    "url": "/time/chess-clock/",
    "kw": "chess clock time player game increment delay time control presets"
  },
  {
    "t": "tool",
    "label": "Sunrise & Sunset",
    "sub": "Timers & clocks",
    "url": "/time/sunrise-sunset-widget/",
    "kw": "sunrise & sunset time today solar noon day length coordinates embeddable"
  },
  {
    "t": "tool",
    "label": "Audio Editor",
    "sub": "Audio tools",
    "url": "/audio/audio-editor/",
    "kw": "audio editor audio cut copy paste fade amplify waveform effects"
  },
  {
    "t": "tool",
    "label": "Trim Audio",
    "sub": "Audio tools",
    "url": "/audio/trim-audio-online/",
    "kw": "trim audio audio cut clip shorten mp3 ringtone"
  },
  {
    "t": "tool",
    "label": "Merge Audio",
    "sub": "Audio tools",
    "url": "/audio/merge-audio-files/",
    "kw": "merge audio audio join combine concatenate mp3 tracks"
  },
  {
    "t": "tool",
    "label": "Change Volume",
    "sub": "Audio tools",
    "url": "/audio/change-audio-volume/",
    "kw": "change volume audio louder quieter amplify normalize gain"
  },
  {
    "t": "tool",
    "label": "Audio Converter",
    "sub": "Audio tools",
    "url": "/audio/audio-converter/",
    "kw": "audio converter audio mp3 wav ogg m4a flac convert format"
  },
  {
    "t": "tool",
    "label": "Extract Audio",
    "sub": "Audio tools",
    "url": "/audio/extract-audio-from-video/",
    "kw": "extract audio audio video to mp3 rip soundtrack"
  },
  {
    "t": "tool",
    "label": "Voice Recorder",
    "sub": "Audio tools",
    "url": "/audio/online-voice-recorder/",
    "kw": "voice recorder audio record microphone mic voice memo"
  },
  {
    "t": "tool",
    "label": "Speed Changer",
    "sub": "Audio tools",
    "url": "/audio/audio-speed-changer/",
    "kw": "speed changer audio slow down track optional pitch lock"
  },
  {
    "t": "tool",
    "label": "Pitch Shifter",
    "sub": "Audio tools",
    "url": "/audio/pitch-shifter/",
    "kw": "pitch shifter audio raise lower key semitones timing unchanged"
  },
  {
    "t": "tool",
    "label": "Reverse Audio",
    "sub": "Audio tools",
    "url": "/audio/reverse-audio/",
    "kw": "reverse audio audio flip clip plays backwards export m4a mp3 wav"
  },
  {
    "t": "tool",
    "label": "Fade In / Out",
    "sub": "Audio tools",
    "url": "/audio/audio-fade/",
    "kw": "fade in / out audio set lengths smooth start end"
  },
  {
    "t": "tool",
    "label": "Silence Remover",
    "sub": "Audio tools",
    "url": "/audio/silence-remover/",
    "kw": "silence remover audio trim quiet starts ends long gaps automatically"
  },
  {
    "t": "tool",
    "label": "Ringtone Maker",
    "sub": "Audio tools",
    "url": "/audio/ringtone-maker/",
    "kw": "ringtone maker audio cut best section length clip"
  },
  {
    "t": "tool",
    "label": "Bass Booster",
    "sub": "Audio tools",
    "url": "/audio/bass-booster/",
    "kw": "bass booster audio add punch low end simple slider"
  },
  {
    "t": "tool",
    "label": "Mono ↔ Stereo",
    "sub": "Audio tools",
    "url": "/audio/mono-to-stereo/",
    "kw": "mono ↔ stereo audio switch channel layouts"
  },
  {
    "t": "tool",
    "label": "Compress",
    "sub": "Video tools",
    "url": "/video/compress-video/",
    "kw": "compress video reduce size shrink smaller mb no watermark"
  },
  {
    "t": "tool",
    "label": "Convert",
    "sub": "Video tools",
    "url": "/video/convert-video/",
    "kw": "convert video mp4 webm mov format change"
  },
  {
    "t": "tool",
    "label": "Resize",
    "sub": "Video tools",
    "url": "/video/resize-video/",
    "kw": "resize video scale dimensions resolution width height"
  },
  {
    "t": "tool",
    "label": "Trim",
    "sub": "Video tools",
    "url": "/video/trim-video/",
    "kw": "trim video cut clip shorten crop length"
  },
  {
    "t": "tool",
    "label": "Rotate",
    "sub": "Video tools",
    "url": "/video/rotate-video/",
    "kw": "rotate video turn flip orientation 90 degrees"
  },
  {
    "t": "tool",
    "label": "Mute",
    "sub": "Video tools",
    "url": "/video/mute-video/",
    "kw": "mute video remove audio silence sound"
  },
  {
    "t": "tool",
    "label": "Crop",
    "sub": "Video tools",
    "url": "/video/crop-video/",
    "kw": "crop video trim edges off frame reframe square portrait"
  },
  {
    "t": "tool",
    "label": "Flip",
    "sub": "Video tools",
    "url": "/video/flip-video/",
    "kw": "flip video mirror clip horizontally top bottom"
  },
  {
    "t": "tool",
    "label": "Reverse",
    "sub": "Video tools",
    "url": "/video/reverse-video/",
    "kw": "reverse video play clip backwards optional reversed audio"
  },
  {
    "t": "tool",
    "label": "Speed",
    "sub": "Video tools",
    "url": "/video/video-speed-changer/",
    "kw": "speed video slow down clip audio kept sync"
  },
  {
    "t": "tool",
    "label": "Watermark",
    "sub": "Video tools",
    "url": "/video/watermark-video/",
    "kw": "watermark video overlay text logo placed corner"
  },
  {
    "t": "tool",
    "label": "Video → GIF",
    "sub": "Video tools",
    "url": "/video/video-to-gif/",
    "kw": "video → gif video animated gif convert clip"
  },
  {
    "t": "tool",
    "label": "Video → MP3",
    "sub": "Video tools",
    "url": "/video/video-to-mp3/",
    "kw": "video → mp3 video pull audio out save"
  },
  {
    "t": "tool",
    "label": "Frames",
    "sub": "Video tools",
    "url": "/video/extract-frames/",
    "kw": "frames video save clip images zip"
  },
  {
    "t": "tool",
    "label": "Merge",
    "sub": "Video tools",
    "url": "/video/merge-videos/",
    "kw": "merge video join several clips order set"
  },
  {
    "t": "tool",
    "label": "Resume Builder",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-builder/",
    "kw": "resume builder resume make create cv ats template pdf no sign up"
  },
  {
    "t": "tool",
    "label": "CV Maker",
    "sub": "Resume & CV tools",
    "url": "/resume/cv-maker/",
    "kw": "cv maker resume curriculum vitae academic build pdf"
  },
  {
    "t": "tool",
    "label": "Cover Letter",
    "sub": "Resume & CV tools",
    "url": "/resume/cover-letter-generator/",
    "kw": "cover letter resume write application letter job"
  },
  {
    "t": "tool",
    "label": "Summary",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-summary-generator/",
    "kw": "summary resume turn role years skills polished options"
  },
  {
    "t": "tool",
    "label": "Bullet Points",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-bullet-points/",
    "kw": "bullet points resume action verb task metric becomes punchy achievement"
  },
  {
    "t": "tool",
    "label": "Skills",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-skills-generator/",
    "kw": "skills resume suggested hard soft tools job title"
  },
  {
    "t": "tool",
    "label": "Headline",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-headline-generator/",
    "kw": "headline resume short sharp options built role specialty"
  },
  {
    "t": "tool",
    "label": "Objective",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-objective-generator/",
    "kw": "objective resume clear statements tailored role want"
  },
  {
    "t": "tool",
    "label": "Action Verbs",
    "sub": "Resume & CV tools",
    "url": "/resume/action-verbs/",
    "kw": "action verbs resume categorized bank strong open bullet points"
  },
  {
    "t": "tool",
    "label": "LinkedIn Summary",
    "sub": "Resume & CV tools",
    "url": "/resume/linkedin-summary-generator/",
    "kw": "linkedin summary resume first person about section built details"
  },
  {
    "t": "tool",
    "label": "ATS Checker",
    "sub": "Resume & CV tools",
    "url": "/resume/ats-resume-checker/",
    "kw": "ats checker resume scan score keywords applicant tracking system"
  },
  {
    "t": "tool",
    "label": "Keyword Scanner",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-keyword-scanner/",
    "kw": "keyword scanner resume spot exact keywords missing job post"
  },
  {
    "t": "tool",
    "label": "Reference Page",
    "sub": "Resume & CV tools",
    "url": "/resume/reference-page-maker/",
    "kw": "reference page resume add references download clean matching pdf"
  },
  {
    "t": "tool",
    "label": "Resignation Letter",
    "sub": "Resume & CV tools",
    "url": "/resume/resignation-letter/",
    "kw": "resignation letter resume guided fields become polite ready send"
  },
  {
    "t": "tool",
    "label": "Templates",
    "sub": "Resume & CV tools",
    "url": "/resume/resume-templates/",
    "kw": "templates resume designs layouts examples free ats friendly"
  },
  {
    "t": "tool",
    "label": "Fence drawing tool",
    "sub": "Fence tools",
    "url": "/fence/",
    "kw": "fence drawing tool fence draw design fence planner layout diagram hoa permit no sign up free sketch yard"
  },
  {
    "t": "tool",
    "label": "Wood Fence",
    "sub": "Fence tools",
    "url": "/fence/wood-fence-calculator/",
    "kw": "wood fence fence posts rails pickets concrete privacy cedar materials"
  },
  {
    "t": "tool",
    "label": "Vinyl Fence",
    "sub": "Fence tools",
    "url": "/fence/vinyl-fence-calculator/",
    "kw": "vinyl fence fence panels posts pvc materials"
  },
  {
    "t": "tool",
    "label": "Chain Link",
    "sub": "Fence tools",
    "url": "/fence/chain-link-fence-calculator/",
    "kw": "chain link fence posts top rail mesh chainlink materials"
  },
  {
    "t": "tool",
    "label": "Aluminum Fence",
    "sub": "Fence tools",
    "url": "/fence/aluminum-fence-calculator/",
    "kw": "aluminum fence fence panels posts concrete panel"
  },
  {
    "t": "tool",
    "label": "Privacy Fence",
    "sub": "Fence tools",
    "url": "/fence/privacy-fence-calculator/",
    "kw": "privacy fence fence pickets posts rails concrete solid"
  },
  {
    "t": "tool",
    "label": "Material",
    "sub": "Fence tools",
    "url": "/fence/fence-material-calculator/",
    "kw": "material fence any fence estimate posts rails pickets panels concrete"
  },
  {
    "t": "tool",
    "label": "Picket Spacing",
    "sub": "Fence tools",
    "url": "/fence/picket-spacing-calculator/",
    "kw": "picket spacing fence even gap board count pickets spacing"
  },
  {
    "t": "tool",
    "label": "Post Spacing",
    "sub": "Fence tools",
    "url": "/fence/fence-post-spacing-calculator/",
    "kw": "post spacing fence how many posts even spacing layout"
  },
  {
    "t": "tool",
    "label": "Concrete",
    "sub": "Fence tools",
    "url": "/fence/concrete-per-post-calculator/",
    "kw": "concrete fence bags hole depth 80lb how much concrete post"
  },
  {
    "t": "tool",
    "label": "Cost",
    "sub": "Fence tools",
    "url": "/fence/fence-cost-estimator/",
    "kw": "cost fence price cost per foot materials budget"
  },
  {
    "t": "tool",
    "label": "Deck Boards",
    "sub": "Fence tools",
    "url": "/fence/deck-board-calculator/",
    "kw": "deck boards fence count linear feet surface"
  },
  {
    "t": "tool",
    "label": "Fence Stain",
    "sub": "Fence tools",
    "url": "/fence/fence-stain-calculator/",
    "kw": "fence stain fence gallons paint area coats"
  },
  {
    "t": "tool",
    "label": "Paint",
    "sub": "Fence tools",
    "url": "/fence/paint-calculator/",
    "kw": "paint fence litres gallons room minus doors windows"
  },
  {
    "t": "tool",
    "label": "Gravel",
    "sub": "Fence tools",
    "url": "/fence/gravel-calculator/",
    "kw": "gravel fence cubic yards tons area depth"
  },
  {
    "t": "tool",
    "label": "Mulch",
    "sub": "Fence tools",
    "url": "/fence/mulch-calculator/",
    "kw": "mulch fence cubic yards bags area depth"
  },
  {
    "t": "tool",
    "label": "Topsoil",
    "sub": "Fence tools",
    "url": "/fence/topsoil-calculator/",
    "kw": "topsoil fence cubic yards tons bags area depth"
  },
  {
    "t": "tool",
    "label": "Flooring",
    "sub": "Fence tools",
    "url": "/fence/flooring-calculator/",
    "kw": "flooring fence boxes laminate vinyl hardwood room"
  },
  {
    "t": "tool",
    "label": "Pavers",
    "sub": "Fence tools",
    "url": "/fence/paver-calculator/",
    "kw": "pavers fence count patio area size"
  },
  {
    "t": "tool",
    "label": "Roofing",
    "sub": "Fence tools",
    "url": "/fence/roofing-calculator/",
    "kw": "roofing fence squares shingle bundles footprint pitch"
  },
  {
    "t": "tool",
    "label": "Sod",
    "sub": "Fence tools",
    "url": "/fence/sod-calculator/",
    "kw": "sod fence pallets slabs rolls lawn area"
  },
  {
    "t": "tool",
    "label": "AC Power",
    "sub": "Fence tools",
    "url": "/fence/ac-power-calculator/",
    "kw": "ac power fence real reactive apparent volts amps factor"
  },
  {
    "t": "tool",
    "label": "Battery Life",
    "sub": "Fence tools",
    "url": "/fence/battery-life-calculator/",
    "kw": "battery life fence how long lasts capacity load derating"
  },
  {
    "t": "tool",
    "label": "Brick",
    "sub": "Fence tools",
    "url": "/fence/brick-calculator/",
    "kw": "brick fence how many bricks mortar bags wall needs"
  },
  {
    "t": "tool",
    "label": "Capacitor Code",
    "sub": "Fence tools",
    "url": "/fence/capacitor-code-calculator/",
    "kw": "capacitor code fence decode ceramic"
  },
  {
    "t": "tool",
    "label": "Drywall",
    "sub": "Fence tools",
    "url": "/fence/drywall-calculator/",
    "kw": "drywall fence sheets screws joint compound tape room"
  },
  {
    "t": "tool",
    "label": "Electricity Cost",
    "sub": "Fence tools",
    "url": "/fence/electricity-cost-calculator/",
    "kw": "electricity cost fence running appliance watts hours kwh rate"
  },
  {
    "t": "tool",
    "label": "Excavation",
    "sub": "Fence tools",
    "url": "/fence/excavation-calculator/",
    "kw": "excavation fence dirt volume swell truckloads haul cost dig"
  },
  {
    "t": "tool",
    "label": "Insulation",
    "sub": "Fence tools",
    "url": "/fence/insulation-calculator/",
    "kw": "insulation fence batts blown bags area value stud spacing"
  },
  {
    "t": "tool",
    "label": "LED Resistor",
    "sub": "Fence tools",
    "url": "/fence/led-resistor-calculator/",
    "kw": "led resistor fence current limiting value nearest standard wattage"
  },
  {
    "t": "tool",
    "label": "Lumber",
    "sub": "Fence tools",
    "url": "/fence/lumber-calculator/",
    "kw": "lumber fence board feet linear cost size quantity"
  },
  {
    "t": "tool",
    "label": "Ohm's Law",
    "sub": "Fence tools",
    "url": "/fence/ohms-law-calculator/",
    "kw": "ohm's law fence enter voltage current resistance power rest"
  },
  {
    "t": "tool",
    "label": "Power Factor",
    "sub": "Fence tools",
    "url": "/fence/power-factor-calculator/",
    "kw": "power factor fence kvar capacitor correct target"
  },
  {
    "t": "tool",
    "label": "Rebar",
    "sub": "Fence tools",
    "url": "/fence/rebar-calculator/",
    "kw": "rebar fence bars each way length weight cost slab"
  },
  {
    "t": "tool",
    "label": "Resistance",
    "sub": "Fence tools",
    "url": "/fence/resistance-calculator/",
    "kw": "resistance fence total number resistors series parallel"
  },
  {
    "t": "tool",
    "label": "Resistor Colour Code",
    "sub": "Fence tools",
    "url": "/fence/resistor-color-code-calculator/",
    "kw": "resistor colour code fence decode bands resistance tolerance range"
  },
  {
    "t": "tool",
    "label": "Retaining Wall",
    "sub": "Fence tools",
    "url": "/fence/retaining-wall-calculator/",
    "kw": "retaining wall fence blocks caps gravel cost segmental"
  },
  {
    "t": "tool",
    "label": "Stairs",
    "sub": "Fence tools",
    "url": "/fence/stair-calculator/",
    "kw": "stairs fence risers run stringer length total rise"
  },
  {
    "t": "tool",
    "label": "Tile",
    "sub": "Fence tools",
    "url": "/fence/tile-calculator/",
    "kw": "tile fence tiles boxes thinset grout floor wall"
  },
  {
    "t": "tool",
    "label": "Voltage Drop",
    "sub": "Fence tools",
    "url": "/fence/voltage-drop-calculator/",
    "kw": "voltage drop fence wire over run checked against limit"
  },
  {
    "t": "tool",
    "label": "Wallpaper",
    "sub": "Fence tools",
    "url": "/fence/wallpaper-calculator/",
    "kw": "wallpaper fence rolls room strip drops roll size"
  },
  {
    "t": "tool",
    "label": "Watts/Amps/Volts",
    "sub": "Fence tools",
    "url": "/fence/watts-amps-volts-calculator/",
    "kw": "watts/amps/volts fence convert power factor"
  },
  {
    "t": "tool",
    "label": "Wire Gauge",
    "sub": "Fence tools",
    "url": "/fence/wire-gauge-calculator/",
    "kw": "wire gauge fence smallest awg load amps voltage run length drop"
  },
  {
    "t": "tool",
    "label": "Webcam Test",
    "sub": "Device tests",
    "url": "/test/webcam-test/",
    "kw": "webcam test test camera check video front camera works"
  },
  {
    "t": "tool",
    "label": "Mic Test",
    "sub": "Device tests",
    "url": "/test/microphone-test/",
    "kw": "mic test test mic check audio input record level"
  },
  {
    "t": "tool",
    "label": "Speaker Test",
    "sub": "Device tests",
    "url": "/test/speaker-test/",
    "kw": "speaker test test audio output left right sound channels"
  },
  {
    "t": "tool",
    "label": "Keyboard Test",
    "sub": "Device tests",
    "url": "/test/keyboard-test/",
    "kw": "keyboard test test key check ghosting stuck keys rollover"
  },
  {
    "t": "tool",
    "label": "Mouse Test",
    "sub": "Device tests",
    "url": "/test/mouse-test/",
    "kw": "mouse test test buttons scroll wheel double click check"
  },
  {
    "t": "tool",
    "label": "Click Speed Test",
    "sub": "Device tests",
    "url": "/test/click-speed-test/",
    "kw": "click speed test test cps clicks per second kohi jitter"
  },
  {
    "t": "tool",
    "label": "Monitor Test",
    "sub": "Device tests",
    "url": "/test/monitor-test/",
    "kw": "monitor test test dead pixel screen colour display check"
  },
  {
    "t": "tool",
    "label": "Speed Test",
    "sub": "Device tests",
    "url": "/test/internet-speed-test/",
    "kw": "speed test test download upload latency bandwidth mbps ping"
  },
  {
    "t": "tool",
    "label": "Gamepad Tester",
    "sub": "Device tests",
    "url": "/test/gamepad-tester/",
    "kw": "gamepad tester test check every button trigger stick rumble controller"
  },
  {
    "t": "tool",
    "label": "Touch Test",
    "sub": "Device tests",
    "url": "/test/touchscreen-test/",
    "kw": "touch test test draw find dead zones watch multi points track"
  },
  {
    "t": "tool",
    "label": "My Resolution",
    "sub": "Device tests",
    "url": "/test/screen-resolution/",
    "kw": "my resolution test see window size pixel ratio colour depth"
  },
  {
    "t": "tool",
    "label": "Refresh Rate",
    "sub": "Device tests",
    "url": "/test/refresh-rate-test/",
    "kw": "refresh rate test measure real screen hertz"
  },
  {
    "t": "tool",
    "label": "FPS Meter",
    "sub": "Device tests",
    "url": "/test/fps-test/",
    "kw": "fps meter test watch frames second live graph averages rate framerate tester"
  },
  {
    "t": "tool",
    "label": "Double-Click",
    "sub": "Device tests",
    "url": "/test/double-click-test/",
    "kw": "double-click test catch worn mouse switch fires twice press"
  },
  {
    "t": "tool",
    "label": "Battery Test",
    "sub": "Device tests",
    "url": "/test/battery-test/",
    "kw": "battery test test see charge level charging status time full empty"
  },
  {
    "t": "tool",
    "label": "Fancy Text",
    "sub": "Fancy text & fonts",
    "url": "/font/fancy-text-generator/",
    "kw": "fancy text font cool stylish unicode copy paste fonts"
  },
  {
    "t": "tool",
    "label": "Bold Text",
    "sub": "Fancy text & fonts",
    "url": "/font/bold-text-generator/",
    "kw": "bold text font bold unicode copy paste instagram"
  },
  {
    "t": "tool",
    "label": "Italic Text",
    "sub": "Fancy text & fonts",
    "url": "/font/italic-text-generator/",
    "kw": "italic text font italic slanted unicode copy paste"
  },
  {
    "t": "tool",
    "label": "Cursive Text",
    "sub": "Fancy text & fonts",
    "url": "/font/cursive-text-generator/",
    "kw": "cursive text font script handwriting calligraphy copy paste"
  },
  {
    "t": "tool",
    "label": "Gothic Text",
    "sub": "Fancy text & fonts",
    "url": "/font/gothic-text-generator/",
    "kw": "gothic text font blackletter old english fraktur"
  },
  {
    "t": "tool",
    "label": "Small Caps",
    "sub": "Fancy text & fonts",
    "url": "/font/small-caps-generator/",
    "kw": "small caps font small capitals unicode copy paste"
  },
  {
    "t": "tool",
    "label": "Bubble Text",
    "sub": "Fancy text & fonts",
    "url": "/font/bubble-text-generator/",
    "kw": "bubble text font circled letters bubble copy paste"
  },
  {
    "t": "tool",
    "label": "Square Text",
    "sub": "Fancy text & fonts",
    "url": "/font/square-text-generator/",
    "kw": "square text font boxed squared letters copy paste"
  },
  {
    "t": "tool",
    "label": "Vaporwave Text",
    "sub": "Fancy text & fonts",
    "url": "/font/vaporwave-text-generator/",
    "kw": "vaporwave text font aesthetic full width fullwidth a e s t h e t i c"
  },
  {
    "t": "tool",
    "label": "Strikethrough",
    "sub": "Fancy text & fonts",
    "url": "/font/strikethrough-text-generator/",
    "kw": "strikethrough font crossed out line through copy paste"
  },
  {
    "t": "tool",
    "label": "Glitch Text",
    "sub": "Fancy text & fonts",
    "url": "/font/glitch-text-generator/",
    "kw": "glitch text font zalgo cursed creepy distorted"
  },
  {
    "t": "tool",
    "label": "Upside Down",
    "sub": "Fancy text & fonts",
    "url": "/font/upside-down-text-generator/",
    "kw": "upside down font flip reverse rotated copy paste"
  },
  {
    "t": "tool",
    "label": "Roman Date",
    "sub": "Fancy text & fonts",
    "url": "/font/roman-numeral-date/",
    "kw": "roman date font turn numerals inline stacked download image"
  },
  {
    "t": "tool",
    "label": "Wingdings",
    "sub": "Fancy text & fonts",
    "url": "/font/wingdings-translator/",
    "kw": "wingdings font turn letters classic symbol set ready copy"
  },
  {
    "t": "tool",
    "label": "Invisible Character",
    "sub": "Fancy text & fonts",
    "url": "/font/invisible-character/",
    "kw": "invisible character font copy blank names bios empty messages"
  },
  {
    "t": "tool",
    "label": "Emoji Keyboard",
    "sub": "Fancy text & fonts",
    "url": "/font/emoji-keyboard/",
    "kw": "emoji keyboard font emoji kaomoji symbols copy paste"
  },
  {
    "t": "tool",
    "label": "ASCII Art",
    "sub": "Fancy text & fonts",
    "url": "/font/ascii-art-generator/",
    "kw": "ascii art font text banner figlet ascii letters"
  },
  {
    "t": "tool",
    "label": "Leetspeak",
    "sub": "Fancy text & fonts",
    "url": "/font/leetspeak-converter/",
    "kw": "leetspeak font convert text 1337 l33t speak basic hardcore"
  },
  {
    "t": "tool",
    "label": "Numeronym",
    "sub": "Fancy text & fonts",
    "url": "/font/numeronym-generator/",
    "kw": "numeronym font shorten words numeronyms a11y i18n"
  },
  {
    "t": "tool",
    "label": "Word Cloud",
    "sub": "Fancy text & fonts",
    "url": "/font/word-cloud-generator/",
    "kw": "word cloud font turn text image download png"
  },
  {
    "t": "tool",
    "label": "Length",
    "sub": "Unit converters",
    "url": "/convert/length-converter/",
    "kw": "length convert cm inch feet meter mile km mm"
  },
  {
    "t": "tool",
    "label": "Weight",
    "sub": "Unit converters",
    "url": "/convert/weight-converter/",
    "kw": "weight convert kg lb pound gram ounce stone mass"
  },
  {
    "t": "tool",
    "label": "Temperature",
    "sub": "Unit converters",
    "url": "/convert/temperature-converter/",
    "kw": "temperature convert celsius fahrenheit kelvin c f"
  },
  {
    "t": "tool",
    "label": "Volume",
    "sub": "Unit converters",
    "url": "/convert/volume-converter/",
    "kw": "volume convert liter gallon ml cups pint quart"
  },
  {
    "t": "tool",
    "label": "Speed",
    "sub": "Unit converters",
    "url": "/convert/speed-converter/",
    "kw": "speed convert mph kmh knots m/s"
  },
  {
    "t": "tool",
    "label": "Time",
    "sub": "Unit converters",
    "url": "/convert/time-converter/",
    "kw": "time convert seconds minutes hours days weeks"
  },
  {
    "t": "tool",
    "label": "Fuel Economy",
    "sub": "Unit converters",
    "url": "/convert/fuel-economy-converter/",
    "kw": "fuel economy convert mpg l/100km km/l fuel"
  },
  {
    "t": "tool",
    "label": "Shoe Size",
    "sub": "Unit converters",
    "url": "/convert/shoe-size-converter/",
    "kw": "shoe size convert men women kids"
  },
  {
    "t": "tool",
    "label": "Ring Size",
    "sub": "Unit converters",
    "url": "/convert/ring-size-converter/",
    "kw": "ring size convert japan diameter"
  },
  {
    "t": "tool",
    "label": "Clothing Size",
    "sub": "Unit converters",
    "url": "/convert/clothing-size-converter/",
    "kw": "clothing size convert tops dresses jeans"
  },
  {
    "t": "tool",
    "label": "Area",
    "sub": "Unit converters",
    "url": "/convert/area-converter/",
    "kw": "area convert sqft sqm acre hectare square"
  },
  {
    "t": "tool",
    "label": "Pressure",
    "sub": "Unit converters",
    "url": "/convert/pressure-converter/",
    "kw": "pressure convert psi bar pascal atm kpa"
  },
  {
    "t": "tool",
    "label": "Energy",
    "sub": "Unit converters",
    "url": "/convert/energy-converter/",
    "kw": "energy convert joule calorie kwh btu"
  },
  {
    "t": "tool",
    "label": "Power",
    "sub": "Unit converters",
    "url": "/convert/power-converter/",
    "kw": "power convert watt horsepower kw hp"
  },
  {
    "t": "tool",
    "label": "Angle",
    "sub": "Unit converters",
    "url": "/convert/angle-converter/",
    "kw": "angle convert degrees radians gradians"
  },
  {
    "t": "tool",
    "label": "Data Storage",
    "sub": "Unit converters",
    "url": "/convert/data-storage-converter/",
    "kw": "data storage convert mb gb tb kb bytes bits"
  },
  {
    "t": "tool",
    "label": "Number Base",
    "sub": "Unit converters",
    "url": "/convert/number-base-converter/",
    "kw": "number base convert binary hex octal decimal base"
  },
  {
    "t": "tool",
    "label": "Roman Numerals",
    "sub": "Unit converters",
    "url": "/convert/roman-numeral-converter/",
    "kw": "roman numerals convert roman numbers convert translator converter"
  },
  {
    "t": "tool",
    "label": "Number to Words",
    "sub": "Unit converters",
    "url": "/convert/number-to-words-converter/",
    "kw": "number to words convert spell numbers currency ordinals"
  },
  {
    "t": "tool",
    "label": "Spin the Wheel",
    "sub": "Fun & random tools",
    "url": "/play/spin-the-wheel/",
    "kw": "spin the wheel play wheel of names random picker decision spinner"
  },
  {
    "t": "tool",
    "label": "Name Picker",
    "sub": "Fun & random tools",
    "url": "/play/random-name-picker/",
    "kw": "name picker play pick name draw raffle winner choose"
  },
  {
    "t": "tool",
    "label": "Team Generator",
    "sub": "Fun & random tools",
    "url": "/play/random-team-generator/",
    "kw": "team generator play split groups teams divide random"
  },
  {
    "t": "tool",
    "label": "Yes or No",
    "sub": "Fun & random tools",
    "url": "/play/yes-or-no/",
    "kw": "yes or no play decision maker random answer wheel"
  },
  {
    "t": "tool",
    "label": "Magic 8 Ball",
    "sub": "Fun & random tools",
    "url": "/play/magic-8-ball/",
    "kw": "magic 8 ball play ask question shake classic answers"
  },
  {
    "t": "tool",
    "label": "Number Generator",
    "sub": "Fun & random tools",
    "url": "/play/random-number-generator/",
    "kw": "number generator play rng pick number range between"
  },
  {
    "t": "tool",
    "label": "Dice Roller",
    "sub": "Fun & random tools",
    "url": "/play/dice-roller/",
    "kw": "dice roller play roll d6 d20 dnd dice virtual"
  },
  {
    "t": "tool",
    "label": "Coin Flip",
    "sub": "Fun & random tools",
    "url": "/play/coin-flip/",
    "kw": "coin flip play heads tails flip coin toss"
  },
  {
    "t": "tool",
    "label": "List Shuffler",
    "sub": "Fun & random tools",
    "url": "/play/random-list-shuffler/",
    "kw": "list shuffler play shuffle randomize order list"
  },
  {
    "t": "tool",
    "label": "Password Generator",
    "sub": "Fun & random tools",
    "url": "/play/password-generator/",
    "kw": "password generator play build strong random live strength meter"
  },
  {
    "t": "tool",
    "label": "Word Generator",
    "sub": "Fun & random tools",
    "url": "/play/random-word-generator/",
    "kw": "word generator play draw words filter length first letter"
  },
  {
    "t": "tool",
    "label": "Meme Generator",
    "sub": "Fun & random tools",
    "url": "/play/meme-generator/",
    "kw": "meme generator play caption top bottom text meme maker image"
  },
  {
    "t": "tool",
    "label": "Typing Test",
    "sub": "Fun & random tools",
    "url": "/play/typing-speed-test/",
    "kw": "typing test play wpm words per minute typing test"
  },
  {
    "t": "tool",
    "label": "Drum Machine",
    "sub": "Fun & random tools",
    "url": "/play/drum-machine/",
    "kw": "drum machine play beat maker pads rhythm sequencer"
  },
  {
    "t": "tool",
    "label": "Bingo Cards",
    "sub": "Fun & random tools",
    "url": "/play/bingo-card-generator/",
    "kw": "bingo cards play make print classic 5x5"
  },
  {
    "t": "tool",
    "label": "Love Calculator",
    "sub": "Fun & random tools",
    "url": "/play/love-calculator/",
    "kw": "love calculator play enter names fun flames compatibility score"
  },
  {
    "t": "tool",
    "label": "My Generation",
    "sub": "Fun & random tools",
    "url": "/play/what-generation-am-i/",
    "kw": "my generation play find birth year cusp notes"
  },
  {
    "t": "tool",
    "label": "Whiteboard",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/whiteboard/",
    "kw": "whiteboard draw whiteboard infinite canvas sketch board idea"
  },
  {
    "t": "tool",
    "label": "Drawing Board",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/drawing-board/",
    "kw": "drawing board draw draw sketch pad doodle freehand paint pencil"
  },
  {
    "t": "tool",
    "label": "Flowchart Maker",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/flowchart-maker/",
    "kw": "flowchart maker draw flowchart flow chart process workflow boxes arrows"
  },
  {
    "t": "tool",
    "label": "Diagram Maker",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/diagram-maker/",
    "kw": "diagram maker draw diagram network architecture chart connectors"
  },
  {
    "t": "tool",
    "label": "Wireframe Tool",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/wireframe-tool/",
    "kw": "wireframe tool draw wireframe mockup ui ux layout low fidelity"
  },
  {
    "t": "tool",
    "label": "Mind Map Maker",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/mind-map-maker/",
    "kw": "mind map maker draw mind map brainstorm nodes branches ideas"
  },
  {
    "t": "tool",
    "label": "Org Chart",
    "sub": "Whiteboard & diagram tools",
    "url": "/draw/org-chart-maker/",
    "kw": "org chart draw type team indented list laid out automatically"
  },
  {
    "t": "tool",
    "label": "Invoice",
    "sub": "Invoice & billing tools",
    "url": "/invoice/invoice-generator/",
    "kw": "invoice invoice make create invoice bill pdf freelance no sign up watermark logo"
  },
  {
    "t": "tool",
    "label": "Receipt",
    "sub": "Invoice & billing tools",
    "url": "/invoice/receipt-generator/",
    "kw": "receipt invoice payment receipt proof paid cash transfer pdf"
  },
  {
    "t": "tool",
    "label": "Quote",
    "sub": "Invoice & billing tools",
    "url": "/invoice/quote-generator/",
    "kw": "quote invoice price quote estimate proposal pdf client"
  },
  {
    "t": "tool",
    "label": "Purchase order",
    "sub": "Invoice & billing tools",
    "url": "/invoice/purchase-order-generator/",
    "kw": "purchase order invoice po purchase order supplier buyer pdf"
  },
  {
    "t": "tool",
    "label": "Signature generator",
    "sub": "Email signature tools",
    "url": "/signature/email-signature-generator/",
    "kw": "signature generator signature email signature maker outlook gmail html copy paste template footer"
  },
  {
    "t": "tool",
    "label": "Signature maker",
    "sub": "Email signature tools",
    "url": "/signature/signature-generator/",
    "kw": "signature maker signature draw type handwriting style download transparent png"
  },
  {
    "t": "tool",
    "label": "3D viewer",
    "sub": "3D model viewers",
    "url": "/3d/3d-model-viewer/",
    "kw": "3d viewer 3d view 3d model glb gltf stl obj ply rotate zoom wireframe screenshot"
  },
  {
    "t": "tool",
    "label": "GLB",
    "sub": "3D model viewers",
    "url": "/3d/glb-viewer/",
    "kw": "glb 3d open glb file gltf binary view inspect mesh"
  },
  {
    "t": "tool",
    "label": "glTF",
    "sub": "3D model viewers",
    "url": "/3d/gltf-viewer/",
    "kw": "gltf 3d open gltf file web 3d view inspect"
  },
  {
    "t": "tool",
    "label": "STL",
    "sub": "3D model viewers",
    "url": "/3d/stl-viewer/",
    "kw": "stl 3d open stl file 3d printing view inspect dimensions"
  },
  {
    "t": "tool",
    "label": "OBJ",
    "sub": "3D model viewers",
    "url": "/3d/obj-viewer/",
    "kw": "obj 3d open obj file view inspect mesh geometry"
  },
  {
    "t": "tool",
    "label": "PLY",
    "sub": "3D model viewers",
    "url": "/3d/ply-viewer/",
    "kw": "ply 3d open ply file scan photogrammetry vertex colour view"
  },
  {
    "t": "tool",
    "label": "Reaction Time",
    "sub": "Brain games & tests",
    "url": "/brain/reaction-time/",
    "kw": "reaction time brain reflex reaction speed ms click test how fast"
  },
  {
    "t": "tool",
    "label": "Aim Trainer",
    "sub": "Brain games & tests",
    "url": "/brain/aim-trainer/",
    "kw": "aim trainer brain mouse aim target click speed accuracy fps warm up"
  },
  {
    "t": "tool",
    "label": "Stroop Test",
    "sub": "Brain games & tests",
    "url": "/brain/stroop-test/",
    "kw": "stroop test brain colour word conflict attention focus stroop effect"
  },
  {
    "t": "tool",
    "label": "Sequence Memory",
    "sub": "Brain games & tests",
    "url": "/brain/sequence-memory/",
    "kw": "sequence memory brain pattern tiles order short term memory level"
  },
  {
    "t": "tool",
    "label": "Number Memory",
    "sub": "Brain games & tests",
    "url": "/brain/number-memory/",
    "kw": "number memory brain digit span remember numbers recall memory"
  },
  {
    "t": "tool",
    "label": "Verbal Memory",
    "sub": "Brain games & tests",
    "url": "/brain/verbal-memory/",
    "kw": "verbal memory brain words seen new recognition memory lives"
  },
  {
    "t": "tool",
    "label": "Visual Memory",
    "sub": "Brain games & tests",
    "url": "/brain/visual-memory/",
    "kw": "visual memory brain grid squares spatial memory remember tiles"
  },
  {
    "t": "tool",
    "label": "Chimp Test",
    "sub": "Brain games & tests",
    "url": "/brain/chimp-test/",
    "kw": "chimp test brain working memory numbers boxes chimpanzee order"
  },
  {
    "t": "tool",
    "label": "Simon",
    "sub": "Brain games & tests",
    "url": "/brain/simon/",
    "kw": "simon brain simon says colours sounds sequence repeat pattern"
  },
  {
    "t": "tool",
    "label": "Dual N-Back",
    "sub": "Brain games & tests",
    "url": "/brain/dual-n-back/",
    "kw": "dual n-back brain n-back working memory training position audio"
  },
  {
    "t": "tool",
    "label": "Schulte Table",
    "sub": "Brain games & tests",
    "url": "/brain/schulte-table/",
    "kw": "schulte table brain grid numbers find order peripheral vision speed reading"
  },
  {
    "t": "tool",
    "label": "Memory Match",
    "sub": "Brain games & tests",
    "url": "/brain/memory-match/",
    "kw": "memory match brain concentration pairs cards flip matching memory"
  },
  {
    "t": "tool",
    "label": "Mental Math",
    "sub": "Brain games & tests",
    "url": "/brain/mental-math-test/",
    "kw": "mental math brain solve many arithmetic problems can seconds"
  },
  {
    "t": "tool",
    "label": "Trail Making",
    "sub": "Brain games & tests",
    "url": "/brain/trail-making-test/",
    "kw": "trail making brain connect dots order numbers letters against clock"
  },
  {
    "t": "tool",
    "label": "Spatial Reasoning",
    "sub": "Brain games & tests",
    "url": "/brain/spatial-reasoning-test/",
    "kw": "spatial reasoning brain rotated shape same mirror image mental rotation challenge"
  },
  {
    "t": "tool",
    "label": "Auditory Reaction",
    "sub": "Brain games & tests",
    "url": "/brain/auditory-reaction-time/",
    "kw": "auditory reaction brain click moment hear beep see reflexes sound milliseconds"
  },
  {
    "t": "tool",
    "label": "Digit Span",
    "sub": "Brain games & tests",
    "url": "/brain/digit-span-test/",
    "kw": "digit span brain digits flash time type back forward backward grows"
  },
  {
    "t": "tool",
    "label": "Corsi Blocks",
    "sub": "Brain games & tests",
    "url": "/brain/corsi-block-test/",
    "kw": "corsi blocks brain watch light tap back order reverse"
  },
  {
    "t": "tool",
    "label": "Time Perception",
    "sub": "Brain games & tests",
    "url": "/brain/time-perception-test/",
    "kw": "time perception brain guess when seconds clock watch see how close"
  },
  {
    "t": "tool",
    "label": "Reading Speed",
    "sub": "Brain games & tests",
    "url": "/brain/reading-speed-test/",
    "kw": "reading speed brain read passage answer couple questions words minute"
  },
  {
    "t": "tool",
    "label": "Countdown Numbers",
    "sub": "Brain games & tests",
    "url": "/brain/countdown-numbers-game/",
    "kw": "countdown numbers brain reach target six number tiles using"
  },
  {
    "t": "tool",
    "label": "Brain Age",
    "sub": "Brain games & tests",
    "url": "/brain/brain-age-test/",
    "kw": "brain age brain four quick challenges combine number can chase"
  },
  {
    "t": "tool",
    "label": "Pitch / Tone-Deaf",
    "sub": "Brain games & tests",
    "url": "/brain/pitch-perception-test/",
    "kw": "pitch / tone-deaf brain hear notes pick higher gap shrinks until reach"
  },
  {
    "t": "tool",
    "label": "Hearing Age",
    "sub": "Brain games & tests",
    "url": "/brain/hearing-age-test/",
    "kw": "hearing age brain find highest pitch can hear see ears match"
  },
  {
    "t": "tool",
    "label": "Color Blindness",
    "sub": "Brain games & tests",
    "url": "/brain/color-blindness-test/",
    "kw": "color blindness brain read number hidden each dotted plate quick red"
  },
  {
    "t": "tool",
    "label": "Peripheral Vision",
    "sub": "Brain games & tests",
    "url": "/brain/peripheral-vision-test/",
    "kw": "peripheral vision brain fix eyes centre catch dots flashing edges"
  },
  {
    "t": "tool",
    "label": "Subitizing",
    "sub": "Brain games & tests",
    "url": "/brain/subitizing-test/",
    "kw": "subitizing brain dots flash moment say how many without counting"
  },
  {
    "t": "tool",
    "label": "Citation Generator",
    "sub": "Student & study tools",
    "url": "/study/citation-generator/",
    "kw": "citation generator study apa mla chicago harvard reference cite bibliography works cited in-text"
  },
  {
    "t": "tool",
    "label": "GPA Calculator",
    "sub": "Student & study tools",
    "url": "/study/gpa-calculator/",
    "kw": "gpa calculator study grade point average college weighted unweighted 4.0"
  },
  {
    "t": "tool",
    "label": "Grade Calculator",
    "sub": "Student & study tools",
    "url": "/study/grade-calculator/",
    "kw": "grade calculator study weighted categories current grade percentage"
  },
  {
    "t": "tool",
    "label": "Final Grade Calculator",
    "sub": "Student & study tools",
    "url": "/study/final-grade-calculator/",
    "kw": "final grade calculator study what do i need on the final exam score required"
  },
  {
    "t": "tool",
    "label": "EZ Grader",
    "sub": "Student & study tools",
    "url": "/study/ez-grader/",
    "kw": "ez grader study questions number wrong percentage letter grade printable chart"
  },
  {
    "t": "tool",
    "label": "Percentage Calculator",
    "sub": "Student & study tools",
    "url": "/study/percentage-calculator/",
    "kw": "percentage calculator study percent of increase decrease change what percent"
  },
  {
    "t": "tool",
    "label": "Flashcards",
    "sub": "Student & study tools",
    "url": "/study/flashcards/",
    "kw": "flashcards study study cards active recall memorise deck quiz"
  },
  {
    "t": "tool",
    "label": "Study Timer",
    "sub": "Student & study tools",
    "url": "/study/study-timer/",
    "kw": "study timer study pomodoro focus break session productivity"
  },
  {
    "t": "tool",
    "label": "In-text Citation",
    "sub": "Student & study tools",
    "url": "/study/in-text-citation/",
    "kw": "in-text citation study parenthetical narrative citations four styles"
  },
  {
    "t": "tool",
    "label": "Annotated Bibliography",
    "sub": "Student & study tools",
    "url": "/study/annotated-bibliography/",
    "kw": "annotated bibliography study formatted references annotations ready copy"
  },
  {
    "t": "tool",
    "label": "Grade Converter",
    "sub": "Student & study tools",
    "url": "/study/grade-converter/",
    "kw": "grade converter study convert letter percentage gpa"
  },
  {
    "t": "tool",
    "label": "Reading Time",
    "sub": "Student & study tools",
    "url": "/study/reading-time-calculator/",
    "kw": "reading time study estimate speaking text"
  },
  {
    "t": "tool",
    "label": "Words to Pages",
    "sub": "Student & study tools",
    "url": "/study/words-to-pages/",
    "kw": "words to pages study estimate word count font spacing"
  },
  {
    "t": "tool",
    "label": "Reading Level",
    "sub": "Student & study tools",
    "url": "/study/reading-level-checker/",
    "kw": "reading level study flesch ease kincaid grade"
  },
  {
    "t": "tool",
    "label": "Group Generator",
    "sub": "Student & study tools",
    "url": "/study/random-group-generator/",
    "kw": "group generator study split list names fair groups"
  },
  {
    "t": "tool",
    "label": "Study Planner",
    "sub": "Student & study tools",
    "url": "/study/study-planner/",
    "kw": "study planner study turn subjects dates revision schedule"
  },
  {
    "t": "tool",
    "label": "Cornell Notes Template",
    "sub": "Student & study tools",
    "url": "/study/cornell-notes-template/",
    "kw": "cornell notes template study printable cue column area summary bar ready print"
  },
  {
    "t": "tool",
    "label": "Assignment Tracker",
    "sub": "Student & study tools",
    "url": "/study/assignment-tracker/",
    "kw": "assignment tracker study printable subject due date priority done box"
  },
  {
    "t": "tool",
    "label": "Semester Planner",
    "sub": "Student & study tools",
    "url": "/study/semester-planner/",
    "kw": "semester planner study printable course week grid whole term page"
  },
  {
    "t": "tool",
    "label": "Reading Log",
    "sub": "Student & study tools",
    "url": "/study/reading-log/",
    "kw": "reading log study printable date title author pages rating notes"
  },
  {
    "t": "tool",
    "label": "Moving Checklist",
    "sub": "Student & study tools",
    "url": "/study/moving-checklist/",
    "kw": "moving checklist study printable real tasks weeks out after move"
  },
  {
    "t": "tool",
    "label": "Age",
    "sub": "Date calculators",
    "url": "/date/age-calculator/",
    "kw": "age date how old exact age years months days birthday"
  },
  {
    "t": "tool",
    "label": "Date Difference",
    "sub": "Date calculators",
    "url": "/date/date-difference-calculator/",
    "kw": "date difference date days between two dates duration how many days"
  },
  {
    "t": "tool",
    "label": "Days Until",
    "sub": "Date calculators",
    "url": "/date/days-until-calculator/",
    "kw": "days until date countdown to date how many days until event"
  },
  {
    "t": "tool",
    "label": "Birthday Countdown",
    "sub": "Date calculators",
    "url": "/date/birthday-countdown/",
    "kw": "birthday countdown date days until next age turning"
  },
  {
    "t": "tool",
    "label": "Countdown Timer",
    "sub": "Date calculators",
    "url": "/date/countdown-timer/",
    "kw": "countdown timer date live days hours minutes seconds event embed code"
  },
  {
    "t": "tool",
    "label": "Days Since",
    "sub": "Date calculators",
    "url": "/date/days-since-counter/",
    "kw": "days since date live count years months weeks date embed code"
  },
  {
    "t": "tool",
    "label": "Half-Birthday",
    "sub": "Date calculators",
    "url": "/date/half-birthday-calculator/",
    "kw": "half-birthday date exact six months days until next"
  },
  {
    "t": "tool",
    "label": "Add / Subtract",
    "sub": "Date calculators",
    "url": "/date/add-subtract-days/",
    "kw": "add / subtract date date plus minus days weeks months from date"
  },
  {
    "t": "tool",
    "label": "Business Days",
    "sub": "Date calculators",
    "url": "/date/business-days-calculator/",
    "kw": "business days date working days weekdays between dates workdays"
  },
  {
    "t": "tool",
    "label": "Time Duration",
    "sub": "Date calculators",
    "url": "/date/time-duration-calculator/",
    "kw": "time duration date hours minutes times overnight aware"
  },
  {
    "t": "tool",
    "label": "Military Time",
    "sub": "Date calculators",
    "url": "/date/military-time-converter/",
    "kw": "military time date convert hour standard back"
  },
  {
    "t": "tool",
    "label": "Week Number",
    "sub": "Date calculators",
    "url": "/date/week-number-calculator/",
    "kw": "week number date iso week number what week of the year"
  },
  {
    "t": "tool",
    "label": "Day of Week",
    "sub": "Date calculators",
    "url": "/date/day-of-week-calculator/",
    "kw": "day of week date what day was weekday of any date"
  },
  {
    "t": "tool",
    "label": "Days in Month",
    "sub": "Date calculators",
    "url": "/date/days-in-month/",
    "kw": "days in month date how many leap year aware"
  },
  {
    "t": "tool",
    "label": "Leap Year",
    "sub": "Date calculators",
    "url": "/date/leap-year-calculator/",
    "kw": "leap year date check list next previous years"
  },
  {
    "t": "tool",
    "label": "Day of Year",
    "sub": "Date calculators",
    "url": "/date/day-of-year/",
    "kw": "day of year date ordinal number days left"
  },
  {
    "t": "tool",
    "label": "Year Progress",
    "sub": "Date calculators",
    "url": "/date/year-progress/",
    "kw": "year progress date how much has passed live percentage bar"
  },
  {
    "t": "tool",
    "label": "Zodiac Sign",
    "sub": "Date calculators",
    "url": "/date/zodiac-sign-calculator/",
    "kw": "zodiac sign date western star element ruling planet birth date"
  },
  {
    "t": "tool",
    "label": "Chinese Zodiac",
    "sub": "Date calculators",
    "url": "/date/chinese-zodiac/",
    "kw": "chinese zodiac date animal element polarity birth year"
  },
  {
    "t": "tool",
    "label": "Moon Phase",
    "sub": "Date calculators",
    "url": "/date/moon-phase-calculator/",
    "kw": "moon phase date age illumination date"
  },
  {
    "t": "tool",
    "label": "Pet Age",
    "sub": "Date calculators",
    "url": "/date/pet-age-calculator/",
    "kw": "pet age date convert dog cat years human modern breed size"
  },
  {
    "t": "tool",
    "label": "Scientific",
    "sub": "Math calculators",
    "url": "/math/scientific-calculator/",
    "kw": "scientific math sin cos tan log ln power factorial online calculator"
  },
  {
    "t": "tool",
    "label": "Percentage",
    "sub": "Math calculators",
    "url": "/math/percentage-calculator/",
    "kw": "percentage math percent of increase decrease change what percent"
  },
  {
    "t": "tool",
    "label": "Average",
    "sub": "Math calculators",
    "url": "/math/average-calculator/",
    "kw": "average math mean median mode range standard deviation stats"
  },
  {
    "t": "tool",
    "label": "Fraction",
    "sub": "Math calculators",
    "url": "/math/fraction-calculator/",
    "kw": "fraction math add subtract multiply divide fractions simplify mixed"
  },
  {
    "t": "tool",
    "label": "Ratio",
    "sub": "Math calculators",
    "url": "/math/ratio-calculator/",
    "kw": "ratio math simplify solve proportion scale ratios"
  },
  {
    "t": "tool",
    "label": "Equation",
    "sub": "Math calculators",
    "url": "/math/equation-solver/",
    "kw": "equation math linear quadratic roots solve for x discriminant"
  },
  {
    "t": "tool",
    "label": "LCM & GCD",
    "sub": "Math calculators",
    "url": "/math/lcm-gcd-calculator/",
    "kw": "lcm & gcd math least common multiple greatest common divisor factor"
  },
  {
    "t": "tool",
    "label": "Quadratic",
    "sub": "Math calculators",
    "url": "/math/quadratic-formula/",
    "kw": "quadratic math roots discriminant complex"
  },
  {
    "t": "tool",
    "label": "Standard deviation",
    "sub": "Math calculators",
    "url": "/math/standard-deviation-calculator/",
    "kw": "standard deviation math sample population variance mean"
  },
  {
    "t": "tool",
    "label": "Combinations",
    "sub": "Math calculators",
    "url": "/math/combination-permutation/",
    "kw": "combinations math ncr npr permutations exact big"
  },
  {
    "t": "tool",
    "label": "Factorial",
    "sub": "Math calculators",
    "url": "/math/factorial-calculator/",
    "kw": "factorial math compute exactly every digit even large"
  },
  {
    "t": "tool",
    "label": "Prime factors",
    "sub": "Math calculators",
    "url": "/math/prime-factorization/",
    "kw": "prime factors math factor tree exponent form"
  },
  {
    "t": "tool",
    "label": "Exponent",
    "sub": "Math calculators",
    "url": "/math/exponent-calculator/",
    "kw": "exponent math base power negative fractional too"
  },
  {
    "t": "tool",
    "label": "Scientific notation",
    "sub": "Math calculators",
    "url": "/math/scientific-notation-converter/",
    "kw": "scientific notation math convert decimal both ways"
  },
  {
    "t": "tool",
    "label": "Matrix",
    "sub": "Math calculators",
    "url": "/math/matrix-calculator/",
    "kw": "matrix math add multiply determinant inverse transpose"
  },
  {
    "t": "tool",
    "label": "Calendar",
    "sub": "Printables",
    "url": "/print/printable-calendar/",
    "kw": "calendar print monthly yearly calendar pdf print 2026 blank"
  },
  {
    "t": "tool",
    "label": "Weekly Planner",
    "sub": "Printables",
    "url": "/print/weekly-planner/",
    "kw": "weekly planner print planner schedule daily week printable pdf"
  },
  {
    "t": "tool",
    "label": "Daily Planner",
    "sub": "Printables",
    "url": "/print/daily-planner/",
    "kw": "daily planner print hourly schedule list notes"
  },
  {
    "t": "tool",
    "label": "Monthly Planner",
    "sub": "Printables",
    "url": "/print/monthly-planner/",
    "kw": "monthly planner print roomy month grid can write"
  },
  {
    "t": "tool",
    "label": "Planner Builder",
    "sub": "Printables",
    "url": "/print/digital-planner-generator/",
    "kw": "planner builder print build custom daily weekly own sections"
  },
  {
    "t": "tool",
    "label": "Meeting Notes",
    "sub": "Printables",
    "url": "/print/meeting-notes-template/",
    "kw": "meeting notes print title attendees agenda action items page"
  },
  {
    "t": "tool",
    "label": "Student Planner",
    "sub": "Printables",
    "url": "/print/student-planner/",
    "kw": "student planner print weekly classes assignments study time"
  },
  {
    "t": "tool",
    "label": "Teacher Planner",
    "sub": "Printables",
    "url": "/print/teacher-planner/",
    "kw": "teacher planner print lesson planning grid periods day notes"
  },
  {
    "t": "tool",
    "label": "Graph Paper",
    "sub": "Printables",
    "url": "/print/graph-paper/",
    "kw": "graph paper print grid squared paper mm pdf print to scale"
  },
  {
    "t": "tool",
    "label": "Lined Paper",
    "sub": "Printables",
    "url": "/print/lined-paper/",
    "kw": "lined paper print ruled college dot grid isometric writing paper pdf"
  },
  {
    "t": "tool",
    "label": "Isometric Paper",
    "sub": "Printables",
    "url": "/print/isometric-graph-paper/",
    "kw": "isometric paper print triangular degree grid drawing"
  },
  {
    "t": "tool",
    "label": "Handwriting Paper",
    "sub": "Printables",
    "url": "/print/handwriting-practice-paper/",
    "kw": "handwriting paper print dashed mid line rows letter"
  },
  {
    "t": "tool",
    "label": "Staff Paper",
    "sub": "Printables",
    "url": "/print/music-staff-paper/",
    "kw": "staff paper print blank staves single grand"
  },
  {
    "t": "tool",
    "label": "Gift Wrap",
    "sub": "Printables",
    "url": "/print/gift-wrap-calculator/",
    "kw": "gift wrap print exact sheet size box cut diagram"
  },
  {
    "t": "tool",
    "label": "To-Do List",
    "sub": "Printables",
    "url": "/print/to-do-list/",
    "kw": "to-do list print checklist printable tasks pdf"
  },
  {
    "t": "tool",
    "label": "Flashcards",
    "sub": "Printables",
    "url": "/print/flashcard-pdf/",
    "kw": "flashcards print study cards cut out front back pdf print"
  },
  {
    "t": "tool",
    "label": "Certificate",
    "sub": "Printables",
    "url": "/print/printable-certificate/",
    "kw": "certificate print award certificate template print pdf"
  },
  {
    "t": "tool",
    "label": "Times Table",
    "sub": "Printables",
    "url": "/print/multiplication-chart/",
    "kw": "times table print grid size set"
  },
  {
    "t": "tool",
    "label": "Habit Tracker",
    "sub": "Printables",
    "url": "/print/habit-tracker/",
    "kw": "habit tracker print habits down side box each day"
  },
  {
    "t": "tool",
    "label": "Chore Chart",
    "sub": "Printables",
    "url": "/print/chore-chart/",
    "kw": "chore chart print chores names day ready tick off"
  },
  {
    "t": "tool",
    "label": "Life in Weeks",
    "sub": "Printables",
    "url": "/print/life-in-weeks/",
    "kw": "life in weeks print whole grid lived remaining"
  },
  {
    "t": "tool",
    "label": "Dopamine Menu",
    "sub": "Printables",
    "url": "/print/dopamine-menu-builder/",
    "kw": "dopamine menu print activities starters mains sides desserts"
  },
  {
    "t": "tool",
    "label": "Task Breakdown",
    "sub": "Printables",
    "url": "/print/task-breakdown-tool/",
    "kw": "task breakdown print split big ordered subtasks print list"
  },
  {
    "t": "tool",
    "label": "Body Doubling",
    "sub": "Printables",
    "url": "/print/body-doubling-timer/",
    "kw": "body doubling print focus work break presets sessions"
  },
  {
    "t": "tool",
    "label": "Time Visualizer",
    "sub": "Printables",
    "url": "/print/time-blindness-visualizer/",
    "kw": "time visualizer print shrinking pie clock makes visible"
  },
  {
    "t": "tool",
    "label": "Eisenhower Matrix",
    "sub": "Printables",
    "url": "/print/eisenhower-matrix/",
    "kw": "eisenhower matrix print sort tasks four urgent important boxes"
  },
  {
    "t": "tool",
    "label": "Cups to Grams",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/cups-to-grams-converter/",
    "kw": "cups to grams cook flour sugar butter ingredient weight measure baking"
  },
  {
    "t": "tool",
    "label": "Butter",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/butter-converter/",
    "kw": "butter cook sticks cups tablespoons grams ounces butter"
  },
  {
    "t": "tool",
    "label": "Recipe Scaler",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/recipe-scaler/",
    "kw": "recipe scaler cook scale servings double halve multiply recipe"
  },
  {
    "t": "tool",
    "label": "Oven Temperature",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/oven-temperature-converter/",
    "kw": "oven temperature cook celsius fahrenheit gas mark fan convection"
  },
  {
    "t": "tool",
    "label": "Gas Mark",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/gas-mark-converter/",
    "kw": "gas mark cook fan oven chart"
  },
  {
    "t": "tool",
    "label": "Grill Temperature",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/grill-temperature-converter/",
    "kw": "grill temperature cook bbq heat across gas mark levels"
  },
  {
    "t": "tool",
    "label": "Air Fryer",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/air-fryer-converter/",
    "kw": "air fryer cook oven to air fryer time temperature convert"
  },
  {
    "t": "tool",
    "label": "Baking Pan",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/baking-pan-converter/",
    "kw": "baking pan cook pan size round square area swap tin"
  },
  {
    "t": "tool",
    "label": "Substitutions",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/ingredient-substitutions/",
    "kw": "substitutions cook swap replace egg buttermilk baking powder substitute"
  },
  {
    "t": "tool",
    "label": "Meat Temperature",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/meat-temperature-chart/",
    "kw": "meat temperature cook safe doneness internal temps every"
  },
  {
    "t": "tool",
    "label": "Pizza Dough",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/pizza-dough-calculator/",
    "kw": "pizza dough cook flour water salt yeast balls hydration"
  },
  {
    "t": "tool",
    "label": "Coffee Ratio",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/coffee-to-water-ratio/",
    "kw": "coffee ratio cook amounts every brew"
  },
  {
    "t": "tool",
    "label": "Rice Ratio",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/rice-to-water-ratio/",
    "kw": "rice ratio cook right white brown basmati"
  },
  {
    "t": "tool",
    "label": "Turkey Time",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/turkey-cooking-time/",
    "kw": "turkey time cook roast weight stuffed unstuffed safe temp"
  },
  {
    "t": "tool",
    "label": "Tbsp to Cups",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/tablespoons-to-cups/",
    "kw": "tbsp to cups cook convert teaspoons ounces both ways"
  },
  {
    "t": "tool",
    "label": "ml to Cups",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/ml-to-cups/",
    "kw": "ml to cups cook convert metric imperial both ways"
  },
  {
    "t": "tool",
    "label": "Slow Cooker",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/slow-cooker-converter/",
    "kw": "slow cooker cook oven time low high"
  },
  {
    "t": "tool",
    "label": "Party Drinks",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/party-drink-calculator/",
    "kw": "party drinks cook beers wine spirits ice buy guests hours"
  },
  {
    "t": "tool",
    "label": "Kitchen Chart",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/kitchen-conversion-chart/",
    "kw": "kitchen chart cook spoons cups grams oven temps printable page"
  },
  {
    "t": "tool",
    "label": "Oven Temp Chart",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/oven-temperature-chart/",
    "kw": "oven temp chart cook printable fan gas mark side ready print"
  },
  {
    "t": "tool",
    "label": "Air Fryer Times",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/air-fryer-cooking-times-chart/",
    "kw": "air fryer times cook printable temps chicken fries fish veg frozen food"
  },
  {
    "t": "tool",
    "label": "Baking Swaps",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/baking-substitutions-chart/",
    "kw": "baking swaps cook printable eggs buttermilk powder ratios"
  },
  {
    "t": "tool",
    "label": "Instant Pot Times",
    "sub": "Cooking & kitchen tools",
    "url": "/cook/instant-pot-cooking-times-chart/",
    "kw": "instant pot times cook printable pressure cook rice beans meat veg eggs"
  },
  {
    "t": "tool",
    "label": "Sudoku",
    "sub": "Browser games",
    "url": "/game/sudoku/",
    "kw": "sudoku games number puzzle play solver generator easy hard"
  },
  {
    "t": "tool",
    "label": "Minesweeper",
    "sub": "Browser games",
    "url": "/game/minesweeper/",
    "kw": "minesweeper games mines flags grid classic puzzle game"
  },
  {
    "t": "tool",
    "label": "Connect Four",
    "sub": "Browser games",
    "url": "/game/connect-four/",
    "kw": "connect four games four in a row vs ai drop disc game"
  },
  {
    "t": "tool",
    "label": "2048",
    "sub": "Browser games",
    "url": "/game/2048/",
    "kw": "2048 games tile slide merge number puzzle game"
  },
  {
    "t": "tool",
    "label": "Memory Match",
    "sub": "Browser games",
    "url": "/game/memory-match/",
    "kw": "memory match games concentration pairs cards flip matching game"
  },
  {
    "t": "tool",
    "label": "Tic-Tac-Toe",
    "sub": "Browser games",
    "url": "/game/tic-tac-toe/",
    "kw": "tic-tac-toe games noughts crosses vs ai unbeatable xo"
  },
  {
    "t": "tool",
    "label": "Word Search",
    "sub": "Browser games",
    "url": "/game/word-search/",
    "kw": "word search games word find puzzle generator printable custom"
  },
  {
    "t": "tool",
    "label": "Solitaire",
    "sub": "Browser games",
    "url": "/game/solitaire/",
    "kw": "solitaire games classic klondike draw three"
  },
  {
    "t": "tool",
    "label": "Checkers",
    "sub": "Browser games",
    "url": "/game/checkers/",
    "kw": "checkers games forced capture rules computer friend"
  },
  {
    "t": "tool",
    "label": "Snake",
    "sub": "Browser games",
    "url": "/game/snake/",
    "kw": "snake games eat grow beat best score"
  },
  {
    "t": "tool",
    "label": "Block Puzzle",
    "sub": "Browser games",
    "url": "/game/block-puzzle/",
    "kw": "block puzzle games stack falling shapes clear lines"
  },
  {
    "t": "tool",
    "label": "Word Guess",
    "sub": "Browser games",
    "url": "/game/word-guess/",
    "kw": "word guess games crack hidden six tries"
  },
  {
    "t": "tool",
    "label": "Hangman",
    "sub": "Browser games",
    "url": "/game/hangman/",
    "kw": "hangman games guess word category letter"
  },
  {
    "t": "tool",
    "label": "Nonogram",
    "sub": "Browser games",
    "url": "/game/nonogram/",
    "kw": "nonogram games solve clues reveal hidden picture"
  },
  {
    "t": "tool",
    "label": "Crossword Maker",
    "sub": "Browser games",
    "url": "/game/crossword-maker/",
    "kw": "crossword maker games turn words clues printable puzzle crosswords free"
  },
  {
    "t": "tool",
    "label": "Token Counter",
    "sub": "AI cost calculators",
    "url": "/ai/ai-token-counter/",
    "kw": "token counter ai paste text see estimated count characters words input"
  },
  {
    "t": "tool",
    "label": "LLM Cost Calculator",
    "sub": "AI cost calculators",
    "url": "/ai/llm-cost-calculator/",
    "kw": "llm cost calculator ai price single api call whole batch pick model"
  },
  {
    "t": "tool",
    "label": "Meeting Cost",
    "sub": "AI cost calculators",
    "url": "/ai/meeting-cost-calculator/",
    "kw": "meeting cost ai put dollar figure attendees average pay duration live"
  },
  {
    "t": "tool",
    "label": "Chatbot Cost",
    "sub": "AI cost calculators",
    "url": "/ai/ai-chatbot-cost-calculator/",
    "kw": "chatbot cost ai work out monthly yearly api bill daily messages"
  },
  {
    "t": "tool",
    "label": "GPU Cost",
    "sub": "AI cost calculators",
    "url": "/ai/ai-gpu-cost-calculator/",
    "kw": "gpu cost ai estimate cloud wall clock hours count price hour"
  },
  {
    "t": "tool",
    "label": "Model Comparison",
    "sub": "AI cost calculators",
    "url": "/ai/ai-model-comparison/",
    "kw": "model comparison ai sort filter llms input price output context window"
  },
  {
    "t": "tool",
    "label": "Plus vs API",
    "sub": "AI cost calculators",
    "url": "/ai/chatgpt-plus-vs-api-calculator/",
    "kw": "plus vs api ai compare flat subscription against metered cost find break"
  },
  {
    "t": "tool",
    "label": "Embedding Cost",
    "sub": "AI cost calculators",
    "url": "/ai/embedding-cost-calculator/",
    "kw": "embedding cost ai price job vector storage number texts tokens each"
  },
  {
    "t": "tool",
    "label": "Fine-Tuning Cost",
    "sub": "AI cost calculators",
    "url": "/ai/fine-tuning-cost-calculator/",
    "kw": "fine-tuning cost ai estimate llm training tokens epochs million rate"
  },
  {
    "t": "tool",
    "label": "Prompt Token Estimator",
    "sub": "AI cost calculators",
    "url": "/ai/prompt-token-estimator/",
    "kw": "prompt token estimator ai estimate size cost before call api live type"
  },
  {
    "t": "tool",
    "label": "Context Window Planner",
    "sub": "AI cost calculators",
    "url": "/ai/context-window-planner/",
    "kw": "context window planner ai see system docs history reply fill model live"
  },
  {
    "t": "tool",
    "label": "Rate Limit Calculator",
    "sub": "AI cost calculators",
    "url": "/ai/ai-rate-limit-calculator/",
    "kw": "rate limit calculator ai turn rpm tpm limits request size live headroom"
  },
  {
    "t": "tool",
    "label": "Image Token Calculator",
    "sub": "AI cost calculators",
    "url": "/ai/image-token-calculator/",
    "kw": "image token calculator ai count input tokens cost gpt vision dimensions preset"
  },
  {
    "t": "tool",
    "label": "AI ROI Calculator",
    "sub": "AI cost calculators",
    "url": "/ai/ai-roi-calculator/",
    "kw": "ai roi calculator ai weigh cost against hours saved live percentage payback"
  },
  {
    "t": "tool",
    "label": "Spending Forecast",
    "sub": "AI cost calculators",
    "url": "/ai/ai-spending-forecast/",
    "kw": "spending forecast ai project monthly spend forward current bill growth rate"
  },
  {
    "t": "tool",
    "label": "Dataset Size",
    "sub": "AI cost calculators",
    "url": "/ai/dataset-size-calculator/",
    "kw": "dataset size ai turn rows average length estimated token count storage"
  },
  {
    "t": "tool",
    "label": "AI Glossary",
    "sub": "AI cost calculators",
    "url": "/ai/ai-glossary/",
    "kw": "ai glossary ai search plain english definitions llm terms tokens rag"
  },
  {
    "t": "tool",
    "label": "Readability Checker",
    "sub": "AI cost calculators",
    "url": "/ai/ai-readability-checker/",
    "kw": "readability checker ai score output text flesch reading ease grade level"
  },
  {
    "t": "tool",
    "label": "Agent Cost",
    "sub": "AI cost calculators",
    "url": "/ai/ai-agent-conversation-cost-calculator/",
    "kw": "agent cost ai estimate multi turn showing how resent history makes"
  },
  {
    "t": "tool",
    "label": "Coding Tools",
    "sub": "AI cost calculators",
    "url": "/ai/ai-coding-cost-calculator/",
    "kw": "coding tools ai compare cursor copilot claude code raw api costs"
  },
  {
    "t": "tool",
    "label": "Cost Per User",
    "sub": "AI cost calculators",
    "url": "/ai/ai-cost-per-user-calculator/",
    "kw": "cost per user ai work out monthly margin against charge know unit"
  },
  {
    "t": "tool",
    "label": "AI Subscriptions",
    "sub": "AI cost calculators",
    "url": "/ai/ai-subscription-cost-calculator/",
    "kw": "ai subscriptions ai add chatgpt claude pro cursor every other plan"
  },
  {
    "t": "tool",
    "label": "AI vs Human",
    "sub": "AI cost calculators",
    "url": "/ai/ai-vs-human-writing-calculator/",
    "kw": "ai vs human ai compare monthly cost editing against writer overhead made"
  },
  {
    "t": "tool",
    "label": "Switch Savings",
    "sub": "AI cost calculators",
    "url": "/ai/model-switch-savings-calculator/",
    "kw": "switch savings ai compare models own traffic see monthly yearly cost"
  },
  {
    "t": "tool",
    "label": "Caching Savings",
    "sub": "AI cost calculators",
    "url": "/ai/prompt-caching-savings-calculator/",
    "kw": "caching savings ai work out how much batch api discount cut"
  },
  {
    "t": "tool",
    "label": "Reasoning Cost",
    "sub": "AI cost calculators",
    "url": "/ai/reasoning-token-cost-calculator/",
    "kw": "reasoning cost ai estimate hidden thinking tokens model burns they add"
  },
  {
    "t": "tool",
    "label": "Self-Host vs API",
    "sub": "AI cost calculators",
    "url": "/ai/self-host-vs-api-calculator/",
    "kw": "self-host vs api ai compare bill against renting gpus see monthly token"
  },
  {
    "t": "tool",
    "label": "Voice Agent",
    "sub": "AI cost calculators",
    "url": "/ai/voice-agent-cost-calculator/",
    "kw": "voice agent ai add speech text llm see costs minute call"
  },
  {
    "t": "tool",
    "label": "AI Footprint",
    "sub": "AI cost calculators",
    "url": "/ai/ai-carbon-footprint-calculator/",
    "kw": "ai footprint ai estimate yearly energy water prompts relatable comparisons"
  },
  {
    "t": "tool",
    "label": "AI Writing Signals",
    "sub": "AI cost calculators",
    "url": "/ai/ai-writing-heuristic-checker/",
    "kw": "ai writing signals ai count surface patterns common dashes stock vocabulary low"
  },
  {
    "t": "tool",
    "label": "Doc Tokens",
    "sub": "AI cost calculators",
    "url": "/ai/document-token-cost-estimator/",
    "kw": "doc tokens ai estimate how many holds costs send pasted text"
  },
  {
    "t": "tool",
    "label": "LLM Speed",
    "sub": "AI cost calculators",
    "url": "/ai/llm-speed-calculator/",
    "kw": "llm speed ai turn model tokens second rate time first token"
  },
  {
    "t": "tool",
    "label": "Quant Size",
    "sub": "AI cost calculators",
    "url": "/ai/quantization-size-calculator/",
    "kw": "quant size ai estimate gguf file vram cache quantized local llm"
  },
  {
    "t": "page",
    "label": "All tools",
    "sub": "Page",
    "url": "/tools/",
    "kw": "all tools tools"
  },
  {
    "t": "page",
    "label": "Privacy you can verify",
    "sub": "Page",
    "url": "/proof/",
    "kw": "privacy you can verify"
  },
  {
    "t": "page",
    "label": "About",
    "sub": "Page",
    "url": "/about/",
    "kw": "about"
  },
  {
    "t": "page",
    "label": "Contact",
    "sub": "Page",
    "url": "/contact/",
    "kw": "contact"
  },
  {
    "t": "tool",
    "label": "Lyric Video Generator",
    "sub": "Video tools · Kinetic reels & phonk slideshows",
    "url": "/video/lyric-video-generator/",
    "kw": "lyric video generator kinetic audio slideshow phonk reel word flash text cutout mask subtitles captions"
  },
  {
    "t": "tool",
    "label": "Flappy Bird",
    "sub": "Browser games",
    "url": "/game/flappy-bird/",
    "kw": "flappy bird arcade flap fly dodge pipes score honeybee bee tap space"
  },
  {
    "t": "tool",
    "label": "Brick Breaker",
    "sub": "Browser games",
    "url": "/game/brick-breaker/",
    "kw": "brick breaker breakout arcade paddle ball smash bounce blocks points"
  },
  {
    "t": "tool",
    "label": "Chmod Calculator",
    "sub": "Developer & network",
    "url": "/dev/chmod-calculator/",
    "kw": "chmod calculator linux permissions octal symbolic rwx 755 644 unix"
  },
  {
    "t": "tool",
    "label": "AES Encrypt & Decrypt",
    "sub": "Developer & network",
    "url": "/dev/aes-encrypt-decrypt/",
    "kw": "aes encrypt decrypt 256 gcm cryptography webcrypto secret passphrase"
  },
  {
    "t": "tool",
    "label": "PX to REM Converter",
    "sub": "Developer & network",
    "url": "/dev/px-to-rem-converter/",
    "kw": "px to rem converter css font size responsive unit em"
  },
  {
    "t": "tool",
    "label": "String Escape / Unescape",
    "sub": "Developer & network",
    "url": "/dev/string-escape-unescape/",
    "kw": "string escape unescape json html entities url sql quotes"
  },
  {
    "t": "tool",
    "label": "HTTP Status Code Reference",
    "sub": "Developer & network",
    "url": "/dev/http-status-codes/",
    "kw": "http status codes 200 404 429 500 502 reference api rest"
  },
  {
    "t": "tool",
    "label": "SSH Key Generator",
    "sub": "Developer & network",
    "url": "/dev/ssh-key-generator/",
    "kw": "ssh key generator ed25519 ecdsa pem public private keypair fingerprint"
  },
  {
    "t": "tool",
    "label": ".gitignore Generator",
    "sub": "Developer & network",
    "url": "/dev/gitignore-generator/",
    "kw": "gitignore generator node python nextjs docker git ignore template"
  },
  {
    "t": "tool",
    "label": "SemVer Calculator & Range Tester",
    "sub": "Developer & network",
    "url": "/dev/semver-checker/",
    "kw": "semver semantic versioning range tester npm compare version"
  },
  {
    "t": "tool",
    "label": "JWT Generator & Signer",
    "sub": "Developer & network",
    "url": "/dev/jwt-generator/",
    "kw": "jwt generator signer hs256 hs512 token json web token"
  },
  {
    "t": "tool",
    "label": "JSON Diff & Compare",
    "sub": "Developer & network",
    "url": "/dev/json-diff/",
    "kw": "json diff compare objects structural difference"
  },
  {
    "t": "tool",
    "label": "SVG to CSS Data URI",
    "sub": "Developer & network",
    "url": "/dev/svg-to-css/",
    "kw": "svg to css data uri background image encoder"
  },
  {
    "t": "tool",
    "label": "Password Strength Checker",
    "sub": "Developer & network",
    "url": "/dev/password-strength-checker/",
    "kw": "password strength checker entropy bits security offline"
  },
  {
    "t": "tool",
    "label": "Bitwise & Programmer Calculator",
    "sub": "Developer & network",
    "url": "/dev/bitwise-calculator/",
    "kw": "bitwise calculator programmer hex binary xor and or shift"
  },
  {
    "t": "tool",
    "label": ".env to JSON Converter",
    "sub": "Developer & network",
    "url": "/dev/env-to-json/",
    "kw": "env to json dotenv converter environment variables"
  },
  {
    "t": "tool",
    "label": "Watermark Finder",
    "sub": "Image tools",
    "url": "/image/watermark-finder/",
    "kw": "watermark finder detect hidden invisible steganography c2pa metadata inspector"
  },
  {
    "t": "tool",
    "label": "Dino Runner",
    "sub": "Browser games",
    "url": "/game/dino-runner/",
    "kw": "dino runner endless jump obstacle arcade game"
  },
  {
    "t": "tool",
    "label": "Paddles Arcade",
    "sub": "Browser games",
    "url": "/game/paddles/",
    "kw": "paddles pong arcade 2 player ball game"
  },
  {
    "t": "tool",
    "label": "Space Dodger",
    "sub": "Browser games",
    "url": "/game/space-dodger/",
    "kw": "space dodger asteroid arcade ship game"
  },
  {
    "t": "tool",
    "label": "Color Flood",
    "sub": "Browser games",
    "url": "/game/color-flood/",
    "kw": "color flood puzzle brain board game"
  },
  {
    "t": "tool",
    "label": "Lights Out",
    "sub": "Browser games",
    "url": "/game/lights-out/",
    "kw": "lights out toggle grid puzzle brain game"
  },
  {
    "t": "tool",
    "label": "15 Sliding Puzzle",
    "sub": "Browser games",
    "url": "/game/sliding-puzzle/",
    "kw": "15 sliding puzzle number tiles brain game"
  },
  {
    "t": "tool",
    "label": "Color Sequence",
    "sub": "Browser games",
    "url": "/game/color-sequence/",
    "kw": "color sequence simon memory tone game"
  },
  {
    "t": "tool",
    "label": "Tower of Hanoi",
    "sub": "Browser games",
    "url": "/game/tower-of-hanoi/",
    "kw": "tower of hanoi disks logic puzzle game"
  },
  {
    "t": "tool",
    "label": "Flip Grid",
    "sub": "Browser games",
    "url": "/game/flip-grid/",
    "kw": "flip grid reversi othello strategy board game"
  },
  {
    "t": "tool",
    "label": "Target Tap",
    "sub": "Browser games",
    "url": "/game/target-tap/",
    "kw": "target tap aim reflex speed grid game"
  },
  {
    "t": "tool",
    "label": "Brand Color System Builder",
    "sub": "Brand name tools",
    "url": "/brand/brand-color-palette-generator/",
    "kw": "brand color system builder brand color palette generator generate wcag-checked 5-token brand palettes (primary, secondary, accent, surface, ink) with css & tail"
  },
  {
    "t": "tool",
    "label": "Brand Font Pairing Studio",
    "sub": "Brand name tools",
    "url": "/brand/brand-font-pairing-studio/",
    "kw": "brand font pairing studio brand font pairing studio preview display + body + mono typography pairings on a live modular type scale and copy ready-to-use css."
  },
  {
    "t": "tool",
    "label": "Brand & Startup Name Generator",
    "sub": "Brand name tools",
    "url": "/brand/brand-name-generator/",
    "kw": "brand & startup name generator brand name generator generate short, pronounceable, brandable company and product names from keywords and naming styles."
  },
  {
    "t": "tool",
    "label": "1-Page Brand Kit & Voice Guide",
    "sub": "Brand name tools",
    "url": "/brand/brand-voice-style-guide/",
    "kw": "1-page brand kit & voice guide brand voice style guide compile a shareable markdown & html brand style guide with mission, voice pillars, palette tokens, and co"
  },
  {
    "t": "tool",
    "label": "Instant Domain Matrix Checker",
    "sub": "Brand name tools",
    "url": "/brand/domain-availability-checker/",
    "kw": "instant domain matrix checker domain availability checker inspect .com, .io, .ai, .co, .dev, .app, and .live domain formats, length scores, and live dns status."
  },
  {
    "t": "tool",
    "label": "Minimal SVG Logo & Monogram Maker",
    "sub": "Brand name tools",
    "url": "/brand/minimal-logo-mark-maker/",
    "kw": "minimal svg logo & monogram maker minimal logo mark maker design clean geometric brand marks and monograms in your browser and export crisp vector svg or png."
  },
  {
    "t": "tool",
    "label": "Social Handle Consistency Checker",
    "sub": "Brand name tools",
    "url": "/brand/social-handle-checker/",
    "kw": "social handle consistency checker social handle checker check username rules, character limits, and direct profile urls across github, x, instagram, youtube, an"
  },
  {
    "t": "tool",
    "label": "Tagline & Value-Prop Generator",
    "sub": "Brand name tools",
    "url": "/brand/tagline-slogan-generator/",
    "kw": "tagline & value-prop generator tagline slogan generator craft sharp 4–8 word taglines and hero subheadings tailored to your product category and tone."
  },
  {
    "t": "tool",
    "label": "CSV to JSON Converter",
    "sub": "Excel tools",
    "url": "/excel/csv-to-json/",
    "kw": "csv to json converter csv to json convert csv or tsv spreadsheets into clean, typed json arrays locally in your browser."
  },
  {
    "t": "tool",
    "label": "Investment Growth Calculator",
    "sub": "Finance calculators",
    "url": "/finance/investment-calculator/",
    "kw": "investment growth calculator investment calculator model long-term compound investment returns, monthly contributions, and inflation-adjusted purchasing power."
  },
  {
    "t": "tool",
    "label": "Wordle",
    "sub": "Browser games",
    "url": "/game/wordle/",
    "kw": "wordle wordle"
  },
  {
    "t": "tool",
    "label": "Corrupt Image Recoverer",
    "sub": "File recovery",
    "url": "/recovery/corrupt-image-recoverer/",
    "kw": "repair corrupt jpeg png webp broken image header recovery"
  },
  {
    "t": "tool",
    "label": "Corrupt PDF Recoverer",
    "sub": "File recovery",
    "url": "/recovery/corrupt-pdf-recoverer/",
    "kw": "repair corrupt pdf salvage damaged pdf xref eof recovery"
  },
  {
    "t": "tool",
    "label": "174 Hz Low Grounding Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/174hz-solfeggio-tone/",
    "kw": "174 hz low grounding tone 174hz solfeggio tone warm low-register 174.0 hz pure tone with zero loop seams or compression artifacts."
  },
  {
    "t": "tool",
    "label": "285 Hz Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/285hz-solfeggio-tone/",
    "kw": "285 hz solfeggio tone 285hz solfeggio tone exact 285.0 hz continuous pure tone with adjustable low-pass softness and timer."
  },
  {
    "t": "tool",
    "label": "396 Hz Ut Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/396hz-solfeggio-tone/",
    "kw": "396 hz ut solfeggio tone 396hz solfeggio tone rich 396.0 hz resonant sine wave generated mathematically in real time."
  },
  {
    "t": "tool",
    "label": "4-7-8 Sleep Breathing Pacer",
    "sub": "Tones & focus sounds",
    "url": "/resonance/4-7-8-breathing-timer/",
    "kw": "4-7-8 sleep breathing pacer 4 7 8 breathing timer guided 4s inhale · 7s hold · 8s slow exhale visual pacer with soft harmonic cues."
  },
  {
    "t": "tool",
    "label": "417 Hz Re Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/417hz-solfeggio-tone/",
    "kw": "417 hz re solfeggio tone 417hz solfeggio tone pure 417.0 hz continuous tone with live waveform visualizer and fade-out timer."
  },
  {
    "t": "tool",
    "label": "432 Hz Pure Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/432hz-tone-generator/",
    "kw": "432 hz pure tone 432hz tone generator exact 432.0 hz verdi-pitch pure sine generator with optional fifth harmonic warmth."
  },
  {
    "t": "tool",
    "label": "440 Hz A4 Reference Tuning Fork",
    "sub": "Tones & focus sounds",
    "url": "/resonance/440hz-a4-tuning-fork/",
    "kw": "440 hz a4 reference tuning fork 440hz a4 tuning fork concert pitch iso-16 a4 = 440.0 hz reference tone with musical pitch & cent offset readout."
  },
  {
    "t": "tool",
    "label": "528 Hz Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/528hz-tone-generator/",
    "kw": "528 hz solfeggio tone 528hz tone generator crystal-clear 528.0 hz mi-tone synthesized directly in your browser"
  },
  {
    "t": "tool",
    "label": "639 Hz Fa Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/639hz-solfeggio-tone/",
    "kw": "639 hz fa solfeggio tone 639hz solfeggio tone balanced mid-range 639.0 hz harmonic tone with optional triangle-wave overtones."
  },
  {
    "t": "tool",
    "label": "741 Hz Sol Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/741hz-solfeggio-tone/",
    "kw": "741 hz sol solfeggio tone 741hz solfeggio tone bright, clear 741.0 hz pure tone synthesized locally with zero network buffering."
  },
  {
    "t": "tool",
    "label": "852 Hz La Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/852hz-solfeggio-tone/",
    "kw": "852 hz la solfeggio tone 852hz solfeggio tone upper-register 852.0 hz pure sine wave with fine gain control for comfortable listening."
  },
  {
    "t": "tool",
    "label": "963 Hz Si Solfeggio Tone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/963hz-solfeggio-tone/",
    "kw": "963 hz si solfeggio tone 963hz solfeggio tone luminous 963.0 hz pure tone generator with live oscilloscope and downloadable wav."
  },
  {
    "t": "tool",
    "label": "16 Hz Modulated Focus Bed",
    "sub": "Tones & focus sounds",
    "url": "/resonance/adhd-focus-modulation/",
    "kw": "16 hz modulated focus bed adhd focus modulation gentle 16 hz lfo acoustic modulation designed to anchor attention during repetitive tasks."
  },
  {
    "t": "tool",
    "label": "Alpha Waves (10 Hz Calm Focus)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/alpha-waves-relaxation/",
    "kw": "alpha waves (10 hz calm focus) alpha waves relaxation 10.0 hz alpha binaural beat associated with relaxed alertness and calm reading sessions."
  },
  {
    "t": "tool",
    "label": "Warm Fifth Ambient Drone",
    "sub": "Tones & focus sounds",
    "url": "/resonance/ambient-drone-pad/",
    "kw": "warm fifth ambient drone ambient drone pad detuned root + perfect-fifth + octave analog-style pad for deep reading and coding."
  },
  {
    "t": "tool",
    "label": "Beta Waves (18 Hz Active Study)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/beta-waves-focus/",
    "kw": "beta waves (18 hz active study) beta waves focus 18.0 hz beta binaural beat for analytical coding, writing, and sustained cognitive work."
  },
  {
    "t": "tool",
    "label": "Binaural Beats Studio",
    "sub": "Tones & focus sounds",
    "url": "/resonance/binaural-beats-generator/",
    "kw": "binaural beats studio binaural beats generator custom left/right stereo carrier and delta-theta-alpha-beta-gamma beat offset generator."
  },
  {
    "t": "tool",
    "label": "Blue & Violet Noise",
    "sub": "Tones & focus sounds",
    "url": "/resonance/blue-violet-noise-generator/",
    "kw": "blue & violet noise blue violet noise generator high-frequency +3 db/+6 db per octave hiss used for audio dithering and high-pitch tinnitus masking."
  },
  {
    "t": "tool",
    "label": "Box Breathing (4-4-4-4)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/box-breathing-4-4-4-4/",
    "kw": "box breathing (4-4-4-4) box breathing 4 4 4 4 visual & audio-cued 4s inhale · 4s hold · 4s exhale · 4s hold navy seal calm cadence."
  },
  {
    "t": "tool",
    "label": "Brown Noise Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/brown-noise-generator/",
    "kw": "brown noise generator brown noise generator deep brownian 1/f² low-frequency rumble (-6 db/octave) ideal for deep focus and blocking traffic."
  },
  {
    "t": "tool",
    "label": "Quiet Cafe Background Hum",
    "sub": "Tones & focus sounds",
    "url": "/resonance/coffee-shop-murmur/",
    "kw": "quiet cafe background hum coffee shop murmur formant-filtered vocal-band murmur for productive coffee-shop ambience at home."
  },
  {
    "t": "tool",
    "label": "Coherent Breathing (5.5 BPM)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/coherent-breathing-5-5/",
    "kw": "coherent breathing (5.5 bpm) coherent breathing 5 5 balanced 5.5-second inhale and 5.5-second exhale resonance-frequency breath pacer."
  },
  {
    "t": "tool",
    "label": "Cozy Crackling Fireplace",
    "sub": "Tones & focus sounds",
    "url": "/resonance/crackling-fireplace-sound/",
    "kw": "cozy crackling fireplace crackling fireplace sound warm low hearth rumble accented by gentle procedural wood-ember pops."
  },
  {
    "t": "tool",
    "label": "Delta Waves (2 Hz Sleep)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/delta-waves-sleep/",
    "kw": "delta waves (2 hz sleep) delta waves sleep gentle 2.0 hz binaural beat over a warm 160 hz carrier designed for wind-down and deep rest."
  },
  {
    "t": "tool",
    "label": "20 Hz – 20 kHz Sine Sweep",
    "sub": "Tones & focus sounds",
    "url": "/resonance/frequency-sweep-chirp/",
    "kw": "20 hz – 20 khz sine sweep frequency sweep chirp logarithmic acoustic frequency sweep for testing headphones, studio monitors, and room modes."
  },
  {
    "t": "tool",
    "label": "Gamma Waves (40 Hz Peak Alert)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/gamma-waves-cognition/",
    "kw": "gamma waves (40 hz peak alert) gamma waves cognition crisp 40.0 hz gamma frequency offset studied in sensory binding and high-focus tasks."
  },
  {
    "t": "tool",
    "label": "Green Noise Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/green-noise-generator/",
    "kw": "green noise generator green noise generator mid-spectrum 500 hz band-sculpted ambient noise tuned to natural outdoor environments."
  },
  {
    "t": "tool",
    "label": "Grey Noise Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/grey-noise-generator/",
    "kw": "grey noise generator grey noise generator psychoacoustically equal-loudness shaped noise that sounds evenly balanced to human ears."
  },
  {
    "t": "tool",
    "label": "Isochronic Tones Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/isochronic-tones-generator/",
    "kw": "isochronic tones generator isochronic tones generator rhythmic amplitude-modulated tone pulses that work on laptop speakers without headphones."
  },
  {
    "t": "tool",
    "label": "Monaural Beats Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/monaural-beats-generator/",
    "kw": "monaural beats generator monaural beats generator pre-mixed dual-oscillator interference beats audible on both speakers and headphones."
  },
  {
    "t": "tool",
    "label": "Ocean Surf & Waves Loop",
    "sub": "Tones & focus sounds",
    "url": "/resonance/ocean-waves-generator/",
    "kw": "ocean surf & waves loop ocean waves generator slow lfo-swept brownian surf swells that ebb and crest organically without ever repeating."
  },
  {
    "t": "tool",
    "label": "Pink Noise Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/pink-noise-generator/",
    "kw": "pink noise generator pink noise generator 1/f octave-balanced noise (-3 db/octave) modelled after steady rainfall and rustling leaves."
  },
  {
    "t": "tool",
    "label": "Pure Sine Tone Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/pure-tone-generator/",
    "kw": "pure sine tone generator pure tone generator precision 20 hz – 20,000 hz web audio oscillator with 0.1 hz fine control and wav export."
  },
  {
    "t": "tool",
    "label": "Procedural Rain Soundscape",
    "sub": "Tones & focus sounds",
    "url": "/resonance/rain-sound-generator/",
    "kw": "procedural rain soundscape rain sound generator continuous procedural rainfall synthesized from filtered pink noise and stochastic water droplets."
  },
  {
    "t": "tool",
    "label": "7.83 Hz Schumann Resonance",
    "sub": "Tones & focus sounds",
    "url": "/resonance/schumann-resonance-7-83hz/",
    "kw": "7.83 hz schumann resonance schumann resonance 7 83hz exact 7.83 hz earth-ionosphere fundamental beat layered over a warm 180 hz sub-carrier."
  },
  {
    "t": "tool",
    "label": "Tibetan Singing Bowl Synth",
    "sub": "Tones & focus sounds",
    "url": "/resonance/singing-bowl-synthesizer/",
    "kw": "tibetan singing bowl synth singing bowl synthesizer modal physical-modelling bell & singing bowl with long shimmering harmonic decay."
  },
  {
    "t": "tool",
    "label": "Theta Waves (6 Hz Meditation)",
    "sub": "Tones & focus sounds",
    "url": "/resonance/theta-waves-meditation/",
    "kw": "theta waves (6 hz meditation) theta waves meditation 6.0 hz theta stereo offset for meditative breathwork, daydreaming, and creative stillness."
  },
  {
    "t": "tool",
    "label": "Distant Thunderstorm Sound",
    "sub": "Tones & focus sounds",
    "url": "/resonance/thunderstorm-ambience/",
    "kw": "distant thunderstorm sound thunderstorm ambience steady rain bed paired with deep sub-bass rolling thunder envelopes."
  },
  {
    "t": "tool",
    "label": "White Noise Generator",
    "sub": "Tones & focus sounds",
    "url": "/resonance/white-noise-generator/",
    "kw": "white noise generator white noise generator flat-spectrum equal-intensity noise across all audible frequencies to mask sudden room sounds."
  },
  {
    "t": "tool",
    "label": "Wind Through Pines",
    "sub": "Tones & focus sounds",
    "url": "/resonance/wind-trees-ambience/",
    "kw": "wind through pines wind trees ambience resonant band-pass wind gusts drifting smoothly across stereo channels."
  },
  {
    "t": "tool",
    "label": "Audio Format Converter",
    "sub": "Hivly · All tools",
    "url": "/tools/audio-converter/",
    "kw": "audio converter mp3 wav ogg flac m4a aac client side"
  },
  {
    "t": "tool",
    "label": "Data & Docs Format Converter",
    "sub": "Hivly · All tools",
    "url": "/tools/data-format-converter/",
    "kw": "json to csv csv to json json to yaml xml markdown to html converter"
  },
  {
    "t": "tool",
    "label": "Image Format Converter",
    "sub": "Hivly · All tools",
    "url": "/tools/image-format-converter/",
    "kw": "heic to jpg heic to png avif webp svg png jpg image converter"
  },
  {
    "t": "tool",
    "label": "WebM to MP4 & Video Converter",
    "sub": "Hivly · All tools",
    "url": "/tools/webm-to-mp4/",
    "kw": "webm to mp4 mp4 to webm mov mkv gif mp3 wav video converter gpu webcodecs ffmpeg"
  },
  {
    "t": "tool",
    "label": "PDF Redactor (Permanent Blackout)",
    "sub": "PDF tools",
    "url": "/pdf/pdf-redactor/",
    "kw": "pdf redactor redact pdf black out sensitive info permanent rasterize privacy"
  },
  {
    "t": "tool",
    "label": "PDF Flatten, Grayscale & Metadata Editor",
    "sub": "PDF tools",
    "url": "/pdf/pdf-metadata-flatten-grayscale/",
    "kw": "pdf flatten grayscale metadata editor stripper remove author properties bw pdf"
  },
  {
    "t": "tool",
    "label": "PDF Visual Diff & Compare",
    "sub": "PDF tools",
    "url": "/pdf/pdf-visual-diff/",
    "kw": "pdf visual diff compare two pdfs overlay changes contract revision diff"
  },
  {
    "t": "tool",
    "label": "PDF N-Up Sheet Imposition (2-Up / 4-Up)",
    "sub": "PDF tools",
    "url": "/pdf/pdf-nup-booklet/",
    "kw": "pdf n-up 2-up 4-up booklet multiple pages per sheet print pdf layout"
  },
  {
    "t": "tool",
    "label": "Markdown & HTML to PDF",
    "sub": "PDF tools",
    "url": "/pdf/markdown-to-pdf/",
    "kw": "markdown to pdf html to pdf md pdf converter print styled pdf"
  },
  {
    "t": "tool",
    "label": "Local PII & Secrets Scrubber",
    "sub": "File tools",
    "url": "/files/pii-scrubber/",
    "kw": "pii scrubber redact secrets api keys email ssn mask anonymize chatgpt prompt"
  },
  {
    "t": "tool",
    "label": "Local File Vault (AES-256-GCM Encryptor)",
    "sub": "File tools",
    "url": "/files/local-file-vault/",
    "kw": "encrypt file aes 256 gcm decrypt file local file vault password lock"
  },
  {
    "t": "tool",
    "label": "Corrupt ZIP Repairer & Salvager",
    "sub": "File recovery",
    "url": "/recovery/corrupt-zip-repairer/",
    "kw": "repair corrupt zip recover broken zip archive salvage missing central directory"
  },
  {
    "t": "tool",
    "label": "Broken JSON / CSV / XML Repairer",
    "sub": "File recovery",
    "url": "/recovery/broken-data-repairer/",
    "kw": "repair broken json fix malformed csv fix unclosed xml data recovery"
  },
  {
    "t": "tool",
    "label": "SVG Optimizer & Image Vectorizer",
    "sub": "Image tools",
    "url": "/image/svg-optimizer-vectorizer/",
    "kw": "svg optimizer svgo png to svg jpg to svg image vectorizer trace svg"
  },
  {
    "t": "tool",
    "label": "Image Diff & Before/After Slider",
    "sub": "Image tools",
    "url": "/image/image-diff/",
    "kw": "image diff before after slider compare two images pixel diff"
  },
  {
    "t": "tool",
    "label": "Bulk Image Editor",
    "sub": "Image tools",
    "url": "/image/bulk-image-editor/",
    "kw": "bulk image editor batch photo editor resize crop rotate flip color filters rounded corners frame watermark rename convert webp jpg png avif zip"
  },
  {
    "t": "tool",
    "label": "Photo Adjustments & Screenshot Beautifier",
    "sub": "Image tools",
    "url": "/image/photo-filter-studio/",
    "kw": "photo editor filters brightness contrast rounded corners screenshot beautifier"
  },
  {
    "t": "tool",
    "label": "Burn SRT Subtitles & Audio Replacer",
    "sub": "Video tools",
    "url": "/video/subtitle-audio-muxer/",
    "kw": "burn subtitles srt into video replace audio track video muxer"
  },
  {
    "t": "tool",
    "label": "Audio Loudness Normalizer & 3-Band EQ",
    "sub": "Audio tools",
    "url": "/audio/audio-loudness-eq/",
    "kw": "audio loudness normalizer lufs eq bass boost podcast voice normalize"
  },
  {
    "t": "tool",
    "label": "BPM Detector & Chromatic Mic Tuner",
    "sub": "Audio tools",
    "url": "/audio/bpm-key-tuner/",
    "kw": "bpm detector tap tempo chromatic tuner guitar pitch detector"
  },
  {
    "t": "tool",
    "label": "Audio Clipper",
    "sub": "Audio tools",
    "url": "/audio/audio-clipper/",
    "kw": "audio clipper clip sound effect sfx mp4 video audio extract zoom waveform endless loop trim wav mp3 zip"
  },
  {
    "t": "tool",
    "label": "X.509 SSL Certificate & CSR Decoder",
    "sub": "Developer & network",
    "url": "/dev/ssl-cert-decoder/",
    "kw": "ssl certificate decoder x509 csr pem asn1 der sha256 san parser"
  },
  {
    "t": "tool",
    "label": "HAR Trace & JSONL Log Analyzer",
    "sub": "Developer & network",
    "url": "/dev/har-jsonl-analyzer/",
    "kw": "har file analyzer jsonl log viewer chrome network trace offline inspect"
  },
  {
    "t": "tool",
    "label": "Live JSONPath Query Tester",
    "sub": "Developer & network",
    "url": "/dev/jsonpath-tester/",
    "kw": "jsonpath tester jq online query json evaluate filter"
  },
  {
    "t": "tool",
    "label": "Code Diff Viewer & Unified Patch",
    "sub": "Developer & network",
    "url": "/dev/code-diff/",
    "kw": "code diff viewer compare text unified patch offline git diff"
  },
  {
    "t": "tool",
    "label": "OKLCH, OKLab, HSL & HEX Converter",
    "sub": "Color tools",
    "url": "/color/oklch-color-converter/",
    "kw": "oklch color converter oklab css color 4 hex rgb hsl contrast"
  },
  {
    "t": "tool",
    "label": "Handwritten Signature Pad (PNG & SVG)",
    "sub": "Email signatures",
    "url": "/signature/handwritten-signature-pad/",
    "kw": "handwritten signature pad draw signature transparent png svg maker"
  },
  {
    "t": "tool",
    "label": "3D STL Mesh Volume & Filament Calculator",
    "sub": "3D model viewers",
    "url": "/3d/stl-filament-calculator/",
    "kw": "stl volume calculator 3d print filament weight cost pla petg abs"
  },
  {
    "t": "tool",
    "label": "Text to File Converter",
    "sub": "File tools",
    "url": "/files/text-to-file/",
    "kw": "text to file txt md json csv html pdf rtf png zip download save text as file"
  },
  {
    "t": "tool",
    "label": "Base64 to Image",
    "sub": "Image tools",
    "url": "/image/base64-to-image/",
    "kw": "base64 to image decode data uri png jpg webp bmp svg converter"
  },
  {
    "t": "tool",
    "label": "PDF Image Extractor",
    "sub": "PDF tools",
    "url": "/pdf/pdf-image-extractor/",
    "kw": "pdf image extractor grab embedded images from pdf download zip convert to new pdf"
  },
  {
    "t": "tool",
    "label": "PDF Editor Pro",
    "sub": "PDF tools",
    "url": "/pdf/pdf-editor/",
    "kw": "pdf editor add text hyperlink brush pen draw highlight redact shapes stamp rotate pages"
  },
  {
    "t": "tool",
    "label": "CSV, Excel & Sheet Viewer",
    "sub": "Excel tools",
    "url": "/excel/spreadsheet-viewer/",
    "kw": "csv viewer excel viewer google sheet viewer xlsx xls ods tsv json table sort filter stats"
  },
  {
    "t": "tool",
    "label": "Log File Viewer & Reader",
    "sub": "Files",
    "url": "/files/log-viewer/",
    "kw": "log file viewer reader how to read a log syslog nginx apache jsonl error warn info parser regex filter export"
  },
  {
    "t": "tool",
    "label": "Charger & Charging Speed Tester",
    "sub": "Hardware Tests",
    "url": "/test/charger-tester/",
    "kw": "charger tester online usb pd wattage fast charging speed test battery level ma amps volts"
  },
  {
    "t": "tool",
    "label": "Corrupt Video Recoverer",
    "sub": "File recovery",
    "url": "/recovery/corrupt-video-recoverer/",
    "kw": "repair corrupt video mp4 mov mkv webm avi atom recovery preview"
  },
  {
    "t": "tool",
    "label": "Universal File Carver & Recoverer",
    "sub": "File recovery",
    "url": "/recovery/file-carver-recoverer/",
    "kw": "raw disk image img dd sd card file carver photorec recover video audio pdf zip preview"
  },
  {
    "t": "tool",
    "label": "Corrupt Audio Recoverer",
    "sub": "File recovery",
    "url": "/recovery/corrupt-audio-recoverer/",
    "kw": "repair corrupt audio mp3 wav flac ogg riff header recovery preview"
  }
];

export const quickTasks = [
  { label: "Compress an image", q: "compress" },
  { label: "Merge PDFs", q: "merge" },
  { label: "Format JSON", q: "json" },
  { label: "Lyric Video", q: "lyric video" },
  { label: "Make a QR code", q: "qr" },
  { label: "Trim a video", q: "trim" },
  { label: "Pomodoro", q: "pomodoro" },
  { label: "Word count", q: "word count" },
  { label: "Caption generator", q: "caption" },
];

export const faqs = [
  { q: "Are the tools really free?", a: "Yes. Every tool is free, with no account and no trial. The tools run client-side in your browser." },
  { q: "Do my files get uploaded anywhere?", a: "No. Your browser handles your files on your own device and they never reach a server. Open your browser's network tab and watch, or use the proof page to hash a file locally and confirm nothing leaves." },
  { q: "Do I need to sign up or install anything?", a: "No account, no download, no extension. Open a tool and use it. Most keep working offline once the page has loaded." },
  { q: "Who is behind Hivly?", a: "Hivly is a suite of focused, private tools for everyday file work, built to handle tasks directly in your browser without file uploads or logins." },
  { q: "How many tools are there, and are more coming?", a: "There are over 920 tools across 36 workspaces today, and the set grows continuously. If one you want is missing, report it or request it." },
];

export function getWorkspaceBySlug(slug: string): Workspace | undefined {
  return workspaces.find((w) => w.slug === slug);
}

export const wsCrossLinks: Record<string, string[]> = {"video":["/tools/webm-to-mp4/","/tools/audiogram-maker/"],"audio":["/tools/audio-converter/","/tools/audiogram-maker/"],"image":["/tools/image-format-converter/"],"dev":["/tools/data-format-converter/"],"css":["/dev/css-grid-generator/","/dev/css-flexbox-generator/","/dev/css-keyframes-generator/","/dev/css-box-shadow-generator/","/dev/glassmorphism-css-generator/","/dev/css-clip-path-generator/","/dev/css-border-radius-generator/","/dev/css-gradient-generator/","/dev/css-text-shadow-generator/","/dev/css-triangle-generator/","/dev/css-loader-generator/","/dev/css-button-generator/","/dev/css-scrollbar-generator/","/dev/css-filter-generator/","/dev/css-toggle-switch-generator/","/dev/css-transform-generator/","/dev/css-generator/"]};

export function getToolsByWorkspace(slug: string): ToolItem[] {
  const extra = wsCrossLinks[slug] || [];
  return ALL_TOOLS.filter((t) => {
    if (t.t === "page") return false;
    const parts = t.url.split("/").filter(Boolean);
    if (slug === "css") {
      return parts[0] === "css" || (parts[0] === "dev" && (t.url.includes("css-") || t.url.includes("glassmorphism")));
    }
    return parts[0] === slug || extra.includes(t.url);
  });
}

export function searchTools(query: string, limit = 8): { tools: ToolItem[]; workspaces: Workspace[] } {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return { tools: [], workspaces: [] };

  const matchedWorkspaces = workspaces
    .map((w) => {
      const name = w.name.toLowerCase();
      const kw = w.keywords.toLowerCase();
      const desc = w.desc.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (name.includes(t)) score += 12;
        else if (kw.includes(t)) score += 6;
        else if (desc.includes(t)) score += 3;
        else return { w, score: 0 };
      }
      return { w, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.w);

  const matchedTools = ALL_TOOLS
    .filter((item) => item.t === "tool")
    .map((tool) => {
      const label = tool.label.toLowerCase();
      const kw = tool.kw.toLowerCase();
      const sub = tool.sub.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (label.startsWith(t)) score += 15;
        else if (label.includes(t)) score += 10;
        else if (kw.includes(t)) score += 5;
        else if (sub.includes(t)) score += 3;
        else return { tool, score: 0 };
      }
      return { tool, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.tool);

  return {
    workspaces: matchedWorkspaces.slice(0, 4),
    tools: matchedTools.slice(0, limit),
  };
}
