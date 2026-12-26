# فرم‌ها و validation

این سند state محلی فرم، schema، نمایش خطا و submit را توضیح می‌دهد. هنگام ساخت فرم جدید آن را بخوانید.

## ۱. اجزای الگو

- `useObjectState`: نگهداری valueهای محلی فرم.
- `useFormValidation`: ارزیابی map فیلدها.
- `zodValidate.Schema`: schemaهای عمومی.
- inputهای کنترل‌شده مانند `PrimaryInput` و `PrimarySelect`.
- `PureForm`: submit با Enter.
- `useApiMutation`: submit به endpoint.

form value را در Zustand نگذارید مگر بین چند مرحله/component مشترک باشد.

## ۲. نمونهٔ کامل پایه

```tsx
'use client';

import { PrimaryButton, PrimaryInput, PureForm } from '@/components/atom';
import { useFormValidation, useObjectState } from '@/hooks';
import { zodValidate } from '@/lib';

export const ProductForm: React.FC = () => {
	const formStore = useObjectState({ name: '' });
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
	};

	return (
		<PureForm boxProps={{ onSubmit: submitHandler }}>
			<PrimaryInput
				label={validation.fields.name.label}
				placeholder={validation.fields.name.placeholder}
				value={formStore.values.name}
				onChange={(name) => formStore.set({ name })}
				isValid={validation.fields.name.isValid && null}
				required
			/>
			<PrimaryButton content='ذخیره' type='submit' disabled={!validation.isValidForm} />
		</PureForm>
	);
};
```

`null` برای validity یعنی حالت خنثی و `false` حالت خطاست.

## ۳. تعریف field

هر field value، label و یکی از schema یا matcher را می‌خواهد. گزینه‌های optional، placeholder و invalid message قابل تنظیم‌اند. matcher می‌تواند boolean یا پیام string برگرداند و به `(value, allValues)` محدود است.

```tsx
const validation = useFormValidation({
	confirm: {
		value: values.confirm,
		label: 'تکرار رمز',
		matcher: (value, allValues) => value === allValues.password || 'با رمز عبور برابر نیست',
	},
});
```

field بدون schema و matcher در development error گزارش می‌کند و نامعتبر می‌ماند.

## ۴. label و accessibility

`PrimaryInput` سه `labelMode` دارد: outside، float و inside. label دستی بیرون component نسازید. float با fieldset/legend واقعی border را قطع می‌کند.

input باید label مرتبط، `aria-invalid` و association پیام خطا داشته باشد. placeholder جای label نیست.

## ۵. submit و mutation

```tsx
const save = useApiMutation(API.Product.Endpoint.save);

const submitHandler = () => {
	if (!validation.isValidForm) return;
	save.call(formStore.values, {
		successToast: true,
		onOk: closeHandler,
		invalidate: [API.Product.Endpoint.fetch.key()],
	});
};
```

loading mutation دکمه، close guard و surface فرم را کنترل می‌کند. double submit و بسته‌شدن modal هنگام request را مهار کنید.

## ۶. file و select

`PrimarySelect` item انتخاب‌شده را برمی‌گرداند، نه فقط value. upload endpoint خودش object params را به FormData تبدیل می‌کند؛ component نباید FormData دستی بسازد.

## ۷. اشتباهات رایج

- form data محلی در store عمومی.
- قرمز کردن field خالی از اولین render.
- validation پراکنده در handlerها به‌جای field map.
- matcher وابسته به state پنهان.
- label دستی یا placeholder به‌عنوان تنها label.
- submit با transport خام یا invalidation دستی ناقص.
- FormData دستی در component.

## بعد از این چه بخوانم؟

[types.md](./types.md) schemaها و [tutorial.md](./tutorial.md) فرم محصولات را در context نشان می‌دهند.

منابع واقعی: [useFormValidation](../src/hooks/use-form-validation/use-form-validation.ts)، [schemaها](../src/lib/zod-validate.ts) و [ارگانیسم ورود](../src/components/organism/login/index.tsx).
