# تسک ۰۹ — تراکنش‌ها، استعلام و تطبیق پرداخت، کدهای تخفیف و استعلام کیف پول

- **شناسه تسک:** `console-09`
- **پیش‌نیازها:** `06-bookings-management.md` و `07-customers-and-profiles.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس پرداخت‌ها (`src/services/api/payments/` — ۳ endpoint) و سرویس کدهای تخفیف (`src/services/api/discounts/` — ۴ endpoint).
2. **صفحه تراکنش‌ها و تطبیق پرداخت‌ها (`/finance/payments` — `1005:1334` تا `1014:14223` و `1005:1342`):**
   - دو تب: «همهٔ تراکنش‌ها» و «صف مغایرت‌های پرداخت» (`reconcileStatus: 'OPEN'` یا `status: 'UNKNOWN'`).
   - `DataTable` با فیلترهای `status` (`PENDING`, `PAID`, `FAILED`, `UNKNOWN`), `reconcileStatus` (`NONE`, `OPEN`, `RESOLVED`), `customerId`, `bookingId`, `bookingCode`, `refId`, `fromDate`/`toDate` و صفحه‌بندی.
   - نمایش جداگانهٔ وضعیت پرداخت و وضعیت صندلی (`1005:1334`–`1005:1337`)، `amount` مورد انتظار در برابر `confirmedAmount` تأییدشده، `lastInquiryAt`, `lastInquiryResult` (`VERIFIED`, `PAID`, `IN_BANK`, `FAILED`, `REVERSED`, `UNKNOWN`), `resolution`, `resolutionReference`, `reconcileNote`, `resolvedBy`, `resolvedAt`.
   - **استعلام دستی از درگاه (`payments/inquire` — `1014:14223` — دسترسی `BAHAM_PAYMENT_INQUIRE`):** دکمه «استعلام از درگاه» روی پرداخت‌های بی‌نتیجه/نامعلوم (تکرار بی‌خطر) و نمایش نتیجه تازه.
   - **تعیین تکلیف پرداخت دیرهنگام (`payments/reconcile` — `1005:1342`, `1005:1346`, `1005:1347` — دسترسی `BAHAM_PAYMENT_RECONCILE`):**
     - مودال انتخاب `resolution`: `WALLET` (واریز به کیف پول — فقط با `VERIFIED` مجاز است و با `REVERSED` خطای `409` می‌دهد) یا `BANK_RETURNED` (برگشت بانکی — فیلد `reference` ≤۱۰۰ **الزامی** است) + `note` الزامی (≤۱۰۰۰).
     - یادآوری صریح: درگاه همان لحظه دوباره استعلام می‌شود؛ با نتیجهٔ `UNKNOWN` یا `IN_BANK` هر دو گزینه `409` می‌گیرند و پرونده باز می‌ماند.
3. **صفحه «استعلام کیف پول عضو» (`/finance/wallets` — انطباق واقع‌گرایانه با `1005:1338`–`1005:1340`):**
   - به‌جای لیست خیالی کیف پول‌ها (که endpoint ندارد)، جستجوی عضو با `customers/list` و انتخاب عضو → رندر `CustomerWalletPanel` (ساخته‌شده در تسک `07` با `customers/wallet`) همراه با نمایش ۵ مانده، گردش فیلتردار و جزئیات سند گردش (`1005:1340`).
4. **صفحه مدیریت کدهای تخفیف (`/finance/discounts` — دسترسی `BAHAM_DISCOUNT_*`):**
   - `DataTable` با `discounts/list` (فیلتر `search`, `scope`: `GENERAL`/`EVENT`/`CUSTOMER`, `eventId`, `customerId`, `isActive`) + ستون `usedCount` در برابر `usageLimit`.
   - مودال ساخت (`discounts/create`: `code`, `title`, `type`: `FIXED`/`PERCENT`, `value` [در `FIXED` تومان→ریال و در `PERCENT` عدد درصد ۱..۱۰۰], `maxDiscount` [تومان→ریال], `scope`, `eventId`/`customerId` متناسب با `scope`, `usageLimit`, `perCustomerLimit`, `validFrom`/`validUntil` با offset, `isActive`), ویرایش (`discounts/update`: `title`, `usageLimit`, `perCustomerLimit`, `validFrom`, `validUntil`, `isActive`) و حذف (`discounts/delete` با `ConfirmModal`).

### خارج از دامنه (Non-Scope)
- صف برداشت وجه و مغایرت واریز بانکی (در تسک `08`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `926:20029`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۳ / تراکنش‌ها و کیف پول` (`1005:1333`) | `۱۳.۰۱ / تراکنش‌ها` (`1005:1334`), `۱۳.۰۲ / سفارش ترکیبی` (`1005:1335`), `۱۳.۰۳ / پرداخت نامشخص` (`1005:1336`), `۱۳.۰۴ / بدون صندلی` (`1005:1337`), `۱۳.۰۵ / کیف پول‌ها` (`1005:1338`), `۱۳.۰۶ / گردش حساب` (`1005:1339`), `۱۳.۰۷ / سند گردش` (`1005:1340`), `۱۳.۰۸ / نتیجهٔ استعلام` (`1014:14223`) | `1005:1334`..`1005:1340`, `1014:14223` |
| `۱۴ / مغایرت‌های مالی` (`1005:1341`) | `۱۴.۰۱ / صف مغایرت‌ها` (`1005:1342`), `۱۴.۰۵ / خطای اعتبار لغو` (`1005:1346`), `۱۴.۰۶ / بسته‌شده` (`1005:1347`) | `1005:1342`, `1005:1346`, `1005:1347` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `payments.list` | `POST /api/v1/console/payments/list` | `BAHAM_PAYMENT_LIST` | `{ status?, reconcileStatus?, customerId?, bookingId?, bookingCode?, refId?, fromDate?, toDate?, limit?, offset? }` | صفحه با `amount`, `confirmedAmount`, `lastInquiryAt`, `lastInquiryResult`, `resolution`, `resolutionReference`, `reconcileNote`, `resolvedBy`, `resolvedAt` |
| `payments.inquire` | `POST /api/v1/console/payments/inquire` | `BAHAM_PAYMENT_INQUIRE` | `{ paymentId }` | پرداخت (`lastInquiryResult`: `VERIFIED`/`PAID`/`IN_BANK`/`FAILED`/`REVERSED`/`UNKNOWN`) |
| `payments.reconcile` | `POST /api/v1/console/payments/reconcile` | `BAHAM_PAYMENT_RECONCILE` | `{ paymentId, resolution: 'WALLET'\|'BANK_RETURNED', reference? (الزامی در BANK_RETURNED), note (≤1000) }` | `{}` (`409` در `REVERSED` روی `WALLET` یا در `UNKNOWN`/`IN_BANK`) |
| `discounts.create` | `POST /api/v1/console/discounts/create` | `BAHAM_DISCOUNT_CREATE` | `{ code, title?, type: 'FIXED'\|'PERCENT', value, maxDiscount?, scope: 'GENERAL'\|'EVENT'\|'CUSTOMER', eventId?, customerId?, usageLimit, perCustomerLimit?, validFrom?, validUntil?, isActive? }` | کد |
| `discounts.list` | `POST /api/v1/console/discounts/list` | `BAHAM_DISCOUNT_LIST` | `{ search?, scope?, eventId?, customerId?, isActive?, limit?, offset? }` | صفحه با `usedCount` |
| `discounts.update` | `POST /api/v1/console/discounts/update` | `BAHAM_DISCOUNT_UPDATE` | `{ discountId, title?, usageLimit, perCustomerLimit, validFrom?, validUntil?, isActive }` | کد |
| `discounts.delete` | `POST /api/v1/console/discounts/delete` | `BAHAM_DISCOUNT_DELETE` | `{ discountId }` | `{}` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **نبود endpoint لیست همهٔ کیف پول‌ها (`1005:1338`):** صفحه `/finance/wallets` از جستجوی عضو (`customers/list`) به `CustomerWalletPanel` (`customers/wallet`) می‌رود تا هیچ API خیالی ساخته نشود.
2. **صفحه کدهای تخفیف:** در Figma طراحی مجزا ندارد → با همان الگوی `DataTable` و `FormModal` دسکتاپ `1004:1973` پیاده‌سازی شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `StatusBadge`, `FormModal`, `ConfirmModal`, `PrimaryDrawer`, `CopyButton`, `CustomerWalletPanel` (تسک `07`), `CurrencyAPI`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید
- **سرویس‌ها:**
  - `src/services/api/payments/{type,model,endpoints,index}.ts`
  - `src/services/api/discounts/{type,model,endpoints,index}.ts`
  - ثبت در `src/services/api/index.ts`.
- **استورهای UI:** `src/zustand/page/payments/index.ts` و `src/zustand/page/discounts/index.ts`.
- **صفحات و روت‌ها (`src/app/(dashboard)/finance/`):**
  - `src/components/page/payments/` (شامل `components/payment-detail-drawer`, `components/reconcile-modal`) → `src/app/(dashboard)/finance/payments/page.tsx`
  - `src/components/page/wallet-lookup/` → `src/app/(dashboard)/finance/wallets/page.tsx`
  - `src/components/page/discounts/` (شامل `components/discount-form-modal`) → `src/app/(dashboard)/finance/discounts/page.tsx`
- **تست واحد:** `src/tests/unit/services/payments-and-discounts.test.ts` (تست ۷ endpoint + الزام `reference` در `BANK_RETURNED`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `payments-and-discounts.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] کنترل `BANK_RETURNED` (الزام `reference`), نمایش واضح نتیجه استعلام درگاه و تبدیل دقیق تومان↔ریال در تخفیف `FIXED` تایید شده باشند.
- [ ] تغییر وضعیت تسک `09` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
