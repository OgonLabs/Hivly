# Contributing to Hivly

Thank you for your interest in improving Hivly.

## Development Workflow

1. Use `pnpm` as the package manager.
2. Install dependencies with `pnpm install --silent`.
3. Start the local server on port 3333 with `pnpm start` or manage the systemd service with `systemctl status hivly`.
4. Ensure all computational tools execute 100% on the client side without remote server transmission.

## Code Standards

* Follow modular, readable vanilla JavaScript in `dist/js/hivly-core-engine.js`.
* Guard against `NaN` and divisions by zero using fallback helpers (`safeNum`).
* Keep UI styling aligned with Tailwind color variables and theme tokens.

## Testing & Verification

* Verify client reactivity and error-free console logs using `playwright-cli`.
* Validate JavaScript syntax prior to commits using `node -c`.
* Ensure zero IP leaks and sensitive credential exposure in git history.
