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
  ارائه هر دو دسته مدل روی یک اندپوینت واحد با <b>پشتیبانی کامل از استریم SSE، روتِیشن خودکار کلیدها، حفظ کامل کانتکست ۱ میلیون توکنی، رفع خطای محدودیت کوئری (429) از طریق DoH IPv6</b> و همراه با <b>پنل مدیریت وب (WebUI) مدرن با محیط چت هوش مصنوعی و امکان آپدیت با یک کلیک</b>.
</p>

<p align="center">
  <b><a href="README.md">English</a></b> • <b><a href="README_ZH.md">简体中文 (Chinese)</a></b> • <b><a href="README_FA.md">فارسی (Persian)</a></b> • <b><a href="https://opencode2api.rovoid.tech">وب‌سایت</a></b> • <b><a href="https://opencode2api.rovoid.tech/docs">مستندات</a></b>
</p>

[درباره پروژه](#opencode2api-چیست؟) • [چرا OpenCode2API؟](#چرا-opencode2api؟-جدول-مقایسه) • [ویژگی‌ها](#ویژگی‌های-اصلی) • [شروع سریع](#شروع-سریع) • [اتصال به کلاینت‌ها](#راهنمای-اتصال-به-کلاینت‌ها-cursor-claude-code-cline-openwebui) • [کاتالوگ مدل‌ها](#کاتالوگ-مدل‌ها-و-مسیریابی-هوشمند) • [پنل مدیریت WebUI](#پنل-مدیریت-تحت-وب-و-محیط-چت) • [متغیرهای محیطی](#متغیرهای-محیطی) • [لایسنس](#لایسنس)

</div>

---

## فهرست مطالب

- [OpenCode2API چیست؟](#opencode2api-چیست؟)
- [چرا OpenCode2API؟ (جدول مقایسه)](#چرا-opencode2api؟-جدول-مقایسه)
- [ویژگی‌های اصلی](#ویژگی‌های-اصلی)
- [شروع سریع](#شروع-سریع)
  - [روش ۱: پکیج npm و سرویس محلی](#روش-۱-پکیج-npm-و-سرویس-محلی)
  - [روش ۲: فایل اجرایی مستقل و بیلدشده (Windows / macOS / Linux)](#روش-۲-فایل-اجرایی-مستقل-و-بیلدشده)
  - [روش ۳: سرورلس روی Cloudflare Workers (پیشنهادی و رایگان)](#روش-۳-سرورلس-روی-cloudflare-workers-پیشنهادی)
  - [روش ۴: داکر و استقرار روی سرور (Docker / Coolify / Dokploy / Zeabur)](#روش-۴-داکر-و-استقرار-روی-سرور)
- [راهنمای اتصال به کلاینت‌ها (Cursor, Claude Code, Cline, OpenWebUI)](#راهنمای-اتصال-به-کلاینت‌ها-cursor-claude-code-cline-openwebui)
- [کاتالوگ مدل‌ها و مسیریابی هوشمند](#کاتالوگ-مدل‌ها-و-مسیریابی-هوشمند)
- [پنل مدیریت تحت وب و محیط چت](#پنل-مدیریت-تحت-وب-و-محیط-چت)
- [متغیرهای محیطی](#متغیرهای-محیطی)
- [لایسنس](#لایسنس)

---

## OpenCode2API چیست؟

سرویس [OpenCode](https://opencode.ai/) مدل‌های قدرتمند **Zen** و **Go** را پشت دو ساختار شبکه متفاوت ارائه می‌دهد (Zen از فرمت نسخه‌های 1.x و Go از ساختار CLI نسخه 2.x استفاده می‌کند). هیچ‌کدام از این دو به صورت مستقیم توسط ابزارهای کدنویسی هوش مصنوعی و کلاینت‌های سازگار با OpenAI یا Anthropic قابل استفاده نیستند.

پروژه **OpenCode2API** این مشکل را به طور کامل حل می‌کند:

1. **پشتیبانی هم‌زمان از سه پروتکل روی یک پورت**: به طور خودکار ورودی‌های **OpenAI Chat Completions**، **Anthropic Messages** و **OpenAI Responses** را دریافت کرده و به زبان بومی سرور تبدیل می‌کند و پاسخ‌ها را برمی‌گرداند.
2. **کشف پویا و حفظ کانتکست ۱ میلیون توکنی**: فهرست مدل‌ها و خصوصیات آن‌ها (حداکثر کانتکست، نوع ورودی/خروجی، محدودیت توکن) را مستقیماً از بالادست دریافت کرده و پنجره متنی **۱,۰۰۰,۰۰۰ توکنی** را بدون ذره‌ای افت یا برش حفظ می‌کند.
3. **چرخش هوشمند کلیدها و محافظت در برابر Rate-Limit**: در صورت برخورد با خطاهای 429، 401 یا 403 بلافاصله به کلید بعدی سوییچ کرده، کلیدهای دارای مشکل را در فاز خنک‌سازی با پس‌روی نمایی قرار می‌دهد و در صورت لزوم به لاین‌های رایگان/پشتیبان منتقل می‌شود.
4. **پنل مدیریت پیشرفته WebUI و چت**: همراه با محیط چت کامل با استریم بلادرنگ، رندر فرمول و مارک‌داون، پیش‌نمایش فایل‌ها (کد، PDF، HTML)، تم‌های تاریک/روشن و قابلیت **آپدیت آسان و خودکار کلودفلر ورکر با یک کلیک**.

---

## چرا OpenCode2API؟ (جدول مقایسه)

| قابلیت / چالش | اسکریپت‌ها و پروکسی‌های معمولی | `itsROVOID/OpenCode2API` |
| --- | --- | --- |
| **پروتکل‌های تحت پوشش** | فقط OpenAI `/v1/chat/completions` | **سه پروتکل کامل:** چت OpenAI، ساختار Responses و کلاینت بومی **Anthropic `/v1/messages`** |
| **روش و سادگی اجرا** | نیازمند نصب پردردسر CLI و پراسس‌های پس‌زمینه | باینری تک‌فایلی، دستور ۱‌خطی داکر یا **استقرار ابری صفر‌وابستگی روی Cloudflare Workers** |
| **خطای محدودیت کوئری (429)** | با پر شدن سهمیه متوقف می‌شود | استخر چرخش کلید، مکانیزم فیوز خنک‌کننده، چرخش DoH IPv6 و مسیر جایگزین Kilo |
| **پشتیبانی از Tool Call و استریم** | اغلب در پردازش SSE یا فراخوانی ابزارها کرش می‌کند | ترجمه بومی Tool Callها، تفکیک توکن‌های فکری (Reasoning) و تضمین تایم‌اوت پکت اول |
| **حفظ پنجره کانتکست** | متون بلند به 200k/256k برش می‌خورند | **حفظ کامل کانتکست ۱ میلیون توکنی (1M Tokens)** بدون تقلیل کیفیت |
| **پنل مدیریت و پایش** | ندارد (تنها لاگ‌های متنی خام) | پنل مدرن WebUI با سشن ۳۰ روزه، چت زنده، مانیتورینگ بلادرنگ و بروزرسانی خودکار |

---

## شروع سریع

### روش ۱: پکیج npm و سرویس محلی

نیازمند Node.js 26 یا بالاتر:

```bash
# نصب سراسری
npm install -g opencode2api-proxy

# اجرای سرویس (پورت API برابر 8080، پورت پنل وب برابر 8081)
opencode2api-proxy start
```

یا اجرای بدون نیاز به نصب از طریق `npx`:

```bash
npx opencode2api-proxy start
```

### روش ۲: فایل اجرایی مستقل و بیلدشده

از بخش [Releases در گیت‌هاب](https://github.com/itsROVOID/OpenCode2API/releases)، نسخه هماهنگ با سیستم‌عامل خود (ویندوز، مک با پردازنده M-Series یا اینتل، یا لینوکس) را دانلود کرده و مستقیماً اجرا کنید.

### روش ۳: سرورلس روی Cloudflare Workers (پیشنهادی)

اجرای ۲۴ ساعته و دائمی و بدون نیاز به روشن ماندن رایانه:

1. وارد [داشبورد کلودفلر](https://dash.cloudflare.com/) شوید و در منوی **Workers & Pages** یک ورکر جدید بسازید (نام آن را مثلاً `opencode2api-proxy` بگذارید).
2. فایل [`worker/worker.js`](./worker/worker.js) را باز کرده، تمامی محتوای آن را کپی کنید و در ادیتور کد ورکر کلودفلر جایگزین محتوای پیش‌فرض نمایید و دکمه **Deploy** را بزنید.
3. در تنظیمات ورکر وارد بخش **Variables and Secrets** شده و کلیدهای خود را تعریف کنید:
   - `OPENCODE_ZEN_KEYS`: کلید یا کلیدهای OpenCode Zen شما (جدا شده با ویرگول)
   - `OPENCODE_GO_KEYS`: کلید یا کلیدهای OpenCode Go شما (جدا شده با ویرگول)
   - `ADMIN_USERNAME`: نام کاربری پنل (پیش‌فرض: `admin`)
   - `ADMIN_PASSWORD`: رمز عبور پنل (پیش‌فرض: `admin`)
4. سرویس شما بلافاصله روی نشانی زیر فعال خواهد شد:
   ```
   https://opencode2api-proxy.<your-subdomain>.workers.dev/v1
   ```

### روش ۴: داکر و استقرار روی سرور

**اجرای تک‌خطی با Docker:**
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

**اجرا با Docker Compose (`docker-compose.yml`):**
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
      - ADMIN_PASSWORD=your-secure-password
      - API_KEY=sk-your-client-key # کلید دلخواه برای محافظت از اندپوینت
    restart: unless-stopped
```

---

## راهنمای اتصال به کلاینت‌ها (Cursor, Claude Code, Cline, OpenWebUI)

<details open>
<summary><b>۱. ادیتورهای Cursor و Windsurf</b></summary>

استفاده از مدل‌های OpenCode به عنوان مدل اصلی تولید کد در ادیتور Cursor:

1. وارد تنظیمات کرسر شوید (`Ctrl+,` یا `Cmd+,`) و به بخش **Models** بروید.
2. گزینه **OpenAI API Key** را فعال کرده و روی **Override OpenAI Base URL** کلیک کنید.
3. مقادیر زیر را وارد نمایید:
   - **Base URL**: مقدار `http://127.0.0.1:8080/v1` (یا آدرس ورکر کلودفلر خود: `https://your-worker.workers.dev/v1`)
   - **API Key**: مقدار `sk-your-local-key` (در صورت عدم تنظیم کلید احراز هویت، یک مقدار دلخواه بنویسید)
4. شناسه‌های مدل‌ها را اضافه کنید: `deepseek-v4.1-flash`, `glm-5.3`, `kimi-k3`, `qwen3.8-max`, `claude-haiku-5-5`.
5. مدل مورد نظر را تیک زده و از هوش مصنوعی برای کدنویسی و ابزارهای Agent استفاده کنید!

</details>

<details open>
<summary><b>۲. ابزار ترمینال رسمی Claude Code</b></summary>

اتصال مستقیم کلاینت خط فرمان رسمی آنتروپیک (`claude`) از طریق پروتکل بومی `/v1/messages`:

```bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:8080"
export ANTHROPIC_API_KEY="sk-your-local-key"
export ANTHROPIC_MODEL="claude-haiku-5-5" # یا deepseek-v4.1-flash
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
  "openaiModelId": "deepseek-v4.1-flash",
  "contextWindow": 1000000
}
```

*توجه: پنجره متنی ۱ میلیون توکنی بدون هیچ‌گونه افت یا محدودسازی پشتیبانی می‌شود.*

</details>

<details>
<summary><b>۴. رابط‌های وب OpenWebUI، LibreChat و SillyTavern</b></summary>

کافی است متغیرهای زیر را تنظیم کرده تا فهرست کلیه مدل‌ها به صورت خودکار از طریق `/v1/models` دریافت شوند:

```bash
OPENAI_API_BASE_URL="http://127.0.0.1:8080/v1"
OPENAI_API_KEY="sk-your-local-key"
```

</details>

<details>
<summary><b>۵. استفاده در پایتون (OpenAI SDK & Anthropic SDK)</b></summary>

**کتابخانه OpenAI در پایتون:**
```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8080/v1",
    api_key="sk-your-local-key",
)

response = client.chat.completions.create(
    model="deepseek-v4.1-flash",
    messages=[{"role": "user", "content": "یک تابع الگوریتم جستجوی دودویی در پایتون بنویس."}],
    stream=True,
)
for chunk in response:
    print(chunk.choices[0].delta.content or "", end="")
```

**کتابخانه Anthropic در پایتون:**
```python
from anthropic import Anthropic

client = Anthropic(
    base_url="http://127.0.0.1:8080",
    api_key="sk-your-local-key",
)

message = client.messages.create(
    model="claude-haiku-5-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "استریم SSE چیست؟"}],
)
print(message.content[0].text)
```

</details>

---

## کاتالوگ مدل‌ها و مسیریابی هوشمند

روتر به طور لحظه‌ای مدل‌های فعال سرور اصلی را بدون نیاز به فایل‌های ثابت یا بروزرسانی دستی استخراج می‌کند:

- با فراخوانی متد `GET /v1/models` می‌توانید فهرست کامل مدل‌ها، اندازه پنجره کانتکست و قابلیت‌های آن‌ها را دریافت کنید.
- مدل‌های شاخص و معروف پشتیبانی‌شده شامل: `deepseek-v4.1-flash`, `glm-5.3`, `kimi-k3`, `qwen3.8-max`, `claude-haiku-5-5` و مدل‌های رایگان.

---

## متغیرهای محیطی

| متغیر | نوع | توضیحات |
|---|---|---|
| `API_KEY` | امنیتی | کلید احراز هویت کلاینت‌ها (در صورت عدم تنظیم، بدون محدودیت کار می‌کند) |
| `OPENCODE_ZEN_KEYS` | امنیتی | فهرست کلیدهای لایه Zen (جداشده با کاما) |
| `OPENCODE_GO_KEYS` | امنیتی | فهرست کلیدهای لایه Go (جداشده با کاما) |
| `ADMIN_USERNAME` | متنی | نام کاربری پنل مدیریت (پیش‌فرض: `admin`) |
| `ADMIN_PASSWORD` | امنیتی | رمز عبور پنل مدیریت (پیش‌فرض: `admin`) |
| `WEBUI_PATH` | متنی | مسیر اختصاصی پنل مدیریت (مثلاً `/admin`، پیش‌فرض: `/`) |
| `CF_API_TOKEN` | امنیتی | توکن کلودفلر با دسترسی `Workers Scripts: Edit` جهت آپدیت آنلاین خودکار از داخل پنل |
| `KILO_API_KEY` | امنیتی | کلید مسیر رایگان و بدون سهمیه Kilo برای زمان‌های اضطراری |

---

## لایسنس

این پروژه تحت مجوز متن‌باز [GNU General Public License v3.0 (GPL-3.0)](./LICENSE) منتشر شده است.
ساخته‌شده توسط **[ROVOID](https://rovoid.tech)**.
