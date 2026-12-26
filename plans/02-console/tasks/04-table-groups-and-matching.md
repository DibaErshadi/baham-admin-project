# تسک ۰۴ — چیدمان میزها، پیشنهاد هوشمند، جابه‌جایی و تأیید پیش‌نمایش‌دار

- **شناسه تسک:** `console-04`
- **پیش‌نیازها:** `02-events-list-wizard-and-areas.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس کامل میزها (`src/services/api/groups/`) شامل هر **۱۳ endpoint**.
2. **صفحه/استودیوی چیدمان میزهای یک دورهمی (`/events/[eventId]/groups` — متصل از تب «میزها» در جزئیات دورهمی و از `tableAlerts` داشبورد):**
   - انتخابگر محدوده (`areas` از `groups/list`) با نمایش شمارنده‌های دقیق هر محدوده: `confirmed`, `approved`, `draft`, `ungrouped` (`approved + draft + ungrouped = confirmed`), `approvedGroups`, `changingGroups`, `isComplete`.
   - **ستون شرکت‌کنندگان (`groups/participants`):** فیلتر `ungroupedOnly`، نمایش سن، جنسیت، `tableStatus` (`NONE`, `DRAFT`, `APPROVED`, `CHANGING`)، میز پیش‌نویس (`groupTitle`) و میز تأییدشده (`approvedGroupTitle`). نمایش `answers` و `traits` **فقط** وقتی وجود دارند (با گیت `BAHAM_CUSTOMER_GET` + `BAHAM_CUSTOMER_ANSWERS`).
   - **پیشنهاد خودکار میزها (`groups/suggest` + `groups/apply`):**
     - فرم پارامترها: `groupSize` (۲..۱۰۰)، `genderMode` (`MIXED`, `SAME_GENDER`, `BALANCED`)، `maxAgeGap` (۱..۱۰۰).
     - نمایش پیش‌نمایش غیرذخیره‌شده: میزهای پیش‌نویس موجود که جای خالی‌شان پر می‌شود (دارای `groupId` و `version`) + میزهای تازه پیشنهادی + `averageAge`, `females`, `males`, فهرست `ungrouped`، و **هشدار پررنگ `smokeConflict === true`** («متقاضی فضای بدون دود ناچار کنار فرد سیگاری افتاده است»).
     - دکمه «اعمال پیش‌نویس» → `POST /api/v1/console/groups/apply` با ساختار درست (`{ groupId, version, bookingIds }` برای میز موجود و `{ title, capacity?, ..., bookingIds }` برای میز تازه).
   - **کارت‌های میز و عملیات دستی (`groups/list`):**
     - نمایش بج ۵ وضعیت رسمی میز: `DRAFT` (پیش‌نویس)، `APPROVED` (نهایی)، `EDITING` (تأییدشده با تغییر تأییدنشده — یادآوری: عضو شمارهٔ قبلی را می‌بیند)، `WAITING` (منتظر تأیید میزهای مرتبط)، `REVIEW` (پس از تأیید، رزروی لغو شده — نیازمند بازبینی و تأیید مجدد).
     - نمایش `members` (با نشان `pending` برای تغییرات تأییدنشده) و بخش `leaving` (افرادی که می‌روند و `toTitle`).
     - عملیات مجوزدار: ایجاد میز پیش‌نویس (`groups/create`), ویرایش میز (`groups/update` با `version` و هشدار اینکه تغییر نشانی اعلام‌شده همان لحظه پیام می‌دهد و شمارهٔ تازه تأیید می‌خواهد), حذف میز بدون عضو (`groups/delete` با `ConfirmModal`), انتساب/انتقال (`groups/assign` با `version`), بازگشت به بدون میز (`groups/unassign` با توضیح «رزرو لغو نمی‌شود»), تعویض دونفره (`groups/swap` با `version` و `otherVersion`), انصراف از تغییرات تأییدنشده یک میز تأییدشده (`groups/discard` با `version`).
   - **تأیید میز با الگوی «پیش‌نمایش و سپس تأیید» (`groups/approve-preview` ← `groups/approve`):**
     - نمایش `memberCount`, `emptySeats`, `affected` (تعداد بلیت‌هایی که شماره‌شان عوض می‌شود)، `waitingFor: [{ groupId, title }]`، و وضعیت ارسال پیام (`addressPublishedAt` مقدار دارد → پیامک و اعلان فوری می‌رود؛ وگرنه هنگام انتشار نشانی اعلام می‌شود).
     - پس از `groups/approve` با `{ groupId, version }`: نمایش نتیجه (`applied`, `notified`؛ اگر `applied === false` نمایش واضح میزهای `waitingFor` که باید تأیید شوند).
     - مدیریت `409` (نشانی ثبت نشده، میز خالی، فرد بدون مقصد، یا نسخه قدیمی) با بازخوانی فهرست (`groups/list` + `participants`).

### خارج از دامنه (Non-Scope)
- تغییر در جزئیات ایونت یا عملیات لغو/حضور (تسک‌های `02` و `03`).
- کتابخانه Drag-and-Drop سنگین خارجی (انتخاب چندتایی + مودال/منوی انتساب و تعویض بسیار دقیق‌تر، دسترس‌پذیرتر و کم‌خطاتر برای نسخه `version` است).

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

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **توضیح شفاف:** چیدمان میزها (`groups/*`) در صفحه `926:20029` اسکرین اختصاصی ندارد؛ دقیقاً با کامپوننت‌های دسکتاپ `1004:1973` (صفحه `64:421`) و الگوی حالات مشترک `1005:1382` (`926:20029`) ساخته شود.

| مرجع Figma | Node ID | کاربرد |
|---|---|---|
| `۲۰ / پنل مدیریت · دسکتاپ` (`64:421`) | `1004:1973` | هدر صفحه، تب‌ها، فیلدها، برچسب‌ها و کارت‌های داده |
| `۰۳.۰۲ / مشخصات دورهمی` (`926:20029`) | `1005:1260` | هماهنگی هدر و تب‌های داخلی دورهمی |
| `۱۹.۰۹ / تعارض نسخه` (`926:20029`) | `1005:1391` | الگوی واکنش به خطای `409` نسخه میز |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

همهٔ ۱۳ endpoint زیر با `POST` JSON:

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `participants` | `POST /api/v1/console/groups/participants` | `BAHAM_GROUP_PARTICIPANTS` | `{ eventId, areaId?, ungroupedOnly? }` | `{ items }` با `tableStatus`, `groupId/Title`, `approvedGroupId/Title` (+ `answers`/`traits` با دسترسی) |
| `suggest` | `POST /api/v1/console/groups/suggest` | `BAHAM_GROUP_SUGGEST` | `{ areaId, groupSize?, genderMode?, maxAgeGap? }` | `{ groups: [{ groupId?, title?, version?, members, averageAge, females, males, smokeConflict }], ungrouped }` |
| `apply` | `POST /api/v1/console/groups/apply` | `BAHAM_GROUP_APPLY` | `{ areaId, groups: [...] }` | `{ items }` |
| `list` | `POST /api/v1/console/groups/list` | `BAHAM_GROUP_LIST` | `{ eventId, areaId? }` | `{ items, areas: [{ areaId, areaTitle, confirmed, approved, draft, ungrouped, approvedGroups, changingGroups, isComplete }] }` |
| `create` | `POST /api/v1/console/groups/create` | `BAHAM_GROUP_CREATE` | `{ areaId, title, capacity, venueName?, address?, latitude?, longitude?, visitGuide?, hostId?, hostPersonId? }` | گروه |
| `update` | `POST /api/v1/console/groups/update` | `BAHAM_GROUP_UPDATE` | `{ groupId, version, title, capacity, ... }` | گروه (`409` در نسخه قدیمی) |
| `delete` | `POST /api/v1/console/groups/delete` | `BAHAM_GROUP_DELETE` | `{ groupId }` (فقط بدون عضو) | `{}` |
| `assign` | `POST /api/v1/console/groups/assign` | `BAHAM_GROUP_ASSIGN` | `{ groupId, version, bookingIds }` | گروه |
| `unassign` | `POST /api/v1/console/groups/unassign` | `BAHAM_GROUP_UNASSIGN` | `{ bookingIds }` | `{ count }` |
| `swap` | `POST /api/v1/console/groups/swap` | `BAHAM_GROUP_ASSIGN` | `{ bookingId, version, otherBookingId, otherVersion }` | `{ items }` (دو میز) |
| `discard` | `POST /api/v1/console/groups/discard` | `BAHAM_GROUP_ASSIGN` | `{ groupId, version }` | گروه |
| `approvePreview` | `POST /api/v1/console/groups/approve-preview` | `BAHAM_GROUP_APPROVE` | `{ groupId }` | `{ groupId, version, memberCount, emptySeats, affected, waitingFor, addressPublishedAt, addressPublishAt }` |
| `approve` | `POST /api/v1/console/groups/approve` | `BAHAM_GROUP_APPROVE` | `{ groupId, version }` | پیش‌نمایش + `{ applied, notified, group }` (`409` در نقص نشانی/میز خالی/نسخه قدیمی) |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **نبود طراحی اختصاصی در Figma:** این ماژول پیچیده‌ترین جریان عملیاتی بک‌اند است و باید کاملاً شفاف (دو پنل کنار هم: فهرست بدون‌میزها در راست + گرید کارت میزها در چپ + نوار خلاصه شمارنده‌های محدوده در بالا) با کامپوننت‌های دیزاین‌سیستم ساخته شود.
2. **همگام‌سازی `version`:** پس از **هر** mutation موفق (`assign`, `unassign`, `swap`, `discard`, `update`, `apply`, `approve`) هر دو کلید `groups.list` و `groups.participants` را invalidate کنید تا `version` میزها همیشه تازه بماند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`, `PageHeader`, `StatusBadge`, `PrimaryCallout`, `FormModal`, `ConfirmModal`, `PrimarySelect`, `PrimaryCheckbox`, `BulkActionBar`, `VersionConflictBanner`, `useAccess` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/groups/{type,model,endpoints,index}.ts` (نگاشت ۵ وضعیت میز و ۴ وضعیت `tableStatus` در `model.ts`) + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/event-groups/index.ts` (محدوده انتخابی `selectedAreaId`، `selectedBookingIds` برای انتساب گروهی، حالت `swapFirstBooking`، و مودال‌های باز).
- **صفحه و روت:**
  - `src/components/page/event-groups/` (شامل `components/area-summary-bar`, `components/participants-panel`, `components/group-card`, `components/suggest-modal`, `components/group-form-modal`, `components/approve-group-modal`, `components/swap-modal`)
  - `src/app/(dashboard)/events/[eventId]/groups/page.tsx`
- **تست واحد:** `src/tests/unit/services/groups.test.ts` (تست هر ۱۳ endpoint و ساخت payload `apply` برای میز موجود در برابر میز تازه).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `groups.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] هشدار `smokeConflict` در `suggest`، جریان `approve-preview` ← `approve` (شامل `applied: false` و `waitingFor`)، و مدیریت `409` روی نسخه میز کامل کار کنند.
- [ ] تغییر وضعیت تسک `04` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
