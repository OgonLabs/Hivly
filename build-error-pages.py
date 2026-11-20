#!/usr/bin/env python3
import os
import json

ERRORS = {
    "400": {
        "code": "400",
        "status": "Bad Request",
        "badge": "Client Request Malformed",
        "color": "amber",
        "icon": "alert-circle",
        "tagline": "The server couldn't understand what you sent.",
        "explanation": "Your browser or device transmitted a syntax or header error that our server couldn't parse. This usually happens with corrupted query strings or expired session caches.",
        "solution": "Check the web address for stray characters, clear your browser cookies for this site, or return to the tool catalogue."
    },
    "401": {
        "code": "401",
        "status": "Unauthorized",
        "badge": "Authentication Required",
        "color": "amber",
        "icon": "lock",
        "tagline": "Access credentials are required for this section.",
        "explanation": "This area requires valid authentication credentials. If you were recently logged in or using a security token, your session may have lapsed.",
        "solution": "Sign in again, verify your credentials, or head back to our free public browser tools."
    },
    "403": {
        "code": "403",
        "status": "Forbidden",
        "badge": "Access Denied",
        "color": "amber",
        "icon": "shield-alert",
        "tagline": "You don't have permission to access this resource.",
        "explanation": "The resource is restricted. Our server understood your request, but is actively refusing to fulfill it due to directory or permission rules.",
        "solution": "If you believe this is a mistake, contact our team. Otherwise, jump back to the homepage or search our free tool index."
    },
    "404": {
        "code": "404",
        "status": "Page Not Found",
        "badge": "Resource Not Located",
        "color": "amber",
        "icon": "compass",
        "tagline": "The tool or page you're searching for isn't here.",
        "explanation": "We couldn't find anything at this URL. The tool might have moved to a new category, was renamed, or the link you followed has a typo.",
        "solution": "Use our live tool search below, pick from the top categories, or return to Hivly's home."
    },
    "405": {
        "code": "405",
        "status": "Method Not Allowed",
        "badge": "Invalid HTTP Method",
        "color": "amber",
        "icon": "slash",
        "tagline": "This endpoint cannot be called with that method.",
        "explanation": "You attempted an HTTP request method (such as POST, PUT, or DELETE) that is not supported for this static resource. All Hivly client-side tools run directly via GET in your browser.",
        "solution": "Navigate directly to the tool page using standard browser navigation."
    },
    "408": {
        "code": "408",
        "status": "Request Timeout",
        "badge": "Connection Timed Out",
        "color": "amber",
        "icon": "clock",
        "tagline": "The request took too long to complete.",
        "explanation": "The server waited for your browser to transmit the request, but the connection timed out before transmission finished. This usually happens during sudden network packet loss.",
        "solution": "Check your internet connection and refresh the page to retry."
    },
    "410": {
        "code": "410",
        "status": "Gone",
        "badge": "Permanently Retired",
        "color": "amber",
        "icon": "archive",
        "tagline": "This resource has been permanently removed.",
        "explanation": "The page or feature previously located here has been permanently deleted and has no forwarding address. We've archived it to streamline our tool catalogue.",
        "solution": "Search for an equivalent modern tool using the search box below or check the full tool directory."
    },
    "413": {
        "code": "413",
        "status": "Payload Too Large",
        "badge": "Input Size Exceeded",
        "color": "amber",
        "icon": "database",
        "tagline": "The data submitted was too big for this request.",
        "explanation": "The file or data packet transmitted exceeded the server's maximum allowable request entity size. (Note: most Hivly tools process files entirely in your browser without uploading!).",
        "solution": "Try processing a smaller file or use our local browser-based compression tools."
    },
    "429": {
        "code": "429",
        "status": "Too Many Requests",
        "badge": "Rate Limit Exceeded",
        "color": "amber",
        "icon": "activity",
        "tagline": "Whoa there, you're moving a bit too fast!",
        "explanation": "Our edge firewall detected an unusually high volume of rapid-fire requests from your IP address. We rate-limit traffic to safeguard performance for everyone.",
        "solution": "Please take a short breath, wait 30 seconds, and refresh the page."
    },
    "500": {
        "code": "500",
        "status": "Internal Server Error",
        "badge": "Server Engine Error",
        "color": "coral",
        "icon": "server",
        "tagline": "Something went wrong on our end.",
        "explanation": "Our web server encountered an unexpected glitch while preparing this page. It's not your fault—an internal exception or build discrepancy tripped a wire.",
        "solution": "Hit the refresh button below to retry, or let us know if the problem persists."
    },
    "502": {
        "code": "502",
        "status": "Bad Gateway",
        "badge": "Edge Gateway Error",
        "color": "coral",
        "icon": "radio",
        "tagline": "The edge proxy received an invalid response.",
        "explanation": "The Cloudflare edge proxy or routing layer received an invalid response from an upstream server while attempting to fulfill your request.",
        "solution": "Wait a few seconds and reload. Edge routing hiccups typically resolve almost immediately."
    },
    "503": {
        "code": "503",
        "status": "Service Unavailable",
        "badge": "Temporarily Unavailable",
        "color": "coral",
        "icon": "tool",
        "tagline": "Our servers are momentarily catching their breath.",
        "explanation": "The service is currently unable to handle your request due to temporary maintenance, heavy load, or a worker restart.",
        "solution": "We'll be back in just a moment. Please check back in a few seconds."
    },
    "504": {
        "code": "504",
        "status": "Gateway Timeout",
        "badge": "Upstream Timeout",
        "color": "coral",
        "icon": "wifi-off",
        "tagline": "The gateway timed out waiting for the origin.",
        "explanation": "The edge server acted as a gateway and did not receive a timely response from the backend node or DNS resolver.",
        "solution": "Check your internet connection, refresh the page, or check back shortly."
    }
}

ICONS_SVG = {
    "compass": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    "server": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>',
    "alert-circle": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    "lock": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    "shield-alert": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    "slash": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" x2="19.07" y1="4.93" y2="19.07"/></svg>',
    "clock": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    "archive": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    "database": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>',
    "activity": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.48 12H2"/></svg>',
    "radio": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
    "tool": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.24-1.74h-.5a1 1 0 0 0-.71.29L9.75 4.83a1 1 0 0 0 0 1.41l3.54 3.54a1 1 0 0 0 1.41 0l1.54-1.54a1 1 0 0 1 1.41 0l2.83 2.83a1 1 0 0 0 1.02.26z"/></svg>',
    "wifi-off": '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/></svg>'
}

POPULAR_TOOLS = [
    {"label": "PDF to Word Converter", "url": "/pdf/pdf-to-word/", "cat": "pdf"},
    {"label": "Compress PDF", "url": "/pdf/compress-pdf/", "cat": "pdf"},
    {"label": "Image Compressor", "url": "/image/image-compressor/", "cat": "image"},
    {"label": "Remove Background", "url": "/image/remove-background/", "cat": "image"},
    {"label": "JSON Formatter & Validator", "url": "/dev/json-formatter/", "cat": "dev"},
    {"label": "QR Code Generator", "url": "/qr/qr-code-generator/", "cat": "qr"},
    {"label": "Scientific Calculator", "url": "/math/scientific-calculator/", "cat": "math"},
    {"label": "Excel to JSON Converter", "url": "/excel/excel-to-json/", "cat": "excel"},
    {"label": "Word Counter", "url": "/text/word-counter/", "cat": "text"},
    {"label": "ZIP Creator & Extractor", "url": "/files/zip-creator/", "cat": "files"},
    {"label": "Color Palette Picker", "url": "/color/color-palette-generator/", "cat": "color"},
    {"label": "Mortgage Calculator", "url": "/finance/mortgage-calculator/", "cat": "finance"}
]

def render_error_html(active_code="404", is_tester=False):
    err = ERRORS.get(str(active_code), ERRORS["404"])
    code = err["code"]
    status = err["status"]
    badge = err["badge"]
    color = err["color"]
    tagline = err["tagline"]
    explanation = err["explanation"]
    solution = err["solution"]
    icon_svg = ICONS_SVG.get(err.get("icon", "compass"), ICONS_SVG["compass"])

    is_server_err = int(code) >= 500
    theme_accent = "var(--err, #e0574f)" if is_server_err else "var(--accent, #e0613f)"
    theme_tint = "oklch(93.5% .04 18)" if is_server_err else "oklch(93.5% .04 36)"
    theme_badge_bg = "rgba(224, 87, 79, 0.12)" if is_server_err else "rgba(245, 158, 11, 0.15)"
    theme_badge_text = "#b91c1c" if is_server_err else "#b45309"
    theme_badge_border = "rgba(224, 87, 79, 0.3)" if is_server_err else "rgba(245, 158, 11, 0.35)"

    title = f"{code} — {status} | Hivly"

    # Build pills for switcher
    pills_html = []
    for c, item in ERRORS.items():
        is_active = (c == str(active_code))
        is_5xx = int(c) >= 500
        active_class = "error-pill-active" if is_active else ""
        c_badge_style = "border-red-400 text-red-700 bg-red-50" if is_5xx else "border-amber-400 text-amber-800 bg-amber-50"
        pills_html.append(f"""
          <button type="button" data-code="{c}" onclick="switchErrorCode('{c}')" 
            class="error-pill flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-mono border transition-all duration-150 {c_badge_style} {active_class}">
            <span class="w-1.5 h-1.5 rounded-full {'bg-red-500' if is_5xx else 'bg-amber-500'}"></span>
            <span>{c}</span>
          </button>
        """)
    pills_joined = "".join(pills_html)

    # Build tester toolbar only if is_tester is True
    aside_toolbar = f"""
  <!-- Interactive Error Previewer / Tester Toolbar -->
  <aside aria-label="Error Code Testing Bar" class="border-b border-[var(--rule)] bg-white/90 backdrop-blur-md px-4 py-2.5 shadow-xs sticky top-[57px] z-40">
    <div class="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wide bg-[var(--paper-3)] text-[var(--ink)]">
          <svg class="w-3.5 h-3.5 text-[var(--accent)]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/></svg>
          Error Lab
        </span>
        <span class="text-xs text-[var(--ink-muted)] hidden md:inline">Click any code to preview its UI instantly:</span>
      </div>

      <!-- Quick switcher pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
        {pills_joined}
      </div>
    </div>
  </aside>""" if is_tester else ""
    categories = [
        {"name": "PDF Suite", "desc": "Merge, split, compress, edit", "url": "/pdf/", "badge": "16 tools", "icon": "file-text"},
        {"name": "Image Studio", "desc": "Convert, compress, crop, resize", "url": "/image/", "badge": "34 tools", "icon": "image"},
        {"name": "Dev Utilities", "desc": "JSON, Base64, RegEx, diffs", "url": "/dev/", "badge": "42 tools", "icon": "code"},
        {"name": "Math & Finance", "desc": "Scientific, loan, investment", "url": "/math/", "badge": "28 tools", "icon": "calculator"},
        {"name": "File Tools", "desc": "Archive, extract, hash, inspect", "url": "/files/", "badge": "22 tools", "icon": "folder"},
        {"name": "Text Tools", "desc": "Count, case, clean, diff", "url": "/text/", "badge": "18 tools", "icon": "type"}
    ]
    cards_html = []
    for cat in categories:
        cards_html.append(f"""
          <a href="{cat['url']}" class="group flex flex-col p-4 rounded-2xl border border-[var(--rule)] bg-white hover:border-[var(--accent)] hover:shadow-md transition-all">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-semibold uppercase tracking-wider text-[var(--accent-deep)] font-mono">{cat['badge']}</span>
              <svg class="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-deep)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M7 17 17 7M7 7h10v10"/></svg>
            </div>
            <h3 class="font-bold text-base text-[var(--ink)] group-hover:text-[var(--accent-deep)] transition-colors">{cat['name']}</h3>
            <p class="text-xs text-[var(--ink-muted)] mt-1">{cat['desc']}</p>
          </a>
        """)
    cards_joined = "".join(cards_html)

    json_errors = json.dumps(ERRORS)
    json_tools = json.dumps(POPULAR_TOOLS)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1" name="viewport"/>
  <title id="page-meta-title">{title}</title>
  <meta id="page-meta-desc" content="{tagline} Free, private browser tools for everyday work at Hivly." name="description"/>
  <meta content="noindex, follow" name="robots"/>
  <link href="/favicon.ico" rel="icon" sizes="any"/>
  <link href="/favicon-32.png" rel="icon" sizes="32x32" type="image/png"/>
  <link href="/apple-touch-icon.png" rel="apple-touch-icon"/>
  <link href="/manifest.webmanifest" rel="manifest"/>
  <meta content="#241f1c" name="theme-color"/>

  <!-- Google AdSense Tag -->
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4078921734446949" crossorigin="anonymous"></script>

  <!-- Typography & Core CSS -->
  <link rel="stylesheet" href="/_astro/BaseLayout.CZPvEZTc.css"/>

  <style>
    :root {{
      --paper: oklch(97.1% .008 75);
      --paper-2: oklch(94.5% .011 75);
      --paper-3: oklch(92.5% .013 75);
      --rule: oklch(88% .012 75);
      --ink: oklch(23.5% .018 58);
      --ink-muted: oklch(40% .022 58);
      --ink-soft: oklch(44% .022 58);
      --accent: oklch(54% .165 34);
      --accent-deep: oklch(47.5% .155 34);
      --on-accent: oklch(98.5% .01 70);
      --err: #e0574f;
      --font-display: "Bricolage Grotesque Variable", ui-sans-serif, system-ui, sans-serif;
      --font-sans: "Figtree Variable", ui-sans-serif, system-ui, sans-serif;
      --font-mono: "IBM Plex Mono", ui-monospace, monospace;
    }}

    .hex {{
      clip-path: polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%);
    }}

    .error-pill {{
      cursor: pointer;
      user-select: none;
    }}
    .error-pill:hover {{
      transform: translateY(-1px);
      box-shadow: 0 2px 6px rgba(0,0,0,0.08);
    }}
    .error-pill-active {{
      ring: 2px solid var(--accent-deep);
      outline: 2px solid var(--accent);
      outline-offset: 1px;
      font-weight: 700 !important;
      transform: scale(1.05);
    }}

    .search-suggestion-item:hover {{
      background: var(--paper-2);
    }}
  </style>
</head>

<body class="bg-[var(--paper)] text-[var(--ink)] font-sans min-h-screen flex flex-col antialiased selection:bg-[var(--accent)] selection:text-white">

  <!-- Universal Header -->
  <header class="sticky top-0 z-50 border-b border-[var(--rule-dark,oklch(33%.02 54))] bg-[var(--ink-surface,oklch(20.5%.016 54))] text-[var(--on-dark,oklch(94%.008 75))]">
    <nav aria-label="Primary" class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <a class="flex shrink-0 items-center gap-2.5" href="/" title="Return to Hivly Home">
        <span aria-hidden="true" class="hex grid h-8 w-8 place-items-center bg-[var(--accent)] font-[var(--font-display)] text-base font-bold text-[var(--on-accent)]">
          h
        </span>
        <span class="font-[var(--font-display)] text-lg font-bold tracking-tight text-white">
          Hivly
        </span>
      </a>

      <!-- Quick Nav Links -->
      <div class="flex items-center gap-2 sm:gap-4 text-sm font-medium">
        <a href="/tools/" class="rounded-lg px-2.5 py-1.5 hover:bg-white/10 transition-colors text-white/90">
          All 753 Tools
        </a>
        <a href="/pdf/" class="hidden sm:inline-block rounded-lg px-2.5 py-1.5 hover:bg-white/10 transition-colors text-white/80">
          PDF
        </a>
        <a href="/image/" class="hidden sm:inline-block rounded-lg px-2.5 py-1.5 hover:bg-white/10 transition-colors text-white/80">
          Image
        </a>
        <a href="/dev/" class="hidden sm:inline-block rounded-lg px-2.5 py-1.5 hover:bg-white/10 transition-colors text-white/80">
          Dev
        </a>
        <a href="/" class="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity">
          Home
        </a>
      </div>
    </nav>
  </header>

  {aside_toolbar}

  <!-- Main Hero Error Content -->
  <main class="flex-1 mx-auto max-w-4xl px-4 py-10 sm:py-16 w-full">

    <div class="rounded-3xl border border-[var(--rule)] bg-white p-6 sm:p-12 shadow-[var(--shadow,0_18px_44px_-20px_rgba(0,0,0,0.1))] text-center relative overflow-hidden">
      <!-- Ambient subtle background decorative radial glow -->
      <div id="ambient-glow" class="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-20 blur-3xl" style="background:{theme_accent}"></div>

      <!-- Badge row -->
      <div class="flex items-center justify-center gap-2 mb-4">
        <span id="error-badge-pill" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold font-mono" style="background:{theme_badge_bg}; color:{theme_badge_text}; border:1px solid {theme_badge_border}">
          <span id="error-badge-dot" class="w-2 h-2 rounded-full" style="background:{theme_badge_text}"></span>
          <span id="error-badge-text">HTTP {code} &bull; {badge}</span>
        </span>
      </div>

      <!-- Large Status Code -->
      <div class="flex items-center justify-center gap-3 my-2">
        <div id="error-icon-box" class="hex grid h-16 w-16 place-items-center text-white shadow-md transition-all duration-200" style="background:{theme_accent}">
          {icon_svg}
        </div>
        <h1 id="error-code-num" class="font-[var(--font-display)] text-5xl sm:text-7xl font-extrabold tracking-tight text-[var(--ink)]">
          {code}
        </h1>
      </div>

      <!-- Title / Tagline -->
      <h2 id="error-title-text" class="font-[var(--font-display)] text-2xl sm:text-3xl font-bold text-[var(--ink)] mt-3">
        {status}
      </h2>
      <p id="error-tagline-text" class="text-base sm:text-lg font-medium text-[var(--accent-deep)] mt-1 max-w-lg mx-auto">
        {tagline}
      </p>

      <!-- Explanation -->
      <p id="error-explanation-text" class="text-sm sm:text-base text-[var(--ink-muted)] mt-4 max-w-xl mx-auto leading-relaxed">
        {explanation}
      </p>

      <!-- Solution callout -->
      <div class="mt-6 p-4 rounded-2xl bg-[var(--paper-2)] border border-[var(--rule)] max-w-xl mx-auto text-left flex items-start gap-3">
        <span class="hex grid h-6 w-6 shrink-0 place-items-center bg-[var(--accent)] text-white text-xs font-bold mt-0.5">!</span>
        <div class="text-xs sm:text-sm text-[var(--ink)]">
          <strong class="font-semibold text-[var(--ink)]">Recommended Action:</strong>
          <span id="error-solution-text" class="block text-[var(--ink-muted)] mt-0.5">{solution}</span>
        </div>
      </div>

      <!-- Live Tool Search Bar -->
      <div class="mt-8 max-w-lg mx-auto text-left relative">
        <label for="error-tool-search" class="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
          Find any tool on Hivly:
        </label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--ink-muted)]">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
          <input
            id="error-tool-search"
            type="text"
            placeholder="Type a tool name (e.g. PDF merge, SVG viewer, loan calculator)..."
            class="w-full pl-10 pr-24 py-3 text-sm rounded-xl border border-[var(--rule)] bg-[var(--paper)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-all"
            autocomplete="off"
          />
          <button
            type="button"
            id="search-clear-btn"
            class="hidden absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] font-mono rounded hover:bg-gray-100"
            onclick="clearSearch()"
          >
            Clear
          </button>
        </div>

        <!-- Autocomplete Suggestions Dropdown -->
        <div id="search-suggestions" class="hidden absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[var(--rule)] bg-white p-2 shadow-xl max-h-60 overflow-y-auto">
          <!-- Populated by JS -->
        </div>
      </div>

      <!-- Action buttons -->
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <a href="/" class="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white shadow hover:opacity-90 transition-opacity">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          Return to Home
        </a>

        <a href="/tools/" class="flex items-center gap-2 rounded-xl border border-[var(--rule)] bg-white px-5 py-3 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--paper-2)] transition-colors">
          Browse All 753 Tools
        </a>

        <button type="button" onclick="window.location.reload()" class="flex items-center gap-2 rounded-xl border border-[var(--rule)] bg-white px-5 py-3 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--paper-2)] transition-colors">
          <svg class="w-4 h-4 text-[var(--ink-muted)]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
          Try Again
        </button>

        <a href="/contact/" class="flex items-center gap-1.5 px-3 py-3 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--accent-deep)] transition-colors">
          Report an Issue &rarr;
        </a>
      </div>

    </div>

    <!-- Category Shortcuts Section -->
    <div class="mt-12">
      <div class="flex items-center justify-between mb-4">
        <h2 class="font-[var(--font-display)] text-lg font-bold text-[var(--ink)]">
          Explore Popular Tool Categories
        </h2>
        <a href="/tools/" class="text-xs font-semibold text-[var(--accent-deep)] hover:underline">
          View all &rarr;
        </a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {cards_joined}
      </div>
    </div>

  </main>

  <!-- Universal Footer -->
  <footer class="mt-20 border-t border-[var(--rule-dark,oklch(33%.02 54))] bg-[var(--ink-surface,oklch(20.5%.016 54))] text-[var(--on-dark,oklch(94%.008 75))]">
    <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <span aria-hidden="true" class="hex grid h-7 w-7 place-items-center bg-[var(--accent)] font-[var(--font-display)] text-sm font-bold text-white">
            h
          </span>
          <p class="font-[var(--font-display)] text-base font-bold text-white">Hivly</p>
          <span class="text-xs text-white/50">&mdash; Fast, private in-browser utilities</span>
        </div>
        <div class="flex items-center gap-4 text-xs text-white/70">
          <a href="/about/" class="hover:text-white transition-colors">About</a>
          <a href="/privacy/" class="hover:text-white transition-colors">Privacy</a>
          <a href="/terms/" class="hover:text-white transition-colors">Terms</a>
          <a href="/contact/" class="hover:text-white transition-colors">Contact</a>
        </div>
      </div>
    </div>
  </footer>

  <!-- Interactive Search & Error Switching Engine -->
  <script>
    const ERROR_DATA = {json_errors};
    const ALL_TOOLS = {json_tools};

    const SVG_MAP = {{
      "compass": '{ICONS_SVG["compass"].replace("'", "\\'")}',
      "server": '{ICONS_SVG["server"].replace("'", "\\'")}',
      "alert-circle": '{ICONS_SVG["alert-circle"].replace("'", "\\'")}',
      "lock": '{ICONS_SVG["lock"].replace("'", "\\'")}',
      "shield-alert": '{ICONS_SVG["shield-alert"].replace("'", "\\'")}',
      "slash": '{ICONS_SVG["slash"].replace("'", "\\'")}',
      "clock": '{ICONS_SVG["clock"].replace("'", "\\'")}',
      "archive": '{ICONS_SVG["archive"].replace("'", "\\'")}',
      "database": '{ICONS_SVG["database"].replace("'", "\\'")}',
      "activity": '{ICONS_SVG["activity"].replace("'", "\\'")}',
      "radio": '{ICONS_SVG["radio"].replace("'", "\\'")}',
      "tool": '{ICONS_SVG["tool"].replace("'", "\\'")}',
      "wifi-off": '{ICONS_SVG["wifi-off"].replace("'", "\\'")}'
    }};

    function switchErrorCode(code) {{
      const data = ERROR_DATA[code];
      if (!data) return;

      const isServer = parseInt(code, 10) >= 500;
      const themeAccent = isServer ? 'var(--err, #e0574f)' : 'var(--accent, #e0613f)';
      const badgeBg = isServer ? 'rgba(224, 87, 79, 0.12)' : 'rgba(245, 158, 11, 0.15)';
      const badgeText = isServer ? '#b91c1c' : '#b45309';
      const badgeBorder = isServer ? 'rgba(224, 87, 79, 0.3)' : 'rgba(245, 158, 11, 0.35)';

      // Update DOM
      document.getElementById('page-meta-title').innerText = code + ' — ' + data.status + ' | Hivly';
      document.getElementById('error-code-num').innerText = code;
      document.getElementById('error-title-text').innerText = data.status;
      document.getElementById('error-tagline-text').innerText = data.tagline;
      document.getElementById('error-explanation-text').innerText = data.explanation;
      document.getElementById('error-solution-text').innerText = data.solution;
      document.getElementById('error-badge-text').innerText = 'HTTP ' + code + ' • ' + data.badge;

      // Update badge colors
      const badgePill = document.getElementById('error-badge-pill');
      badgePill.style.background = badgeBg;
      badgePill.style.color = badgeText;
      badgePill.style.borderColor = badgeBorder;
      document.getElementById('error-badge-dot').style.background = badgeText;

      // Update icon & ambient glow
      const iconBox = document.getElementById('error-icon-box');
      iconBox.style.background = themeAccent;
      iconBox.innerHTML = SVG_MAP[data.icon] || SVG_MAP['compass'];
      document.getElementById('ambient-glow').style.background = themeAccent;

      // Update active pill state
      document.querySelectorAll('.error-pill').forEach(btn => {{
        if (btn.dataset.code === code) {{
          btn.classList.add('error-pill-active');
        }} else {{
          btn.classList.remove('error-pill-active');
        }}
      }});

      // Push history state if supported
      try {{
        window.history.replaceState({{ code: code }}, '', '/error/' + code + '/');
      }} catch (e) {{}}
    }}

    // Real-time Tool Search
    const searchInput = document.getElementById('error-tool-search');
    const suggestionsBox = document.getElementById('search-suggestions');
    const clearBtn = document.getElementById('search-clear-btn');

    searchInput.addEventListener('input', function() {{
      const query = this.value.trim().toLowerCase();
      if (!query) {{
        suggestionsBox.classList.add('hidden');
        clearBtn.classList.add('hidden');
        return;
      }}
      clearBtn.classList.remove('hidden');

      const matches = ALL_TOOLS.filter(t => 
        t.label.toLowerCase().includes(query) || t.cat.toLowerCase().includes(query)
      ).slice(0, 8);

      if (matches.length === 0) {{
        suggestionsBox.innerHTML = '<div class="p-3 text-xs text-[var(--ink-muted)] text-center">No matching tools found. <a href="/tools/" class="font-bold text-[var(--accent)] underline">Browse all 753 tools</a></div>';
      }} else {{
        suggestionsBox.innerHTML = matches.map(m => `
          <a href="${{m.url}}" class="search-suggestion-item flex items-center justify-between p-2.5 rounded-xl transition-colors">
            <span class="text-xs font-semibold text-[var(--ink)]">${{m.label}}</span>
            <span class="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[var(--paper-2)] text-[var(--ink-muted)] font-semibold">${{m.cat}}</span>
          </a>
        `).join('');
      }}
      suggestionsBox.classList.remove('hidden');
    }});

    function clearSearch() {{
      searchInput.value = '';
      suggestionsBox.classList.add('hidden');
      clearBtn.classList.add('hidden');
      searchInput.focus();
    }}

    // Hide suggestions on outside click
    document.addEventListener('click', function(e) {{
      if (!searchInput.contains(e.target) && !suggestionsBox.contains(e.target)) {{
        suggestionsBox.classList.add('hidden');
      }}
    }});

    // Check URL on initial load (e.g. /error/500/ or /error/403/)
    window.addEventListener('DOMContentLoaded', function() {{
      const pathParts = window.location.pathname.replace(/^\\/+|\\/+$/g, '').split('/');
      if (pathParts[0] === 'error' && pathParts[1] && ERROR_DATA[pathParts[1]]) {{
        switchErrorCode(pathParts[1]);
      }}
    }});
  </script>
</body>
</html>"""

def main():
    dist_dir = "/root/hivly/dist"
    error_dir = os.path.join(dist_dir, "error")
    os.makedirs(error_dir, exist_ok=True)

    # 1. Generate /dist/404.html (primary 404 page)
    p404 = os.path.join(dist_dir, "404.html")
    with open(p404, "w", encoding="utf-8") as f:
        f.write(render_error_html("404"))
    print(f"Generated: {p404}")

    # 1b. Also write /dist/404/index.html
    p404_dir = os.path.join(dist_dir, "404")
    os.makedirs(p404_dir, exist_ok=True)
    with open(os.path.join(p404_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(render_error_html("404"))

    # 2. Generate /dist/500.html (primary 500 page)
    p500 = os.path.join(dist_dir, "500.html")
    with open(p500, "w", encoding="utf-8") as f:
        f.write(render_error_html("500"))
    print(f"Generated: {p500}")

    # 2b. Also write /dist/500/index.html
    p500_dir = os.path.join(dist_dir, "500")
    os.makedirs(p500_dir, exist_ok=True)
    with open(os.path.join(p500_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(render_error_html("500"))

    # 3. Generate /dist/error/index.html (interactive error testing suite)
    perror_idx = os.path.join(error_dir, "index.html")
    with open(perror_idx, "w", encoding="utf-8") as f:
        f.write(render_error_html("404", is_tester=True))
    print(f"Generated: {perror_idx}")

    # 4. Generate individual clean error pages for each code: /dist/error/<code-num>/index.html
    for code in ERRORS.keys():
        sub_dir = os.path.join(error_dir, code)
        os.makedirs(sub_dir, exist_ok=True)
        sub_file = os.path.join(sub_dir, "index.html")
        with open(sub_file, "w", encoding="utf-8") as f:
            f.write(render_error_html(code, is_tester=False))
        print(f"Generated: {sub_file}")

if __name__ == "__main__":
    main()
