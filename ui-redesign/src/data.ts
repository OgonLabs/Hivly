import {
  Image, FileText, Code2, Palette, QrCode, Landmark, HeartPulse, FolderSearch, Sheet, Type,
  Timer, AudioLines, Video, Waves, FileUser, Ruler, Webcam, Sparkles, ArrowLeftRight, Dices,
  PenTool, Receipt, PenLine, Box, Brain, GraduationCap, CalendarDays, Calculator, Printer,
  ChefHat, Gamepad2, Tag, Cpu,
  type LucideIcon,
} from "lucide-react";

export type CategoryId = "media" | "dev" | "calc" | "docs" | "life" | "fun";

export const categories: { id: CategoryId; label: string; hue: string }[] = [
  { id: "media", label: "Files & media", hue: "amber" },
  { id: "dev", label: "Developer", hue: "sky" },
  { id: "calc", label: "Calculators", hue: "emerald" },
  { id: "docs", label: "Docs & writing", hue: "violet" },
  { id: "life", label: "Everyday life", hue: "rose" },
  { id: "fun", label: "Play & focus", hue: "orange" },
];

export interface Workspace {
  name: string;
  desc: string;
  tools: number;
  href: string;
  cat: CategoryId;
  icon: LucideIcon;
  keywords: string;
}

const B = "";

export const workspaces: Workspace[] = [
  { name: "Image tools", desc: "Compress, resize, convert, crop, watermark, upscale and remove backgrounds, in bulk.", tools: 34, href: `${B}/image/`, cat: "media", icon: Image, keywords: "photo jpg png webp compress resize crop convert background" },
  { name: "PDF tools", desc: "Merge, split, compress, protect, unlock, sign and convert PDFs to and from images.", tools: 16, href: `${B}/pdf/`, cat: "docs", icon: FileText, keywords: "merge split sign unlock protect document" },
  { name: "Developer & network", desc: "JSON, Base64, JWT, regex, UUID, hashes, subnet calculators, DNS, MX and SPF/DKIM/DMARC.", tools: 75, href: `${B}/dev/`, cat: "dev", icon: Code2, keywords: "json base64 jwt regex uuid hash dns format validate subnet ipv6" },
  { name: "Color tools", desc: "Build palettes, check contrast, blend and convert, and generate gradients.", tools: 15, href: `${B}/color/`, cat: "dev", icon: Palette, keywords: "palette contrast hex rgb gradient design" },
  { name: "QR code tools", desc: "Styled QR codes for links, WiFi and contacts. Scan from camera or image, or work in bulk.", tools: 14, href: `${B}/qr/`, cat: "dev", icon: QrCode, keywords: "qr scan wifi barcode generate" },
  { name: "Finance calculators", desc: "Mortgage, loan, retirement and savings math, VAT and GST, margins, payroll and IBAN tools.", tools: 51, href: `${B}/finance/`, cat: "calc", icon: Landmark, keywords: "loan mortgage tax vat gst retirement savings payroll money interest" },
  { name: "Health calculators", desc: "BMI, calories, macros, body fat, pregnancy and fitness numbers, metric or imperial.", tools: 28, href: `${B}/health/`, cat: "calc", icon: HeartPulse, keywords: "bmi calories macros fitness body fat diet" },
  { name: "File tools", desc: "View and remove EXIF, strip metadata, check hashes, edit subtitles, make favicons, find duplicates.", tools: 16, href: `${B}/files/`, cat: "media", icon: FolderSearch, keywords: "exif metadata hash subtitles favicon duplicates split" },
  { name: "Excel tools", desc: "Translate formulas between languages, convert Excel to and from CSV, JSON and HTML, merge workbooks.", tools: 15, href: `${B}/excel/`, cat: "docs", icon: Sheet, keywords: "spreadsheet csv xlsx formula merge" },
  { name: "Text tools", desc: "Count words, change case, sort and dedupe lines, find and replace, and diff two texts.", tools: 15, href: `${B}/text/`, cat: "docs", icon: Type, keywords: "word count case diff dedupe sort replace" },
  { name: "Timers & clocks", desc: "Countdown timer, stopwatch, Pomodoro, alarm clock, world clock, metronome and intervals.", tools: 16, href: `${B}/time/`, cat: "life", icon: Timer, keywords: "countdown stopwatch pomodoro alarm clock metronome" },
  { name: "Audio tools", desc: "Edit, trim, convert, merge and record audio, and change volume, with nothing uploaded.", tools: 15, href: `${B}/audio/`, cat: "media", icon: AudioLines, keywords: "mp3 wav trim record sound convert" },
  { name: "Video tools", desc: "Compress, convert, trim, mute, rotate and resize video, or turn it into a GIF. No watermark.", tools: 15, href: `${B}/video/`, cat: "media", icon: Video, keywords: "mp4 gif compress trim mute rotate movie" },
  { name: "Tones & focus sounds", desc: "Pure tones, binaural beats, noise colours and nature loops, generated live for focus and sleep.", tools: 40, href: `${B}/resonance/`, cat: "fun", icon: Waves, keywords: "binaural noise sleep focus relax white noise rain" },
  { name: "Resume & CV", desc: "Build a resume or CV, check it against ATS, pick a template, and draft a cover letter.", tools: 15, href: `${B}/resume/`, cat: "docs", icon: FileUser, keywords: "cv job ats cover letter career" },
  { name: "Fence tools", desc: "Draw a fence and get an instant materials list and cost, plus wood, vinyl and chain-link calculators.", tools: 21, href: `${B}/fence/`, cat: "calc", icon: Ruler, keywords: "diy build wood vinyl chain link materials" },
  { name: "Device tests", desc: "Test your webcam, microphone, speakers, keyboard, mouse, dead pixels and internet speed.", tools: 15, href: `${B}/test/`, cat: "dev", icon: Webcam, keywords: "webcam microphone speaker keyboard mouse pixel speed test" },
  { name: "Fancy text & fonts", desc: "Turn plain text into bold, cursive, gothic, bubble, glitch and upside-down fonts, plus emoji and ASCII art.", tools: 17, href: `${B}/font/`, cat: "fun", icon: Sparkles, keywords: "cursive bio instagram emoji ascii unicode" },
  { name: "Unit converters", desc: "Length, weight, temperature, volume, speed, data, pressure and more, plus number bases and Roman numerals.", tools: 19, href: `${B}/convert/`, cat: "calc", icon: ArrowLeftRight, keywords: "length weight temperature kg lbs miles roman numerals" },
  { name: "Fun & random", desc: "Spin a wheel, pick names, build teams, roll dice, flip a coin, make memes and test your typing.", tools: 17, href: `${B}/play/`, cat: "fun", icon: Dices, keywords: "wheel random picker dice coin meme typing" },
  { name: "Whiteboard & diagrams", desc: "Sketch on an infinite whiteboard, make flowcharts, wireframes and mind maps, export PNG or SVG.", tools: 7, href: `${B}/draw/`, cat: "docs", icon: PenTool, keywords: "flowchart mind map sketch draw diagram" },
  { name: "Invoice & billing", desc: "Make invoices, receipts, quotes and purchase orders with your logo and a clean PDF.", tools: 4, href: `${B}/invoice/`, cat: "docs", icon: Receipt, keywords: "receipt quote purchase order freelance bill" },
  { name: "Email signatures", desc: "Build a polished, email-safe signature with your details, layout and colour, then copy it.", tools: 2, href: `${B}/signature/`, cat: "docs", icon: PenLine, keywords: "gmail outlook email footer" },
  { name: "3D model viewers", desc: "Open and inspect GLB, glTF, STL, OBJ and PLY models. Orbit, zoom, wireframe and screenshot.", tools: 6, href: `${B}/3d/`, cat: "media", icon: Box, keywords: "glb gltf stl obj ply model viewer" },
  { name: "Brain games & tests", desc: "Reaction time, memory span, focus and logic games that run in your browser.", tools: 15, href: `${B}/brain/`, cat: "fun", icon: Brain, keywords: "reaction memory iq focus train" },
  { name: "Student & study", desc: "Cite in APA, MLA, Chicago and Harvard, GPA and grade calculators, flashcards and a study timer.", tools: 21, href: `${B}/study/`, cat: "life", icon: GraduationCap, keywords: "citation apa mla gpa grade flashcards school" },
  { name: "Date calculators", desc: "Exact age, days between dates, business days, ISO week numbers and what falls on any date.", tools: 21, href: `${B}/date/`, cat: "life", icon: CalendarDays, keywords: "age days between business week calendar" },
  { name: "Math calculators", desc: "Scientific calculator plus fractions, percentages, ratios, averages, equations and LCM/GCD.", tools: 15, href: `${B}/math/`, cat: "calc", icon: Calculator, keywords: "percentage fraction scientific algebra gcd lcm" },
  { name: "Printables", desc: "Print-ready calendars, planners, graph and lined paper, to-do lists, flashcards and certificates.", tools: 17, href: `${B}/print/`, cat: "life", icon: Printer, keywords: "planner calendar paper certificate pdf" },
  { name: "Cooking & kitchen", desc: "Convert cups to grams by ingredient, scale recipes, change oven temperatures, find substitutions.", tools: 23, href: `${B}/cook/`, cat: "life", icon: ChefHat, keywords: "recipe cups grams oven baking substitute" },
  { name: "Browser games", desc: "Play Sudoku, 2048, Minesweeper, memory match, tic-tac-toe and Connect Four, or build a word search.", tools: 15, href: `${B}/game/`, cat: "fun", icon: Gamepad2, keywords: "sudoku 2048 minesweeper puzzle word search" },
  { name: "Brand name tools", desc: "Generate brandable names, then check domains and social handles, a palette and a tagline.", tools: 8, href: `${B}/brand/`, cat: "dev", icon: Tag, keywords: "startup name domain logo tagline handle" },
  { name: "AI cost calculators", desc: "Price LLM and API calls, count tokens, plan context windows and compare models, with live prices.", tools: 33, href: `${B}/ai/`, cat: "dev", icon: Cpu, keywords: "llm gpt claude tokens api pricing openai context" },
];

export const quickTasks: { label: string; q: string }[] = [
  { label: "Compress an image", q: "compress" },
  { label: "Merge PDFs", q: "merge" },
  { label: "Format JSON", q: "json" },
  { label: "Loan payment", q: "loan" },
  { label: "Make a QR code", q: "qr" },
  { label: "Trim a video", q: "trim" },
  { label: "Pomodoro", q: "pomodoro" },
  { label: "Word count", q: "word count" },
];

export const faqs: { q: string; a: string }[] = [
  { q: "Are the tools really free?", a: "Yes. Every tool is free, with no account and no trial. The tools run client-side in your browser." },
  { q: "Do my files get uploaded anywhere?", a: "No. Your browser handles your files on your own device and they never reach a server. Open your browser's network tab and watch, or use the proof page to hash a file locally and confirm nothing leaves." },
  { q: "Do I need to sign up or install anything?", a: "No account, no download, no extension. Open a tool and use it. Most keep working offline once the page has loaded." },
  { q: "Who is behind Hivly?", a: "Hivly is a suite of focused, private tools for everyday file work, built to handle tasks directly in your browser without file uploads or logins." },
  { q: "How many tools are there, and are more coming?", a: "There are 819 tools across 33 workspaces today, and the set grows as we build tools we need for our own work. If one you want is missing, tell us." },
];
