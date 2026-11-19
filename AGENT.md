# AI Agent Guide - Web Tools Platform

## Architecture Overview
- **Runtime**: Node.js static HTTP server (`server.js`) listening on `0.0.0.0:3333`.
- **Static Assets**: Stored in `./dist/`. Serves pre-rendered HTML, client-side JS bundles (`./dist/_astro/`), and local font files.
- **Service Management**: Managed as a systemd service (`hivly.service`).

## Development Workflow
- To test server locally: `node server.js`
- To check background service: `systemctl status hivly.service`
- All asset paths are local and relative. External tracking scripts and ad tags are stripped from HTML files.
