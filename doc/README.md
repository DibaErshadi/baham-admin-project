# مستندات فارسی پروژه

این پوشه راهنمای انسانی و مثال‌محور starter است. برای شروع، انتخاب مسیر مطالعه و پیدا کردن سند مالک هر موضوع از این صفحه استفاده کنید؛ کد منبع حقیقت نهایی و `.claude/` قرارداد کوتاه عامل‌های هوش مصنوعی است.

## ۱. این starter چه چیزی فراهم می‌کند؟

پروژه یک پایهٔ فارسی و RTL برای Next.js App Router است: routeهای نازک، BFF با cookie از نوع httpOnly، TanStack Query برای server state، Zustand برای UI state، Tailwind با semantic token، service worker بومی و Vitest.

- `[CORE]` زیرساخت پایدار و قابل استفادهٔ مجدد است.
- `[SAMPLE]` آموزش اجرایی و حذف‌پذیر است؛ نبودنش خطا نیست و CORE نباید به آن وابسته شود.

نمونه‌های فعلی شامل login، shell داشبورد و صفحات `home` و `dashboard` هستند (بخش‌های نمونهٔ `example` و `showcase` در فاز ۱ حذف شده‌اند).

## ۲. مسیر پیشنهادی تازه‌وارد

۱. [راهنمای توسعه‌دهنده](./developer.md) را برای نصب و نمای پروژه بخوانید.

۲. [معماری](./architecture.md) را برای مرز لایه‌ها و جریان داده مرور کنید.

۳. [آموزش محصولات](./tutorial.md) را گام‌به‌گام اجرا کنید؛ این آموزش فایلی در `src/` ایجاد نمی‌کند.

۴. هنگام کار، سند لایهٔ مربوط را مرجع قرار دهید.

## ۳. مسیر مطالعه بر اساس نیاز

- ساخت feature کامل: [tutorial.md](./tutorial.md) → [services.md](./services.md) → [stores.md](./stores.md) → [components.md](./components.md) → [routing.md](./routing.md)
- ساخت UI: [components.md](./components.md) → [styles.md](./styles.md) → [forms.md](./forms.md) → [animations.md](./animations.md)
- اتصال API: [services.md](./services.md) → [hooks.md](./hooks.md) → [types.md](./types.md)
- فارسی و RTL: [rtl.md](./rtl.md) → [helpers.md](./helpers.md)
- تست و کنترل کیفیت: [testing.md](./testing.md)
- نشست و امنیت: [security.md](./security.md)
- PWA و service worker: [pwa.md](./pwa.md)
- اجرا و استقرار: [deployment.md](./deployment.md)

## ۴. فهرست اسناد

- [developer.md](./developer.md): onboarding، راه‌اندازی، scriptها و شروع پروژهٔ واقعی.
- [architecture.md](./architecture.md): لایه‌ها، جهت dependency و جریان داده و auth.
- [tutorial.md](./tutorial.md): vertical slice آموزشی محصولات با کد کامل.
- [components.md](./components.md): قرارداد و کاتالوگ componentها.
- [services.md](./services.md): transport، Endpoint DSL و ماژول‌های API.
- [stores.md](./stores.md): factory اختصاصی Zustand و مالکیت UI state.
- [hooks.md](./hooks.md): امضای hookهای موجود و راهنمای انتخاب آن‌ها.
- [types.md](./types.md): محل DTO، request type، ambient type و schema.
- [helpers.md](./helpers.md): کاتالوگ کامل helperها و کاربردشان.
- [styles.md](./styles.md): Tailwind، theme، semantic token و responsive design.
- [forms.md](./forms.md): state، validation و componentهای فرم.
- [rtl.md](./rtl.md): جهت، فونت، ارقام، متن فارسی و تقویم جلالی.
- [animations.md](./animations.md): presetهای motion و reduced motion.
- [routing.md](./routing.md): App Router، route group، layout و template.
- [testing.md](./testing.md): ساختار Vitest، fixtureها و انتخاب سطح تست.
- [pwa.md](./pwa.md): manifest، ثبت SW و سیاست cache.
- [security.md](./security.md): BFF، session، cookie و مرزهای امنیتی.
- [deployment.md](./deployment.md): env، build، Docker و بررسی production.

## ۵. قواعد استفاده از مستندات

- نسخهٔ dependencyها را فقط در `package.json` ببینید.
- مسیرهای دارای `<feature>` فرضی‌اند؛ بقیهٔ مسیرهای پیوندشده باید واقعاً وجود داشته باشند.
- SAMPLE را الگوی یادگیری بدانید، نه dependency الزامی.
- برای اختلاف احتمالی، ابتدا code و سپس قرارداد مالک در `.claude/` را ملاک قرار دهید.

## بعد از این چه بخوانم؟

اگر تازه وارد پروژه شده‌اید، از [راهنمای توسعه‌دهنده](./developer.md) شروع کنید.
