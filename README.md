# Hivly - Self-Hosted Offline Browser Utilities

A self-hosted collection of client-side browser utilities for everyday productivity, conversions, formatting, and file processing. All processing runs locally in the browser runtime without sending data to external servers.

## Features

- **Client-Side Processing**: Operates using standard browser APIs (Canvas, Web Workers, WebAssembly).
- **Zero External Telemetry**: No third-party analytics, tracking scripts, or ad networks.
- **Lightweight Static Server**: Built with a zero-dependency Node.js HTTP server.
- **Systemd Integration**: Includes service configuration for Linux process management.

## Architecture

```mermaid
flowchart LR
    Client[Web Browser] -->|HTTP Port 3333| Server[Node.js Static Server]
    Server -->|Static Assets| Client
    Client -->|Local In-Memory Execution| Client
```

## Running the Service

### Manual Start

```bash
node server.js
```

The service will listen on `http://127.0.0.1:3333`.

### Systemd Service

The service can be managed on Linux systems via systemd:

```bash
systemctl status hivly.service
systemctl restart hivly.service
```

## Configuration

Environment variables can be configured in `/etc/systemd/system/hivly.service` or via environment:

- `PORT`: Listening port (default: `3333`)
- `HOST`: Listening network address (default: `0.0.0.0`)

## License

This project is licensed under the MIT License.
