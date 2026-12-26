# componentها و لایه‌های UI

این سند مرز atom تا page، قرارداد ساخت component و موجودی reusable UI را پوشش می‌دهد. پیش از ساخت component جدید، ابتدا کاتالوگ را برای reuse بررسی کنید.

## ۱. انتخاب لایه

- atom: primitive کنترل‌شده و prop-driven؛ بدون store، API و route.
- molecule: ترکیب کوچک atomها با رفتار UI محدود؛ بدون orchestration feature.
- organism: workflow چندمرحله‌ای یا feature block.
- template: shell، navigation و layout مشترک.
- page: composition نهایی route و مالک query/mutation و store صفحه.

اگر component به feature store یا endpoint نیاز دارد، atom یا molecule نیست.

## ۲. قرارداد component مشترک

مسیر فرضی: `src/components/atom/<group>/<feature>/<feature>.tsx`

```tsx
import { cn } from '@/lib/utils';

export type FeatureBadgeProps = {
	boxProps?: React.ComponentProps<'div'>;
	value: string;
	disabled?: boolean;
};

export const FeatureBadge: React.FC<FeatureBadgeProps> = ({ boxProps, value, disabled = false }) => {
	return (
		<div
			{...boxProps}
			className={cn(
				'rounded-lg bg-surface-primary px-3 py-1.5 text-sm text-text-primary',
				{ 'opacity-50': disabled },
				boxProps?.className,
			)}
		>
			{value}
		</div>
	);
};
```

قواعد ثابت:

- props با `export type` و component با named export.
- `boxProps` اولین prop و متناسب با عنصر root است؛ ابتدا spread و سپس class merge می‌شود.
- optional prop در destructure مقدار پیش‌فرض می‌گیرد.
- computed value، handler و render helper بیرون JSX قرار می‌گیرند.
- نام handler داخلی به شکل `submitHandler` است؛ prop عمومی `onSubmit` یا `onClose` می‌ماند.
- هر فایل hookدار directive کلاینت دارد.

## ۳. ساختار پوشه و barrel

leaf در پوشهٔ هم‌نام قرار می‌گیرد. branch یک `index.tsx` و زیرپوشهٔ `components/` با `index.ts` دارد. categoryهای atom/molecule مستقیماً component folder و barrel دارند. `components/page` عمداً layer barrel ندارد؛ route feature را مستقیم import می‌کند.

خانوادهٔ page/organism به این شکل نام‌گذاری می‌شود:

- `fetch-items`: list و جدول inline.
- `add-item`، `edit-item`، `get-item` و `delete-item`: عمل روی یک record.
- drill بین entityها با nested route انجام می‌شود، نه sub-component تو‌در‌تو.

## ۴. کاتالوگ atomها

- accordions: `PrimaryAccordion`.
- badges: `StatusBadge`.
- breadcrumbs: `PrimaryBreadcrumb`، `PureBreadcrumb`.
- buttons: `PrimaryButton`، `ActionIconButton`، `CopyButton`، `PrimaryCheckbox`، `PrimaryRadioButton`، `PrimaryToggleButton`.
- cards: `PrimaryCard`، `StatCard`.
- charts: `BarChart`، `DonutChart`، `LineChart`، `RadialBarChart`.
- code: `CodeBlock`، `JsonViewer`.
- containers: `Row`، `Col`، `Block`، `ScreenLayout`، `Popover`، `FramerAnimate`.
- counters و datetime: `CountUp`، `DateTime`.
- descriptions و files: `DescriptionList`، `PrimaryUploadFile`.
- forms: `PureForm`.
- icons: `SvgIcon`، `SortIcon`.
- inputs: `PrimaryInput`، `SearchInput`، `OtpInput`، `ColorInput`، `PrimaryCalendar`، `PrimaryDatepicker`، `PrimaryTimePicker`، `PrimaryTimeDatePicker`.
- modals: `PrimaryModal`، `PrimaryDrawer`، `PureModal`.
- paginations: `PrimaryPagination`، `SimplePagination`.
- selects: `PrimarySelect`، `SecondarySelect`.
- skeletons و sliders: `PrimarySkeleton`، `PrimaryRangeSlider`.
- statuses: `PageLoader`، `ContentLoader`، `ContentFailed`، `EmptyState`، `NotAccess`، `RouteProgress`.
- steppers: `VerticalFormStepper`، `VerticalControlledFormStepper`.
- tables: `PrimaryTable`، `SecondaryTable`.
- tabs: `PrimaryTab`، `PureTab`.
- timelines و tooltips: `VerticalTimeline`، `PrimaryTooltip`.

carousel عمداً در baseline وجود ندارد.

## ۵. moleculeها و لایه‌های feature

- attachments: `AttachmentList`، `AttachmentPicker`.
- avatars: `ProfileAvatar`.
- buttons/cards/filters/headers: `RefreshButton`، `ToggleThemeButton`، `CardActionFooter`، `FilterRow`، `PageHeader`.
- inputs/lists: `PasswordInput`، `ActionsList`.
- modals: `ConfirmModal`، `FormModal`، `ModalFooter`.
- tables/tabs: `DataTable`، `DataCard`، `PageTabs`.

SAMPLEهای feature:

- organism `Login`: ورود دو مرحله‌ای و token-free OTP challenge.
- templateهای `DashboardTemplate` و `SignTemplate`: shell و fallback auth.
- pageهای `Login`، `Home` و `Dashboard`.

الگوی کامل یک vertical slice CRUD در [tutorial.md](./tutorial.md) برای فیچر فرضی محصولات شرح داده شده است.

## ۶. accessibility و overlay

- عنصر native را ترجیح دهید؛ کنترل icon-only نام قابل دسترس می‌خواهد.
- هر input یک label واقعی و خطا با `aria-invalid`/`aria-describedby` دارد.
- modal، drawer، menu، popover، tooltip و select رفتار مشترک خود را از `useOverlay` می‌گیرند؛ dismiss، Escape، scroll lock، focus trap و focus restore را محلی بازنویسی نکنید.
- keyboard، contrast هر دو theme، عرض ۳۶۰px، zoom تا ۲۰۰٪ و حالت‌های loading/error/empty را بررسی کنید.

## ۷. نمونهٔ درست و غلط

✅ درست:

```tsx
<PrimaryButton boxProps={{ className: cn('min-w-32', className) }} color='primary' content='ذخیره' />
```

❌ غلط:

```tsx
<button className={`bg-blue-500 text-white ${className}`}>ذخیره</button>
```

نمونهٔ غلط token، `cn()` و component موجود را دور می‌زند.

## ۸. اشتباهات رایج

- default export برای component عادی.
- API/store در atom یا molecule.
- logic و handler ناشناس سنگین داخل JSX.
- `className` با template literal یا رنگ arbitrary.
- portal/focus trap یا listener سراسری دست‌ساز.
- component بدون folder یا branch بدون barrel.
- import کردن barrel client-heavy از Server Component.

## بعد از این چه بخوانم؟

[styles.md](./styles.md)، [forms.md](./forms.md) و [routing.md](./routing.md) مکمل این قرارداد هستند.

منابع واقعی: [barrel atomها](../src/components/atom/index.ts)، [barrel moleculeها](../src/components/molecule/index.ts) و [صفحهٔ داشبورد](../src/components/page/dashboard/index.tsx).
