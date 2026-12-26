# PWA و service worker

این سند manifest، lifecycle service worker و مرز cache دادهٔ خصوصی را پوشش می‌دهد. هنگام تغییر offline behavior یا install flow آن را بخوانید.

## ۱. اجزای سیستم

- source service worker در app قرار دارد و import-free است.
- `pnpm build:sw` آن را با esbuild به خروجی browser تبدیل می‌کند.
- manifest از route برنامه تولید می‌شود.
- helper `ServiceWorker` ثبت، update و پیام skip-waiting را مدیریت می‌کند.
- `LayoutProvider` فقط در production آن را register می‌کند.
- store نصب PWA prompt را برای UI نگه می‌دارد.

خروجی تولیدشده زیر `public/` منبع قابل ویرایش یا ممیزی نیست.

## ۲. سیاست cache

```text
navigation            -> network only, offline fallback allowed
/api/**                -> network only
RSC request            -> network only
/_next/static/**       -> cache first
/icons/**              -> cache first
other same-origin GET  -> network only
```

response با `private` یا `no-store` cache نمی‌شود. هیچ HTML واردشده، BFF data یا RSC payload نباید در Cache API بماند.

## ۳. lifecycle

در install، offline page و manifest precache می‌شوند و worker منتظر نمی‌ماند. در activate، cacheهای غیرهم‌نسخه پاک و clientها claim می‌شوند.

دو پیام پشتیبانی می‌شود:

- `SKIP_WAITING`: فعال‌کردن worker منتظر.
- `CLEAR_RUNTIME_CACHES`: پاک کردن cacheهای runtime قدیمی هنگام session clear.

## ۴. helper ثبت

```ts
import { ServiceWorker } from '@/helper';

await ServiceWorker.register('/sw.js', { scope: '/' }, {
	onUpdate: () => {
		// Show an update affordance owned by the app shell.
	},
});
```

bootstrap این کار را انجام می‌دهد؛ call site دوم نسازید. helper همچنین `isSupported`، `unregisterAll`، `get`، `checkForUpdates` و `skipWaiting` دارد.

## ۵. manifest

manifest نام، start URL، scope، display، زبان، جهت، رنگ‌ها و iconهای install را تعریف می‌کند. `theme_color` آن باید با viewport root layout هماهنگ بماند.

iconها external artifact موجودند؛ برای تغییر برند، source asset pipeline پروژه را رعایت کنید و فایل public را در این workflow دست‌کاری نکنید.

## ۶. امنیت offline

offline fallback فقط document عمومی offline است؛ آخرین صفحهٔ authenticated یا response خصوصی cache نمی‌شود. navigation همیشه به network می‌رود تا proxy و server auth دوباره اجرا شوند.

logout و پاک‌شدن session علاوه بر query cache، cacheهای runtime را نیز پاک می‌کند.

## ۷. اشتباهات رایج

- cache-first کردن navigation یا API.
- ویرایش خروجی تولیدشده به‌جای source.
- افزودن Workbox/Serwist یا import به worker بدون redesign صریح.
- register کردن worker در development یا چند call site.
- ناهماهنگی رنگ manifest و viewport.
- cache کردن response private/no-store.

## بعد از این چه بخوانم؟

[security.md](./security.md) مرز دادهٔ خصوصی و [deployment.md](./deployment.md) build را توضیح می‌دهند.

منابع واقعی: [service worker source](../src/app/sw.ts)، [manifest](../src/app/manifest.ts) و [helper ثبت](../src/helper/service-worker/service-worker.ts).
