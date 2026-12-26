# styling، theme و semantic tokenها

این سند معماری CSS و قواعد انتخاب class را پوشش می‌دهد. هنگام طراحی component یا تغییر theme آن را بخوانید.

## ۱. ساختار style

- theme: primitive palette، semantic mapping و media rampها.
- base: reset و style پایه.
- components: classهای سطح component مانند card و toast.
- utilities: animation، layout، gradient و utilityهای عمومی.
- global stylesheet: ورودی نهایی importها.

Tailwind از `@theme` در CSS استفاده می‌کند و config جداگانه ندارد.

## ۲. semantic tokenها

گروه‌های اصلی:

- brand: `primary`، `secondary`، `tertiary` و حالت‌های hover/active/disabled.
- state: `success`، `danger`، `warning` و `info`.
- surface: `surface-primary` برای paper، `surface-secondary` برای ground و `surface-tertiary` برای hover/inset.
- text: `text-primary`، `text-secondary` و `text-tertiary`.
- ink: `on-primary`، `on-secondary`، `on-tertiary`، `on-success`، `on-danger`، `on-warning`، `on-info` و `on-neutral`.
- divider و shadow ramp.

```tsx
<div className='rounded-xl border border-divider/30 bg-surface-primary p-4 text-text-primary shadow-sm'>
	محتوا
</div>
```

## ۳. قانون fill و ink

روی fill solid همیشه جفت semantic بنویسید:

```tsx
<button className='bg-primary text-on-primary'>ذخیره</button>
```

روی fill شفاف، خود رنگ state ink است:

```tsx
<span className='bg-danger/10 text-danger'>خطا</span>
```

`text-white`، `text-black` و palette classهای hardcoded مجاز نیستند. accent token وجود ندارد؛ از secondary استفاده کنید.

## ۴. depth، border و radius

- divider opacity داخلی ۲۰ تا ۲۵، edge container حدود ۳۰ تا ۳۵، control معمولی ۴۰ و emphasis برابر ۵۰ است.
- مقدار زیر ۲۰ خوانایی کافی ندارد.
- controlها `rounded-lg`، cardها `rounded-xl` و modal/panelها `rounded-2xl` هستند.
- surface بلندشده border قابل دید و shadow ramp دارد.

## ۵. typography و RTL

هر step تایپوگرافی line-height متناسب فارسی دارد؛ کنار `text-*` مقدار `leading-*` دستی نگذارید. font پیش‌فرض محلی است و در root layout نصب می‌شود. جزئیات متن فارسی در [rtl.md](./rtl.md) است.

## ۶. responsive design

طراحی mobile-first است. breakpointها با نام‌های `xs`، `sm`، `md`، `lg`، `xl` و `2xl` در theme تعریف شده‌اند. filter bar و pagination باید wrap شوند و horizontal overflow صفحه نسازند.

برای component داخل grid span، اندازهٔ container مهم‌تر از viewport است؛ marker `@container` روی ancestor و variant container query روی child قرار می‌گیرد.

## ۷. class merge

```tsx
import { cn } from '@/lib/utils';

<div {...boxProps} className={cn('bg-surface-primary text-text-primary', boxProps?.className)} />;
```

همهٔ mergeها با `cn()` انجام می‌شود؛ template literal، concatenation یا fallback رشتهٔ خالی لازم نیست.

## ۸. theme تاریک

theme با attribute داده مدیریت می‌شود و semantic role ثابت می‌ماند. در dark mode نیز `surface-primary` paper بلندتر از ground است. component نباید roleها را جابه‌جا یا برای هر theme رنگ جدا hardcode کند.

## ۹. اشتباهات رایج

- arbitrary color یا CSS variable داخل class.
- fill بدون token متن `on-*`.
- divider بسیار کم‌رنگ یا border به‌عنوان تنها عمق surface.
- radius و shadow تک‌موردی خارج ramp.
- `dark:` برای مسئله‌ای که semantic token حل می‌کند.
- template literal برای class merge.
- layout مبتنی بر viewport داخل card باریک.

## بعد از این چه بخوانم؟

[components.md](./components.md) قرارداد component و [animations.md](./animations.md) motion را پوشش می‌دهند.

منابع واقعی: [semantic tokenها](../src/assets/styles/theme/semantic.css)، [media rampها](../src/assets/styles/theme/media.css) و [global stylesheet](../src/assets/styles/global.css).
