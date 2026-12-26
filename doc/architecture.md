# معماری پروژه

این سند مرز لایه‌ها، جهت dependency و مسیر داده را توضیح می‌دهد. پیش از افزودن feature یا جابه‌جایی مسئولیت میان پوشه‌ها آن را بخوانید.

## ۱. نقشهٔ لایه‌ها

- `app/`: routing، metadata، layout، BFF و bootstrap؛ business logic در route قرار نمی‌گیرد.
- `components/atom`: primitiveهای prop-driven؛ بدون API، store و route.
- `components/molecule`: ترکیب کوچک atomها و رفتار UI محدود.
- `components/organism`: workflow یا feature block با store و hookهای مجاز.
- `components/template`: shell و navigation؛ نه orchestration دادهٔ CRUD.
- `components/page`: ترکیب نهایی route و مصرف query/mutation.
- `services/`: transport و قرارداد endpointهای backend.
- `zustand/`: فقط state رابط کاربری.
- `hooks/`: رفتار reusable React و wrapperهای داده.
- `helper/`: utility مستقل از React و UI.
- `lib/`: utility وابسته به packageهای برنامه مانند zod و framer-motion.
- `assets/styles/`: theme و utilityهای Tailwind.
- `tests/`: suite واحد Vitest که ساختار source را آینه می‌کند.

## ۲. جهت dependency

```text
app route -> components/page -> hooks -> services -> /api/bff -> backend
                        \-> zustand (UI state only)

atom <- molecule <- organism/page/template
helper <- services/hooks
```

CORE هرگز از SAMPLE import نمی‌کند. داخل `services/**` و `zustand/<scope>/**` نیز self-import از barrel ریشه ممنوع است، چون cycle تولید می‌کند.

## ۳. جریان خواندن و نوشتن

```text
READ
component
  -> useApiQuery(endpoint, params)
  -> createResource/query
  -> httpClient (/api/bff)
  -> BFF adds Bearer token server-side
  -> backend
  -> TanStack Query cache
  -> render

WRITE
component
  -> useApiMutation(endpoint).call(payload)
  -> BFF/backend
  -> invalidate query key
  -> refetch and render
```

لیست، loading و error متعلق به TanStack Query است. modal باز، selected item، filter کامیت‌شده و wizard step متعلق به Zustand است. مقدار در حال تایپ معمولاً local state است.

## ۴. مرز server و client

مرورگر backend host یا token را نمی‌بیند. endpointهای client فقط مسیر نسبی زیر `/api/bff` می‌سازند. BFF session cookie را باز می‌کند و header مجاز را به backend می‌فرستد.

سه سطح auth وجود دارد:

۱. proxy فقط وجود cookie را پیش‌فیلتر می‌کند.

۲. server layout با خواندن session گیت واقعی را اجرا می‌کند.

۳. `useAuthGuard` fallback تجربهٔ کاربری برای session منقضی‌شده در صفحهٔ باز است.

جزئیات در [security.md](./security.md) و رفتار routeها در [routing.md](./routing.md) است.

## ۵. bootstrap برنامه

root layout زبان، جهت و font را تنظیم می‌کند و cookie نمی‌خواند. `LayoutProvider` مالک QueryClient، theme، toaster، reduced motion، store initialization، account refresh، navigation progress و ثبت production-only service worker است.

server layoutهای route group پروفایل امن را با `AccountSeed` پیش از paint با client store هماهنگ می‌کنند. write کردن store singleton هنگام server render مجاز نیست.

## ۶. CORE و SAMPLE

SAMPLEهای فعلی عبارت‌اند از route groupهای sign/dashboard، صفحه‌های login/home/dashboard، templateهای sign/dashboard، organism ورود و storeهای متناظر. این‌ها برای دیدن اتصال لایه‌ها هستند و قابل حذف‌اند.

adapterها، BFF، سرویس `auth`، factory store، hookها، shared componentها، helperها، styleها و تست‌های قرارداد امنیتی CORE هستند.

## ۷. اشتباهات رایج

- `fetch` مستقیم در component و دور زدن Query cache.
- ذخیرهٔ server response در Zustand و ایجاد دو منبع حقیقت.
- business logic در `page.tsx` یا shell template.
- وابسته کردن atom/molecule به feature store.
- وارد کردن backend host، token یا cookie parser به client code.
- وابسته کردن CORE به یک SAMPLE قابل حذف.

## بعد از این چه بخوانم؟

برای اجرای عملی این جریان، [tutorial.md](./tutorial.md) را بخوانید.
