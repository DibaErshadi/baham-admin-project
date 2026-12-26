# typeها، DTOها و schemaها

این سند محل درست هر نوع قرارداد TypeScript و validation schema را مشخص می‌کند. هنگام تعریف payload یا type مشترک از آن استفاده کنید.

## ۱. قانون جای‌گذاری

- component props: کنار همان component با `export type`.
- response DTO: feature service در `type.ts`.
- request payload: interface داخلی `endpoints.ts`.
- transport type: کنار adapter مالک آن.
- server-only type: کنار helperهای BFF.
- store state: `InitState` در store folder.
- validation schema: library مرکزی zod.
- ambient declaration: پوشهٔ types سراسری.

پوشهٔ عمومی `services/types` وجود ندارد و request state را TanStack Query مالک است.

## ۲. DTO feature

```ts
import type { Model } from './model';

export namespace Type {
	export type Status = keyof typeof Model.status;

	export interface ItemDTO {
		[key: string]: any;
		id: number;
		name: string;
		status: Status;
	}
}
```

نام DTO مفرد و response-oriented است. index signature باز استثنای آگاهانهٔ قرارداد backend است؛ در کد جدید دیگر از `any` استفاده نکنید. literalهای domain از `Model` مشتق می‌شوند، نه دوباره نوشته شوند.

## ۳. typeهای transport

- `EnvelopeContract`: شناسایی، موفقیت، unwrap، message و code پاسخ.
- `ApiError`: Error به‌علاوهٔ status/code/payload.
- `DownloadResult`: blob و filename اختیاری.
- `QueryEndpoint<P,D>` و `MutationEndpoint<P,D>`: endpointهای bindشده.
- `QueryDescriptor<D>`: queryKey و queryFn.
- `EndpointParams<E>` و `EndpointData<E>`: استخراج type از endpoint.

```ts
type SavePayload = adapters.EndpointParams<typeof API.Product.Endpoint.save>;
```

## ۴. typeهای session

- `SessionProfile`: همان response profile امن auth.
- `SessionIdentity`: allowlist فیلدهای مجاز داخل cookie.
- `Session`: token، expiry اختیاری و identity مهرشده.
- `JsonRecord`: object باز برای boundary نامطمئن.
- `BffErrorKind`: کلیدهای خطاهای canonical BFF.

profile کلاینت token ندارد. تغییر DTO auth باید در boundary BFF به type error تبدیل شود، نه cast خاموش.

## ۵. schemaهای موجود

namespace `zodValidate` دو helper `isValid` و `isValidOptional` دارد. schemaهای موجود عبارت‌اند از:

`token`، `postalCode`، `phone`، `cellphone`، `password`، `username`، `name`، `lastName`، `description`، `address`، `otp`، `date`، `image`، `email`، `nationalNumber` و `json`.

policy رمز عبور baseline عمداً حداقلی است؛ محصول باید آن را با قرارداد واقعی خود هماهنگ کند.

## ۶. ambient declarationها

- `global.d.ts`: event payload عمومی و declaration فایل‌های style module.
- `declaration.d.ts`: augmentation موجود React image attributes.

type feature یا DTO را به ambient scope منتقل نکنید.

## ۷. سخت‌گیری TypeScript

strict، `noImplicitAny`، `noUncheckedIndexedAccess` و unknown catch فعال‌اند. نتیجهٔ عملی:

- index access را قبل از مصرف guard کنید.
- error نامطمئن را narrow کنید.
- optionality backend را حدس نزنید.
- request/response wire name را برای زیبایی تغییر ندهید.

## ۸. اشتباهات رایج

- request interface در `type.ts`.
- DTO عمومی در `src/types`.
- تکرار literalهای Model در union.
- افزودن token به profile قابل دسترس browser.
- cast کردن response بدون boundary یا guard.
- ساخت type قدیمی برای loading/error موازی با Query.

## بعد از این چه بخوانم؟

[services.md](./services.md) مالک DTOها و [forms.md](./forms.md) مصرف schemaها را توضیح می‌دهند.

منابع واقعی: [DTO سرویس Auth](../src/services/api/auth/type.ts)، [session types](../src/app/api/_lib/session.ts) و [ambient types](../src/types/global.d.ts).
