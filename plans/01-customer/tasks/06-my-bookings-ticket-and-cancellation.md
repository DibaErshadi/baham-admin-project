# تسک ۰۶ — رزروهای من، بلیت قطعی، انتشار نشانی و لغو رزرو

- **شناسه تسک:** `customer-06`
- **پیش‌نیازها:** `05-booking-checkout-and-payment-result.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. تکمیل سرویس `src/services/api/bookings/` با اکشن‌های `list`، `cancelPreview` و `cancel`.
2. **صفحه «رزروهای من»** (`/bookings` — تب دوم نوار پایین `CustomerTemplate`):
   - بنر/کارت بالای فهرست برای موارد پیگیری پرداخت (`phase=PAYMENT_FOLLOW_UP` با اولویت `paymentFollowUp` برابر `UNKNOWN` و `REVIEW` در بالا — با متن هشدار «دوباره پرداخت نکن» و `bookingId` به‌جای `code`).
   - تب‌های وضعیت (`PrimaryTab`): «پیش رو» (`NOT_STARTED` / `STARTED`)، «گذشته» (`FINISHED`)، «لغوشده» (`CANCELLED`) و «نیازمند پیگیری» (`PAYMENT_FOLLOW_UP`).
   - حالات خالی برای هر ۳ تب (`285:2466`)، بارگذاری و خطای دریافت، و صفحه‌بندی (`limit`/`offset`).
3. **صفحه جزئیات بلیت و اطلاعات حضور** (`/bookings/[bookingId]`):
   - **بلیت پیش از انتشار نشانی (`addressPublishedAt === null`):** نمایش حوالی (`vicinity`)، بازهٔ اعلام نشانی (`addressWindowFrom` تا `addressWindowTo` — ۷۲ تا ۲۴ ساعت قبل از شروع)، حالت تأخیر در اعلام محل (`1222:15913`)، و پیام میز: «شماره میزت بعداً روی همین بلیت اعلام می‌شه» وقتی `groupTitle === null`.
   - **بلیت پس از انتشار نشانی (`CONFIRMED` و `addressPublishedAt !== null`):** نمایش کد ورود (`code` + `CopyButton`)، نشانی دقیق، شمارهٔ میز (`groupTitle`)، نام میزبان، راهنما و دکمه «نمایش روی نقشه» (باز کردن لینک نقشه با مختصات یا حالت «نقشه در دسترس نیست» `842:14665` اگر مختصات نبود)، شیت/صفحه «راهنمای حضور» (`285:2420`)، `tips` و `sideCost`/`sideCostAmount` زمان خرید.
   - **تغییرات بلیت (دفاعی):** بنر تغییر نشانی/ساعت/راهنما/میز و شیت «سابقهٔ تغییرات» (`1222:16018`) در صورتی که آرایهٔ تغییرات در پاسخ موجود باشد (بدون فرض الزامی فیلد ناموجود).
   - **رزرو لغوشده توسط برگزارکننده (`842:15153`):** نمایش `cancelReason` (در صورت غیرخالی بودن)، وضعیت عودت و لینک به کیف پول و پشتیبانی.
   - لینک‌های عملیاتی روی بلیت: «پشتیبانی» (با `bookingId` متصل به تسک `11`)، «جزئیات دورهمی»، «لغو رزرو» (برای رزرو فعال) و «ثبت بازخورد» (برای رزرو گذشته — متصل به تسک `09`).
4. **جریان کامل لغو رزرو و بازگشت وجه:**
   - مرحله ۱: فراخوانی `bookings/cancel-preview` و نمایش دقیق جدول محاسبه: بهای بلیت (`paidAmount`)، درصد بازگشت (`refundPercent`)، مبلغ کسرشده (`penaltyAmount` / `penaltyPercent`)، مبلغ بازگشتی (`refundAmount`)، `alreadyRefunded`، مقصد عودت (`destination`) و سیاست لغو.
   - **قانون حیاتی `cancellable === false`:** دکمهٔ لغو غیرفعال شود و حالت «پایان مهلت لغو» (`842:15021`) نمایش داده شود (این با `refundAmount === 0` ولی `cancellable === true` فرق دارد — حالت `842:14954` لغو بدون بازگشت وجه را جداگانه هندل کن!).
   - **قانون حیاتی `validUntil`:** اگر زمان تأیید از `validUntil` گذشت، خودکار `cancel-preview` تازه گرفته شود و کاربر دوباره تأیید کند.
   - مرحله ۲: دیالوگ تأیید نهایی (`842:15075`) با فیلد اختیاری `reason` (≤۱۰۰۰) و فراخوانی `bookings/cancel` با `expectedRefund: preview.refundAmount` (ریال).
   - **مدیریت `409` (تغییر مبلغ لغو — `842:14887`):** رزرو لغو نشده است؛ دوباره `cancel-preview` بگیرید و عدد تازه را نشان دهید.
   - مدیریت `alreadyCancelled === true` (تکرار ایدمپوتنت) و نمایش رسید واریز به کیف پول (`842:15220` / `842:15287`) + invalidate لیست رزروها و کیف پول.

### خارج از دامنه (Non-Scope)
- فرم ثبت امتیاز و نظرسنجی رزرو گذشته (تسک `09`).
- ثبت تیکت پشتیبانی (تسک `11`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۳ / رزروهای من و حضور` (`842:14299`) | `۰۱ / فهرست رزروها و پیگیری پرداخت` | `842:14300` |
| `۱۳` | `۰۲ / بلیت قطعی` | `842:14385` |
| `۱۳` | `۰۳ / اطلاعات حضور` | `285:2420` |
| `۱۳.۱ / تغییرات بلیت و نقشه` (`871:19663`) | `۰۱ / تغییر نشانی` (`842:14455`), `۰۲ / تغییر ساعت` (`842:14525`), `۰۳ / تغییر راهنما` (`842:14595`), `۰۴ / نقشه در دسترس نیست` (`842:14665`) | `842:14455` |
| `۱۳.۲ / فهرست خالی رزروها` (`285:2465`) | `۰۱ / رزروهای خالی / سه تب` | `285:2466` |
| `۱۳.۳ / انتشار نشانی و اعلام میز` (`1222:15877`) | `۰۱ / پیش از انتشار نشانی` (`1222:15878`), `۰۲ / تأخیر در اعلام محل` (`1222:15913`), `۰۳ / نشانی منتشر شده، میز در انتظار` (`1222:15948`), `۰۴ / تغییر میز` (`1222:15983`), `۰۵ / سابقهٔ تغییرات` (`1222:16018`) | `1222:15878` |
| `۱۶ / لغو رزرو و بازگشت وجه` (`842:14819`) | `۰۱ / محاسبهٔ مبلغ لغو` (`842:14820`), `۰۲ / تأیید نهایی لغو` (`842:15075`), `۰۳ / رسید در حال پردازش` (`842:15220`), `۰۴ / واریز به کیف پول` (`842:15287`) | `842:14820` |
| `۱۶.۱ / تغییر مبلغ، پایان مهلت و لغو` (`284:1916`) | `۰۱ / تغییر مبلغ لغو` (`842:14887`), `۰۲ / لغو بدون بازگشت وجه` (`842:14954`), `۰۳ / رزرو لغوشده بدون بازگشت وجه` (`284:2055`), `۰۴ / پایان مهلت لغو` (`842:15021`), `۰۵ / لغو توسط برگزارکننده` (`842:15153`) | `842:14887` |
| کامپوننت‌های `64:421` | `Booking/Ticket` (`69:233`), `Booking/Entry code` (`282:1014`), `Overlay/Dialog` (`70:208`) | `69:233` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی و خطاها |
|---|---|---|---|---|
| `list` | `POST /api/v1/customer/bookings/list` | `{ phase?: 'NOT_STARTED' \| 'STARTED' \| 'FINISHED' \| 'CANCELLED' \| 'PAYMENT_FOLLOW_UP', limit?, offset? }` | `{ total, limit, offset, items }` با `phase`, `paymentFollowUp`, `groupTitle` | موارد `UNKNOWN` و `REVIEW` بالای فهرست‌اند؛ در `PAYMENT_FOLLOW_UP` مقدار `code` و نشانی `null` است |
| `get` | `POST /api/v1/customer/bookings/get` | `{ bookingId: uuid }` | رزرو کامل: `vicinity`, `tips`, `sideCost`, `sideCostAmount`, `addressPublishedAt`, `addressWindowFrom`, `addressWindowTo`, `cancelReason`, و پس از انتشار برای `CONFIRMED`: نشانی، مختصات، راهنما، `groupTitle`, نام میزبان | `404` اگر خارج از دامنه کاربر باشد |
| `cancelPreview` | `POST /api/v1/customer/bookings/cancel-preview` | `{ bookingId: uuid }` | `{ cancellable, paidAmount, refundPercent, penaltyPercent, penaltyAmount, alreadyRefunded, refundAmount, validUntil, destination, cancellationPolicy }` | `cancellable=false` → غیرفعال کردن دکمه لغو؛ پایان `validUntil` → پیش‌نمایش تازه |
| `cancel` | `POST /api/v1/customer/bookings/cancel` | `{ bookingId: uuid, reason?: string (≤1000), expectedRefund: int (ریال) }` | `{ refundAmount, alreadyCancelled?, ... }` | `409` تغییر مبلغ بدون لغو رزرو → پیش‌نمایش تازه بگیرید؛ تکرار همان لغو `alreadyCancelled: true` برمی‌گرداند |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **سابقهٔ تغییرات (`1222:16018`):** در `api-customer.md` فیلد آرایه تغییرات مستند نشده → به‌صورت دفاعی رندر شود؛ اگر در پاسخ نبود دکمه «سابقهٔ تغییرات» نمایش داده نشود.
2. **دلیل لغو (`reason`):** API فیلد اختیاری `reason` دارد که در دیالوگ `842:15075` نیست → یک `textarea` اختیاری سبک در شیت/دیالوگ تأیید نهایی لغو قرار گیرد.
3. **کد سفارش در `PAYMENT_FOLLOW_UP`:** هنگام `code === null` از `bookingId` کوتاه‌شده + `CopyButton` استفاده شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryTab`، `PrimaryCard`، `StatusBadge`، `CopyButton`، `PrimaryCallout`، `PrimaryDrawer`، `ConfirmModal`، `EmptyState`، `ContentFailed`، `PrimarySkeleton`، `CurrencyAPI`، `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس (تکمیل):** `src/services/api/bookings/{type,model,endpoints}.ts` (افزودن `list`, `cancelPreview`, `cancel` و نگاشت `phaseTone`, `followUpTone` در `model.ts`).
- **استور UI:** `src/zustand/page/my-bookings/index.ts` (فقط تب فعال و مودال/شیت لغو انتخاب‌شده).
- **صفحات و روت‌ها (`src/app/(customer)/bookings/`):**
  - `src/components/page/my-bookings/` → `src/app/(customer)/bookings/page.tsx`
  - `src/components/page/booking-detail/` (شامل `components/ticket-card`, `components/attendance-guide-sheet`, `components/cancel-flow-sheet`, `components/changes-history-sheet`) → `src/app/(customer)/bookings/[bookingId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/bookings-manage.test.ts` (تست `list`, `cancelPreview`, بررسی `validUntil` و ارسال `expectedRefund` به ریال).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `bookings-manage.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] تفکیک کامل بین `cancellable=false` و `refundAmount=0`، بررسی `validUntil` و مدیریت `409` در لغو رزرو پیاده‌سازی شده باشد.
- [ ] تغییر وضعیت تسک `06` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
