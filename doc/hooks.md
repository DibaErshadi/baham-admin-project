# hookهای پروژه

این سند امضای hookهای موجود و معیار انتخاب آن‌ها را ارائه می‌کند. hookهای عمومی از `@/hooks` export می‌شوند.

## ۱. hookهای داده

### `useApiQuery`

دو فرم دارد: `(endpoint, params, options?)` و `(descriptor, options?)`. خروجی همان query result تایپ‌شده است. `failToast: false` خطای global را برای همان query خاموش می‌کند.

```tsx
const { data, isFetching, isError } = useApiQuery(API.Product.Endpoint.fetch, filter);
```

### `useApiMutation`

endpoint یا تابع `(params) => Promise<T>` می‌گیرد و `{ call, mutate, isLoading, isPending, isSuccess, isError, data, reset }` می‌دهد.

```tsx
const save = useApiMutation(API.Product.Endpoint.save);
save.call(payload, { onOk, onError, successToast: true, failToast: true, invalidate: [listKey] });
```

union endpoint برای toggle نیز قابل inference است.

## ۲. auth و access

- `useAuthGuard({ userLoginInfo, mode, redirectTo? })`: redirect کلاینت برای protected/guest؛ فقط fallback UX است.
- `useAccess()`: `{ isResolved, can(code?) }`. هنگام unresolved باز عمل می‌کند؛ backend همیشه authorization نهایی را انجام می‌دهد.

access gate فقط چیزی را در UI پنهان می‌کند و جای کنترل backend نیست.

## ۳. فرم و local state

- `useObjectState<T>(initial)`: `{ values, set, reset }`.
- `useFormValidation(fields, options?)`: field resultها، اعتبار کل فرم، keyهای نامعتبر و نخستین پیام.
- `useLiveSearch(value, onSearch, { delay })`: debounce برای inputی غیر از `SearchInput`.

matcher فرم باید فقط به value و allValues ورودی وابسته باشد؛ hook روی identity مقدار fieldها memo می‌شود.

## ۴. UI و browser behavior

- `useOverlay(options)`: portal target، outside press، Escape، scroll lock، focus trap/restore و refs.
- `useObserveIntersection(ref, options?)`: wrapper روی IntersectionObserver.
- `usePageScroll(options?)`: position و direction اسکرول.
- `useRoutes()`: router به‌علاوهٔ pathname و searchParams.
- `useTimer(seconds?, autoStart?, onEnd?)`: timer، stop و reset با completion دقیقاً یک‌بار.

## ۵. نوشتن hook جدید

مسیر فرضی: `src/hooks/use-<feature>/use-<feature>.ts`

```ts
interface UseFeatureReturn<T> {
	data: T | null;
	reset: () => void;
}

function useFeature<T>(): UseFeatureReturn<T> {
	return { data: null, reset: () => undefined };
}

export { useFeature };
export type { UseFeatureReturn };
```

نام تابع `useX` و return type به شکل `UseXReturn` است. export در hook barrel ثبت می‌شود. data hook جدید باید روی wrapperهای موجود ساخته شود، نه transport خام.

## ۶. اشتباهات رایج

- hook شرطی یا داخل loop؛ rule مربوطه build را fail می‌کند.
- fetch مستقیم در hook feature به‌جای استفاده از endpoint/hook پایه.
- matcher وابسته به state بیرونی که در ورودی آن نیست.
- interval جدید در هر render یا callback stale.
- بازنویسی رفتار overlay در component.
- فرض کردن `useAuthGuard` به‌عنوان authorization واقعی.

## بعد از این چه بخوانم؟

[forms.md](./forms.md)، [services.md](./services.md) و [components.md](./components.md) کاربردهای اصلی را پوشش می‌دهند.

منابع واقعی: [barrel hookها](../src/hooks/index.ts)، [useApiQuery](../src/hooks/use-api-query/use-api-query.ts) و [useOverlay](../src/hooks/use-overlay/use-overlay.ts).
