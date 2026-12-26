# استقرار و بهره‌برداری

این سند env، build سرور Node، Docker و بررسی runtime را توضیح می‌دهد. پیش از استقرار یا تغییر platform آن را بخوانید.

## ۱. مدل اجرا

برنامه static export نیست. BFF، session cookie و proxy به Node server نیاز دارند و build از standalone output استفاده می‌کند. نسخه‌ها و حداقل runtime فقط در `package.json` مرجع‌اند.

## ۲. env

- `BACKEND_API_URL`: backend host سمت سرور.
- `SESSION_SECRET`: secret seal کردن session.
- `SESSION_COOKIE` / `SECURE_COOKIE` / `TRUSTED_PROXY_HOPS`: تنظیمات اختیاری استقرار (مقادیر پیش‌فرض امن در [config.ts](../src/app/api/_lib/config.ts)).
- `COMPOSE_BAKE`: گزینهٔ محلی Compose.

```bash
cp .env.example .env
pnpm dev
```

secret واقعی را commit نکنید. client env جایگزین برای backend host نسازید. session secret هنگام import و backend URL در نخستین درخواست proxied با خطای صریح بررسی می‌شوند؛ mock development فقط به session secret نیاز دارد.

## ۳. اجرای مستقیم

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

`pnpm deploy` build و start را پشت سر هم اجرا می‌کند. prebuild ابتدا source service worker را bundle می‌کند.

## ۴. route table build

خروجی build باید public routeهای قابل static شدن را با علامت static و routeهای cookie-reading/BFF را dynamic نشان دهد. route محافظت‌شدهٔ static علامت خطای boundary است؛ typecheck آن را تشخیص نمی‌دهد.

routeهای SAMPLE فعلی شامل login، home و dashboard هستند. پس از حذف یا rename SAMPLE، جدول مورد انتظار را بر اساس ساختار جدید بررسی کنید و عدد یا snapshot قدیمی را حفظ نکنید.

## ۵. Docker

```bash
docker compose up --build
```

Dockerfile با Node runtime موردنیاز پروژه و pnpm، dependencyها را از `pnpm-lock.yaml` به‌صورت frozen و با `--ignore-scripts` نصب می‌کند، build standalone می‌سازد و runtime را با user غیر-root اجرا می‌کند. build stage placeholder env دارد؛ runtime مقدار واقعی را از environment می‌خواند.

Compose دو env اصلی را اجباری، port را configurable و healthcheck را روی app تعریف می‌کند.

## ۶. کنترل‌های پیش از انتشار

```bash
pnpm check
pnpm test
pnpm build
```

- check: typecheck، lint، format source و AI contract.
- test: suite Vitest در صورت متناسب بودن task.
- build: service worker، compile و route table.
- `pnpm validate:docs`: کنترل tier فارسی پس از تغییر مستندات.

## ۷. HTTPS و proxy

در deployment HTTPS، secure cookie، CSP و HSTS باید با host و sourceهای واقعی طراحی و با هم تأیید شوند. `trustedProxyHops` باید دقیقاً تعداد reverse proxyهای کنترل‌شده باشد.

اگر چند instance دارید، rate limiter حافظه‌ای باید پیش از اتکا به آن با shared store جایگزین شود؛ این تصمیم deployment است.

## ۸. عیب‌یابی

- login موفق ولی session ناشناس: cookie secure روی HTTP، expiry نامعتبر یا size budget را بررسی کنید.
- پاسخ upstream failure: env backend، DNS/network کانتینر و timeout را بررسی کنید.
- boot failure: session secret خالی یا env fail-fast.
- route محافظت‌شده static: cookie در server layout خوانده نمی‌شود.
- rate limit نامطمئن: hop count یا چند instance.
- offline data قدیمی: سیاست cache را با [pwa.md](./pwa.md) تطبیق دهید.

## ۹. اشتباهات رایج

- static export یا host بدون Node runtime.
- نصب بدون `pnpm install --frozen-lockfile` در image reproducible.
- bake کردن secret واقعی در image.
- فرض کردن placeholder build به‌عنوان env runtime.
- تغییر فقط secure cookie یا فقط HSTS بدون migration کامل HTTPS.
- اعتماد به typecheck برای route rendering mode.
- ویرایش دستی خروجی service worker.

## بعد از این چه بخوانم؟

[security.md](./security.md) posture امنیتی و [pwa.md](./pwa.md) pipeline service worker را توضیح می‌دهند.

منابع واقعی: [Next config](../next.config.mjs)، [Dockerfile](../Dockerfile) و [Compose](../compose.yaml).
