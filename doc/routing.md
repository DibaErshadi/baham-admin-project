# routing و App Router

این سند route groupها، layoutها، templateها و قرارداد route نازک را پوشش می‌دهد. هنگام افزودن صفحه یا تغییر مرز public/protected آن را بخوانید.

## ۱. مسیرهای فعلی

- `(dashboard)` `[SAMPLE]`: `/` و `/dashboard`؛ محافظت‌شده و dynamic.
- `(sign)` `[SAMPLE]`: `/login`؛ ویژهٔ مهمان و dynamic.
- `/api/bff/[...path]`: تنها application API route و همیشه dynamic.
- `/manifest.webmanifest`: manifest تولیدشده از route.

route group در URL ظاهر نمی‌شود. root layout عمومی باقی می‌ماند؛ server layout هر گروه session و redirect متقابل را مدیریت می‌کند.

## ۲. route نازک

مسیر فرضی مقصد: `src/app/(dashboard)/<feature>/page.tsx`

```tsx
import { Product } from '@/components/page/product';

export const metadata = { title: 'محصولات' };

const NextPage = () => {
	return <Product />;
};

export default NextPage;
```

این default export استثنای الزامی Next.js است. query، mutation، store orchestration و business UI در component صفحه قرار می‌گیرند، نه route.

## ۳. layout و template

- root `layout.tsx`: metadata، font، `lang='fa'`، `dir='rtl'` و providerها.
- route-group `layout.tsx`: server gate، redirect و `AccountSeed`.
- route-group `template.tsx`: client page transition؛ در هر navigation دوباره mount می‌شود.
- `loading.tsx`: fallback stream‌شده برای segment.
- `error.tsx` و `not-found.tsx`: قراردادهای ویژهٔ App Router.

page transition در root template قرار نمی‌گیرد. الگوی فعلی template از `motionPresets.pageTransition` استفاده می‌کند و در reduced motion wrapper را حذف می‌کند.

## ۴. route محافظت‌شده و عمومی

هنگام تغییر مسیر عمومی، فهرست public در proxy نیز باید با ساختار route هماهنگ شود. proxy فقط وجود cookie را می‌بیند؛ اعتبار session در server layout سنجیده می‌شود.

پس از login، client هم `router.replace('/')` و هم `router.refresh()` را اجرا می‌کند تا layout سرور cookie تازه را بخواند.

## ۵. drill و dynamic segment

collection در URL جمع و feature folder مفرد می‌ماند. برای drill از segment پویا و id استفاده کنید، نه انتقال DTO در query string. در نسخهٔ فعلی Next.js، `params` یک Promise است؛ پیاده‌سازی باید راهنمای نصب‌شدهٔ Next را رعایت کند.

organism جزئیات باید id و navigation callback را به‌صورت props بگیرد و URL را مستقیم نخواند. رفتن به سطح بعدی مسئول list component و router است؛ organism خودش را تو‌در‌تو render نمی‌کند.

## ۶. feedback ناوبری

navigation در routeهای dynamic ممکن است منتظر RSC بماند. surfaceهای ناوبری باید action شروع navigation را گزارش کنند و با تغییر pathname آن را کامل کنند تا `RouteProgress` وضعیت را نمایش دهد.

## ۷. اشتباهات رایج

- فراخوانی endpoint در `page.tsx`.
- استفاده از redirect سروری در client component به‌جای router.
- خواندن cookie در root layout و dynamic کردن همهٔ صفحات.
- فرض اینکه وجود cookie معادل session معتبر است.
- import کردن barrel سنگین client از Server Component به‌جای leaf path.
- فراموش کردن هماهنگی مسیر عمومی با proxy.

## بعد از این چه بخوانم؟

[components.md](./components.md) مرز page/template و [security.md](./security.md) مدل گیت را توضیح می‌دهند.

منابع واقعی: [layout داشبورد](../src/app/%28dashboard%29/layout.tsx)، [route داشبورد](../src/app/%28dashboard%29/dashboard/page.tsx) و [proxy](../src/proxy.ts).
