# تست و کنترل کیفیت

این سند ساختار Vitest، helperهای تست و معیار انتخاب سناریو را توضیح می‌دهد. هنگام تغییر behavior یا قرارداد امنیتی آن را بخوانید.

## ۱. ساختار suite

تمام تست‌ها زیر `src/tests/unit` هستند و source را آینه می‌کنند. محیط پیش‌فرض Node است؛ فایل‌هایی که واقعاً DOM می‌خواهند (hookها و wrapperهای مرورگری helper) در بالای فایل با jsdom opt-in می‌شوند.

setup سراسری server-only، toast، logger، cookie jar، localStorage و envهای لازم BFF را برای تست stub می‌کند. helperها شامل response/fetch fixture، factoryهای تایپ‌شده و cookie jar مشترک‌اند.

## ۲. چه چیزی را تست کنیم؟

- behavior خالص helper/lib: ورودی عادی، مرزی و نامعتبر، و اینکه ورودی caller تغییر نکند.
- wrapper مرورگری helper: هر دو حالت supported و unsupported، cleanup listener و امن بودن import روی سرور.
- adapter و service: URL BFF، method/body/query، unwrap و failure.
- store: init، update، reset، action و منع server write.
- hook: state transition، cleanup و callback تازه.
- BFF/security: cookie، allowlist، cache header، path pairing، rate limit و mock production gate.

تست‌های BFF قرارداد امنیتی‌اند؛ هنگام تغییر backend contract به‌روزرسانی می‌شوند و برای سبز شدن حذف یا ضعیف نمی‌شوند.

## ۳. نمونهٔ unit test

مسیر فرضی: `src/tests/unit/zustand/<feature>.test.ts`

```ts
import { beforeEach, describe, expect, it } from 'vitest';

import * as page_product from '@/zustand/page/product';

describe('page_product', () => {
	beforeEach(() => page_product.reset());

	it('updates and resets the committed filter', () => {
		page_product.changeScope.fetchItems.filter({ search: 'کتاب', from: 3 });
		expect(page_product.getState().fetchItems.filter).toMatchObject({ search: 'کتاب', from: 3 });

		page_product.reset();
		expect(page_product.getState()).toEqual(page_product.initState);
	});
});
```

این مسیر فرضی است و فقط پس از ساخت feature واقعی وجود خواهد داشت.

## ۴. fetch و env

serviceها با fetch stub تست می‌شوند، نه mock کردن کل module؛ در نتیجه path، envelope و behavior transport دوباره بررسی می‌شود. env وابسته با `vi.stubEnv` و cleanup استاندارد کنترل می‌شود، نه mutation مستقیم process env.

fixture اندازهٔ cookie باید دادهٔ غیرقابل فشرده‌سازی داشته باشد؛ رشتهٔ تکراری guard واقعی را فعال نمی‌کند.

## ۵. hookهای زمان و DOM

برای timer از fake timer استفاده کنید و یک interval، latest callback، completion یک‌باره و cleanup را بسنجید. فقط فایل‌هایی که واقعاً DOM می‌خواهند jsdom را فعال کنند؛ زیرساخت component-test عمومی در baseline فرض نمی‌شود.

## ۶. دستورها

```bash
pnpm typecheck
pnpm check:changed
pnpm check
pnpm test
pnpm validate
```

`check` شامل TypeScript، lint و format با Biome و validator قرارداد AI است، اما تست را اجرا نمی‌کند؛ `validate` suite کامل را هم اضافه می‌کند. تست کامل را متناسب با task اجرا کنید.

## ۷. اشتباهات رایج

- تست implementation detail به‌جای behavior.
- mock کردن service تا حدی که URL و envelope دیگر تست نشوند.
- حذف assertion امنیتی برای رفع failure.
- jsdom برای همهٔ suite.
- timer واقعی و تست flaky.
- fixture فشرده‌پذیر برای size budget.
- وابستگی تست به order یا state باقی‌مانده.

## بعد از این چه بخوانم؟

[tutorial.md](./tutorial.md) سناریوی تست feature و [security.md](./security.md) قراردادهای حساس را معرفی می‌کند.

منابع واقعی: [setup تست](../src/tests/setup/global.ts)، [fetch helper](../src/tests/helpers/http.ts) و [تست store factory](../src/tests/unit/zustand/create-store.test.ts).
