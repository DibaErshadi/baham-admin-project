# آموزش end-to-end feature محصولات

این سند یک vertical slice فرضی «محصولات» را از قرارداد داده تا route و تست می‌سازد. هیچ‌یک از مسیرهای دارای `<feature>` اکنون در repository وجود ندارند؛ الگوی ساختاری لایه‌ها مطابق [.claude/rules/feature-composition.md](../.claude/rules/feature-composition.md) است.

## ۱. نیاز و مرز مسئولیت‌ها

محصول فیلدهای `id`، `name` و `status` دارد. وضعیت `ACTIVE` یا `INACTIVE` است. صفحه list، جست‌وجوی کامیت‌شده، pagination و modalهای افزودن، مشاهده، ویرایش و حذف دارد.

- backend data و request state: TanStack Query.
- filter کامیت‌شده و modal selection: store صفحه.
- متن در حال تایپ و form values: local state.
- endpoint contract: service feature.
- UI orchestration: page componentها.
- route: فقط metadata و render.

آدرس‌های `v1/service/<feature>/*` نیز placeholder آموزشی‌اند و باید با قرارداد واقعی backend جایگزین شوند.

## ۲. DTO و model

مسیر فرضی: `src/services/api/<feature>/type.ts`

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

	export interface FetchDTO {
		[key: string]: any;

		items: ItemDTO[];
		total: number;
	}

	export interface GetDTO extends ItemDTO {}

	export interface SaveDTO {
		[key: string]: any;
		id: number;
	}

	export interface DeleteDTO {
		[key: string]: any;
		id: number;
	}
}
```

مسیر فرضی: `src/services/api/<feature>/model.ts`

```ts
import type { StatusBadgeTone } from '@/components/atom';

import type { Type } from './type';

export class Model {
	static status = {
		ACTIVE: 'فعال',
		INACTIVE: 'غیرفعال',
	} as const;

	static statusList = Object.keys(this.status).map((key) => ({
		value: key as Type.Status,
		name: this.status[key as Type.Status],
	}));

	static statusTone: Record<Type.Status, StatusBadgeTone> = {
		ACTIVE: 'success',
		INACTIVE: 'neutral',
	};
}
```

response type در `type.ts` و کاتالوگ ثابت domain در `model.ts` است. request type در گام بعد کنار endpoint می‌ماند. نمونهٔ واقعی: [type سرویس Auth](../src/services/api/auth/type.ts).

## ۳. endpointها با `createResource`

مسیر فرضی: `src/services/api/<feature>/endpoints.ts`

```ts
import { createResource, mutation, query } from '../../adapters/endpoint';
import type { Type } from './type';

interface SaveRequest {
	id?: number;
	name: string;
	status: Type.Status;
}

export const Endpoint = createResource('product', {
	fetch: query<{ from: number; size: number; search: string | null }, Type.FetchDTO>(
		'v1/service/<feature>/fetch',
	),
	get: query<{ id: number }, Type.GetDTO>('v1/service/<feature>/get'),
	save: mutation<SaveRequest, Type.SaveDTO>('v1/service/<feature>/save'),
	delete: mutation<{ id: number }, Type.DeleteDTO>('v1/service/<feature>/delete'),
});
```

مسیر فرضی: `src/services/api/<feature>/index.ts`

```ts
export * from './endpoints';
export * from './model';
export * from './type';
```

سپس در feature registry این export اضافه می‌شود:

```ts
export * as Product from './product';
```

اکنون surface مصرف `API.Product.Endpoint.fetch` است. component مستقیماً `httpClient` یا `fetch` را صدا نمی‌زند. نزدیک‌ترین فایل واقعی: [endpoints سرویس Auth](../src/services/api/auth/endpoints.ts).

## ۴. store فقط برای UI state

مسیر فرضی: `src/zustand/page/<feature>/actions.ts`

```ts
import type { CreateStoreApi } from '../../create-store';

import type { InitState } from './index';

export const createActions = (_api: CreateStoreApi<InitState>) => ({});
```

مسیر فرضی: `src/zustand/page/<feature>/index.ts`

```tsx
import type { API } from '@/services';

import { createStore } from '../../create-store';

import { createActions } from './actions';

export type InitState = {
	fetchItems: {
		filter: { from: number; size: number; search: string | null };
	};
	getItem: { selectedItem: API.Product.Type.ItemDTO | null };
	addItem: { show: boolean };
	editItem: { selectedItem: API.Product.Type.ItemDTO | null };
	deleteItem: { selectedItem: API.Product.Type.ItemDTO | null };
};

export const initState: InitState = {
	fetchItems: { filter: { from: 1, size: 10, search: null } },
	getItem: { selectedItem: null },
	addItem: { show: false },
	editItem: { selectedItem: null },
	deleteItem: { selectedItem: null },
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;
```

در scope registry:

```ts
export * as page_product from './product';
```

store عمداً item list، total، loading یا fetch action ندارد. نمونهٔ واقعی: [store ورود](../src/zustand/organism/login/index.ts).

## ۵. دریافت server state و حالت‌های UI

مسیر فرضی: `src/components/page/<feature>/components/fetch-items/fetch-items.tsx`

```tsx
'use client';

import { useState } from 'react';
import { Plus, ScanEye, SquarePen, Trash } from 'lucide-react';

import { EmptyState, PrimaryButton, PrimaryCard, PrimaryTable, SearchInput, StatusBadge } from '@/components/atom';
import { ActionsList } from '@/components/molecule';
import { useAccess, useApiQuery } from '@/hooks';
import { cn } from '@/lib/utils';
import { API } from '@/services';
import * as page_product from '@/zustand/page/product';

export type FetchItemsProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const FetchItems: React.FC<FetchItemsProps> = ({ boxProps }) => {
	const filter = page_product.useStore((state) => state.fetchItems.filter);
	const [search, setSearch] = useState(filter.search ?? '');
	const { can } = useAccess();

	const products = useApiQuery(API.Product.Endpoint.fetch, filter);
	const items = products.data?.items ?? [];

	const searchHandler = (value: string) => {
		const next = value.trim() || null;
		if (next === filter.search) return;
		page_product.changeScope.fetchItems.filter({ search: next, from: 1 });
	};

	return (
		<div {...boxProps} className={cn('min-h-25', boxProps?.className)}>
			<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
				<h1 className='text-xl font-bold text-text-primary'>محصولات</h1>
				<div className='flex flex-wrap items-center gap-2'>
					<SearchInput
						boxProps={{ className: 'w-56' }}
						value={search}
						onChange={setSearch}
						onSearch={searchHandler}
						debounce={400}
					/>
					{can('PRODUCT_CREATE') && (
						<PrimaryButton
							content='افزودن'
							startIcon={<Plus size={18} aria-hidden='true' />}
							onClick={() => page_product.changeScope.addItem({ show: true })}
						/>
					)}
				</div>
			</div>

			<PrimaryCard
				status={products.isError ? 'fail' : products.isFetching ? 'loading' : 'ok'}
				onReload={() => products.refetch()}
				notFound={!items.length}
				notFoundEl={() => <EmptyState title='محصولی یافت نشد' description='فیلتر را تغییر دهید یا محصولی بسازید.' />}
			>
				<PrimaryTable<API.Product.Type.ItemDTO>
					headerData={['ردیف', 'نام', 'وضعیت', '']}
					bodyData={items}
					bodyRender={(item, index) => (
						<tr className='*:px-4 *:py-3'>
							<td>{filter.from + index}</td>
							<td>{item.name}</td>
							<td>
								<StatusBadge label={API.Product.Model.status[item.status]} tone={API.Product.Model.statusTone[item.status]} />
							</td>
							<td>
								<ActionsList
									list={[
										{ tooltip: 'مشاهده', icon: ScanEye, onClick: () => page_product.changeScope.getItem({ selectedItem: item }) },
										{ tooltip: 'ویرایش', icon: SquarePen, access: can('PRODUCT_EDIT'), onClick: () => page_product.changeScope.editItem({ selectedItem: item }) },
										{ tooltip: 'حذف', icon: Trash, access: can('PRODUCT_DELETE'), onClick: () => page_product.changeScope.deleteItem({ selectedItem: item }) },
									]}
								/>
							</td>
						</tr>
					)}
					paginationProps={{
						pageSize: filter.size,
						itemIndex: filter.from,
						total: products.data?.total ?? 0,
						onChange: (from) => page_product.changeScope.fetchItems.filter({ from }),
						onChangeSize: (size) => page_product.changeScope.fetchItems.filter({ size, from: 1 }),
					}}
				/>
			</PrimaryCard>
		</div>
	);
};
```

query مالک loading/error/data است. `PrimaryCard` حالت‌ها را نمایش می‌دهد و empty state فقط پس از پاسخ موفق فعال می‌شود. access gate فقط UI است؛ backend authorization نهایی را انجام می‌دهد. اسکلت رسمی این الگو در [.agents/skills/new-component/references/page-component.md](../.agents/skills/new-component/references/page-component.md) موجود است.

## ۶. mutation و validation فرم افزودن

مسیر فرضی: `src/components/page/<feature>/components/add-item/add-item.tsx`

```tsx
'use client';

import { PrimaryInput, PrimarySelect } from '@/components/atom';
import { FormModal } from '@/components/molecule';
import { useApiMutation, useFormValidation, useObjectState } from '@/hooks';
import { zodValidate } from '@/lib';
import { API } from '@/services';
import * as page_product from '@/zustand/page/product';

type Form = { name: string; status: API.Product.Type.Status };

export type AddItemProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const AddItem: React.FC<AddItemProps> = ({ boxProps }) => {
	const formStore = useObjectState<Form>({ name: '', status: 'ACTIVE' });
	const save = useApiMutation(API.Product.Endpoint.save);
	const closeHandler = () => page_product.changeScope.addItem(page_product.initState.addItem);

	const validation = useFormValidation({
		name: {
			schema: zodValidate.Schema.name,
			value: formStore.values.name,
			label: 'نام',
			placeholder: 'نام محصول را وارد کنید',
		},
	});

	const submitHandler = () => {
		if (!validation.isValidForm) return;
		save.call(formStore.values, {
			onOk: closeHandler,
			successToast: true,
			invalidate: [API.Product.Endpoint.fetch.key()],
		});
	};

	return (
		<FormModal
			boxProps={boxProps}
			header='افزودن محصول'
			loading={save.isLoading}
			onClose={closeHandler}
			onConfirm={submitHandler}
			confirmLabel='افزودن'
			confirmDisabled={!validation.isValidForm}
			disabledMessage={validation.firstInvalidLabeledMessage ?? undefined}
		>
			<div className='grid grid-cols-12 gap-4'>
				<PrimaryInput
					boxProps={{ className: 'col-span-12 md:col-span-6' }}
					label={validation.fields.name.label}
					placeholder={validation.fields.name.placeholder}
					value={formStore.values.name}
					onChange={(name) => formStore.set({ name })}
					isValid={validation.fields.name.isValid && null}
					required
				/>
				<PrimarySelect
					boxProps={{ className: 'col-span-12 md:col-span-6' }}
					label='وضعیت'
					options={API.Product.Model.statusList}
					value={formStore.values.status}
					onChange={(item) => formStore.set({ status: item?.value ?? 'ACTIVE' })}
				/>
			</div>
		</FormModal>
	);
};
```

form local است؛ پس store فقط بازبودن modal را نگه می‌دارد. invalidate کردن list پس از موفقیت جای refetch دستی را می‌گیرد. برای جزییات فرم و اعتبارسنجی ببینید: [forms.md](./forms.md).

## ۷. مشاهده، ویرایش و حذف

فایل ویرایش همان form گام قبل را با value اولیهٔ selected item می‌سازد و id را به save می‌فرستد:

مسیر فرضی: `src/components/page/<feature>/components/edit-item/edit-item.tsx`

```tsx
'use client';

import { PrimaryInput, PrimarySelect } from '@/components/atom';
import { FormModal } from '@/components/molecule';
import { useApiMutation, useFormValidation, useObjectState } from '@/hooks';
import { zodValidate } from '@/lib';
import { API } from '@/services';
import * as page_product from '@/zustand/page/product';

type Form = { name: string; status: API.Product.Type.Status };

export const EditItem: React.FC = () => {
	const selectedItem = page_product.useStore((state) => state.editItem.selectedItem);
	const formStore = useObjectState<Form>({
		name: selectedItem?.name ?? '',
		status: selectedItem?.status ?? 'ACTIVE',
	});
	const save = useApiMutation(API.Product.Endpoint.save);
	const closeHandler = () => page_product.changeScope.editItem(page_product.initState.editItem);
	const validation = useFormValidation({
		name: { schema: zodValidate.Schema.name, value: formStore.values.name, label: 'نام' },
	});

	const submitHandler = () => {
		if (!selectedItem || !validation.isValidForm) return;
		save.call(
			{ id: selectedItem.id, ...formStore.values },
			{ onOk: closeHandler, successToast: true, invalidate: [API.Product.Endpoint.fetch.key()] },
		);
	};

	return (
		<FormModal header='ویرایش محصول' loading={save.isLoading} onClose={closeHandler} onConfirm={submitHandler} confirmDisabled={!validation.isValidForm}>
			<div className='grid grid-cols-12 gap-4'>
				<PrimaryInput boxProps={{ className: 'col-span-12 md:col-span-6' }} label='نام' value={formStore.values.name} onChange={(name) => formStore.set({ name })} isValid={validation.fields.name.isValid && null} required />
				<PrimarySelect boxProps={{ className: 'col-span-12 md:col-span-6' }} label='وضعیت' options={API.Product.Model.statusList} value={formStore.values.status} onChange={(item) => formStore.set({ status: item?.value ?? 'ACTIVE' })} />
			</div>
		</FormModal>
	);
};
```

مسیر فرضی: `src/components/page/<feature>/components/get-item/get-item.tsx`

```tsx
'use client';

import { DescriptionList, PrimaryCard, PrimaryModal, StatusBadge } from '@/components/atom';
import { useApiQuery } from '@/hooks';
import { API } from '@/services';
import * as page_product from '@/zustand/page/product';

export const GetItem: React.FC = () => {
	const selectedItem = page_product.useStore((state) => state.getItem.selectedItem);
	const closeHandler = () => page_product.changeScope.getItem(page_product.initState.getItem);
	const product = useApiQuery(
		API.Product.Endpoint.get,
		{ id: selectedItem?.id ?? 0 },
		{ enabled: !!selectedItem?.id },
	);
	const item = product.data ?? selectedItem;

	return (
		<PrimaryModal
			header='جزئیات محصول'
			onClose={closeHandler}
			body={() => (
				<PrimaryCard status={product.isError ? 'fail' : product.isLoading ? 'loading' : 'ok'} onReload={() => product.refetch()}>
					<DescriptionList items={[
						{ label: 'شناسه', value: item?.id ?? '-', dir: 'ltr' },
						{ label: 'نام', value: item?.name ?? '-' },
						{ label: 'وضعیت', value: item ? <StatusBadge label={API.Product.Model.status[item.status]} tone={API.Product.Model.statusTone[item.status]} /> : '-' },
					]} />
				</PrimaryCard>
			)}
		/>
	);
};
```

مسیر فرضی: `src/components/page/<feature>/components/delete-item/delete-item.tsx`

```tsx
'use client';

import { ConfirmModal } from '@/components/molecule';
import { useApiMutation } from '@/hooks';
import { API } from '@/services';
import * as page_product from '@/zustand/page/product';

export const DeleteItem: React.FC = () => {
	const selectedItem = page_product.useStore((state) => state.deleteItem.selectedItem);
	const remove = useApiMutation(API.Product.Endpoint.delete);
	const closeHandler = () => page_product.changeScope.deleteItem(page_product.initState.deleteItem);

	const confirmHandler = () => {
		if (!selectedItem) return;
		remove.call(
			{ id: selectedItem.id },
			{ onOk: closeHandler, successToast: true, invalidate: [API.Product.Endpoint.fetch.key()] },
		);
	};

	return (
		<ConfirmModal
			header='حذف محصول'
			message={`«${selectedItem?.name ?? ''}» حذف شود؟`}
			description='این عملیات قابل بازگشت نیست.'
			tone='danger'
			confirmLabel='حذف'
			onConfirm={confirmHandler}
			onClose={closeHandler}
			loading={remove.isLoading}
		/>
	);
};
```

هر modal selected item کامل را می‌گیرد. detail query تا وجود id disabled است. برای قواعد پاک‌سازی slice هر مودال ببینید: [.claude/rules/feature-composition.md](../.claude/rules/feature-composition.md).

## ۸. barrel componentها

مسیر فرضی: `src/components/page/<feature>/components/index.ts`

```ts
export * from './add-item/add-item';
export * from './delete-item/delete-item';
export * from './edit-item/edit-item';
export * from './fetch-items/fetch-items';
export * from './get-item/get-item';
```

هر leaf در folder هم‌نام قرار می‌گیرد؛ file آزاد داخل پوشهٔ components نسازید.

## ۹. page component و template

مسیر فرضی: `src/components/page/<feature>/index.tsx`

```tsx
'use client';

import { useEffect } from 'react';

import * as page_product from '@/zustand/page/product';

import { AddItem, DeleteItem, EditItem, FetchItems, GetItem } from './components';

export type ProductProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const Product: React.FC<ProductProps> = ({ boxProps }) => {
	const addItem = page_product.useStore((state) => state.addItem);
	const editItem = page_product.useStore((state) => state.editItem);
	const getItem = page_product.useStore((state) => state.getItem);
	const deleteItem = page_product.useStore((state) => state.deleteItem);

	useEffect(() => () => page_product.reset(), []);

	return (
		<div {...boxProps}>
			<FetchItems />
			{addItem.show && <AddItem />}
			{!!editItem.selectedItem && <EditItem />}
			{!!getItem.selectedItem && <GetItem />}
			{!!deleteItem.selectedItem && <DeleteItem />}
		</div>
	);
};
```

page فقط composition و cleanup store را انجام می‌دهد. feature زیر route group موجود قرار می‌گیرد و از `DashboardTemplate` موجود بهره می‌برد؛ template جدید لازم نیست، چون shell محصول تغییری نکرده است.

## ۱۰. route نازک

مسیر فرضی: `src/app/(dashboard)/<feature>/page.tsx`

```tsx
import { Product } from '@/components/page/product';

export const metadata = { title: 'محصولات' };

const NextPage = () => {
	return <Product />;
};

export default NextPage;
```

route به business logic، API یا store دست نمی‌زند. server layout موجود گروه، auth gate و AccountSeed را فراهم می‌کند.

## ۱۱. تست متناسب

مسیر فرضی: `src/tests/unit/zustand/<feature>.test.ts`

```ts
import { beforeEach, describe, expect, it } from 'vitest';

import * as page_product from '@/zustand/page/product';

describe('page_product', () => {
	beforeEach(() => page_product.reset());

	it('commits and resets the list filter', () => {
		page_product.changeScope.fetchItems.filter({ search: 'کتاب', from: 3 });
		expect(page_product.getState().fetchItems.filter).toEqual({ from: 3, size: 10, search: 'کتاب' });

		page_product.reset();
		expect(page_product.getState()).toEqual(page_product.initState);
	});

	it('stores the complete selected item', () => {
		const product = { id: 1, name: 'کتاب', status: 'ACTIVE' as const };
		page_product.changeScope.editItem({ selectedItem: product });
		expect(page_product.getState().editItem.selectedItem).toEqual(product);
	});
});
```

برای backend واقعی، wire test جدا باید method، path، query/body و unwrap را با fetch stub تثبیت کند. این tutorial component-test infrastructure جدید فرض نمی‌کند.

## ۱۲. چک‌لیست پیش از PR

- [ ] URL، method، request key و response shape از backend واقعی گرفته شده‌اند.
- [ ] endpoint فقط یک بار و زیر مالک entity تعریف شده است.
- [ ] response در DTO و request کنار endpoint است.
- [ ] server data وارد store نشده است.
- [ ] list با query key و mutation با invalidation کار می‌کند.
- [ ] loading، error، empty و disabled state دیده می‌شوند.
- [ ] access gate فقط UX است و backend authorization دارد.
- [ ] componentها named export، `cn()` و semantic token دارند.
- [ ] route نازک و auth boundary دست‌نخورده است.
- [ ] SAMPLE بودن الگوی مرجع با feature واقعی اشتباه نشده است.

## ۱۳. اعتبارسنجی

```bash
pnpm typecheck
pnpm check:changed
pnpm test
```

برای تغییر ساختاری یا feature کامل، full check متناسب است. تست کامل را زمانی اجرا کنید که scope کار آن را می‌طلبد.

## ۱۴. اشتباهات رایج

- جایگزین کردن placeholderهای tutorial بدون قرارداد backend.
- استفاده از path فرضی به‌عنوان file موجود.
- نگهداری result query در Zustand.
- refetch effect یا refetch دستی موازی با invalidation.
- route دارای hook و logic.
- ساخت template جدید برای feature‌ای که shell موجود را استفاده می‌کند.
- فراموش کردن registryهای service/store و barrel componentها.

## بعد از این چه بخوانم؟

برای تعمیق هر بخش به [services.md](./services.md)، [stores.md](./stores.md)، [forms.md](./forms.md)، [components.md](./components.md) و [testing.md](./testing.md) بروید.
