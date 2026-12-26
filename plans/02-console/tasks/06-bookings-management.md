# تسک ۰۶ — مدیریت رزروها، لغو، عودت دستی و جایگزینی رزرو

- **شناسه تسک:** `console-06`
- **پیش‌نیازها:** `02-events-list-wizard-and-areas.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس رزروهای کنسول (`src/services/api/bookings/`) شامل هر **۶ endpoint**.
2. **فهرست و جستجوی رزروها (`/bookings` — `1005:1289`):**
   - `DataTable` با جستجوی سریع کد رزرو (`code` ≤۱۰) و جستجوی متنی (`search`), فیلترهای `eventId`, `areaId`, `customerId`, `cityId`, `status` (`HELD`, `CONFIRMED`, `CANCELLED`, `EXPIRED`), بازه تاریخ (`fromDate`/`toDate`) و صفحه‌بندی (`limit`/`offset`).
   - توجه حریم خصوصی: در فهرست، شماره همراه مشتری برای همه پوشیده است (`0912****567`).
   - قابلیت استفاده مجدد از جدول فیلترشده داخل تب «رزروهای برنامه» در جزئیات دورهمی (`1005:1261`).
3. **صفحه جزئیات رزرو (`/bookings/[bookingId]` — `1005:1290` تا `1005:1295`):**
   - خواندن با `bookings/get` (پشتیبانی از جستجو با `bookingId` یا `code`).
   - نمایش وضعیت صندلی (`HELD` همراه با شمارش معکوس مهلت پرداخت `1005:1291`, `CONFIRMED`, `CANCELLED`, `EXPIRED`)، کد رزرو، مشخصات مشتری (لینک به پرونده کاربر؛ شماره کامل فقط وقتی با `BAHAM_CUSTOMER_CONTACT` برگردد)، `policyVersion`، و بخش مالی + `cancellationPolicy` (فقط وقتی فیلدهای مالی در پاسخ وجود دارند — وابسته به دسترسی `FINANCE`).
   - **لغو یک رزرو (`1005:1292`–`1005:1295` — دسترسی `BAHAM_BOOKING_CANCEL_PREVIEW` و `BAHAM_BOOKING_CANCEL`):**
     - مرحله ۱: فراخوانی `bookings/cancel-preview` و نمایش دقیق جدول محاسبه (`cancellable`, `paidAmount`, `refundPercent`, `penaltyAmount`, `refundAmount`, `validUntil`).
     - مرحله ۲: فیلد الزامی `reason` (≤۱۰۰۰) + ارسال `bookings/cancel` با `expectedRefund: preview.refundAmount` (ریال). روی `409` (تغییر زمان/مبلغ — `1005:1293`) دوباره `cancel-preview` بگیرید و تأیید مجدد بخواهید.
   - **عودت دستی وجه به کیف پول (دسترسی `BAHAM_BOOKING_REFUND`):**
     - فرم مبلغ (ورودی تومان → ارسال ریال `1..100000000000`)، دلیل الزامی (`reason` ≤۱۰۰۰) و **`requestId` یکتا (UUID)** تولیدشده هنگام باز شدن مودال برای ایدمپوتنسی ← نمایش `refundedAmount` و `remaining` (`1005:1294`).
   - **جایگزینی رزرو لغوشده (دسترسی `BAHAM_BOOKING_REPLACE`):**
     - برای رزرو `CANCELLED`: انتخاب مشتری جایگزین (`customerId` از جستجوی مشتریان)، انتخاب `paymentMode` (`FREE` یا `WALLET`) و دلیل الزامی (`reason` ≤۱۰۰۰) ← انتقال به جزئیات رزرو جایگزین ایجادشده.

### خارج از دامنه (Non-Scope)
- لغو گروهی کل دورهمی یا یک محدوده (در تسک `03`).
- پرونده کامل مشتری و لیست سیاه (تسک `07`).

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
| `۰۷ / رزروها` (`1005:1288`) | `۰۷.۰۱ / فهرست رزروها` (`1005:1289`), `۰۷.۰۲ / جزئیات رزرو` (`1005:1290`), `۰۷.۰۳ / مهلت پرداخت` (`1005:1291`), `۰۷.۰۴ / لغو یک رزرو` (`1005:1292`), `۰۷.۰۵ / تغییر زمان و مبلغ` (`1005:1293`), `۰۷.۰۶ / اعتبار ثبت‌شده` (`1005:1294`), `۰۷.۰۷ / سابقهٔ لغو` (`1005:1295`) | `1005:1289`..`1005:1295` |
| `۰۳ / مدیریت دورهمی‌ها` | `۰۳.۰۳ / رزروهای برنامه` | `1005:1261` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `list` | `POST /api/v1/console/bookings/list` | `BAHAM_BOOKING_LIST` | `{ code?, search?, eventId?, areaId?, customerId?, cityId?, status?, fromDate?, toDate?, limit?, offset? }` | صفحه (`cellphone` پوشیده) |
| `get` | `POST /api/v1/console/bookings/get` | `BAHAM_BOOKING_GET` | `{ bookingId? }` یا `{ code? }` | رزرو + `policyVersion` (بخش مالی و `cancellationPolicy` فقط با دسترسی `FINANCE`، تماس کامل با `BAHAM_CUSTOMER_CONTACT`) |
| `cancelPreview` | `POST /api/v1/console/bookings/cancel-preview` | `BAHAM_BOOKING_CANCEL_PREVIEW` | `{ bookingId }` | `{ cancellable, paidAmount, refundPercent, penaltyPercent, penaltyAmount, alreadyRefunded, refundAmount, validUntil, destination, cancellationPolicy }` |
| `cancel` | `POST /api/v1/console/bookings/cancel` | `BAHAM_BOOKING_CANCEL` | `{ bookingId, reason (≤1000), expectedRefund (ریال) }` | `{ refundAmount, ... }` (`409` در تغییر مبلغ) |
| `refund` | `POST /api/v1/console/bookings/refund` | `BAHAM_BOOKING_REFUND` | `{ bookingId, amount (ریال), reason (≤1000), requestId (uuid) }` | `{ refundedAmount, remaining }` |
| `replace` | `POST /api/v1/console/bookings/replace` | `BAHAM_BOOKING_REPLACE` | `{ bookingId, customerId, paymentMode: 'FREE'\|'WALLET', reason (≤1000) }` | رزرو جایگزین |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **عودت دستی و جایگزینی رزرو:** در Figma فقط جریان لغو رزرو ترسیم شده، اما در API دو عملیات `bookings/refund` (با `requestId` ایدمپوتنت) و `bookings/replace` وجود دارد → هر دو اکشن با گیت `useAccess` در هدر جزئیات رزرو پیاده‌سازی شوند.
2. **نمای بدون دسترسی مالی:** اگر راهبر دسترسی `FINANCE` نداشته باشد، فیلدهای مالی در `bookings/get` نمی‌آیند → بخش مالی فقط در صورت وجود داده در پاسخ رندر شود (بدون نمایش `NaN` یا `۰ تومان` جعلی).

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `FilterRow`, `PageHeader`, `StatusBadge`, `DescriptionList`, `FormModal`, `ConfirmModal`, `CopyButton`, `PrimaryCallout`, `CurrencyAPI`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/bookings/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/bookings/index.ts` (فیلترهای فهرست و مودال‌های فعال).
- **ارگانیسم قابل استفاده مجدد:** `src/components/organism/bookings-table/index.tsx` (جدول رزروها با فیلتر پایه اختیاری `eventId`/`customerId` جهت استفاده در `/bookings` و تب رزروهای دورهمی `1005:1261`).
- **صفحات و روت‌ها:**
  - `src/components/page/bookings/` → `src/app/(dashboard)/bookings/page.tsx`
  - `src/components/page/booking-detail/` (شامل `components/cancel-booking-modal`, `components/refund-booking-modal`, `components/replace-booking-modal`) → `src/app/(dashboard)/bookings/[bookingId]/page.tsx`
  - اتصال `BookingsTable` به تب «رزروهای برنامه» در `src/components/page/event-detail/`.
- **تست واحد:** `src/tests/unit/services/bookings-console.test.ts` (تست هر ۶ endpoint، ارسال `expectedRefund` به ریال و ایدمپوتنسی `requestId` در `refund`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `bookings-console.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] پیش‌نمایش `cancel-preview` و مدیریت `409`، ارسال `requestId` ثابت در تلاش مجدد `refund` و رندر ایمن نبود بخش مالی بدون دسترسی `FINANCE` تایید شده باشند.
- [ ] تغییر وضعیت تسک `06` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
