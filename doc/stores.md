# مدیریت UI state با Zustand

این سند مرز UI state، factory اختصاصی `createStore` و storeهای موجود را پوشش می‌دهد. پیش از افزودن store بررسی کنید که state واقعاً بین چند component مشترک است.

## ۱. مالکیت state

- response، loading و error سرور: TanStack Query.
- input موقت یک component: `useState` یا `useObjectState`.
- modal، selected item، filter کامیت‌شده یا wizard step مشترک: store scoped.
- profile جاری: `universal_account`.

store هیچ fetch action، list سرور یا فیلد status/data با الگوی قدیمی ندارد.

## ۲. API factory

`createStore(initState, createActions?, options?)` این خروجی‌ها را می‌دهد:

- `useStore(selector)`: خواندن reactive با selector باریک.
- `getState()`: خواندن data بیرون React.
- `setState(patch)`: merge ریشه.
- `changeScope.state(patch)`: merge ریشه با API دامنه‌دار.
- `changeScope.<slice>(patch)`: merge یک slice.
- `changeScope.<slice>.<child>(patch)`: updater تودرتو.
- `actions`: actionهای ساخته‌شده.
- `reset()`: clone تازه از init state.
- `subscribe`: واکنش خارج React.

options شامل persist، devtools و middleware است. init state باید plain و JSON-cloneable باشد.

## ۳. ساختار store فرضی

```text
src/zustand/<scope>/<feature>/
├── index.ts
└── actions.ts
```

scope یکی از page، organism، template یا universal است.

```ts
import type { API } from '@/services';

import { createStore } from '../../create-store';

import { createActions } from './actions';

export type InitState = {
	addItem: { show: boolean };
	editItem: { selectedItem: API.Product.Type.ItemDTO | null };
};

export const initState: InitState = {
	addItem: { show: false },
	editItem: { selectedItem: null },
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);
export type Store = ReturnType<typeof getState>;
```

CRUD ساده معمولاً action ندارد؛ فایل actions یک factory خالی export می‌کند. مصرف‌کننده store folder را مستقیم import می‌کند، نه barrel ریشه.

## ۴. filter کامیت‌شده

```tsx
const filter = page_product.useStore((state) => state.fetchItems.filter);
const [search, setSearch] = useState(filter.search ?? '');

const searchHandler = (value: string) => {
	const next = value.trim() || null;
	if (next === filter.search) return;
	page_product.changeScope.fetchItems.filter({ search: next, from: 1 });
};
```

نوشتن filter query key را عوض می‌کند و refetch نتیجه است؛ fetch effect لازم نیست. با تغییر هر filter، offset صفحه به ابتدا برمی‌گردد.

## ۵. lifecycle و server render

state صفحه‌ای که نباید بین بازدیدها بماند در cleanup reset می‌شود:

```tsx
useEffect(() => () => page_product.reset(), []);
```

storeها module singleton هستند. write هنگام server render در development خطا می‌دهد تا نشت state بین requestها رخ ندهد. seed سمت client و داخل effect انجام می‌شود.

## ۶. storeهای موجود

- `universal_account`: profile سه‌حالته و login/logout/session refresh.
- `universal_breakpoint`: breakpoint جاری و listener resize.
- `universal_navigation`: وضعیت navigation progress.
- `universal_platform`: platform و OS.
- `universal_pwaInstall`: install prompt.
- `organism_login` `[SAMPLE]`: مرحله، فرم و `challengeId`.
- `template_dashboard` `[SAMPLE]`: navigation shell و logout modal.

## ۷. اشتباهات رایج

- ساخت store برای state یک component.
- نگهداری list یا request status سرور.
- action شبکه‌ای در store CRUD.
- selector کل state به‌جای slice.
- import از `@/zustand` یا scope barrel داخل خود tree.
- ذخیرهٔ object غیرقابل clone یا DTO ناقص انتخاب‌شده.
- write در Server Component.

## بعد از این چه بخوانم؟

[services.md](./services.md) مالک server state و [tutorial.md](./tutorial.md) نمونهٔ ترکیبی را نشان می‌دهد.

منابع واقعی: [factory](../src/zustand/create-store.ts)، [store ورود](../src/zustand/organism/login/index.ts) و [account store](../src/zustand/universal/account/index.ts).
