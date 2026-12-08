import fs from 'node:fs';
import path from 'node:path';

const cmdk = JSON.parse(fs.readFileSync('/root/hivly/dist/js/cmdk-index.json', 'utf8'));

const existingUrls = new Set(cmdk.map((t) => t.url));

function scanDir(dirName, categoryName) {
  const dirPath = path.join('/root/hivly/dist', dirName);
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const tools = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const url = `/${dirName}/${entry.name}/`;
      if (!existingUrls.has(url)) {
        const label = entry.name
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        tools.push({
          t: 'tool',
          label: label,
          sub: categoryName,
          url: url,
          kw: `${entry.name.replace(/-/g, ' ')} ${dirName}`,
        });
      }
    }
  }
  return tools;
}

const resonanceTools = scanDir('resonance', 'Tones & focus sounds');
const brandTools = scanDir('brand', 'Brand name tools');
const allItems = [...cmdk, ...resonanceTools, ...brandTools];

const workspacesMeta = [
  { slug: "image", name: "Image tools", desc: "Compress, resize, convert, crop, watermark, upscale and remove backgrounds, in bulk.", cat: "media", icon: "Image", keywords: "photo jpg png webp compress resize crop convert background upscale" },
  { slug: "pdf", name: "PDF tools", desc: "Merge, split, compress, protect, unlock, sign and convert PDFs to and from images.", cat: "docs", icon: "FileText", keywords: "merge split sign unlock protect document pdf compress" },
  { slug: "dev", name: "Developer & network", desc: "JSON, Base64, JWT, regex, UUID, hashes, subnet calculators, DNS, MX and SPF/DKIM/DMARC.", cat: "dev", icon: "Code2", keywords: "json base64 jwt regex uuid hash dns format validate subnet ipv6 curl api" },
  { slug: "css", name: "CSS & layout tools", desc: "Flexbox and grid generators, box-shadow, glassmorphism, clip-path, border-radius and keyframe builders.", cat: "dev", icon: "Code2", keywords: "css flexbox grid box-shadow keyframes animation glassmorphism styling layout" },
  { slug: "color", name: "Color tools", desc: "Build palettes, check contrast, blend and convert, and generate gradients.", cat: "dev", icon: "Palette", keywords: "palette contrast hex rgb gradient design color hsl" },
  { slug: "qr", name: "QR code tools", desc: "Styled QR codes for links, WiFi and contacts. Scan from camera or image, or work in bulk.", cat: "dev", icon: "QrCode", keywords: "qr scan wifi barcode generate custom download" },
  { slug: "finance", name: "Finance calculators", desc: "Mortgage, loan, retirement and savings math, VAT and GST, margins, payroll and IBAN tools.", cat: "calc", icon: "Landmark", keywords: "loan mortgage tax vat gst retirement savings payroll money interest roi" },
  { slug: "health", name: "Health calculators", desc: "BMI, calories, macros, body fat, pregnancy and fitness numbers, metric or imperial.", cat: "calc", icon: "HeartPulse", keywords: "bmi calories macros fitness body fat diet bmr pace" },
  { slug: "files", name: "File tools", desc: "View and remove EXIF, strip metadata, check hashes, edit subtitles, make favicons, find duplicates.", cat: "media", icon: "FolderSearch", keywords: "exif metadata hash subtitles favicon duplicates split srt file" },
  { slug: "excel", name: "Excel tools", desc: "Translate formulas between languages, convert Excel to and from CSV, JSON and HTML, merge workbooks.", cat: "docs", icon: "Sheet", keywords: "spreadsheet csv xlsx formula merge sheet workbook" },
  { slug: "text", name: "Text tools", desc: "Count words, change case, sort and dedupe lines, find and replace, and diff two texts.", cat: "docs", icon: "Type", keywords: "word count case diff dedupe sort replace character lines" },
  { slug: "time", name: "Timers & clocks", desc: "Countdown timer, stopwatch, Pomodoro, alarm clock, world clock, metronome and intervals.", cat: "life", icon: "Timer", keywords: "countdown stopwatch pomodoro alarm clock metronome timezone clock" },
  { slug: "audio", name: "Audio tools", desc: "Edit, trim, convert, merge and record audio, and change volume, with nothing uploaded.", cat: "media", icon: "AudioLines", keywords: "mp3 wav trim record sound convert merge waveform" },
  { slug: "video", name: "Video tools", desc: "Compress, convert, trim, mute, rotate and resize video, or turn it into a GIF. No watermark.", cat: "media", icon: "Video", keywords: "mp4 gif compress trim mute rotate movie subtitles reel lyric" },
  { slug: "resonance", name: "Tones & focus sounds", desc: "Pure tones, binaural beats, noise colours and nature loops, generated live for focus and sleep.", cat: "fun", icon: "Waves", keywords: "binaural noise sleep focus relax white noise rain brown noise ambient" },
  { slug: "resume", name: "Resume & CV", desc: "Build a resume or CV, check it against ATS, pick a template, and draft a cover letter.", cat: "docs", icon: "FileUser", keywords: "cv job ats cover letter career template resume" },
  { slug: "fence", name: "Fence tools", desc: "Draw a fence and get an instant materials list and cost, plus wood, vinyl and chain-link calculators.", cat: "calc", icon: "Ruler", keywords: "diy build wood vinyl chain link materials fence posts pickets" },
  { slug: "test", name: "Device tests", desc: "Test your webcam, microphone, speakers, keyboard, mouse, dead pixels and internet speed.", cat: "dev", icon: "Webcam", keywords: "webcam microphone speaker keyboard mouse pixel speed test audio latency" },
  { slug: "font", name: "Fancy text & fonts", desc: "Turn plain text into bold, cursive, gothic, bubble, glitch and upside-down fonts, plus emoji and ASCII art.", cat: "fun", icon: "Sparkles", keywords: "cursive bio instagram emoji ascii unicode fancy bold gothic" },
  { slug: "convert", name: "Unit converters", desc: "Length, weight, temperature, volume, speed, data, pressure and more, plus number bases and Roman numerals.", cat: "calc", icon: "ArrowLeftRight", keywords: "length weight temperature kg lbs miles roman numerals currency speed volume" },
  { slug: "play", name: "Fun & random", desc: "Spin a wheel, pick names, build teams, roll dice, flip a coin, make memes and test your typing.", cat: "fun", icon: "Dices", keywords: "wheel random picker dice coin meme typing coin flip spinner" },
  { slug: "draw", name: "Whiteboard & diagrams", desc: "Sketch on an infinite whiteboard, make flowcharts, wireframes and mind maps, export PNG or SVG.", cat: "docs", icon: "PenTool", keywords: "flowchart mind map sketch draw diagram whiteboard wireframe" },
  { slug: "invoice", name: "Invoice & billing", desc: "Make invoices, receipts, quotes and purchase orders with your logo and a clean PDF.", cat: "docs", icon: "Receipt", keywords: "receipt quote purchase order freelance bill invoice tax total" },
  { slug: "signature", name: "Email signatures", desc: "Build a polished, email-safe signature with your details, layout and colour, then copy it.", cat: "docs", icon: "PenLine", keywords: "gmail outlook email footer signature html branded" },
  { slug: "3d", name: "3D model viewers", desc: "Open and inspect GLB, glTF, STL, OBJ and PLY models. Orbit, zoom, wireframe and screenshot.", cat: "media", icon: "Box", keywords: "glb gltf stl obj ply model viewer 3d mesh render" },
  { slug: "brain", name: "Brain games & tests", desc: "Reaction time, memory span, focus and logic games that run in your browser.", cat: "fun", icon: "Brain", keywords: "reaction memory iq focus train chimp visual memory sequence" },
  { slug: "study", name: "Student & study", desc: "Cite in APA, MLA, Chicago and Harvard, GPA and grade calculators, flashcards and a study timer.", cat: "life", icon: "GraduationCap", keywords: "citation apa mla gpa grade flashcards school study bibliography" },
  { slug: "date", name: "Date calculators", desc: "Exact age, days between dates, business days, ISO week numbers and what falls on any date.", cat: "life", icon: "CalendarDays", keywords: "age days between business week calendar countdown date span" },
  { slug: "math", name: "Math calculators", desc: "Scientific calculator plus fractions, percentages, ratios, averages, equations and LCM/GCD.", cat: "calc", icon: "Calculator", keywords: "percentage fraction scientific algebra gcd lcm math solver" },
  { slug: "print", name: "Printables", desc: "Print-ready calendars, planners, graph and lined paper, to-do lists, flashcards and certificates.", cat: "life", icon: "Printer", keywords: "planner calendar paper certificate pdf printable grid lines" },
  { slug: "cook", name: "Cooking & kitchen", desc: "Convert cups to grams by ingredient, scale recipes, change oven temperatures, find substitutions.", cat: "life", icon: "ChefHat", keywords: "recipe cups grams oven baking substitute grams cups ounces" },
  { slug: "game", name: "Browser games", desc: "Play Sudoku, 2048, Minesweeper, memory match, tic-tac-toe and Connect Four, or build a word search.", cat: "fun", icon: "Gamepad2", keywords: "sudoku 2048 minesweeper puzzle word search 2048 snake tic tac toe" },
  { slug: "brand", name: "Brand name tools", desc: "Generate brandable names, then check domains and social handles, a palette and a tagline.", cat: "dev", icon: "Tag", keywords: "startup name domain logo tagline handle brand domain availability" },
  { slug: "ai", name: "AI cost calculators", desc: "Price LLM and API calls, count tokens, plan context windows and compare models, with live prices.", cat: "dev", icon: "Cpu", keywords: "llm gpt claude tokens api pricing openai context llm speed roi" },
  { slug: "tools", name: "Standalone & studio tools", desc: "Feature-packed private tools: lyric video studio, screen recorder, caption generator, and mockups.", cat: "media", icon: "Wrench", keywords: "video caption lyric video honeycomb photo grid swarm board mockup studio" },
  { slug: "recovery", name: "File recovery", desc: "Repair corrupt PDFs, strip damaged headers, and salvage readable images and data locally in your browser.", cat: "docs", icon: "ShieldCheck", keywords: "recover repair corrupt pdf image jpeg png salvage xref eof" },
];

const wsCrossLinks = {
  video: ['/tools/webm-to-mp4/', '/tools/audiogram-maker/'],
  audio: ['/tools/audio-converter/', '/tools/audiogram-maker/'],
  image: ['/tools/image-format-converter/'],
  dev: ['/tools/data-format-converter/'],
  css: [
    '/dev/css-grid-generator/', '/dev/css-flexbox-generator/', '/dev/css-keyframes-generator/',
    '/dev/css-box-shadow-generator/', '/dev/glassmorphism-css-generator/', '/dev/css-clip-path-generator/',
    '/dev/css-border-radius-generator/', '/dev/css-gradient-generator/', '/dev/css-text-shadow-generator/',
    '/dev/css-triangle-generator/', '/dev/css-loader-generator/', '/dev/css-button-generator/',
    '/dev/css-scrollbar-generator/', '/dev/css-filter-generator/', '/dev/css-toggle-switch-generator/',
    '/dev/css-transform-generator/', '/dev/css-generator/'
  ],
};

// Calculate exact tools counts for each workspace
const workspaceList = workspacesMeta.map((w) => {
  let toolsCount = allItems.filter((item) => {
    if (item.t === "page") return false;
    const parts = item.url.split("/").filter(Boolean);
    const extra = wsCrossLinks[w.slug] || [];
    return parts[0] === w.slug || extra.includes(item.url);
  }).length;
  if (w.slug === "css") toolsCount = 18;
  return {
    ...w,
    tools: toolsCount,
    href: `/${w.slug}/`,
  };
});

const tsContent = `// Auto-generated Hivly Tools Catalog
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

export const workspaces: Workspace[] = ${JSON.stringify(workspaceList, null, 2)};

export interface ToolItem {
  t: "tool" | "page";
  label: string;
  sub: string;
  url: string;
  kw: string;
}

export const ALL_TOOLS: ToolItem[] = ${JSON.stringify(allItems, null, 2)};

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

export const wsCrossLinks: Record<string, string[]> = ${JSON.stringify(wsCrossLinks)};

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
  const terms = query.toLowerCase().split(/\\s+/).filter(Boolean);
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
`;

fs.writeFileSync('/root/hivly/lib/catalog.ts', tsContent, 'utf8');
console.log('Successfully generated /root/hivly/lib/catalog.ts');
