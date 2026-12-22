<div align="center">

<img src="assets/images/OpenCode2API_Banner.webp" alt="OpenCode2API Banner" width="100%">

# OpenCode2API-Proxy

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![npm version](https://img.shields.io/npm/v/opencode2api-proxy.svg?logo=npm&logoColor=white)](https://www.npmjs.com/package/opencode2api-proxy)
[![CI](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml/badge.svg)](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml)
[![Node.js Version](https://img.shields.io/badge/Node.js-%3E%3D26.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

<p align="center">
  专为 <b>OpenCode Zen</b> 与 <b>Go</b> 模型打造的通用 <b>OpenAI / Anthropic / Responses</b> 协议反向代理网关。<br>
  单端提供<b>三协议转换、全量 SSE 流式推理、密钥智能轮换、模型上下文窗口完整保留、TLS Relay 免费通道支持</b>，并内置<b>现代控制面板与全功能 AI 对话工作区</b>。
</p>

<p align="center">
  <b><a href="README.md">English</a></b> • <b><a href="README_ZH.md">简体中文</a></b> • <b><a href="README_FA.md">فارسی (Persian)</a></b> • <b><a href="https://opencode2api.rovoid.tech">官网</a></b> • <b><a href="https://opencode2api.rovoid.tech/docs">中文文档</a></b>
</p>

[项目概述](#什么是-opencode2api-proxy) • [核心特性](#核心特性) • [快速开始](#快速开始) • [客户端接入指南](#客户端接入指南) • [环境变量与配置参考](#环境变量与配置参考) • [开源许可](#开源许可)

</div>

---

## 目录

- [什么是 OpenCode2API-Proxy？](#什么是-opencode2api-proxy)
- [核心特性](#核心特性)
- [快速开始](#快速开始)
  - [方式一：npm](#方式一npm)
  - [方式二：Releases](#方式二releases)
  - [方式三：Cloud](#方式三cloud)
  - [方式四：Docker](#方式四docker)
  - [方式五：VPS](#方式五vps)
- [客户端接入指南](#客户端接入指南)
- [环境变量与配置参考](#环境变量与配置参考)
- [开源许可](#开源许可)

---

## 什么是 OpenCode2API-Proxy？

[OpenCode](https://opencode.ai/) 将其旗下强大的 **Zen** 与 **Go** 模型家族置于不同的协议规范下（Zen 遵循 1.x 规范，Go 遵循 2.x CLI 规范），普通 OpenAI/Anthropic 客户端无法直接接入。

**OpenCode2API-Proxy** 彻底打破这一壁垒：

1. **三协议统一入口**：在单个端口上同时原生支持 **OpenAI Chat Completions**、**OpenAI Responses** 和 **Anthropic Messages** 协议，请求双向透明转换。
2. **动态模型感知与上下文保留**：实时发现 Zen 和 Go 上游模型，动态捕获原生能力与上限，完整保留模型上下文窗口而不截断。
3. **多密钥智能轮询与熔断降温**：支持多 Key 轮询，自动捕获 429、401、403 并进入指数退避降温，无缝平滑切至高可用匿名/备用通道。
4. **全功能 WebUI 与 AI 对话工作区**：内置现代交互面板，支持流式对话、思维链折叠、代码高亮、分栏文件预览，以及面向 Cloudflare Worker 的**一键在线静默自动升级**。

---

## 核心特性

- **一个端点，三种协议**：`/v1/chat/completions`、`/v1/responses`、`/v1/messages` 接收同一请求体，并按客户端请求的协议返回。
- **跨平台部署**：支持 npm、Releases 预编译包、Docker、Cloudflare Workers、Vercel、Render 或 VPS（Linux systemd / Windows 计划任务）。Proxy 与 Relay 可以分开运行，也可以在同一端口一起运行（`both`）。
- **免费通道 TLS Relay**：Node Proxy 使用 OpenCode 官方 CLI 的 TLS cipher 列表发送上游请求；Node Relay 让 Cloudflare Workers（以及 Vercel/Render/VPS）能够转发免费通道请求。
- **全量 SSE 与工具调用**：推理增量、工具调用参数与用量报告完整保留；非流式客户端会收到折叠后的完整文档。
- **密钥轮换与故障处理**：`zen_keys` / `go_keys` 多密钥轮询，失败密钥按指数退避降温并完整遵守 `Retry-After`。
- **现代 WebUI 与 AI Chat**：30 天无状态会话、实时流式对话、文件预览、System/Dark/Light 主题、监控与一键自更新。
- **安全与资源限制**：请求/响应体大小限制、客户端断开取消、日志与面板中的密钥脱敏。

---

## 快速开始

### 方式一：npm

适用于 Linux、Windows、macOS 以及任何安装了 Node.js 的主机。需要 Node.js 26 或更高版本：

```bash
# 全局安装
npm install -g opencode2api-proxy

# 启动服务（API 默认 8080，控制面板默认 8081）
opencode2api-proxy start
```

或使用 `npx` 零安装即用：

```bash
npx opencode2api-proxy start
```

从源码运行：

```bash
git clone https://github.com/itsROVOID/OpenCode2API.git
cd OpenCode2API
npm install
npm run build
node dist/cli.js start
```

**配置：** 复制 `config.example.json` 为 `config.json` 后编辑，或直接使用 `.env` / 环境变量：

```env
API_KEY=sk-your-local-key
OPENCODE_ZEN_KEYS=sk-your-zen-key
OPENCODE_GO_KEYS=sk-your-go-key
```

**其他命令：**

```bash
opencode2api-proxy relay --port 8090 --token <relay-secret>   # 仅启动 TLS Relay
opencode2api-proxy both --port 8080 --token <relay-secret>    # Proxy + Relay 同一端口
```

本地端点为 `http://127.0.0.1:8080/v1`，控制面板为 `http://127.0.0.1:8081`。

### 方式二：Releases

前往 [Releases 页面](https://github.com/itsROVOID/OpenCode2API/releases) 下载对应平台的归档：

| 目标平台 | 文件 |
|---|---|
| Linux x64 / arm64 | `opencode2api-proxy-<version>-linux-<arch>.zip` |
| Windows x64 / arm64 | `opencode2api-proxy-<version>-win-<arch>.zip` |
| macOS x64 / arm64 | `opencode2api-proxy-<version>-macos-<arch>.zip` |

```bash
unzip opencode2api-proxy-<version>-linux-<arch>.zip -d opencode2api-proxy
cd opencode2api-proxy
mv config.example.json config.json
node opencode2api-proxy.js
```

Windows PowerShell 同样直接运行：

```powershell
node opencode2api-proxy.js
```

同一份归档可在 Linux、Windows、macOS 上使用（需要 Node.js 26 或更高版本），支持 `relay` 和 `both` 命令，也可配合环境变量与仓库内的 Cloud/VPS 部署配置运行在无服务器或常驻主机上。

### 方式三：Cloud

各云平台通过仅环境变量配置即可同时运行 Proxy 与 Relay，无需分别部署两个服务。

| 平台 | 部署方式 | 推荐 |
|---|---|---|
| **Render** | [`render.yaml`](./render.yaml) Blueprint，单端口组合 Proxy + Relay | **推荐** — 完整 Node 运行时，TLS Relay 开箱即用，单服务 |
| **Vercel** | 单个 Node 函数（`api/index.js`、`vercel.json`）同时提供 Proxy + Relay | 适合轻量使用；受 Serverless 时长/并发限制 |
| **Cloudflare** | 独立 Worker（`worker/worker.js`）提供 Proxy + WebUI | 免费通道需将 `UPSTREAM_RELAY` 指向组合 Render/Vercel/VPS 部署 |

#### Render（推荐）

[`render.yaml`](./render.yaml) 定义一个 Render Web Service，在单端口上运行 `node dist/cli.js both`：

1. 在 Render 中选择 **New -> Blueprint**，连接本仓库。
2. 填写标记为 `sync: false` 的机密：`API_KEY`、`ADMIN_PASSWORD`、`OPENCODE_ZEN_KEYS`、`OPENCODE_GO_KEYS`、`RELAY_AUTH_TOKEN`。
3. 部署。自动处理 `PORT`；健康检查为 `/healthz`，API 为 `/v1/*`，Relay 为 `/relay/opencode`（健康检查 `/relay/health`），控制面板挂载在同一端口的 `/admin`。
4. 可选：将 Cloudflare Worker 的 `UPSTREAM_RELAY` 设为 `https://<your-service>.onrender.com`，`UPSTREAM_RELAY_TOKEN` 设为相同的 `RELAY_AUTH_TOKEN`。

因为 Render 每个服务只暴露一个端口，Blueprint 使用 `WEBUI_ENABLED=true`、`WEBUI_PATH=/admin` 和 `WEBUI_SHARED_PORT=true` 将控制面板挂载到 API 端口。Render 免费服务空闲后会休眠。

#### Vercel

仓库提供原生 Vercel Node 函数 `api/index.js`（由 `src/platform/vercel.ts` 打包）和 `vercel.json`，所有路径都重写到该函数，Proxy API 与 Relay（`/relay/opencode`）在同一函数中提供。

1. 将仓库导入 Vercel（Framework preset：**Other**）。
2. 添加环境变量（Production）：
   - `API_KEY` — 客户端 Bearer 密钥（推荐）
   - `ANONYMOUS=true` 启用免费通道，或配置 `OPENCODE_ZEN_KEYS` / `OPENCODE_GO_KEYS`
   - `RELAY_AUTH_TOKEN` — `/relay/opencode` 访问密钥（暴露 Relay 时必须设置）
   - `WEBUI_ENABLED=false`、`LOG_LEVEL=info` 及需要的 `UPSTREAM_*`
3. 部署。端点：`/v1/chat/completions`、`/v1/responses`、`/v1/messages`、`/v1/models`、`/healthz`、`/relay/opencode`、`/relay/health`。
4. 将 Cloudflare Worker 的 `UPSTREAM_RELAY` 设为 `https://<your-vercel-domain>`，并配置相同的 `UPSTREAM_RELAY_TOKEN`。

Vercel 函数存在与套餐相关的执行时长限制和共享出口 IP；流式可用，但长 SSE 或持续免费通道流量建议使用 Render 或 VPS 组合部署。修改源码后需运行 `npm run build` 重新生成 `api/index.js`。

#### Cloudflare

无需服务器，部署 24 小时在线的网关：

**步骤 1：复制代码**

打开 [`worker/worker.js`](./worker/worker.js)，复制全部内容。

**步骤 2：在 Cloudflare 控制台创建 Worker**

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 进入 **Workers & Pages -> Create application -> Create Worker**。
3. 名称填 `opencode2api-proxy`，点击 **Deploy**。
4. 点击 **Edit code**，删除默认代码，粘贴 `worker/worker.js` 的内容。
5. 点击右上角 **Deploy**。

**步骤 3：配置变量与机密**

在 Worker 的 **Settings -> Variables and Secrets** 中配置：

| 变量 | 类型 | 说明 |
|---|---|---|
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 文本 / 机密 | 控制面板用户名和密码 |
| `WEBUI_PATH` / `ADMIN_PATH` | 文本 | 自定义控制面板路径（例如 `/admin`） |
| `WEBUI_ENABLED` | 文本 | 设为 `false` 可完全禁用面板 |
| `WEBUI_SHARED_PORT` | 文本 | 设为 `true` 时面板挂载在 API 端口的 `WEBUI_PATH`（非 `/`） |
| `API_KEY` | 机密 | 客户端 Bearer 认证密钥 |
| `OPENCODE_ZEN_KEYS` | 机密 | OpenCode Zen 密钥（逗号分隔） |
| `OPENCODE_GO_KEYS` | 机密 | OpenCode Go 密钥（逗号分隔） |
| `CF_API_TOKEN` | 机密 | 具备 `Workers Scripts: Edit` 权限的 Cloudflare API 令牌 |
| `CF_ACCOUNT_ID` / `CF_WORKER_NAME` | 文本 | 可选，用于自动更新时识别账号/脚本名 |
| `UPSTREAM_ZEN` / `UPSTREAM_GO` / `UPSTREAM_ANONYMOUS` | 文本 | 上游地址 |
| `UPSTREAM_RELAY` | 文本 | 用于免费通道的组合 Render/Vercel/VPS 基础 URL，多个用逗号分隔 |
| `UPSTREAM_RELAY_TOKEN` | 机密 | 发送给 Relay 的共享密钥（`x-relay-token`） |

**免费模型与 TLS Relay**

OpenCode 免费通道会校验 TLS ClientHello cipher 列表，而 Cloudflare Workers 的 `fetch()` 无法自定义该列表。请通过同时运行 Node Relay 的组合 Render、Vercel 或 VPS 部署转发免费通道请求：

```bash
opencode2api-proxy relay --host 0.0.0.0 --port 8090 --token <relay-secret>
```

然后在 Worker 上设置 `UPSTREAM_RELAY`（例如 `https://relay1.example.com,https://relay2.example.com`）和 `UPSTREAM_RELAY_TOKEN`。Relay 调优变量：`RELAY_HOST`、`RELAY_PORT`、`RELAY_AUTH_TOKEN` / `RELAY_TOKEN`、`RELAY_ALLOWED_HOSTS`、`RELAY_MAX_CONCURRENCY`、`RELAY_MAX_QUEUE`、`RELAY_MAX_SOCKETS`、`RELAY_TIMEOUT_MS`、`RELAY_QUEUE_TIMEOUT_MS`。

Relay 会保持上游 TLS 长连接、通过有界队列限制并发（队列满时返回 `503` + `Retry-After`）、原样透传 SSE 流，并只转发到允许列表中的 `https://` 主机。多个 Relay URL 各自拥有独立出口 IP 配额：Worker 会在健康 Relay 间轮询，对返回 `429`/`5xx` 的 Relay 按其 `Retry-After` 降温并故障转移到下一个 Relay，同时将 Relay 模式限制为一轮候选请求，避免配额墙引发级联重试。`GET /relay/health` 返回 `active` / `queued` 计数。

Worker API 地址：

```
https://opencode2api-proxy.<your-subdomain>.workers.dev/v1
```

### 方式四：Docker

Docker 可在任何支持容器的系统运行——Linux、Windows（Docker Desktop）、macOS 及容器托管平台。Serverless 平台请使用 Cloud 方式。

**单行启动（仅 Proxy）：**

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

**单端口组合 Proxy + Relay：**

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

**Docker Compose (`docker-compose.yml`)：**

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

如果只需要 Proxy，将 `both` 替换为 `start`，并增加 `8081:8081` 端口以及 `WEBUI_ENABLED=true`、`ADMIN_PASSWORD`。上述命令在 Windows、macOS、Linux 的 Docker 主机上一致可用。

### 方式五：VPS

在任意 VPS 或常驻主机上将 Proxy 与 Relay 作为一个服务一起运行。提供 Linux（systemd）和 Windows（计划任务）部署脚本，均支持 `proxy`、`relay`、`both` 模式。

#### Linux

原生 systemd 单元和安装脚本位于 [`deploy/linux`](./deploy/linux)：

```bash
sudo ./deploy/linux/install.sh --mode both --port 8080
# 或: --mode proxy | --mode relay --relay-port 8090
```

安装脚本会构建 `dist/cli.js`，安装到 `/opt/opencode2api/opencode2api-proxy.js`，创建系统用户 `opencode2api`，在 `/etc/opencode2api/` 写入机密环境文件，安装对应单元（`opencode2api-proxy.service`、`opencode2api-relay.service` 或 `opencode2api-both.service`）并启用。参数：`--prefix`、`--config-dir`、`--state-dir`、`--user`、`--host`、`--port`、`--relay-port`、`--token`、`--skip-build`。

模式：
- **proxy** — API 守护进程监听 `:8080`（默认仅 API；如需面板请在 `/etc/opencode2api/proxy.env` 设置 `WEBUI_ENABLED=true` 和 `WEBUI_PORT`）。
- **relay** — TLS Relay 监听 `:8090`（`/relay/opencode`、`/relay/health`）。
- **both** — 单端口组合 Proxy + Relay（`/v1/*` 与 `/relay/*`）；Worker 设置 `UPSTREAM_RELAY=http://your-host:8080`。

#### Windows

原生 Windows 计划任务安装脚本位于 [`deploy/windows`](./deploy/windows)。请以管理员权限打开 PowerShell 运行：

```powershell
.\deploy\windows\install.ps1 -Mode both -Port 8080
# 或: -Mode proxy | -Mode relay -RelayPort 8090
```

安装脚本会构建 `dist/cli.js`，复制到 `C:\ProgramData\OpenCode2API\opencode2api-proxy.js`，在同目录写入机密环境文件（`proxy.env`、`relay.env` 或 `all.env`），生成启动脚本，并注册/启动随系统启动的计划任务（`OpenCode2API-proxy`、`OpenCode2API-relay` 或 `OpenCode2API-both`），以 `SYSTEM` 身份运行。

参数：`-Mode`、`-InstallDir`、`-NodePath`、`-BindHost`、`-Port`、`-RelayPort`、`-Token`、`-SkipBuild`。

使用 `Get-ScheduledTask -TaskName OpenCode2API-both`、`Start-ScheduledTask`、`Stop-ScheduledTask` 管理任务；日志写入 `<InstallDir>\<mode>.log`。

在没有服务管理器的 VPS 上，组合模式命令为 `node dist/cli.js both --port 8080` 或 `npm run both`；`start --with-relay` / `ENABLE_RELAY=true` 也会在 start 命令端口上挂载 Relay。

---

## 客户端接入指南

<details open>
<summary><b>1. Cursor / Windsurf 编程集成</b></summary>

1. 打开 Cursor 设置 (`Ctrl+,` / `Cmd+,`) -> **Models**。
2. 找到 **OpenAI API Key**，勾选并点击 **Override OpenAI Base URL**。
3. 填入：
   - **Base URL**：`http://127.0.0.1:8080/v1`（若使用 Worker 则填 Worker 地址）
   - **API Key**：`sk-your-local-key`（未设验证密钥可任意填）
4. 从 `/v1/models` 返回结果中添加模型 ID。

</details>

<details open>
<summary><b>2. Claude Code 终端助手</b></summary>

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_AUTH_TOKEN="sk-your-local-key"
export ANTHROPIC_MODEL="<model-id>" # 从 /v1/models 选择
claude
```

</details>

<details open>
<summary><b>3. Cline 与 Roo Code 插件</b></summary>

在 VS Code 插件设置中切换至 **OpenAI Compatible**：

```json
{
  "apiProvider": "openai",
  "openaiApiBase": "http://127.0.0.1:8080/v1",
  "openaiApiKey": "sk-your-local-key",
  "openaiModelId": "<model-id>"
}
```

</details>

<details>
<summary><b>4. OpenWebUI / LibreChat / SillyTavern</b></summary>

```bash
OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-local-key"
```

网关的 `/v1/models` 端点会自动向前端暴露全部可用模型及其上下文长度、输入输出模态与能力。

</details>

<details>
<summary><b>5. Python SDK 调用示例</b></summary>

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8080/v1",
    api_key="sk-your-local-key",
)

response = client.chat.completions.create(
    model="<model-id>",
    messages=[{"role": "user", "content": "你好，请用 Python 写一个快速排序。"}],
    stream=True,
)

for chunk in response:
    print(chunk.choices[0].delta.content or "", end="")
```

</details>

---

## 环境变量与配置参考

本地服务、Docker、Vercel、Render 与 VPS 均支持环境变量；Cloud/VPS 部署可仅通过环境变量运行，无需 `config.json`。

| 变量名 | 类型 | 说明 |
|---|---|---|
| `OPENCODE2API_CONFIG` | 文本 | 本地 JSON 配置文件路径 |
| `API_KEY` / `API_KEYS` | 机密 | 客户端 Bearer 认证密钥（逗号分隔） |
| `OPENCODE_ZEN_KEYS` | 机密 | OpenCode Zen 密钥列表（逗号分隔） |
| `OPENCODE_GO_KEYS` | 机密 | OpenCode Go 密钥列表（逗号分隔） |
| `OPENCODE_KEYS` | 机密 | 通用 OpenCode 密钥，自动识别 Zen/Go 层级 |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `WEBUI_PASSWORD` | 文本 / 机密 | 控制台面板登录用户名与密码 |
| `WEBUI_PATH` / `ADMIN_PATH` | 文本 | 自定义管理面板路径（例如 `/admin`） |
| `WEBUI_ENABLED` | 文本 | 设为 `false` 禁用控制面板 |
| `SESSION_TTL_MINUTES` | 数值 | 管理面板会话有效期 |
| `CF_API_TOKEN` / `CF_ACCOUNT_ID` / `CF_WORKER_NAME` | 机密 / 文本 | Cloudflare Worker 面板内更新配置 |
| `UPSTREAM_ZEN` / `UPSTREAM_GO` / `UPSTREAM_ANONYMOUS` | 文本 | 上游基础 URL |
| `PORT` / `HOST` / `LISTEN` | 文本 | PaaS 监听地址覆盖（`PORT` 默认绑定 `0.0.0.0`） |
| `ANONYMOUS` | 文本 | `true` 启用免费匿名通道 |
| `ENABLE_RELAY` | 文本 | `true` 时在 start 命令端口挂载 `/relay/*` |
| `RELAY_AUTH_TOKEN` / `RELAY_TOKEN` | 机密 | Relay 共享访问密钥（`x-relay-token`） |
| `RELAY_HOST` / `RELAY_PORT` | 文本 | 独立 Relay 监听地址 |
| `RELAY_ALLOWED_HOSTS` | 文本 | Relay 允许的目标主机列表（逗号分隔，默认 `opencode.ai`） |
| `RELAY_MAX_CONCURRENCY` / `RELAY_MAX_QUEUE` / `RELAY_MAX_SOCKETS` | 数值 | Relay 并发上限、队列长度与连接池大小 |
| `RELAY_TIMEOUT_MS` / `RELAY_QUEUE_TIMEOUT_MS` | 数值 | Relay 上游超时与队列等待超时 |
| `UPSTREAM_RELAY` / `UPSTREAM_RELAY_TOKEN` | 文本 / 机密 | Worker 免费通道使用的 Relay 地址列表与共享密钥 |

---

## 开源许可

本项目遵循 [GNU General Public License v3.0 (GPL-3.0)](./LICENSE) 协议发布。
