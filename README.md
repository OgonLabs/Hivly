<div align="center">
  <img src="public/assets/hivly.svg" alt="Hivly Logo" width="96" height="96" />
  <h1>Hivly</h1>
  <p><strong>850+ free, client-side browser tools across 35 workspaces.</strong></p>
  <p>
    Maintained by <a href="https://github.com/OgonLabs"><strong>OgonLabs</strong></a>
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
> **Local Processing:** Every tool runs inside your browser using Web Crypto, Canvas, Web Workers, Web Audio, and Mozilla PDF.js. Files stay on your device.

> [!NOTE]
> **Open Source:** Hivly is maintained by [OgonLabs](https://github.com/OgonLabs). Contributions, bug reports, and pull requests are welcome.

---

## Architecture

Hivly builds a static export (`./dist`) served by Cloudflare Workers (`src/worker.js`) in production or by `server.js` for local/VPS hosting.

```mermaid
flowchart LR
    User[Browser] -->|HTTPS| Edge[Cloudflare Workers / Node.js server.js]
    Edge -->|Static HTML, CSS, Modular JS Suites| User
    Edge -->|/api/contact & /api/unsubscribe| Mail[Turnstile + Brevo + KV]
    User -->|Canvas / Web Crypto / PDF.js / Web Audio| Local[Local Browser Execution]
```

---

## Workspace Highlights

| Area | Examples | Execution |
| :--- | :--- | :--- |
| **Media & Documents** | Image compression, GIF/APNG/WebP studios, PDF merge/split/stamp, Audio & Video tools | Browser Canvas, PDF.js, Web Audio |
| **Developer & Code** | Formatters, JSON/YAML/CSV converters, Mermaid editor, QR tools, Color & Font utilities | Modular client JS suites |
| **Calculators & Everyday** | Finance, Math, Date/Time, Health, Study, Printables, and client-side games | 100% offline-capable |

---

## Local Development

```bash
# Install dependencies
pnpm install

# Run Next.js dev server (port 3000)
pnpm run dev:next

# Build static export and sync legacy tool routes into dist/
pnpm run build:next

# Serve dist/ locally (port 3333)
pnpm start

# Run verification suite (18 checks)
pnpm test
```

---

## Self-Hosting & Deployment

You can host Hivly on **Cloudflare Workers** (full stack including `/api/contact` and `/api/unsubscribe`), on **your own VPS/server** with Node.js, or on **Vercel / any static host**.

<details open>
<summary><strong>1. Cloudflare Workers (Full Production Setup)</strong></summary>

1. **Create a KV namespace** for contact cooldowns and `/unsubscribe` preferences:
   ```bash
   cf kv namespaces create --body '{"title":"HIVLY_CONTACT_KV"}'
   ```
   Update the `id` in `cloudflare.config.ts` and `.cloudflare/output/v1/workers/default/worker.config.json` under `CONTACT_KV`.

2. **Create a Cloudflare Turnstile widget** for your domain (`managed` mode) and set `TURNSTILE_SITE_KEY` in `app/contact/page.tsx`.

3. **Set Worker secrets** (never commit these):
   ```bash
   cf workers secrets update TURNSTILE_SECRET --script-name hivly --body '{"name":"TURNSTILE_SECRET","text":"<your-turnstile-secret>","type":"secret_text"}'
   cf workers secrets update BREVO_API_KEY --script-name hivly --body '{"name":"BREVO_API_KEY","text":"<your-brevo-xkeysib-key>","type":"secret_text"}'
   cf workers secrets update UNSUBSCRIBE_SECRET --script-name hivly --body '{"name":"UNSUBSCRIBE_SECRET","text":"<random-64-hex>","type":"secret_text"}'
   ```

4. **Build and deploy**:
   ```bash
   pnpm run build:next
   pnpm run deploy:live
   ```

</details>

<details>
<summary><strong>2. Own VPS / Linux Server (Node.js)</strong></summary>

`server.js` serves `./dist` with security headers, clean URLs, and a lightweight `/api/contact` endpoint on port `3333`.

```bash
# 1. Clone and build
git clone https://github.com/OgonLabs/Hivly.git
cd Hivly
pnpm install
pnpm run build:next

# 2. Start the server (port 3333)
pnpm start
```

Put Nginx or Caddy in front of `http://127.0.0.1:3333` for HTTPS, or run `pnpm start` under `systemd` / PM2.

> [!TIP]
> If you self-host with `server.js` and want real email delivery from `/contact/`, point `/api/contact` to your own mailer (e.g., Brevo, Resend, or Nodemailer) or disable the form in `app/contact/page.tsx`.

</details>

<details>
<summary><strong>3. Vercel / Netlify / Cloudflare Pages (Static Hosting)</strong></summary>

All 850+ tools run client-side and work on any static host:

- **Build command**: `pnpm run build:next`
- **Output directory**: `dist` (or `out` for Next.js pages only; `dist` includes all legacy + studio tools)

> [!NOTE]
> Static hosts do not run `src/worker.js`, so `/api/contact` and `/api/unsubscribe` will need a serverless function (e.g. a Vercel Route Handler) if you want the contact form active.

</details>

---

## Contributing

Pull requests and bug reports are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines, or open an issue at [`OgonLabs/Hivly`](https://github.com/OgonLabs/Hivly).

## License

Licensed under the [MIT License](LICENSE).
