# راهنمای توسعه‌دهنده

این سند نقطهٔ شروع عملی برای نصب، شناخت مخزن و تبدیل starter به یک پروژهٔ واقعی است. جزئیات هر لایه در سند تخصصی آن نگهداری می‌شود.

## ۱. معرفی

این template یک برنامهٔ server-based با Next.js App Router و TypeScript سخت‌گیرانه است. UI از ابتدا فارسی و RTL است؛ درخواست‌های client فقط به BFF هم‌مبدأ می‌روند؛ server state در TanStack Query و UI state در Zustand نگهداری می‌شود.

CORE زیرساخت مشترک است. SAMPLEهای login، home و dashboard صرفاً نمونهٔ اولیه و حذف‌پذیرند؛ حذف SAMPLE نباید CORE را بشکند.

## ۲. پیش‌نیاز و راه‌اندازی

حداقل runtime را از `engines` و نسخهٔ package manager را از `packageManager` در `package.json` بخوانید. پروژه فقط از pnpm و lockfile یگانهٔ `pnpm-lock.yaml` پشتیبانی می‌کند؛ نصب با npm بخشی از قرارداد پروژه نیست.

```bash
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

در PowerShell:

```powershell
Copy-Item .env.example .env
```

دو env سمت سرور لازم‌اند:

- `BACKEND_API_URL`: میزبان backend؛ هرگز با پیشوند `NEXT_PUBLIC_` تعریف نشود.
- `SESSION_SECRET`: secret بلند و تصادفی برای seal کردن session cookie.

تنظیمات اختیاری استقرار (`SESSION_COOKIE`، `SECURE_COOKIE`، `TRUSTED_PROXY_HOPS`) مقدار پیش‌فرض امن دارند. مقدار واقعی secret یا credential را commit نکنید. قرارداد کامل در [.env.example](../.env.example) است.

## ۳. نمای فشردهٔ مخزن

```text
src/
├── app/             # route, layout, BFF, manifest, service worker
├── components/      # atom, molecule, organism, template, page
├── services/        # transport adapters + feature endpoints
├── zustand/         # UI-state stores + createStore
├── hooks/           # reusable React behavior
├── helper/          # framework-agnostic utilities
├── lib/             # package-bound utilities and schemas
├── assets/          # fonts, images and Tailwind theme
├── types/           # ambient declarations
└── tests/           # Vitest setup, helpers and unit tests
```

نقشهٔ dependency و جریان کامل در [architecture.md](./architecture.md) است.

## ۴. قراردادهای عمومی

- نام file و folder به شکل kebab-case و نام component به شکل PascalCase است.
- componentها named export دارند؛ default export فقط برای قراردادهای الزامی App Router است.
- importها به‌ترتیب React/Next، Node، package، alias و relative گروه‌بندی می‌شوند.
- aliasهای معتبر `@/*` و `@root/*` هستند.
- network call در component و server data در store ممنوع است.
- همهٔ class mergeها با `cn()` و رنگ‌ها با semantic token انجام می‌شوند.
- برای دادهٔ نامطمئن `unknown` و guard را ترجیح دهید؛ open index signature در DTO استثنای موجود است.

## ۵. scriptهای مهم

- `pnpm dev`: توسعه با Turbopack.
- `pnpm build`: ساخت production؛ پیش از آن service worker تولید می‌شود.
- `pnpm start`: اجرای build موجود.
- `pnpm typecheck`: بررسی TypeScript با compiler فعلی و بدون emit.
- `pnpm lint`: lint کردن source با Biome.
- `pnpm format:check`: بررسی format فایل‌های پشتیبانی‌شده با Biome، بدون بازنویسی.
- `pnpm format:write`: بازنویسی format فایل‌های پشتیبانی‌شده با Biome.
- `pnpm check:changed`: کنترل سریع فایل‌های تغییرکرده.
- `pnpm check`: کنترل کامل غیرتستی.
- `pnpm test`: اجرای suite؛ فقط وقتی task آن را لازم می‌کند.
- `pnpm validate`: check به‌علاوهٔ تست‌ها.
- `pnpm validate:docs`: بررسی لینک‌ها و مسیرهای مستندات فارسی.
- `pnpm validate:ai`: بررسی قراردادهای `AGENTS.md` و `.claude/`.
- `pnpm build:sw`: تولید خروجی service worker از source.
- `pnpm clean:samples`: پیش‌نمایش حذف بخش‌های نمونه (`example` و `showcase`)؛ برای اجرا `-- --apply` اضافه کنید.

فهرست نهایی و تعریف هر script همیشه در `package.json` است.

Biome جایگزین ESLint و Prettier است و فایل‌های پشتیبانی‌شدهٔ `src/**` و `.claude/scripts/**` را بررسی می‌کند. Markdown، helperهای vendored و artifactهای تولیدی عمداً خارج از formatter هستند.

## ۶. شروع یک پروژه جدید در ۵ دقیقه (چک‌لیست کپی استارتر)

۱. **هویت و برند:** [src/lib/site-config.ts](../src/lib/site-config.ts) را ویرایش کنید (نام، توضیح و رنگ تم در metadata، manifest و هدرها همزمان عوض می‌شود) و در صورت نیاز لوگو و فونت فعال را در [local-fonts.ts](../src/assets/fonts/local-fonts.ts) تنظیم کنید.

۲. **محیط و کوکی:** فایل `.env` را از [.env.example](../.env.example) بسازید و `BACKEND_API_URL`، `SESSION_SECRET` و در صورت نیاز `SESSION_COOKIE` اختصاصی پروژه را مقداردهی کنید.

۳. **قرارداد بک‌اند و لاگین:** شکل envelope را در [envelope.ts](../src/services/adapters/envelope.ts)، مسیرهای auth را در [paths.ts](../src/services/api/auth/paths.ts) و فیلدهای کاربر را در [auth-profile.ts](../src/app/api/_lib/auth-profile.ts) با بک‌اند خود هماهنگ کنید.

۴. **مسیرها و منو:** مسیرها را در [src/lib/paths.ts](../src/lib/paths.ts)، منوی پنل را در [routes.ts](../src/components/template/dashboard/routes.ts) و مسیرهای عمومی را در [src/proxy.ts](../src/proxy.ts) تنظیم کنید.

۵. **حذف یا نگهداری نمونه‌ها:** SAMPLEهای باقی‌مانده را متناسب با پنل هدف جایگزین کنید (اسلایس‌های `example`، `showcase` و `dev-mock` قبلاً حذف شده‌اند).

۶. **ساخت اولین فیچر و کنترل کیفیت:** اولین feature را با [tutorial.md](./tutorial.md) بسازید و پیش از PR، دستور `pnpm validate` را اجرا کنید.

## ۷. اشتباهات رایج onboarding

- استفاده از static export؛ BFF و route gating به Node server نیاز دارند.
- ساخت `NEXT_PUBLIC_BACKEND_API_URL` یا ذخیرهٔ token در browser storage.
- شروع feature از UI بدون تثبیت قرارداد واقعی backend.
- کپی کردن service/store نمونه بدون اصلاح namespace و مالکیت state.
- فرض کردن SAMPLE به‌عنوان بخش اجباری محصول.
- اجرای formatter روی کل repository یا دست‌کاری فایل تولیدشدهٔ service worker.
- ساخت یا commit کردن `package-lock.json` در کنار lockfile یگانهٔ pnpm.
- تکرار جزئیات یک لایه در onboarding به‌جای لینک دادن به سند مالک.

## بعد از این چه بخوانم؟

[معماری پروژه](./architecture.md) را بخوانید و سپس سراغ [آموزش محصولات](./tutorial.md) بروید.
