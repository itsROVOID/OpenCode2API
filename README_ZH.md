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
  单端提供<b>三协议转换、全量 SSE 流式推理、密钥智能轮换、100 万超长上下文无损保留、DoH IPv6 故障转移</b>，并内置<b>现代控制面板与全功能 AI 对话工作区</b>。
</p>

<p align="center">
  <b><a href="README.md">English</a></b> • <b><a href="README_ZH.md">简体中文</a></b> • <b><a href="README_FA.md">فارسی (Persian)</a></b> • <b><a href="https://opencode2api.rovoid.tech">官网</a></b> • <b><a href="https://opencode2api.rovoid.tech/docs">中文文档</a></b>
</p>

[项目概述](#什么是-opencode2api-proxy) • [核心优势对比](#为什么选择-opencode2api) • [快速开始](#快速开始) • [客户端接入指南](#客户端接入指南-cursor--claude-code--cline--openwebui) • [模型目录与发现](#模型目录与智能路由) • [架构说明](#架构设计) • [开源协议](#开源许可)

</div>

---

## 目录

- [什么是 OpenCode2API-Proxy？](#什么是-opencode2api-proxy)
- [为什么选择 OpenCode2API？（对比优势）](#为什么选择-opencode2api)
- [核心特性](#核心特性)
- [快速开始](#快速开始)
  - [方式一：npm 与本地服务](#方式一npm-与本地服务)
  - [方式二：独立预编译可执行文件](#方式二独立预编译可执行文件)
  - [方式三：Cloudflare Workers 无服务器部署（推荐）](#方式三cloudflare-workers-无服务器部署)
  - [方式四：Docker 与 1 键自建部署（Coolify / Dokploy / Zeabur）](#方式四docker-与-1-键自建部署)
- [客户端接入指南 (Cursor / Claude Code / Cline / OpenWebUI)](#客户端接入指南-cursor--claude-code--cline--openwebui)
- [模型目录与智能路由](#模型目录与智能路由)
- [WebUI 管理控制台与 AI 对话平台](#webui-管理控制台与-ai-对话平台)
- [环境变量与配置参考](#环境变量与配置参考)
- [开源许可](#开源许可)

---

## 什么是 OpenCode2API-Proxy？

[OpenCode](https://opencode.ai/) 将其旗下强大的 **Zen** 与 **Go** 模型家族置于不同的协议规范下（Zen 遵循 1.x 规范，Go 遵循 2.x CLI 规范），普通 OpenAI/Anthropic 客户端无法直接接入。

**OpenCode2API-Proxy** 彻底打破这一壁垒：

1. **三协议统一入口**：在单个端口上同时原生支持 **OpenAI Chat Completions**、**OpenAI Responses** 和 **Anthropic Messages** 协议，请求双向透明转换。
2. **动态模型感知与超长上下文**：实时发现 Zen 和 Go 上游模型，动态捕获原生能力与上限，**完整保留 1,000,000 (1M) 上下文窗口**，绝不降级截断。
3. **多密钥智能轮询与熔断降温**：支持多 Key 轮询，自动捕获 429、401、403 并进入指数退避降温，无缝平滑切至高可用匿名/备用通道。
4. **全功能 WebUI 与 AI 对话工作区**：内置现代交互面板，支持流式对话、思维链折叠、代码高亮、分栏文件预览，以及面向 Cloudflare Worker 的**一键在线静默自动升级**。

---

## 为什么选择 OpenCode2API？

与其他基础 CLI 封装脚本或同类开源代理相比，`itsROVOID/OpenCode2API` 专为高并发与开发体验打磨：

| 关键特性 / 痛点 | 普通代理 / 基础 CLI 脚本 | `itsROVOID/OpenCode2API` |
| --- | --- | --- |
| **协议支持完整度** | 仅支持 OpenAI `/v1/chat/completions` | **三协议齐备：** OpenAI Chat、Responses 及原生 **Anthropic `/v1/messages`** |
| **运行开销与部署** | 必须安装全局 Node.js + OpenCode CLI 子进程 | **多形态极简部署：** 单文件绿色二进制、1 行 Docker 容器，或 **零本地依赖的 Cloudflare Worker** |
| **速率限制与 429 报错** | 触发 IP 限制即报废宕机 | **双轨自愈体系：** 智能 Key 池化轮换、DoH IPv6 边缘节点池自适应跳接、Kilo 零配额通道无缝灾备 |
| **工具调用与流式传输** | SSE 流容易丢包，Tool Call 格式常断裂 | 原生级 Tool Calling 参数合成，支持思考过程（Reasoning）分块回传与首包超时保障 |
| **上下文长度** | 暴力截断至 200k/256k | **无损透传 1,000,000 (1M) 极限上下文** |
| **管理界面** | 无，纯黑盒命令行日志 | **嵌入式现代化 WebUI 与 AI Chat：** 30 天无状态免密登录、文档实时预览、多单位健康监控与在线一键热更新 |

---

## 快速开始

### 方式一：npm 与本地服务

需安装 Node.js 26+：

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

### 方式二：独立预编译可执行文件

前往 [Releases 页面](https://github.com/itsROVOID/OpenCode2API/releases) 下载适用于 Windows、macOS (Apple Silicon / Intel) 或 Linux 的打包归档，解压后运行即可。

### 方式三：Cloudflare Workers 无服务器部署

无需服务器，全球多活、永久免费：

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)，创建新 Worker（名称建议填 `opencode2api-proxy`）。
2. 在本项目根目录或官网下载最新 [`worker/worker.js`](./worker/worker.js)，复制全文粘贴替换默认脚本并点击 **Deploy**。
3. 在 Worker 设置 -> **Variables and Secrets** 中添加你的 API 密钥：
   - `OPENCODE_ZEN_KEYS`: 你的 OpenCode Zen 密钥（多个用逗号分隔）
   - `OPENCODE_GO_KEYS`: 你的 OpenCode Go 密钥（多个用逗号分隔）
   - `ADMIN_USERNAME`: 管理面板用户名（默认 `admin`）
   - `ADMIN_PASSWORD`: 管理面板密码（默认 `admin`）
4. 部署完成后即可通过 `https://你的worker.workers.dev/v1` 访问！

### 方式四：Docker 与 1 键自建部署

**单行启动：**
```bash
docker run -d \
  --name opencode2api \
  -p 8080:8080 -p 8081:8081 \
  -e OPENCODE_ZEN_KEYS="your-zen-key" \
  -e OPENCODE_GO_KEYS="your-go-key" \
  -e ADMIN_USERNAME="admin" \
  -e ADMIN_PASSWORD="your-password" \
  --restart unless-stopped \
  node:26-alpine npx -y opencode2api-proxy start
```

**Docker Compose (`docker-compose.yml`)：**
```yaml
services:
  opencode2api:
    image: node:26-alpine
    container_name: opencode2api
    command: npx -y opencode2api-proxy start
    ports:
      - "8080:8080"
      - "8081:8081"
    environment:
      - OPENCODE_ZEN_KEYS=your-zen-key
      - OPENCODE_GO_KEYS=your-go-key
      - ADMIN_USERNAME=admin
      - ADMIN_PASSWORD=your-password
    restart: unless-stopped
```

---

## 客户端接入指南 (Cursor / Claude Code / Cline / OpenWebUI)

<details open>
<summary><b>1. Cursor / Windsurf 编程集成</b></summary>

在 Cursor 中使用 OpenCode 免费/高配模型辅助写代码：

1. 打开 Cursor 设置 (`Ctrl+,` / `Cmd+,`) -> **Models**。
2. 找到 **OpenAI API Key**，勾选并点击 **Override OpenAI Base URL**。
3. 填入：
   - **Base URL**：`http://127.0.0.1:8080/v1`（若使用 Worker 则填 `https://你的worker.workers.dev/v1`）
   - **API Key**：`sk-your-local-key`（未设验证密钥可任意填）
4. 在模型列表中添加：`deepseek-v4.1-flash`、`glm-5.3`、`kimi-k3`、`qwen3.8-max`、`claude-haiku-5-5`。
5. 勾选对应模型即可在聊天窗口或代码补全中畅快调用！

</details>

<details open>
<summary><b>2. Claude Code 终端助手</b></summary>

直接驱动 Anthropic 官方命令行工具：

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_API_KEY="sk-your-local-key"
export ANTHROPIC_MODEL="claude-haiku-5-5" # 或 deepseek-v4.1-flash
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
  "openaiModelId": "deepseek-v4.1-flash",
  "contextWindow": 1000000
}
```

*注：OpenCode2API 原生支持 100 万超长 Token 上下文，无任何截断限制。*

</details>

<details>
<summary><b>4. OpenWebUI / LibreChat / SillyTavern</b></summary>

作为通用 OpenAI 供应商接入：

```bash
OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-local-key"
```

网关的 `/v1/models` 端点会自动向前端暴露全部可用模型。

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
    model="deepseek-v4.1-flash",
    messages=[{"role": "user", "content": "你好，请用 Python 写一个快速排序。"}],
    stream=True,
)

for chunk in response:
    print(chunk.choices[0].delta.content or "", end="")
```

</details>

---

## 模型目录与智能路由

网关自动向上游拉取最新模型列表，无需手动硬编码维护：

- 访问 `GET /v1/models` 可获取实时模型目录及包含上下文长度、输入输出模态与能力的完整元数据。
- 支持主流热门模型别名：`deepseek-v4.1-flash`、`glm-5.3`、`kimi-k3`、`qwen3.8-max`、`claude-haiku-5-5` 等。

---

## 环境变量与配置参考

| 变量名 | 类型 | 说明 |
|---|---|---|
| `API_KEY` | 敏感字符 | 客户端调用时的 Bearer 认证密钥（未设置时不强校验） |
| `OPENCODE_ZEN_KEYS` | 敏感字符 | OpenCode Zen 密钥列表（逗号分隔） |
| `OPENCODE_GO_KEYS` | 敏感字符 | OpenCode Go 密钥列表（逗号分隔） |
| `ADMIN_USERNAME` | 字符串 | 控制台面板登录用户名（默认 `admin`） |
| `ADMIN_PASSWORD` | 敏感字符 | 控制台面板登录密码（默认 `admin`） |
| `WEBUI_PATH` | 字符串 | 自定义管理面板路径（例如 `/admin`，默认 `/`） |
| `CF_API_TOKEN` | 敏感字符 | 拥有 `Workers Scripts: Edit` 权限的 Cloudflare API 令牌（用于面板内一键更新） |
| `KILO_API_KEY` | 敏感字符 | Kilo 备用通道密钥 |

---

## 开源许可

本项目遵循 [GNU General Public License v3.0 (GPL-3.0)](./LICENSE) 协议发布。
