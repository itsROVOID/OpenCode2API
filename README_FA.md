<div align="center" dir="rtl">

<img src="assets/images/OpenCode2API_Banner.webp" alt="OpenCode2API Banner" width="100%">

# OpenCode2API-Proxy

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![npm version](https://img.shields.io/npm/v/opencode2api-proxy.svg?logo=npm&logoColor=white)](https://www.npmjs.com/package/opencode2api-proxy)
[![CI](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml/badge.svg)](https://github.com/itsROVOID/OpenCode2API/actions/workflows/test.yml)
[![Node.js Version](https://img.shields.io/badge/Node.js-%3E%3D26.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

<p align="center">
  گیت‌وی و پروکسی معکوس همه‌منظوره برای تبدیل مدل‌های <b>OpenCode Zen</b> و <b>Go</b> به پروتکل‌های استاندارد <b>OpenAI</b>، <b>Anthropic</b> و <b>Responses</b>.<br>
  ارائه هر دو دسته مدل روی یک اندپوینت واحد با <b>پشتیبانی کامل از استریم SSE، روتِیشن خودکار کلیدها، حفظ پنجره کانتکست مدل، رله TLS برای لاین رایگان</b> و همراه با <b>پنل مدیریت وب (WebUI) مدرن با محیط چت هوش مصنوعی و امکان آپدیت با یک کلیک</b>.
</p>

<p align="center">
  <b><a href="README.md">English</a></b> • <b><a href="README_ZH.md">简体中文 (Chinese)</a></b> • <b><a href="README_FA.md">فارسی (Persian)</a></b> • <b><a href="https://opencode2api.rovoid.tech">وب‌سایت</a></b> • <b><a href="https://opencode2api.rovoid.tech/docs">مستندات</a></b>
</p>

[درباره پروژه](#opencode2api-چیست؟) • [ویژگی‌ها](#ویژگی‌های-اصلی) • [شروع سریع](#شروع-سریع) • [اتصال به کلاینت‌ها](#راهنمای-اتصال-به-کلاینت‌ها) • [متغیرهای محیطی](#متغیرهای-محیطی) • [لایسنس](#لایسنس)

</div>

---

## فهرست مطالب

- [OpenCode2API چیست؟](#opencode2api-چیست؟)
- [ویژگی‌های اصلی](#ویژگی‌های-اصلی)
- [شروع سریع](#شروع-سریع)
  - [روش ۱: npm](#روش-۱-npm)
  - [روش ۲: Releases](#روش-۲-releases)
  - [روش ۳: Cloud](#روش-۳-cloud)
  - [روش ۴: Docker](#روش-۴-docker)
  - [روش ۵: VPS](#روش-۵-vps)
- [راهنمای اتصال به کلاینت‌ها](#راهنمای-اتصال-به-کلاینت‌ها)
- [متغیرهای محیطی](#متغیرهای-محیطی)
- [لایسنس](#لایسنس)

---

## OpenCode2API چیست؟

سرویس [OpenCode](https://opencode.ai/) مدل‌های قدرتمند **Zen** و **Go** را پشت دو ساختار شبکه متفاوت ارائه می‌دهد (Zen از فرمت نسخه‌های 1.x و Go از ساختار CLI نسخه 2.x استفاده می‌کند). هیچ‌کدام از این دو به صورت مستقیم توسط ابزارهای کدنویسی هوش مصنوعی و کلاینت‌های سازگار با OpenAI یا Anthropic قابل استفاده نیستند.

پروژه **OpenCode2API** این مشکل را به طور کامل حل می‌کند:

1. **پشتیبانی هم‌زمان از سه پروتکل روی یک پورت**: به طور خودکار ورودی‌های **OpenAI Chat Completions**، **Anthropic Messages** و **OpenAI Responses** را دریافت کرده و به زبان بومی سرور تبدیل می‌کند و پاسخ‌ها را برمی‌گرداند.
2. **کشف پویا و حفظ کامل کانتکست**: فهرست مدل‌ها و خصوصیات آن‌ها (حداکثر کانتکست، نوع ورودی/خروجی، محدودیت توکن) را مستقیماً از بالادست دریافت کرده و پنجره متنی مدل را بدون برش یا افت حفظ می‌کند.
3. **چرخش هوشمند کلیدها و محافظت در برابر Rate-Limit**: در صورت برخورد با خطاهای 429، 401 یا 403 بلافاصله به کلید بعدی سوییچ کرده، کلیدهای دارای مشکل را در فاز خنک‌سازی با پس‌روی نمایی قرار می‌دهد و در صورت لزوم به لاین رایگان/پشتیبان منتقل می‌شود.
4. **پنل مدیریت پیشرفته WebUI و چت**: همراه با محیط چت کامل با استریم بلادرنگ، رندر فرمول و مارک‌داون، پیش‌نمایش فایل‌ها (کد، PDF، HTML)، تم‌های تاریک/روشن و قابلیت **آپدیت آسان و خودکار کلودفلر ورکر با یک کلیک**.

---

## ویژگی‌های اصلی

- **سه پروتکل روی یک اندپوینت**: `/v1/chat/completions`، `/v1/responses` و `/v1/messages` ورودی یکسان می‌گیرند و در پروتکل درخواستی کلاینت پاسخ می‌دهند.
- **استقرار چندسکویی**: اجرا از طریق npm، فایل‌های Releases، Docker، Cloudflare Workers، Vercel، Render، یا VPS (systemd لینوکس / Scheduled Task ویندوز). پروکسی و رله می‌توانند جدا یا با هم روی یک پورت (`both`) اجرا شوند.
- **رله TLS برای لاین رایگان**: پروکسی Node از لیست cipher رسمی CLI اوپن‌کد استفاده می‌کند و رله Node امکان استفاده از لاین رایگان را برای Cloudflare Workers (و Vercel/Render/VPS) فراهم می‌کند.
- **استریم کامل SSE و Tool Calling**: تفکیک توکن‌های فکری (Reasoning)، آرگومان‌های Tool Call و گزارش مصرف در پاسخ حفظ می‌شوند و پاسخ‌های Non-streaming دوباره در یک سند جمع می‌شوند.
- **چرخش کلید و Flow کنترل‌شده**: چند کلید در `zen_keys` یا `go_keys` با round-robin، خنک‌سازی نمایی در خطا و احترام کامل به `Retry-After`.
- **پنل مدیریت وب و چت هوش مصنوعی**: سشن‌های ۳۰ روزه، چت زنده استریمی، پیش‌نمایش فایل، تم‌های System/Dark/Light، مانیتورینگ و آپدیت خودکار.
- **محدودیت‌های امن و منابع**: سقف حجم بدنه درخواست/پاسخ، لغو درخواست با قطع کلاینت و پنهان‌سازی اسرار در لاگ‌ها و پنل.

---

## شروع سریع

### روش ۱: npm

روی Linux، Windows و macOS و هر میزبانی که Node.js دارد اجرا می‌شود. نیازمند Node.js 26 یا بالاتر:

```bash
# نصب سراسری
npm install -g opencode2api-proxy

# اجرای سرویس (پورت API پیش‌فرض 8080، پنل وب 8081)
opencode2api-proxy start
```

یا اجرای بدون نصب از طریق `npx`:

```bash
npx opencode2api-proxy start
```

از سورس:

```bash
git clone https://github.com/itsROVOID/OpenCode2API.git
cd OpenCode2API
npm install
npm run build
node dist/cli.js start
```

**تنظیمات:** فایل `config.example.json` را کپی کرده و به `config.json` تغییر نام دهید، یا به جای آن از `.env` و متغیرهای محیطی استفاده کنید:

```env
API_KEY=sk-your-local-key
OPENCODE_ZEN_KEYS=sk-your-zen-key
OPENCODE_GO_KEYS=sk-your-go-key
```

**دستورات دیگر:**

```bash
opencode2api-proxy relay --port 8090 --token <relay-secret>   # فقط رله TLS
opencode2api-proxy both --port 8080 --token <relay-secret>    # پروکسی + رله روی یک پورت
```

اندپوینت محلی روی `http://127.0.0.1:8080/v1` و پنل مدیریت روی `http://127.0.0.1:8081` در دسترس است.

### روش ۲: Releases

فایل‌های اجرایی از پیش بیلدشده برای سیستم‌عامل‌های مختلف در [صفحه Releases](https://github.com/itsROVOID/OpenCode2API/releases) قرار دارند:

| هدف | فایل |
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

در Windows PowerShell نیز:

```powershell
node opencode2api-proxy.js
```

همین فایل روی Linux، Windows و macOS با **Node.js 26 یا بالاتر** کار می‌کند، از دستورات `relay` و `both` پشتیبانی می‌کند و می‌توان آن را با تنظیمات محیطی و فایل‌های استقرار Cloud/VPS روی سرورلس یا میزبان همیشه‌روشن اجرا کرد.

### روش ۳: Cloud

پلتفرم‌های ابری پروکسی و رله را با هم و در یک استقرار، با پیکربندی فقط از طریق متغیرهای محیطی اجرا می‌کنند. نیازی به سرویس جداگانه برای Proxy و Relay نیست.

| پلتفرم | استقرار | پیشنهاد |
|---|---|---|
| **Render** | فایل Blueprint به نام [`render.yaml`](./render.yaml)، پروکسی + رله ترکیبی روی یک پورت | **پیشنهادی** — رانتایم کامل Node، رله TLS آماده، یک سرویس |
| **Vercel** | یک تابع Node (`api/index.js` و `vercel.json`) برای پروکسی + رله | مناسب استفاده سبک؛ محدودیت‌های مدت اجرا/هم‌روندی Serverless دارد |
| **Cloudflare** | ورکر مستقل (`worker/worker.js`) برای پروکسی و WebUI | برای لاین رایگان، `UPSTREAM_RELAY` را به یک استقرار ترکیبی Render/Vercel/VPS وصل کنید |

#### Render (پیشنهادی)

فایل [`render.yaml`](./render.yaml) یک سرویس Web Render با دستور `node dist/cli.js both` روی یک پورت تعریف می‌کند:

1. در Render گزینه **New -> Blueprint** را انتخاب و این مخزن را متصل کنید.
2. مقادیر حساس (`sync: false`) را وارد کنید: `API_KEY`، `ADMIN_PASSWORD`، `OPENCODE_ZEN_KEYS`، `OPENCODE_GO_KEYS`، `RELAY_AUTH_TOKEN`.
3. استقرار را انجام دهید. مقدار `PORT` به صورت خودکار مدیریت می‌شود؛ Health check برابر `/healthz`، API برابر `/v1/*`، رله برابر `/relay/opencode` (سلامت `/relay/health`) و پنل مدیریت روی همان پورت در `/admin` است.
4. در صورت نیاز یک Cloudflare Worker را با `UPSTREAM_RELAY=https://<your-service>.onrender.com` و `UPSTREAM_RELAY_TOKEN` برابر با `RELAY_AUTH_TOKEN` به آن وصل کنید.

چون Render در هر سرویس یک پورت ارائه می‌دهد، Blueprint پنل مدیریت را با `WEBUI_ENABLED=true`، `WEBUI_PATH=/admin` و `WEBUI_SHARED_PORT=true` روی همان پورت API فعال می‌کند. سرویس‌های رایگان Render پس از بی‌کاری خاموش می‌شوند.

#### Vercel

این مخزن یک تابع Node بومی Vercel در `api/index.js` (بیلدشده از `src/platform/vercel.ts`) و فایل `vercel.json` دارد که همه مسیرها را به آن هدایت می‌کند. هر دو سرویس پروکسی API و رله (`/relay/opencode`) از همان تابع ارائه می‌شوند.

1. مخزن را در Vercel وارد کنید (Framework preset: **Other**).
2. متغیرهای محیطی (Production) را تنظیم کنید:
   - `API_KEY` — کلید Bearer کلاینت (پیشنهادی)
   - `ANONYMOUS=true` برای لاین رایگان، یا `OPENCODE_ZEN_KEYS` / `OPENCODE_GO_KEYS`
   - `RELAY_AUTH_TOKEN` — رمز `/relay/opencode` (در صورت افشای رله الزامی است)
   - `WEBUI_ENABLED=false`، `LOG_LEVEL=info` و `UPSTREAM_*` در صورت نیاز
3. استقرار دهید. اندپوینت‌ها: `/v1/chat/completions`، `/v1/responses`، `/v1/messages`، `/v1/models`، `/healthz`، `/relay/opencode` و `/relay/health`.
4. یک Cloudflare Worker را با `UPSTREAM_RELAY=https://<your-vercel-domain>` و همان `UPSTREAM_RELAY_TOKEN` به آن وصل کنید.

تابع‌های Vercel محدودیت مدت اجرا و خروجی مشترک وابسته به پلن دارند؛ استریم کار می‌کند اما برای استریم‌های طولانی یا ترافیک سنگین لاین رایگان Render یا VPS ترکیبی بهتر است. پس از تغییر سورس، `api/index.js` را با `npm run build` دوباره بسازید.

#### Cloudflare

استقرار ۲۴ ساعته و بدون نیاز به روشن ماندن رایانه:

**مرحله ۱: کپی کد**

فایل [`worker/worker.js`](./worker/worker.js) را باز کرده و تمام محتوای آن را کپی کنید.

**مرحله ۲: ساخت ورکر در داشبورد کلودفلر**

1. وارد [داشبورد کلودفلر](https://dash.cloudflare.com/) شوید.
2. به **Workers & Pages -> Create application -> Create Worker** بروید.
3. نام را `opencode2api-proxy` بگذارید و **Deploy** را بزنید.
4. روی **Edit code** کلیک کنید، کد قبلی را پاک کرده و محتوای `worker/worker.js` را جایگزین کنید.
5. دکمه **Deploy** را بزنید.

**مرحله ۳: متغیرها و اسرار**

در ورکر به **Settings -> Variables and Secrets** بروید و مقادیر لازم را تنظیم کنید:

| متغیر | نوع | توضیحات |
|---|---|---|
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | متنی / حساس | نام کاربری و رمز پنل مدیریت |
| `WEBUI_PATH` / `ADMIN_PATH` | متنی | مسیر اختصاصی پنل مدیریت (مثلاً `/admin`) |
| `WEBUI_ENABLED` | متنی | برای غیرفعال کردن کامل پنل، `false` بگذارید |
| `WEBUI_SHARED_PORT` | متنی | با `true` پنل روی پورت API در `WEBUI_PATH` (غیر از `/`) سرو می‌شود |
| `API_KEY` | حساس | کلید Bearer کلاینت‌ها |
| `OPENCODE_ZEN_KEYS` | حساس | کلیدهای OpenCode Zen (جدا شده با کاما) |
| `OPENCODE_GO_KEYS` | حساس | کلیدهای OpenCode Go (جدا شده با کاما) |
| `CF_API_TOKEN` | حساس | توکن کلودفلر با مجوز `Workers Scripts: Edit` برای آپدیت از پنل |
| `CF_ACCOUNT_ID` / `CF_WORKER_NAME` | متنی | اختیاری برای تشخیص حساب/نام ورکر در آپدیت |
| `UPSTREAM_ZEN` / `UPSTREAM_GO` / `UPSTREAM_ANONYMOUS` | متنی | آدرس‌های بالادست در صورت نیاز |
| `UPSTREAM_RELAY` | متنی | آدرس یا آدرس‌های (جدا شده با کاما) استقرار ترکیبی Render/Vercel/VPS برای لاین رایگان |
| `UPSTREAM_RELAY_TOKEN` | حساس | توکن مشترک رله که به صورت `x-relay-token` ارسال می‌شود |

**مدل‌های رایگان از داخل ورکر (رله TLS)**

گیت لاین رایگان OpenCode اثر انگشت لیست cipher در TLS ClientHello را بررسی می‌کند و `fetch` ورکرهای کلودفلر امکان تغییر آن را ندارد. درخواست‌های لاین رایگان را از طریق یک استقرار ترکیبی Render، Vercel یا VPS که رله Node را با ترتیب cipher رسمی CLI اجرا می‌کند عبور دهید:

```bash
opencode2api-proxy relay --host 0.0.0.0 --port 8090 --token <relay-secret>
```

سپس روی ورکر `UPSTREAM_RELAY` (مثلاً `https://relay1.example.com,https://relay2.example.com`) و `UPSTREAM_RELAY_TOKEN` را تنظیم کنید. متغیرهای تنظیم رله: `RELAY_HOST`، `RELAY_PORT`، `RELAY_AUTH_TOKEN` / `RELAY_TOKEN`، `RELAY_ALLOWED_HOSTS`، `RELAY_MAX_CONCURRENCY`، `RELAY_MAX_QUEUE`، `RELAY_MAX_SOCKETS`، `RELAY_TIMEOUT_MS` و `RELAY_QUEUE_TIMEOUT_MS`.

رله اتصالات TLS بالادست را زنده نگه می‌دارد، هم‌روندی را با صف محدود کنترل می‌کند (`503` + `Retry-After` در صورت پر شدن)، استریم SSE را بدون تغییر عبور می‌دهد و فقط به میزبان‌های `https://` مجاز وصل می‌شود. چند آدرس رله سهمیه هر IP خروجی را جدا می‌کنند: ورکر به صورت round-robin بین رله‌های سالم می‌چرخد، رله دارای `429`/`5xx` را برای مدت `Retry-After` خنک می‌کند، به رله بعدی سوییچ می‌کند و حالت رله را به یک دور کاندید محدود می‌کند. اندپوینت `GET /relay/health` تعداد `active` و `queued` را برمی‌گرداند.

آدرس API ورکر:

```
https://opencode2api-proxy.<your-subdomain>.workers.dev/v1
```

### روش ۴: Docker

داکر روی سیستم‌عامل‌هایی که Docker دارند (Linux، Windows با Docker Desktop و macOS) و میزبان‌های کانتینری اجرا می‌شود. برای پلتفرم‌های Serverless از روش Cloud استفاده کنید.

**اجرای تک‌خطی (فقط پروکسی):**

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

**اجرای ترکیبی پروکسی + رله روی یک پورت:**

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

**Docker Compose (`docker-compose.yml`):**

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

برای اجرای فقط پروکسی، `both` را با `start` جایگزین کنید و پورت `8081:8081` و متغیرهای `WEBUI_ENABLED=true` و `ADMIN_PASSWORD` را اضافه کنید. همین دستورها روی میزبان‌های Docker در Windows، macOS و Linux یکسان هستند.

### روش ۵: VPS

پروکسی و رله را با هم روی یک VPS یا ماشین همیشه‌روشن اجرا کنید. اسکریپت‌های استقرار برای Linux (systemd) و Windows (Scheduled Task) موجود است و هر دو از حالت‌های `proxy`، `relay` و `both` پشتیبانی می‌کنند.

#### Linux

فایل‌های systemd و نصب‌کننده در [`deploy/linux`](./deploy/linux):

```bash
sudo ./deploy/linux/install.sh --mode both --port 8080
# یا: --mode proxy | --mode relay --relay-port 8090
```

نصب‌کننده فایل `dist/cli.js` را بیلد کرده، در `/opt/opencode2api/opencode2api-proxy.js` نصب می‌کند، کاربر سیستمی `opencode2api` را می‌سازد، فایل‌های محیطی محرمانه را در `/etc/opencode2api/` می‌نویسد، یونیت مناسب (`opencode2api-proxy.service`، `opencode2api-relay.service` یا `opencode2api-both.service`) را نصب و با `systemctl` فعال می‌کند. گزینه‌ها: `--prefix`، `--config-dir`، `--state-dir`، `--user`، `--host`، `--port`، `--relay-port`، `--token`، `--skip-build`.

حالت‌ها:
- **proxy** — دیمون API روی `:8080` (به طور پیش‌فرض فقط API؛ در صورت نیاز `WEBUI_ENABLED=true` و `WEBUI_PORT` را در `/etc/opencode2api/proxy.env` تنظیم کنید).
- **relay** — رله TLS روی `:8090` (`/relay/opencode` و `/relay/health`).
- **both** — پروکسی + رله روی یک پورت (`/v1/*` و `/relay/*`)؛ روی Worker مقدار `UPSTREAM_RELAY=http://your-host:8080` را تنظیم کنید.

#### Windows

نصب‌کننده بومی Windows Scheduled Task در [`deploy/windows`](./deploy/windows). از PowerShell با دسترسی Administrator اجرا کنید:

```powershell
.\deploy\windows\install.ps1 -Mode both -Port 8080
# یا: -Mode proxy | -Mode relay -RelayPort 8090
```

نصب‌کننده `dist/cli.js` را بیلد کرده، در `C:\ProgramData\OpenCode2API\opencode2api-proxy.js` کپی می‌کند، فایل‌های محیطی (`proxy.env`، `relay.env` یا `all.env`) را در همان مسیر می‌نویسد، اسکریپت اجرا را می‌سازد و یک Scheduled Task (`OpenCode2API-proxy`، `OpenCode2API-relay` یا `OpenCode2API-both`) را برای اجرای خودکار در بوت سیستم تحت `SYSTEM` ثبت و شروع می‌کند.

گزینه‌ها: `-Mode`، `-InstallDir`، `-NodePath`، `-BindHost`، `-Port`، `-RelayPort`، `-Token`، `-SkipBuild`.

مدیریت تسک با `Get-ScheduledTask -TaskName OpenCode2API-both`، `Start-ScheduledTask` و `Stop-ScheduledTask`؛ لاگ‌ها در `<InstallDir>\<mode>.log` نوشته می‌شوند.

روی هر VPS بدون سرویس‌منیجر نیز حالت ترکیبی همان `node dist/cli.js both --port 8080` یا `npm run both` است؛ گزینه `start --with-relay` و متغیر `ENABLE_RELAY=true` نیز رله را روی پورت دستور start سوار می‌کند.

---

## راهنمای اتصال به کلاینت‌ها

<details open>
<summary><b>۱. ادیتورهای Cursor و Windsurf</b></summary>

1. وارد تنظیمات کرسر شوید (`Ctrl+,` یا `Cmd+,`) و به بخش **Models** بروید.
2. گزینه **OpenAI API Key** را فعال کرده و روی **Override OpenAI Base URL** کلیک کنید.
3. مقادیر زیر را وارد نمایید:
   - **Base URL**: مقدار `http://127.0.0.1:8080/v1` (یا آدرس ورکر کلودفلر خود)
   - **API Key**: مقدار `sk-your-local-key` (در صورت عدم تنظیم کلید احراز هویت، یک مقدار دلخواه بنویسید)
4. شناسه مدل‌ها را از خروجی `/v1/models` اضافه کنید.

</details>

<details open>
<summary><b>۲. ابزار ترمینال رسمی Claude Code</b></summary>

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_AUTH_TOKEN="sk-your-local-key"
export ANTHROPIC_MODEL="<model-id>" # هر مدل موجود در /v1/models
claude
```

</details>

<details open>
<summary><b>۳. افزونه‌های Cline و Roo Code</b></summary>

در تنظیمات افزونه در VS Code، ارائه‌دهنده را روی **OpenAI Compatible** تنظیم نمایید:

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
<summary><b>۴. رابط‌های وب OpenWebUI، LibreChat و SillyTavern</b></summary>

```bash
OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-local-key"
```

فهرست کامل مدل‌ها به صورت خودکار از طریق `/v1/models` دریافت می‌شود.

</details>

<details>
<summary><b>۵. استفاده در پایتون (OpenAI SDK & Anthropic SDK)</b></summary>

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8080/v1",
    api_key="sk-your-local-key",
)

response = client.chat.completions.create(
    model="<model-id>",
    messages=[{"role": "user", "content": "یک تابع الگوریتم جستجوی دودویی در پایتون بنویس."}],
    stream=True,
)
for chunk in response:
    print(chunk.choices[0].delta.content or "", end="")
```

```python
from anthropic import Anthropic

client = Anthropic(
    base_url="http://127.0.0.1:8080",
    api_key="sk-your-local-key",
)

message = client.messages.create(
    model="<model-id>",
    max_tokens=1024,
    messages=[{"role": "user", "content": "استریم SSE چیست؟"}],
)
print(message.content[0].text)
```

</details>

---

## متغیرهای محیطی

متغیرهای محیطی در سرویس محلی، Docker، Vercel، Render و VPS پشتیبانی می‌شوند. استقرارهای Cloud و VPS می‌توانند بدون فایل `config.json` و تنها با متغیرهای محیطی اجرا شوند.

| متغیر | نوع | توضیحات |
|---|---|---|
| `OPENCODE2API_CONFIG` | متنی | مسیر فایل پیکربندی JSON محلی |
| `API_KEY` / `API_KEYS` | حساس | کلید(های) Bearer کلاینت‌ها (جدا شده با کاما) |
| `OPENCODE_ZEN_KEYS` | حساس | کلید(های) لایه Zen (جدا شده با کاما) |
| `OPENCODE_GO_KEYS` | حساس | کلید(های) لایه Go (جدا شده با کاما) |
| `OPENCODE_KEYS` | حساس | کلیدهای عمومی OpenCode با تشخیص خودکار لایه |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `WEBUI_PASSWORD` | متنی / حساس | نام کاربری و رمز پنل مدیریت |
| `WEBUI_PATH` / `ADMIN_PATH` | متنی | مسیر اختصاصی پنل مدیریت |
| `WEBUI_ENABLED` | متنی | `false` برای غیرفعال کردن پنل |
| `SESSION_TTL_MINUTES` | عددی | مدت اعتبار سشن پنل مدیریت |
| `CF_API_TOKEN` / `CF_ACCOUNT_ID` / `CF_WORKER_NAME` | حساس / متنی | تنظیمات آپدیت ورکر کلودفلر از داخل پنل |
| `UPSTREAM_ZEN` / `UPSTREAM_GO` / `UPSTREAM_ANONYMOUS` | متنی | آدرس‌های بالادست |
| `PORT` / `HOST` / `LISTEN` | متنی | تنظیم آدرس گوش‌دادن در PaaS (`PORT` به طور پیش‌فرض روی `0.0.0.0` می‌بندد) |
| `ANONYMOUS` | متنی | `true` برای فعال‌سازی لاین رایگان |
| `ENABLE_RELAY` | متنی | `true` برای سوار کردن رله روی `/relay/*` در پورت دستور start |
| `RELAY_AUTH_TOKEN` / `RELAY_TOKEN` | حساس | توکن مشترک رله (`x-relay-token`) |
| `RELAY_HOST` / `RELAY_PORT` | متنی | آدرس گوش‌دادن رله مستقل |
| `RELAY_ALLOWED_HOSTS` | متنی | میزبان‌های مجاز رله (جدا شده با کاما، پیش‌فرض `opencode.ai`) |
| `RELAY_MAX_CONCURRENCY` / `RELAY_MAX_QUEUE` / `RELAY_MAX_SOCKETS` | عددی | حد هم‌روندی، طول صف و استخر اتصال رله |
| `RELAY_TIMEOUT_MS` / `RELAY_QUEUE_TIMEOUT_MS` | عددی | تایم‌اوت بالادست و تایم‌اوت انتظار در صف رله |
| `UPSTREAM_RELAY` / `UPSTREAM_RELAY_TOKEN` | متنی / حساس | آدرس(های) رله و توکن مشترک برای Worker |

---

## لایسنس

این پروژه تحت مجوز متن‌باز [GNU General Public License v3.0 (GPL-3.0)](./LICENSE) منتشر شده است.
ساخته‌شده توسط **[ROVOID](https://rovoid.tech)**.
