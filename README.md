<div align="center">
  <img src="public/assets/hivly.svg" alt="Hivly Logo" width="96" height="96" />
  <h1>Hivly</h1>
  <p><strong>A hive of small, sharp, 100% private in-browser tools.</strong></p>
  <p>
    Maintained by <a href="https://github.com/OgonLabs"><strong>OgonLabs</strong></a> — an open-source organization building fast, practical, privacy-first developer and everyday tools.
  </p>

  <p>
    <a href="https://hivly.live"><img src="https://img.shields.io/badge/Live-hivly.live-f5b51b?style=for-the-badge" alt="Live Site" /></a>
    <a href="https://github.com/OgonLabs/Hivly/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-54b994?style=for-the-badge" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-20232a?style=for-the-badge&logo=react" alt="React 19" />
    <img src="https://img.shields.io/badge/Cloudflare-Workers-f38020?style=for-the-badge&logo=cloudflare" alt="Cloudflare Workers" />
  </p>
</div>

---

> [!IMPORTANT]
> **Zero Server Uploads · Zero Tracking:** Every utility in Hivly runs locally inside your browser using Web Crypto, Canvas, Web Workers, Web Audio, and Mozilla PDF.js. Your files never leave your device.

> [!NOTE]
> **About OgonLabs:** [OgonLabs](https://github.com/OgonLabs) is an open-source software organization focused on shipping clean, self-contained, open-source tools across web utilities, developer workflows, and everyday productivity. Hivly has no hidden server and no private build — contributions and pull requests are welcome.

---

## Architecture

Hivly serves pre-rendered static pages and modular client-side engines from Cloudflare Workers (or a lightweight Node.js static server for self-hosting), executing all processing directly in the user's browser.

```mermaid
flowchart LR
    User[Browser Runtime] -->|HTTPS| Edge[Cloudflare Workers / Node.js Static Server]
    Edge -->|Static HTML, CSS, Modular JS Suites| User
    User -->|Canvas / Web Crypto / PDF.js / Web Audio| Local[100% Local Processing]
```

---

## Workspace Highlights

| Area | Examples | Execution |
| :--- | :--- | :--- |
| **Media & Documents** | Image compression, GIF/APNG/WebP studios, PDF merge/split/stamp, Audio & Video tools | Browser Canvas, PDF.js, Web Audio |
| **Developer & Code** | Formatters, JSON/YAML/CSV converters, Mermaid editor, QR tools, Color & Font utilities | Modular client JS suites |
| **Calculators & Everyday** | Finance, Math, Date/Time, Health, Study, Printables, and client-side games | 100% offline-capable |

---

## Development & Deployment

<details open>
<summary><strong>Local Development & Build</strong></summary>

```bash
# Install dependencies
pnpm install

# Run Next.js development server (port 3000)
pnpm run dev:next

# Build static export and sync legacy tool routes
pnpm run build:next

# Serve static dist/ locally (port 3333)
pnpm start
```

</details>

<details>
<summary><strong>Testing & Cloudflare Deployment</strong></summary>

```bash
# Run verification test suite (18 sections)
pnpm test

# Audit, test, sync, deploy to Cloudflare Workers, and purge edge cache
pnpm run deploy:live
```

</details>

---

## Contributing

Working pull requests and bug fixes are merged and shipped directly. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines, or open an issue/PR at [`OgonLabs/Hivly`](https://github.com/OgonLabs/Hivly).

## License

Licensed under the [MIT License](LICENSE).
