<div align="center">

<img src="assets/images/OpenCode2API_Banner.webp" alt="OpenCode2API Banner" width="100%">

# OpenCode2API-Proxy

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![npm version](https://img.shields.io/npm/v/opencode2api-proxy.svg?logo=npm&logoColor=white)](https://www.npmjs.com/package/opencode2api-proxy)
[![CI](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml/badge.svg)](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml)
[![Node.js Version](https://img.shields.io/badge/Node.js-%3E%3D26.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![OpenCode](https://img.shields.io/badge/OpenCode-FF6900?logo=opencode&logoColor=white)](https://opencode.ai/)
[![OpenAI Compatible](https://img.shields.io/badge/OpenAI-Compatible-412991?logo=openai&logoColor=white)](https://platform.openai.com/docs/api-reference)

<p align="center">
  OpenCode Zen and Go to a universal OpenAI, Responses and Anthropic compatible API router. Serve <b>Zen</b> and <b>Go</b> models from one endpoint with <b>protocol conversion, streaming, key rotation, rich model attributes, and a built-in control WebUI with AI Chat and one-click self-updating</b>.
</p>

<p align="center">
  <b><a href="README.md">English</a></b> • <b><a href="README_ZH.md">简体中文 (Simplified Chinese)</a></b> • <b><a href="README_FA.md">فارسی (Persian)</a></b> • <b><a href="https://opencode2api.rovoid.tech">Website</a></b> • <b><a href="https://opencode2api.rovoid.tech/docs">Documentation</a></b>
</p>

[Overview](#what-is-opencode2api-proxy) • [Features](#key-features) • [Quick Start](#quick-start) • [Clients](#client-integration) • [Architecture](#architecture--structure) • [Guides](#advanced-guides) • [Disclaimer](#disclaimer--legal-notice) • [References](#references--acknowledgements) • [License](#license)

</div>

## Table of Contents

- [What is OpenCode2API-Proxy?](#what-is-opencode2api-proxy)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
  - [Method 1: npm](#method-1-npm)
  - [Method 2: Releases](#method-2-releases)
  - [Method 3: Cloud](#method-3-cloud)
  - [Method 4: Docker](#method-4-docker)
  - [Method 5: VPS](#method-5-vps)
- [Client Integration](#client-integration)
- [Architecture & Structure](#architecture--structure)
- [Advanced Guides](#advanced-guides)
  - [WebUI Control Panel & AI Chat Suite](#webui-control-panel--ai-chat-suite)
  - [Automatic Update System](#automatic-update-system)
  - [Protocol Conversion](#protocol-conversion)
  - [Key Rotation & Failure Handling](#key-rotation--failure-handling)
  - [Free Tier, Relay & Self-Healing](#free-tier-relay--self-healing)
  - [Environment Variables](#environment-variables)
- [Development & Testing](#development--testing)
  - [Continuous Integration (CI)](#continuous-integration-ci)
  - [Building & Publishing Releases](#building--publishing-releases)
- [Disclaimer & Legal Notice](#disclaimer--legal-notice)
- [References & Acknowledgements](#references--acknowledgements)
- [License](#license)

## What is OpenCode2API-Proxy?

[OpenCode](https://opencode.ai/) serves its **Zen** and **Go** model families behind two different wire shapes. The Zen lane expects the OpenCode 1.x request format, the Go lane the OpenCode 2.x CLI format, and neither is directly consumable by the OpenAI-compatible clients developers actually use.

**OpenCode2API-Proxy** bridges that gap:

1. It discovers the models OpenCode publishes, per tier, and learns each model's **native protocol** and **rich attributes** (context windows, limits, modalities, capabilities) from OpenCode's own capability catalog.
2. It serves a single endpoint that speaks **OpenAI Chat Completions**, **OpenAI Responses** and **Anthropic Messages** at the same time, converting a request from the client's protocol to the upstream's and converting the answer back.
3. It rotates across several upstream keys, cools down the ones that fail, and falls back from the anonymous lane to the authenticated tiers.
4. It ships an advanced **control WebUI & AI Chat Suite** with System, Dark, and Light themes on every deployment method, featuring streaming chat inference, IDE-style document previews, 30-day stateless sessions, and a one-click Cloudflare Worker self-updater.

> **Note**: The Go lane requires an active OpenCode Go subscription and a workspace in the Global region. The free tier is served from the official OpenCode client only, so it needs that client's TLS fingerprint. See [Disclaimer & Legal Notice](#disclaimer--legal-notice).

> **Reference**: Inspired by and referencing the original [jasonxu114514/opencode2api](https://github.com/jasonxu114514/opencode2api) repository.

## Key Features

- **Three Protocols, One Endpoint**: `/v1/chat/completions`, `/v1/responses` and `/v1/messages` all accept the same request body and answer in the protocol the client asked for.
- **Multi-Platform Deployment**: Run from npm, prebuilt releases, Docker, Cloudflare Workers, Vercel, Render, or a VPS (Linux systemd / Windows Scheduled Task). Proxy and Relay can run separately or together on one port (`both`).
- **Advanced WebUI & AI Chat Suite**:
  - **Interactive AI Chat Panel**: Real-time SSE streaming inference, tool call execution visualization, live process indicator, message jump navigation, timeline groups, and search highlighting.
  - **In-Place Markdown Composer**: Rich-text composer with custom formatting context menu and custom modal hyperlink overlay (zero browser alert popups).
  - **File Preview Panel**: Responsive split-pane and mobile overlay preview panel for text, Markdown, HTML, CSV, and PDF documents with segmented Preview / IDE raw mode, line numbers gutter, and download menu.
  - **Draft & Staging Persistence**: Unsent messages, conversation preview panel states, and media staging persist in `localStorage` across reloads with edge gradient fades.
  - **Theme Switcher**: System (default), Dark, and Light mode switcher with upward combobox menu, SVG icons, greyscale OKLCH tokens, and `localStorage` persistence.
  - **Instant Skeleton Loading**: Instant route skeleton states and smooth horizontal sliding sidebar collapse animation.
  - **Interactive Monitor & Charts**: Real-time request counters, latency tracking, uptime scales (days/weeks/months/years), and SVG charts.
- **Automatic Update Checker & One-Click Cloudflare Worker Updater**:
  - Checks GitHub Releases and npm registry on a 15-minute cache with in-panel release notes preview.
  - One-click remote update for Cloudflare Workers using a scoped Cloudflare API token (`workers:write`).
  - Automatic update commands for Node.js git repos (`git pull --ff-only && npm run build`) and npm global installs.
- **Robust 30-Day Stateless Sessions & Persistence**:
  - HMAC-SHA256 signed stateless session tokens in HTTP-only cookies (`opencode2api_session`) surviving Worker cold-starts.
  - Server state sidecar persistence (`.opencode2api-state.json`) for local daemon sessions, metrics, and logs.
  - SPA routing with history navigation, preserving custom paths (`WEBUI_PATH` / `ADMIN_PATH`) without reload logout.
- **Dynamic Model Discovery & Rich Attributes**:
  - Discovers models on Zen and Go tiers and learns native protocols, context window lengths, token limits, and input/output modalities.
  - Exposes detailed descriptors on both daemon and Worker `/v1/models` endpoints.
  - Preserves full model context windows without down-tiering in free equivalents.
- **Protocol-Native Routing**: A request is sent in the upstream's own protocol, so no conversion happens on the hot path unless the client asked for a different one.
- **Key Rotation & Cooldown**: A 401, 403 or 429 rotates to the next key of the tier; the failing key is cooled down with an exponential backoff, and a non-retryable 4xx leaves the tier immediately.
- **OpenCode Self-Healing & Quota Bypass**:
  - **OpenCode Unlimited Lane**: Rotates device/session/project identities on quota walls across a wide IPv6 edge pool derived from Cloudflare's published ranges. The Node Proxy uses the official OpenCode CLI TLS cipher list, and the TLS Relay lets Cloudflare Workers forward free-lane traffic through a Node runtime. Group aliases resolve to OpenCode free models; the chain never switches provider.
- **Full SSE Streaming**: Reasoning deltas, tool call arguments and the usage report survive the trip, and a non-streaming client gets the same answer collapsed back into one document.
- **Complete Vector Branding Suite**: Parametric SVG logo marks, favicons, Apple touch icons, PWA icons, banner, and full OpenGraph/Twitter SEO metadata.
- **Modern Toolchains & Quality**:
  - Built with **TypeScript** and **Node.js**.
  - Comprehensive automated unit and integration test suite.
- **Standalone Public Website & Documentation Portal**:
  - Accessible at [opencode2api.rovoid.tech](https://opencode2api.rovoid.tech).
  - Visible Grid aesthetic with responsive interactive dot grid, fluid cursor, and full dark/light theme toggle.
  - Interactive Cloudflare Worker automated deployer with live subdomain and URL reporting.
  - Comprehensive documentation portal with instant search, keyboard shortcuts (`Ctrl+K`), and live code snippets.
- **Safe & Resource-Bounded**:
  - 32 MB request body limit and 64 MB response body limit.
  - Client disconnect cancellation through `AbortSignal`.
  - An upstream timeout that ends a stalled request instead of hanging it.
  - Secrets masked out of every log line and every WebUI view.

## Quick Start

### Method 1: npm

Works on Linux, Windows, macOS, and any host with Node.js.

#### Step 1: Get an API Key

Create a key in the [OpenCode Console](https://opencode.ai/) and copy it. You need a key for the **Zen** tier, the **Go** tier, or both.

#### Step 2: Install or Run

Choose one of three ways to run:

**Option A: Global npm Installation**

```bash
npm install -g opencode2api-proxy
```

The package ships the CLI bundle, the standalone Cloudflare Worker bundle (`worker/worker.js`), and the example configuration.

**Option B: Direct execution via npx (no install)**

```bash
npx opencode2api-proxy start
```

**Option C: Clone from GitHub & build from source**

```bash
git clone https://github.com/itsROVOID/OpenCode2API.git
cd OpenCode2API
npm install
npm run build
node dist/cli.js start
```

#### Step 3: Configure

Copy the example configuration and edit it:

```bash
cp config.example.json config.json
```

```json
{
  "listen": "127.0.0.1:8080",
  "server_keys": ["sk-your-local-key"],
  "zen_keys": ["sk-your-zen-key"],
  "go_keys": ["sk-your-go-key"],
  "webui": {
    "enabled": true,
    "listen": "127.0.0.1:8081",
    "username": "admin",
    "password": "change-this-admin-password"
  }
}
```

`server_keys` are the keys your clients authenticate with. `zen_keys` and `go_keys` are the keys OpenCode issued you.

Alternatively, provide configuration directly via a `.env` file in your working directory without editing JSON:

```env
API_KEY=sk-your-local-key
OPENCODE_ZEN_KEYS=sk-your-zen-key
OPENCODE_GO_KEYS=sk-your-go-key
```

Environment-only configuration also works without a `config.json` on any platform (`PORT`, `HOST`, `ANONYMOUS`, `API_KEY`, `OPENCODE_ZEN_KEYS`, `OPENCODE_GO_KEYS`, `RELAY_AUTH_TOKEN`, and more).

#### Step 4: Start the Router

```bash
opencode2api-proxy start
```

Or specify a custom port and key:

```bash
opencode2api-proxy start --port 8080 --key sk-my-secret-key
```

Additional commands:

```bash
opencode2api-proxy relay --port 8090 --token <relay-secret>   # TLS relay only
opencode2api-proxy both --port 8080 --token <relay-secret>    # Proxy + Relay on one port
```

Your local endpoint is available at `http://127.0.0.1:8080/v1`, and the control WebUI at `http://127.0.0.1:8081`.

```bash
curl http://127.0.0.1:8080/v1/chat/completions \
  -H "Authorization: Bearer sk-your-local-key" \
  -H "Content-Type: application/json" \
  -d '{"model":"<model-id>","messages":[{"role":"user","content":"Hello"}]}'
```

### Method 2: Releases

Prebuilt archives for every supported platform are attached to each release.

#### Step 1: Download

Grab the archive that matches your platform from the [releases page](https://github.com/itsROVOID/OpenCode2API/releases):

| Target | File |
|---|---|
| Linux x64 / arm64 | `opencode2api-proxy-<version>-linux-<arch>.zip` |
| Windows x64 / arm64 | `opencode2api-proxy-<version>-win-<arch>.zip` |
| macOS x64 / arm64 | `opencode2api-proxy-<version>-macos-<arch>.zip` |

#### Step 2: Extract and configure

```bash
unzip opencode2api-proxy-<version>-linux-<arch>.zip -d opencode2api-proxy
cd opencode2api-proxy
mv config.example.json config.json
```

Each archive ships a **separate example configuration** named `config.example.json`, so the proxy never overwrites a configuration you already wrote. Rename it to `config.json` and fill in your keys, or skip it and use environment variables.

#### Step 3: Run

```bash
node opencode2api-proxy.js
```

On Windows PowerShell:

```powershell
node opencode2api-proxy.js
```

The same archive works on Linux, Windows, and macOS with **Node.js 26 or newer** (install it from [nodejs.org](https://nodejs.org/)). It also supports the `relay` and `both` commands, and the repository's Cloud/VPS deployment files cover serverless and always-on hosts.

### Method 3: Cloud

Cloud platforms run the Proxy and Relay together in one deployment using environment-only configuration. No separate proxy and relay services are needed.

| Platform | Deployment | Recommendation |
|---|---|---|
| **Render** | [`render.yaml`](./render.yaml) Blueprint, combined Proxy + Relay on one port | **Recommended** — full Node runtime, TLS relay works out of the box, one service |
| **Vercel** | Single Node function (`api/index.js`, `vercel.json`) serving Proxy + Relay | Good for light usage; serverless duration/concurrency limits apply |
| **Cloudflare** | Standalone Worker (`worker/worker.js`) for the Proxy + WebUI | For the free lane, point `UPSTREAM_RELAY` at a combined Render/Vercel/VPS deployment |

#### Render (Recommended)

[`render.yaml`](./render.yaml) defines one ready-to-deploy Render Web Service running `node dist/cli.js both` on a single port:

1. In Render: **New -> Blueprint**, select this repository.
2. Fill the `sync: false` secrets: `API_KEY`, `ADMIN_PASSWORD`, `OPENCODE_ZEN_KEYS`, `OPENCODE_GO_KEYS`, `RELAY_AUTH_TOKEN`.
3. Deploy. `PORT` is handled automatically; health check is `/healthz`, API is `/v1/*`, the relay is `/relay/opencode` (health `/relay/health`), and the control WebUI is mounted on the same port at `/admin`.
4. Optionally point a Cloudflare Worker at it with `UPSTREAM_RELAY=https://<your-service>.onrender.com` and `UPSTREAM_RELAY_TOKEN` matching `RELAY_AUTH_TOKEN`.

Render exposes one port per service, so the Blueprint enables the WebUI with `WEBUI_ENABLED=true`, `WEBUI_PATH=/admin`, and `WEBUI_SHARED_PORT=true`, which mounts the control panel on the API port instead of a separate listener. Free Render services spin down after idle periods.

#### Vercel

The repository ships a native Vercel Node function at `api/index.js` (bundled from `src/platform/vercel.ts`) and `vercel.json` rewrites every path to it. Both the Proxy API and the Relay (`/relay/opencode`) are served from the same function.

1. Import the repository into Vercel (Framework preset: **Other**).
2. Add Environment Variables (Production):
   - `API_KEY` — client bearer key (recommended)
   - `ANONYMOUS=true` for the free lane, or `OPENCODE_ZEN_KEYS` / `OPENCODE_GO_KEYS` for keyed tiers
   - `RELAY_AUTH_TOKEN` — secret for `/relay/opencode` (required if you expose the relay)
   - `WEBUI_ENABLED=false`, `LOG_LEVEL=info`, `UPSTREAM_*` as needed
3. Deploy. Endpoints: `/v1/chat/completions`, `/v1/responses`, `/v1/messages`, `/v1/models`, `/healthz`, `/relay/opencode`, `/relay/health`.
4. Point a Cloudflare Worker at it with `UPSTREAM_RELAY=https://<your-vercel-domain>` and the same `UPSTREAM_RELAY_TOKEN`.

Vercel Functions have plan-dependent execution-duration limits and shared egress; streaming works, but for long SSE completions or steady free-lane traffic prefer Render or a VPS combined deployment. Rebuild `api/index.js` with `npm run build` after source changes.

#### Cloudflare

Deploy a 24/7 serverless gateway without keeping your computer running.

**Step 1: Copy the Code**

Open [`worker/worker.js`](./worker/worker.js) and copy the entire file contents.

**Step 2: Create Worker in Cloudflare Dashboard**

1. Log into the [Cloudflare Dashboard](https://dash.cloudflare.com).
2. Go to **Workers & Pages -> Create application -> Create Worker**.
3. Set name to `opencode2api-proxy` and click **Deploy**.
4. Click **Edit code**, select all existing code, delete it, and paste the copied contents of `worker/worker.js`.
5. Click **Deploy** in the top right.

**Step 3: Add Variables & Secrets**

In your Worker, go to **Settings -> Variables and Secrets** and configure as needed:

| Variable | Type | Default | Description |
|---|---|---|---|
| `ADMIN_USERNAME` | Text / Secret | `admin` | Username for the control WebUI |
| `ADMIN_PASSWORD` / `WEBUI_PASSWORD` | Secret | `admin` | Password for the control WebUI (change from default in production!) |
| `WEBUI_PATH` / `ADMIN_PATH` | Text | `/` | Web path where the control panel is served (e.g. `/admin`). When customized, `/` returns API health JSON. |
| `WEBUI_ENABLED` | Text | `true` | Set to `false` to completely disable the control WebUI |
| `WEBUI_SHARED_PORT` | Text | `false` | Set to `true` to mount the WebUI on the API port at `WEBUI_PATH` (must be non-root, e.g. `/admin`) instead of a separate listener |
| `API_KEY` | Secret | *(None)* | Client bearer authorization key. Required if clients must authenticate. |
| `OPENCODE_ZEN_KEYS` | Secret | *(None)* | OpenCode Zen key(s), comma-separated. |
| `OPENCODE_GO_KEYS` | Secret | *(None)* | OpenCode Go key(s), comma-separated. |
| `CF_API_TOKEN` | Secret | *(None)* | Cloudflare API token with `Workers Scripts: Edit` permission for one-click in-panel updates |
| `CF_ACCOUNT_ID` | Text | *(Auto-discovered)* | Optional Cloudflare Account ID for updates |
| `CF_WORKER_NAME` | Text | *(Inferred)* | Optional Worker script name |
| `UPSTREAM_ZEN` | Text | `https://opencode.ai/zen` | Zen upstream base URL |
| `UPSTREAM_GO` | Text | `https://opencode.ai/zen/go` | Go upstream base URL |
| `UPSTREAM_ANONYMOUS` | Text | `https://opencode.ai/inference` | Anonymous free upstream base URL |
| `UPSTREAM_RELAY` | Text | *(None)* | Comma-separated combined Render/Vercel/VPS base URL(s) for free-lane requests |
| `UPSTREAM_RELAY_TOKEN` | Secret | *(None)* | Shared token sent to the relay as `x-relay-token` |

Click **Save and deploy**.

**Free Models from a Worker (TLS Relay)**

OpenCode's free-tier gate fingerprints the TLS ClientHello cipher list, and Cloudflare Workers `fetch()` cannot customize it. Forward free-lane calls through a combined Render, Vercel, or VPS deployment that runs the bundled Node relay with the official OpenCode CLI cipher order:

```bash
# on a VPS or any Node host (or use the combined Render/Vercel deployment)
opencode2api-proxy relay --host 0.0.0.0 --port 8090 --token <relay-secret>
```

Then set `UPSTREAM_RELAY` (for example `https://relay1.example.com,https://relay2.example.com`) and `UPSTREAM_RELAY_TOKEN` on the Worker. Relay tuning environment variables: `RELAY_HOST`, `RELAY_PORT`, `RELAY_AUTH_TOKEN` / `RELAY_TOKEN`, `RELAY_ALLOWED_HOSTS` (default `opencode.ai`), `RELAY_MAX_CONCURRENCY`, `RELAY_MAX_QUEUE`, `RELAY_MAX_SOCKETS`, `RELAY_TIMEOUT_MS`, `RELAY_QUEUE_TIMEOUT_MS`.

The relay keeps upstream TLS connections alive, bounds in-flight concurrency with a bounded queue (`503` + `Retry-After` when full), streams SSE through untouched, and only forwards to allowlisted `https://` hosts. Multiple relay URLs get their own egress IP buckets: the Worker round-robins across healthy relays, cools a relay returning `429`/`5xx` for its `Retry-After`, fails over to the next relay, and limits relay mode to one candidate pass so a quota wall cannot cascade into retries. `GET /relay/health` on the relay reports `active` and `queued` counts.

**Worker Control Panel**

The built-in control panel provides a comprehensive management dashboard:

- **Access URL**: By default, navigate to `https://opencode2api-proxy.<your-subdomain>.workers.dev/` (or a custom path when `WEBUI_PATH` is set).
- **Default Username / Password**: `admin` / `admin` (change in production).
- **30-Day Stateless Sessions**: HMAC-SHA256 signed tokens stored in secure HTTP-only cookies that survive Worker cold starts and restarts.
- **Custom Path SPA Routing**: All API routes continue serving client requests cleanly when `WEBUI_PATH` is customized.
- **Interactive AI Chat Suite**: Real-time SSE streaming, tool call visualization, rich Markdown formatting, and split-pane file preview.
- **Theme Switcher**: Instant switching between System, Dark, and Light themes with persistent state.
- **One-Click Self-Updater**: Check for new releases and update the remote Worker deployment script directly from WebUI Settings with a scoped Cloudflare API token.

Your Cloudflare Worker API URL:

```
https://opencode2api-proxy.<your-subdomain>.workers.dev/v1
```

### Method 4: Docker

Docker works on every OS that runs Docker containers — Linux, Windows (Docker Desktop), and macOS — and on container-capable hosts. For serverless platforms use the Cloud methods.

#### Single Command Run

```bash
docker run -d \
  --name opencode2api \
  -p 8080:8080 -p 8081:8081 \
  -e OPENCODE_ZEN_KEYS="your-zen-key" \
  -e OPENCODE_GO_KEYS="your-go-key" \
  -e ADMIN_USERNAME="admin" \
  -e ADMIN_PASSWORD="your-secure-password" \
  --restart unless-stopped \
  node:26-alpine npx -y opencode2api-proxy start
```

For a combined Proxy + Relay container on one port:

```bash
docker run -d \
  --name opencode2api \
  -p 8080:8080 \
  -e PORT=8080 \
  -e ANONYMOUS=true \
  -e RELAY_AUTH_TOKEN="your-relay-secret" \
  --restart unless-stopped \
  node:26-alpine npx -y opencode2api-proxy both
```

#### Docker Compose (`docker-compose.yml`)

```yaml
services:
  opencode2api:
    image: node:26-alpine
    container_name: opencode2api
    command: npx -y opencode2api-proxy both
    ports:
      - "8080:8080"
    environment:
      - PORT=8080
      - OPENCODE_ZEN_KEYS=your-zen-key
      - OPENCODE_GO_KEYS=your-go-key
      - API_KEY=sk-your-client-key
      - RELAY_AUTH_TOKEN=your-relay-secret
    restart: unless-stopped
```

Replace `both` with `start` if you only want the proxy (add the WebUI port `8081:8081` and `WEBUI_ENABLED=true` with `ADMIN_PASSWORD`). The same commands work from a Windows, macOS, or Linux Docker host.

### Method 5: VPS

Run Proxy and Relay together as one service on any VPS or always-on machine. Deploy scripts are provided for both Linux (systemd) and Windows (Scheduled Task), and both support `proxy`, `relay`, or `both` modes.

#### Linux

Native Linux systemd units and an installer live in [`deploy/linux`](./deploy/linux):

```bash
# from a repo checkout, as root
sudo ./deploy/linux/install.sh --mode both --port 8080
# or: --mode proxy | --mode relay --relay-port 8090
```

The installer builds `dist/cli.js`, installs it to `/opt/opencode2api/opencode2api-proxy.js`, creates the `opencode2api` system user, writes secret env files under `/etc/opencode2api/`, installs the matching unit (`opencode2api-proxy.service`, `opencode2api-relay.service`, or `opencode2api-both.service`), and enables it with `systemctl`. Options: `--prefix`, `--config-dir`, `--state-dir`, `--user`, `--host`, `--port`, `--relay-port`, `--token`, `--skip-build`.

Modes:
- **proxy** — API daemon on `:8080` (API only by default; set `WEBUI_ENABLED=true` and `WEBUI_PORT` in `/etc/opencode2api/proxy.env` if wanted).
- **relay** — TLS relay on `:8090` (`/relay/opencode`, `/relay/health`).
- **both** — Proxy + Relay on one port (`/v1/*` and `/relay/*`); set `UPSTREAM_RELAY=http://your-host:8080` on a Worker.

#### Windows

Native Windows Scheduled Task installer lives in [`deploy/windows`](./deploy/windows). Run from an elevated PowerShell:

```powershell
.\deploy\windows\install.ps1 -Mode both -Port 8080
# or: -Mode proxy | -Mode relay -RelayPort 8090
```

The installer builds `dist/cli.js`, copies it to `C:\ProgramData\OpenCode2API\opencode2api-proxy.js`, writes secret env files (`proxy.env`, `relay.env`, or `all.env`) in the same directory, creates a launcher script, and registers/starts a Scheduled Task (`OpenCode2API-proxy`, `OpenCode2API-relay`, or `OpenCode2API-both`) at system startup under `SYSTEM`.

Options: `-Mode`, `-InstallDir`, `-NodePath`, `-BindHost`, `-Port`, `-RelayPort`, `-Token`, `-SkipBuild`.

Modes:
- **proxy** — API daemon on `:8080` (API only by default; set `WEBUI_ENABLED=true`, `ADMIN_PASSWORD`, and `WEBUI_PORT` in `proxy.env` if wanted).
- **relay** — TLS relay on `:8090` (`/relay/opencode`, `/relay/health`).
- **both** — Proxy + Relay on one port (`/v1/*` and `/relay/*`); set `UPSTREAM_RELAY=http://your-host:8080` on a Worker.

Manage the task with `Get-ScheduledTask -TaskName OpenCode2API-both`, `Start-ScheduledTask`, and `Stop-ScheduledTask`; logs are written to `<InstallDir>\<mode>.log`.

On any VPS without a service manager (or manually), the same combined mode is `node dist/cli.js both --port 8080` or `npm run both`; `start --with-relay` / `ENABLE_RELAY=true` also mounts the relay on the start command port.

## Client Integration

<details open>
<summary><b>Cursor & Windsurf IDE</b></summary>

Use OpenCode Zen & Go models inside Cursor as your primary coding and agent model:

1. Open **Cursor Settings** (`Ctrl+,` or `Cmd+,`) -> **Models**.
2. Under **OpenAI API Key**, toggle custom API key and click **Override OpenAI Base URL**.
3. Set URL and Key:
   - **Base URL**: `http://127.0.0.1:8080/v1` (or your Cloudflare Worker URL `https://your-worker.workers.dev/v1`)
   - **API Key**: `sk-your-local-key` (or dummy string if `API_KEY` is not set)
4. Add model IDs from your `/v1/models` listing.
5. Enable them in the model dropdown to code with full tool calling and streaming.

</details>

<details open>
<summary><b>Claude Code CLI</b></summary>

Point Anthropic's official terminal coding agent (`claude`) at your OpenCode router via native `/v1/messages`:

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_AUTH_TOKEN="sk-your-local-key"
export ANTHROPIC_MODEL="<model-id>" # pick any model from /v1/models
claude
```

</details>

<details open>
<summary><b>Cline, Roo Code & Continue.dev</b></summary>

In VS Code extension settings, select **OpenAI Compatible** or **Anthropic Compatible**:

```json
{
  "apiProvider": "openai",
  "openaiApiBase": "http://127.0.0.1:8080/v1",
  "openaiApiKey": "sk-your-local-key",
  "openaiModelId": "<model-id>"
}
```

*Note: OpenCode2API preserves the model's context window without truncation or forced down-tiering.*

</details>

<details>
<summary><b>OpenWebUI, LibreChat & SillyTavern</b></summary>

Configure as a custom OpenAI-compatible provider. The gateway serves dynamic model listings with rich attributes via `/v1/models`:

```bash
OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-local-key"
```

</details>

<details>
<summary><b>Python SDKs (OpenAI & Anthropic)</b></summary>

**OpenAI Python SDK:**
```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8080/v1",
    api_key="sk-your-local-key",
)

response = client.chat.completions.create(
    model="<model-id>",
    messages=[{"role": "user", "content": "Write a binary search in Python."}],
    stream=True,
)
for chunk in response:
    print(chunk.choices[0].delta.content or "", end="")
```

**Anthropic Python SDK:**
```python
from anthropic import Anthropic

client = Anthropic(
    base_url="http://127.0.0.1:8080",
    api_key="sk-your-local-key",
)

message = client.messages.create(
    model="<model-id>",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Explain SSE streaming."}],
)
print(message.content[0].text)
```

</details>

<details>
<summary><b>Codex CLI</b></summary>

```toml
# ~/.codex/config.toml
model = "<model-id>"
model_provider = "opencode2api"

[model_providers.opencode2api]
name = "OpenCode2API"
base_url = "http://127.0.0.1:8080/v1"
env_key = "OPENCODE2API_KEY"
wire_api = "responses"
```

</details>

<details>
<summary><b>OpenCode CLI</b></summary>

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "opencode2api": {
      "npm": "@ai-sdk/openai-compatible",
      "options": {
        "baseURL": "http://127.0.0.1:8080/v1",
        "apiKey": "sk-your-local-key"
      },
      "models": {
        "<model-id>": { "name": "My Model" }
      }
    }
  },
  "model": "opencode2api/<model-id>"
}
```

</details>

<details>
<summary><b>Cherry Studio / LobeChat / NextChat</b></summary>

Add a custom OpenAI provider:

| Field | Value |
|---|---|
| API address | `http://127.0.0.1:8080/v1` |
| API key | `sk-your-local-key` |
| Model | `<model-id>` |

</details>

<details>
<summary><b>Any OpenAI-compatible client</b></summary>

Point the client at `http://127.0.0.1:8080/v1` and use `sk-your-local-key` as the API key. Every OpenAI-compatible client works, because the router speaks the client's protocol.

</details>

## Architecture & Structure

```
OpenCode2API-Proxy/
├── assets/images/                # Vector logo suite, favicons, touch icons, and banner
├── src/
│   ├── types/
│   │   ├── config.ts             # Configuration, tier, protocol and log-level contracts
│   │   └── inference.ts          # The protocol-neutral bridge model
│   ├── config/
│   │   ├── defaults.ts           # Default configuration
│   │   ├── env-keys.ts           # Environment variable and .env parsing with auto-tier classification
│   │   ├── platform.ts           # Environment-only config and PaaS port/host overrides
│   │   ├── version.ts            # Semantic version and release configuration
│   │   ├── schema.ts             # The strict configuration schema
│   │   ├── normalize.ts          # The single validation point
│   │   ├── secrets.ts            # Masking, fingerprinting and redaction
│   │   └── store.ts              # Atomic configuration persistence
│   ├── protocol/
│   │   ├── identity.ts           # Session, message and project id derivation
│   │   ├── sha256.ts             # Portable SHA-256 for the Worker bundle
│   │   ├── decode-request.ts     # Client body -> bridge model
│   │   ├── encode-request.ts     # Bridge model -> upstream body
│   │   ├── response.ts           # Upstream body -> client body
│   │   ├── stream-parser.ts      # Upstream SSE -> bridge events
│   │   ├── stream-encoder.ts     # Bridge events -> client SSE
│   │   ├── collapse.ts           # SSE stream -> one response document
│   │   ├── tools.ts              # The v1 read gate and the v2 core tool gate
│   │   └── lanes.ts              # The v1 and v2 upstream lanes
│   ├── proxy/
│   │   ├── model-catalog.ts      # The discovered models and the routing rules
│   │   ├── model-discovery.ts    # The listings and the capability catalog
│   │   ├── model-metadata.ts     # Rich attribute normalization, context detection & capability parser
│   │   ├── catalog-refresh.ts    # The refresh timer
│   │   ├── attempt-runner.ts     # The key rotation and the cooldown
│   │   ├── attempt-helpers.ts    # Upstream request sending and shaping
│   │   ├── node-https.ts         # OpenCode CLI TLS cipher transport for Node
│   │   ├── request-shaping.ts    # The per-lane request shaping
│   │   └── delivery.ts           # The response relay and the conversion
│   ├── relay/
│   │   └── server.ts             # Node TLS relay (auth, allowlist, concurrency queue, keep-alive)
│   ├── platform/
│   │   ├── app.ts                # Serverless handler serving Proxy + Relay
│   │   └── vercel.ts             # Vercel function entrypoint
│   ├── auth/
│   │   └── key-pool.ts           # The key pool with its cooldown
│   ├── unlimited/
│   │   ├── lane.ts               # DoH AAAA edge pool, /64 normalization & identity rotation
│   │   ├── guard.ts              # Quota-wall detector, /64 blacklist & self-healing hop loop
│   │   ├── doctor.ts             # Cloudflare egress verifier & health diagnostics
│   │   └── index.ts              # Public unlimited module exports
│   ├── update/
│   │   └── checker.ts            # GitHub Releases & npm registry update checker with SemVer comparator
│   ├── server/
│   │   ├── dispatcher.ts         # Route matching, CORS and client authentication
│   │   ├── gateway.ts            # The runtime that owns the pools and the catalog
│   │   ├── routes.ts             # Public API routes (/v1/*, /v1/unlimited/*, /healthz)
│   │   ├── completion-handler.ts # The core completion flow
│   │   ├── state-store.ts        # Atomic server state sidecar persistence (.opencode2api-state.json)
│   │   └── admin/                # Modular admin routes: config, key, update, upstream-key, views, session
│   ├── telemetry/
│   │   ├── metrics.ts            # The request counters, the latency and the usage
│   │   ├── log-broker.ts         # The log ring and the live subscribers
│   │   └── logger.ts             # The structured logger
│   ├── webui/
│   │   ├── document.ts           # Self-contained HTML with SEO/OpenGraph and theme mounts
│   │   ├── theme.ts              # OKLCH tokens for System, Dark, and Light themes
│   │   ├── script-chat-*.ts      # AI Chat composer, markdown, file preview, search, and state
│   │   ├── script-theme.ts       # Theme switcher controller and localStorage persistence
│   │   ├── script-update.ts      # Auto-update checker and Cloudflare Worker updater UI
│   │   ├── script-skeleton.ts    # Instant skeleton loading states across routes and panels
│   │   └── styles-*.ts           # Modular stylesheets adhering strictly to <=300 line ceiling
│   ├── cli/
│   │   ├── index.ts              # The CLI entrypoint (start / relay / both)
│   │   └── commands/
│   │       ├── start.ts          # Proxy daemon (optionally with mounted relay)
│   │       └── relay.ts          # Standalone TLS relay command
│   └── worker/
│       ├── index.ts              # The Cloudflare Workers fetch entrypoint
│       ├── admin-update.ts       # Cloudflare Worker self-updater handlers
│       ├── cf-api.ts             # Cloudflare Client API for token verification and script deployment
│       ├── relay.ts              # Worker relay client (round-robin, cooldown, failover)
│       ├── session.ts            # 30-day HMAC-SHA256 stateless session engine
│       ├── models.ts             # Enriched Worker /v1/models route
│       └── unlimited.ts          # Worker forwarding guard, hop & doctor handlers
├── api/
│   └── index.js                  # Bundled Vercel function (Proxy + Relay)
├── deploy/
│   ├── linux/                    # systemd units and install.sh
│   └── windows/                  # PowerShell Scheduled Task installer
├── worker/
│   └── worker.js                 # Standalone Cloudflare Worker bundle
├── dist/
│   └── cli.js                    # Standalone Node.js CLI executable bundle
├── tests/                        # Automated unit & integration tests
├── scripts/
│   ├── build.ts                  # The esbuild build pipeline
│   ├── build-release.ts          # The cross-platform archive builder
│   └── zip.ts                    # The dependency-free ZIP writer
├── .github/
│   └── workflows/
│       ├── test.yml              # The CI workflow with skip flags
│       └── release.yml           # The manual multi-OS draft release workflow
├── render.yaml                   # Render combined Proxy + Relay Blueprint
├── vercel.json                   # Vercel catch-all rewrite and function config
├── config.example.json
└── package.json
```

## Advanced Guides

### WebUI Control Panel & AI Chat Suite

The built-in WebUI provides a complete control plane and interactive AI Chat suite across all deployment environments (Local Daemon, Built Release, and Cloudflare Worker):

1. **Interactive AI Chat Panel**:
   - **Streaming Inference**: Real-time SSE token streaming, multi-turn message history, and live generation process indicators.
   - **Tool Call Visualization**: Live indicators showing upstream tool invocation and arguments execution.
   - **Navigation & Search**: Middle-left message jumping track, chronological timeline grouping, message jump navigation, and in-chat keyword search with highlight markers.
   - **Rich Markdown Rendering**: Code blocks with syntax styling and one-click copy, tables, checklists, callouts, and KaTeX math formatting.
2. **In-Place Markdown Composer**:
   - In-place rich-text editing with custom formatting context menu (clear formatting, headings, bold, code).
   - Custom modal hyperlink dialog preventing disruptive browser `window.prompt` popups.
3. **Split-Pane File Preview Panel**:
   - Responsive split-pane and mobile overlay preview for text, Markdown, HTML, CSV, and PDF documents.
   - Segmented toggle between rendered preview and raw IDE code mode with a line-number gutter.
   - Download options menu for direct file exports.
4. **Draft & Staging State Persistence**:
   - Unsent message drafts, conversation preview panel states, and staged file uploads persist in `localStorage` across page reloads.
   - Masked linear gradient edge fades for staged preview chips.
5. **Theme Switcher**:
   - Instant switcher supporting **System** (default auto-detection), **Dark**, and **Light** modes via an upward combobox menu in the sidebar footer.
   - Complete greyscale OKLCH light tokens applied across all cards, tables, popovers, and composer elements, with instant zero-flash loading.
6. **Instant Navigation & Monitoring**:
   - Instant skeleton loading placeholders across routes and views for smooth transitions.
   - Animated horizontal slide collapse toggle on sidebar navigation.
   - SVG metrics charts tracking request volume, token consumption, latency distribution, and multi-unit uptime format (days, weeks, months, years).

### Automatic Update System

OpenCode2API-Proxy includes an integrated update management pipeline that detects new releases and enables zero-downtime updates:

1. **Update Checker (`/api/update/check`)**:
   - Queries GitHub Releases for the latest version tag, falling back to the npm registry.
   - Caches results for 15 minutes to respect rate limits, with on-demand force-refresh support.
   - Displays new version notifications, release notes, and release asset listings directly within the WebUI Settings view.
2. **One-Click Cloudflare Worker Updater (`/api/update/apply`)**:
   - Deploys the latest pre-tested `worker/worker.js` bundle directly to your Cloudflare account without requiring Git, Wrangler, or command-line tools.
   - **Requirements**: A scoped Cloudflare API token with `Workers Scripts: Edit` permission (`CF_API_TOKEN`).
   - Automatically validates token status via Cloudflare API (`/user/tokens/verify`), auto-discovers your Account ID, and identifies the target Worker script name.
3. **Local Daemon Update Automation**:
   - **Git Clones**: Runs `git pull --ff-only && npm run build` and notifies the administrator to restart.
   - **Global npm**: Executes `npm install -g opencode2api-proxy@latest`.
   - **Release Archives**: Direct link to download the latest multi-arch binary archive from GitHub Releases.

### Protocol Conversion

The router sends a request in the **upstream's own protocol** and only converts when the client asked for a different one.

| Client endpoint | Upstream lane | What happens |
|---|---|---|
| `/v1/chat/completions` | v1 (Zen) | The body is sent as Chat Completions, with a `read` tool guaranteed. |
| `/v1/chat/completions` | v2 (Go) | The body is sent as Chat Completions, with the five core tools guaranteed. |
| `/v1/responses` | any | The body is sent as Responses, and the answer is converted back. |
| `/v1/messages` | any | The body is sent as Anthropic Messages, and the answer is converted back. |

A request to a different protocol than the upstream's is decoded into the bridge model, re-encoded for the upstream, and the answer is converted back on the way out. The same protocol on both sides is passed through untouched, so the common case costs nothing.

**The v1 read gate.** The v1 free tier requires a tool named `read`. A client tool that reads files (`read_file`, `ReadFile`, `read-text-file` and similar) is renamed to `read` on the wire, and the original name is restored in the answer.

**The v2 core tool gate.** The v2 free tier requires the five core tools `shell`, `edit`, `glob`, `grep` and `read`, and compares their description and parameter schema against the official CLI. The genuine definitions ship with the router, so a client that declares its own tools keeps them and the missing core tools are added.

### Key Rotation & Failure Handling

Put several keys in `zen_keys` or `go_keys` and the router distributes the requests across them.

1. **Round-robin**: Each request starts on a different key.
2. **Failure detection**: A 401, 403 or 429 rotates to the next key of the tier.
3. **Cooldown**: The failing key is held back with an exponential backoff, up to eight times the base cooldown. A longer `Retry-After` is honored in full.
4. **Immediate exit**: Any other 4xx is deterministic, so the router leaves the tier at once instead of burning the other keys.
5. **Tier fallback**: When the first tier is exhausted, the next tier in the prefer order takes over.
6. **Anonymous first**: A free model starts on the anonymous lane when `anonymous` is enabled, and falls back to the authenticated tiers when the anonymous lane rejects it.

### Free Tier, Relay & Self-Healing

OpenCode's free tier applies per-egress-IP quotas and fingerprints the TLS ClientHello cipher list, so free-lane calls need both quota awareness and the official CLI cipher order.

1. **TLS Transport**:
   - The Node Proxy sends upstream HTTPS requests with the official OpenCode CLI cipher list (`src/proxy/node-https.ts`); Node's default `fetch` cipher list is rejected by the free-tier gate.
   - Cloudflare Workers cannot customize their TLS cipher list, so the Worker forwards free-lane requests to one or more combined Render, Vercel, or VPS **TLS relays** (`/relay/opencode`). The relay keeps connections alive, enforces an allowlist and auth token, bounds concurrency with a queue, and streams SSE through untouched.
2. **Self-Healing Guard**:
   - On a quota wall, the guard normalizes the edge to its `/64` prefix, blacklists it, generates a fresh device/session identity, and retries with a new edge up to a bounded number of hops.
   - Multiple relay endpoints are rotated round-robin with per-relay cooldown/failover, and relay mode is capped to one candidate pass to avoid quota burnout or retry amplification.
   - The chain never switches the selected OpenCode model or provider.
3. **Diagnostic & Hop Endpoints**:
   - `GET /v1/unlimited/doctor` — Inspects outbound IPv6 `/64` egress, active edge and session identity, hop count, and blacklist telemetry.
   - `POST /v1/unlimited/hop` — Manually rotates to a fresh `/64` edge and identity immediately.

```bash
# Check unlimited lane & guard health
curl http://127.0.0.1:8080/v1/unlimited/doctor \
  -H "Authorization: Bearer sk-your-local-key"

# Manually hop to a fresh edge and device/session identity
curl -X POST http://127.0.0.1:8080/v1/unlimited/hop \
  -H "Authorization: Bearer sk-your-local-key"
```

### Environment Variables

Environment variables are supported by the local daemon, Docker, Vercel, Render, and VPS services; the local daemon and deployment launchers also load `.env` from the working directory. Cloud and VPS deployments can run from environment variables alone without `config.json`.

Proxy egress variables (`PROXIES`, `PROXYFILE`, `FREE_PROXIES`, and `FREE_PROXY_*`) are implemented by the Node proxy daemon and Node serverless app. They do not apply to the Cloudflare Worker bundle or the standalone TLS relay, which keep using their own egress; use `UPSTREAM_RELAY` on the Worker to forward free-lane traffic to a Node relay.

| Variable | Target | Default | Description |
|---|---|---|---|
| `OPENCODE2API_CONFIG` | Local | `./config.json` | Path to local JSON configuration file |
| `API_KEY` / `API_KEYS` | Both | *(None)* | Client authorization bearer token(s), comma-separated. Also accepts `OPENCODE2API_SERVER_KEY` or `SERVER_KEYS`. |
| `OPENCODE_ZEN_KEYS` | Both | *(None)* | Upstream OpenCode Zen keys, comma-separated. Also accepts `ZEN_KEYS` or `ZEN_KEY`. |
| `OPENCODE_GO_KEYS` | Both | *(None)* | Upstream OpenCode Go keys, comma-separated. Also accepts `GO_KEYS` or `GO_KEY`. |
| `OPENCODE_KEYS` | Both | *(None)* | Generic OpenCode keys, automatically classified into Zen or Go based on key prefix/content. |
| `ADMIN_USERNAME` | Both | `admin` | Username for the control WebUI |
| `ADMIN_PASSWORD` / `WEBUI_PASSWORD` | Both | `admin` | Password for the control WebUI (change from default in production!) |
| `WEBUI_PATH` / `ADMIN_PATH` | Both | `/` | Web path where the control panel is served (e.g. `/admin`). When set, `/` returns health JSON. |
| `WEBUI_ENABLED` | Both | `true` | Set to `false` to completely disable the control WebUI |
| `WEBUI_SHARED_PORT` | Both | `false` | Set to `true` to mount the WebUI on the API port at `WEBUI_PATH` (must be non-root, e.g. `/admin`) instead of a separate listener |
| `SESSION_TTL_MINUTES` | Both | `43200` | Admin session cookie lifetime in minutes (default 30 days = 43,200 min) |
| `CF_API_TOKEN` | Worker | *(None)* | Scoped Cloudflare API token (`Workers Scripts: Edit`) for one-click Worker in-panel updates |
| `CF_ACCOUNT_ID` | Worker | *(Auto)* | Cloudflare Account ID (auto-discovered if token has access to one account) |
| `CF_WORKER_NAME` | Worker | *(Inferred)* | Cloudflare Worker script name (inferred from subdomain or defaults to `opencode2api-proxy`) |
| `UPSTREAM_ZEN` | Both | `https://opencode.ai/zen` | Zen upstream base URL |
| `UPSTREAM_GO` | Both | `https://opencode.ai/zen/go` | Go upstream base URL |
| `UPSTREAM_ANONYMOUS` | Both | `https://opencode.ai/inference` | Anonymous free upstream base URL |
| `PORT` / `HOST` / `LISTEN` | Proxy, Relay | `127.0.0.1:8080` (Relay `8090`) | PaaS listen overrides (`PORT` binds `0.0.0.0` by default) |
| `ANONYMOUS` | Proxy, Both | `false` | Enable the anonymous free lane |
| `PROXIES` | Proxy | *(None)* | Comma-separated proxy URLs (`http`, `https`, `socks5`, `socks5h`) for API egress (the standalone relay ignores it). Use `direct` to allow egress through the host IP. |
| `PROXYFILE` | Proxy | *(None)* | Path to a newline-delimited proxy list file for API egress |
| `FREE_PROXIES` | Proxy | `false` | Enable automatic fetching and testing of free proxies from allowlisted JSON and plain-text lists (proxyscrape, proxifly, TheSpeedX, monosans, iplocate, vakhov, roosterkid; all on jsDelivr or GitHub raw). While enabled, API egress requires a proxy and fails closed when none work. |
| `FREE_PROXY_COUNTRIES` | Proxy | *(All)* | Comma-separated two-letter country codes (for example `US,DE`); selects per-country `{CC}`/`{cc}` source templates |
| `FREE_PROXY_PROTOCOLS` | Proxy | `http,https,socks5` | Comma-separated protocols to keep (`http`, `https`, `socks5`, `socks5h`) |
| `FREE_PROXY_REFRESH_SECONDS` | Proxy | `600` | How often the working free-proxy set is refreshed (10–86400) |
| `FREE_PROXY_TIMEOUT_MS` | Proxy | `4000` | Per-source fetch and per-proxy probe timeout in milliseconds |
| `FREE_PROXY_SOURCES` | Proxy | proxyscrape, proxifly, TheSpeedX, monosans, iplocate, vakhov, roosterkid lists | Comma-separated allowlisted HTTPS `.json` or `.txt` source URLs (`cdn.jsdelivr.net`, `raw.githubusercontent.com`); schemeless `ip:port` text lists take their protocol from the file name |
| `ENABLE_RELAY` | Proxy, Both | `false` | Mount the TLS relay at `/relay/*` on the start command port |
| `RELAY_AUTH_TOKEN` / `RELAY_TOKEN` | Relay, Both | *(None)* | Shared token required as `x-relay-token` |
| `RELAY_HOST` / `RELAY_PORT` | Relay | `127.0.0.1:8090` (or `PORT`) | Standalone relay listen address |
| `RELAY_ALLOWED_HOSTS` | Relay | `opencode.ai` | Comma-separated allowlist for relay targets |
| `RELAY_MAX_CONCURRENCY` / `RELAY_MAX_QUEUE` / `RELAY_MAX_SOCKETS` | Relay | `64` / `512` / concurrency | Relay upstream concurrency, queue bound, and connection pool |
| `RELAY_TIMEOUT_MS` / `RELAY_QUEUE_TIMEOUT_MS` | Relay | `300000` / `30000` | Relay upstream timeout and queue wait timeout |
| `UPSTREAM_RELAY` / `UPSTREAM_RELAY_TOKEN` | Worker | *(None)* | Comma-separated relay base URL(s) and shared token for free-lane requests |

## Development & Testing

<!-- AUTO-GENERATED:SCRIPTS -->
| Command | Description |
|---|---|
| `npm run typecheck` | Run TypeScript compiler type checking (`tsc --noEmit`) |
| `npm test` | Run automated unit and integration test suite (`tsx --test tests/**/*.test.ts`) |
| `npm run build` | Bundle standalone CLI (`dist/cli.js`) and Cloudflare Worker (`worker/worker.js`) |
| `npm run verify:worker` | Verify `worker/worker.js` in a Cloudflare Workers global-scope sandbox and run handler smoke tests |
| `npm run build:release` | Build cross-platform release ZIP archives into `release/` |
| `npm run prepublishOnly` | Run typecheck, tests, bundle build, and Worker verification before publishing |
| `npm start` | Start the local proxy daemon directly from TypeScript source |
<!-- /AUTO-GENERATED:SCRIPTS -->

Run typecheck:

```bash
npm run typecheck
```

Run the automated test suite:

```bash
npm test
```

Build the standalone bundles:

```bash
npm run build
```

### Continuous Integration (CI)

Every commit and pull request runs automated verification through the [Test & Verify](.github/workflows/test.yml) GitHub Actions workflow (Node.js 26 LTS and TypeScript 7):

- **Typecheck**: `npm run typecheck`
- **Unit & Integration Tests**: `npm test`
- **Bundle Verification**: `npm run build`, plus a check that the Worker bundle carries no Node built-in.

#### Skipping Automated Tests

To skip the test suite on specific commits (e.g. for docs updates, asset additions, or fast iterations while still verifying types and builds), include any of the following tags in the commit message:

- `[skip test]` or `[skip tests]`
- `[skip-test]` or `[skip-tests]`

When triggered manually via **Actions** -> **Run workflow**, check the **Skip running automated tests** input option.

### Building & Publishing Releases

The [Release workflow](.github/workflows/release.yml) builds multi-arch platform binaries and the standalone Cloudflare Worker bundle, publishing them as a **Draft Release** on GitHub.

#### Trigger Options

1. **Manual Trigger (`workflow_dispatch`)**:
   - Go to **Actions** -> **Release** -> **Run workflow**.
   - **Tag**: Release tag (defaults to `v` + `version` from `package.json`).
   - **Draft**: Create as Draft release (defaults to `true`). Uncheck when ready to publish publicly.
   - **Overwrite**: If a release or tag with this name already exists, delete and recreate it (defaults to `true`).
   - **Custom Release Notes**: Optional markdown text to use as release notes. Leave empty to use GitHub's auto-generated release notes.
   - **Skip tests**: Check to bypass test execution during release packaging.
2. **Automatic Trigger via Commit Flag**:
   - Push a commit to `master` containing `[release]`, `[draft-release]`, or `[release-draft]` in the commit message.
   - Automatically builds and publishes a Draft release for the current `package.json` version.

#### Release Assets

Each release attaches:
- 6 platform ZIP archives: `linux-x64`, `linux-arm64`, `win-x64`, `win-arm64`, `macos-x64`, `macos-arm64`.
- Standalone Cloudflare Worker script: `worker.js` (evaluated and pre-tested).

To build the release archives locally:

```bash
npm run build
npm run build:release
```

The archives land in `release/`.

## Disclaimer & Legal Notice

> **IMPORTANT**: Please read this notice carefully before using or deploying OpenCode2API-Proxy.

1. **Educational & Research Purposes Only**: This project is developed and distributed exclusively for personal educational, research, and non-commercial API interoperability testing purposes.
2. **Upstream Terms of Service**: Routing requests to OpenCode's Zen, Go or free tier through a third-party client may violate OpenCode's Terms of Service. The free tier explicitly restricts access to the official OpenCode client, and the Go tier requires a paid subscription. OpenCode may rate-limit, revoke keys, or suspend accounts that use the upstream outside its own client.
3. **No Warranty & No Guarantee**: The author and contributors make no claims, promises, or guarantees regarding the safety, status, or longevity of your OpenCode account or subscription. This software is provided "AS IS", without warranty of any kind, express or implied.
4. **Assumption of Risk**: You assume full and sole responsibility for any outcomes or damages resulting from using this software, including but not limited to account termination, loss of API access, or data loss. Use strictly at your own risk.
5. **Trademark Attribution**: All product names, logos, and brands (such as "OpenCode", "OpenAI", "Anthropic") are trademarks or registered trademarks of their respective owners. OpenCode2API-Proxy is an independent open-source project and is neither affiliated with, maintained by, nor endorsed by any of them.

## References & Acknowledgements

- [jasonxu114514/opencode2api](https://github.com/jasonxu114514/opencode2api) — Original reference repository for OpenCode API proxying and reverse engineering.
- [ElectronBreach/opencode-unlimited-usage](https://github.com/ElectronBreach/opencode-unlimited-usage) — Reference implementation for `AAAA` edge pool rotation, `/64` prefix blacklisting, and self-healing quota-wall recovery.

## License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)**. See the [LICENSE](./LICENSE) file for details.
