# serviceها و Endpoint DSL

این سند مسیر شبکه، adapterها و قرارداد ساخت API feature را توضیح می‌دهد. هنگام اتصال backend یا افزودن endpoint آن را بخوانید.

## ۱. مسیر درخواست

```text
component -> useApiQuery/useApiMutation
          -> API.<Feature>.Endpoint.<action>
          -> createResource -> httpClient
          -> /api/bff/<backend-path>
          -> backend
```

client فقط BFF هم‌مبدأ را می‌شناسد. backend host و token سمت سرور می‌مانند. server state و وضعیت request نیز در TanStack Query است، نه Zustand.

## ۲. adapterهای موجود

- `envelope.ts`: تنها مالک شکل wrapper پاسخ و presetهای `successEnvelope` و `resultCodeEnvelope`.
- `http-client.ts`: متدهای get/post/put/patch/delete/upload/download، timeout و `ApiError`.
- `endpoint.ts`: `createResource`، `query`، `mutation`، `upload` و `download`.
- `api-error.ts`: `ApiError` و `resolveErrorMessage`.
- `config.ts`: base هم‌مبدأ، timeout و پیام‌های عمومی.
- `logger.ts`: log توسعه بر اساس envelope فعال.
- `query-client.ts`: QueryClient singleton و toast خطای query.

هیچ check برای `success` یا wrapper backend بیرون `envelope.ts` قرار نمی‌گیرد.

## ۳. ساختار feature API

```text
src/services/api/<feature>/
├── endpoints.ts  # request types + Endpoint
├── type.ts       # response DTOs
├── model.ts      # optional static domain catalog
└── index.ts      # feature barrel
```

مالک endpoint موجودیت پایدار backend است، نه صفحهٔ مصرف‌کننده. پیش از ساخت folder جدید، prefix endpointهای موجود را جست‌وجو کنید.

```ts
import { createResource, mutation, query } from '../../adapters/endpoint';
import type { Type } from './type';

interface SaveRequest {
	id?: number;
	name: string;
}

export const Endpoint = createResource('product', {
	fetch: query<{ from: number; size: number }, Type.FetchDTO>('v1/service/<feature>/fetch'),
	save: mutation<SaveRequest, Type.SaveDTO>('v1/service/<feature>/save'),
});
```

builderها داخل services با import نسبی مصرف می‌شوند؛ self-import از `@/services` cycle می‌سازد.

## ۴. رفتار endpoint

- `query` و `mutation` به‌طور پیش‌فرض POST هستند؛ method معتبر را می‌توان صریح انتخاب کرد.
- GET، DELETE و download پارامتر باقی‌مانده را query string می‌کنند.
- PUT و PATCH و POST پارامتر را JSON body می‌کنند.
- placeholder مانند `:id` از params پر و سپس از query/body حذف می‌شود.
- `upload` params را به multipart تبدیل می‌کند و timeout بلندتر دارد.
- `download` یک mutation action است، envelope را unwrap نمی‌کند و `{ blob, filename }` می‌دهد.

هر endpoint این سطح را دارد:

- `.request(params)`: call خام بیرون React.
- `.query(params)`: descriptor شامل query key و function.
- `.key(params?)`: prefix ابطال cache.
- `Endpoint.keys()`: prefix کل resource.

## ۵. مصرف

```tsx
const query = useApiQuery(API.Product.Endpoint.fetch, filter);
const save = useApiMutation(API.Product.Endpoint.save);

save.call(payload, {
	successToast: true,
	invalidate: [API.Product.Endpoint.fetch.key()],
});
```

برای endpoint بدون params از descriptor استفاده کنید. `failToast: false` toast query را خاموش می‌کند. endpoint انتخاب‌شده در runtime نیز با descriptor به hook داده می‌شود.

## ۶. ماژول‌های فعلی

- `API.Auth` `[CORE]`: `captcha`، `login`، `verifyOtp`، `logout` و `me`؛ فایل اضافهٔ `paths.ts` مسیرهای حساس مشترک با BFF و `AUTH_INFO_PATH` را مالک است.

DTO ورود عمداً token ندارد. مسیر profile داخلی اختیاری است و endpoint عمومی client برای مقدار خالی آن ساخته نشده است.

## ۷. خطا و cache

همهٔ failureها به `ApiError` با status، code اختیاری و payload اختیاری تبدیل می‌شوند. query error به‌صورت global toast می‌شود؛ mutation toast را hook خودش مدیریت می‌کند. status 401 رویداد `token-expired` را ارسال می‌کند.

invalidate کردن key راه استاندارد تازه‌کردن list است. cache و refetch دستی موازی نسازید.

## ۸. اشتباهات رایج

- `fetch` یا `httpClient` مستقیم در component.
- تعریف endpoint مشابه در دو feature.
- service folder با نام presentation مانند dashboard.
- request type در `type.ts` یا formatter DTO در `Model`.
- hardcode کردن envelope check.
- گذاشتن server response در store.
- self-import از barrel داخل `services/**`.

## بعد از این چه بخوانم؟

[hooks.md](./hooks.md) مصرف endpoint و [security.md](./security.md) مرز BFF را توضیح می‌دهند.

منابع واقعی: [Endpoint DSL](../src/services/adapters/endpoint.ts)، [transport](../src/services/adapters/http-client.ts) و [سرویس Auth](../src/services/api/auth/endpoints.ts).
