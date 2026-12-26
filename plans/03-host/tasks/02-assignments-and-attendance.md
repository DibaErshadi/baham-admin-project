# تسک ۰۲ — برنامه‌های میزبانی، تأیید/انصراف و ثبت حضور و غیاب مهمان‌ها

- **شناسه تسک:** `host-02`
- **پیش‌نیازها:** `01-host-auth-and-account.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس مأموریت‌ها و حضور و غیاب میزبان (`src/services/api/assignments/`) شامل هر **۵ endpoint**.
2. **صفحه «برنامه‌های میزبانی من» (`/assignments` و `/` — تب اول نوار پایین `HostTemplate`):**
   - دو تب (`PrimaryTab`): «پیش رو» (`period: 'FUTURE'`, پیش‌فرض) و «گذشته» (`period: 'PAST'`).
   - لیست صفحه‌بندی‌شده (`limit`/`offset`) کارت‌های مأموریت (`assignments/list`) با نمایش عنوان دورهمی، تاریخ و ساعت جلالی (`DateAPI`), نوع مأموریت (`AREA` محدوده / `GROUP` میز)، نام محدوده/میز، نشانی یا حوالی، وضعیت تأیید میزبان و تعداد شرکت‌کنندگان.
   - دکمه `RefreshButton` برای تازه‌سازی سریع و حالات کامل بارگذاری (`PrimarySkeleton`)، خالی (`EmptyState`) و خطا (`ContentFailed`).
3. **صفحه جزئیات مأموریت (`/assignments/[type]/[assignmentId]`):**
   - فراخوانی `POST /api/v1/host/assignments/get` با `{ type: 'AREA' | 'GROUP', assignmentId }` (در `page.tsx` معتبر بودن `type` را چک کرده و در مقدار نامعتبر `notFound()` برگردانید).
   - **کارت اطلاعات برنامه:** عنوان، تاریخ/ساعت، نشانی دقیق، راهنمای حضور، لینک باز کردن نقشه (در صورت وجود مختصات)، وضعیت تأیید میزبان و شمارنده‌های سریع حضور (`کل مهمان‌ها`، `حاضر`، `غایب`، `ثبت‌نشده`).
   - **عملیات تأیید یا عدم امکان حضور میزبان:**
     - دکمه «تأیید حضور» → `ConfirmModal` ← `POST /api/v1/host/assignments/confirm` (`{ type, assignmentId }`).
     - دکمه «اعلام عدم امکان حضور» → شیت/مودال دریافت دلیل الزامی (`reason` ≤۱۰۰۰) ← `POST /api/v1/host/assignments/decline` (`{ type, assignmentId, reason }`).
   - **بخش ثبت و اصلاح سریع حضور و غیاب مهمان‌ها (`participants`):**
     - **حریم خصوصی:** شمارهٔ تماس مهمان‌ها در پاسخ API نیست — هرگز فیلد شماره تماس نسازید!
     - **جستجوی فوری کلاینت‌ساید** روی `participants` بر اساس **کد ورود (`code`)** یا **نام مهمان** + چیپ فیلتر سریع (`همه`, `ثبت‌نشده`, `حاضر`, `غایب`) برای چک‌این در چند ثانیه هنگام ورود مهمان‌ها.
     - روی هر ردیف مهمان: نمایش نام، کد ورود، وضعیت فعلی (`UNKNOWN`, `PRESENT`, `ABSENT`) و دو دکمه بزرگ لمسی `48px`: «حاضر» (`PRESENT`) و «غایب» (`ABSENT`).
     - **قانون حیاتی ثبت اولیه در برابر اصلاح حضور ثبت‌شده:**
       - وقتی وضعیت فعلی `UNKNOWN` است: کلیک روی «حاضر» یا «غایب» بلافاصله `POST /api/v1/host/assignments/attendance/set` را با `{ bookingId, attendance, version }` صدا می‌زند (بدون `reason`، با وضعیت loading اختصاصی روی همان ردیف تا میزبان بتواند سریع به نفر بعدی برود).
       - وقتی وضعیت فعلی از قبل `PRESENT` یا `ABSENT` ثبت شده است (**اصلاح حضور ثبت‌شده**): کلیک روی تغییر وضعیت (به وضعیت دیگر یا بازگشت به `UNKNOWN`) شیت/مودال دریافت **`reason` الزامی** (≤۱۰۰۰ کاراکتر) را باز می‌کند و سپس با `{ bookingId, attendance, version, reason }` ارسال می‌شود!
     - **مدیریت هم‌زمانی (`version` و `409`):** مقدار `version` هر مهمان دقیقاً از آخرین خواندن (`assignments/get` یا پاسخ قبلی `attendance/set`) ارسال شود؛ در صورت خطای `409` (مثلاً راهبر هم‌زمان حضور را در کنسول تغییر داده باشد)، پیام واضح تعارض نمایش داده شود و لیست `assignments/get` خودکار بارگذاری مجدد شود.

### خارج از دامنه (Non-Scope)
- ساخت یا ویرایش دورهمی، چیدمان میزها یا لغو رزرو مهمان‌ها (اختصاصی کنسول راهبری).
- تماس تلفنی یا چت با مهمان‌ها.

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع الگوی UI در Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **دستور صریح برای Claude:** از این Node IDها صرفاً به عنوان الگوی بصری کامپوننت‌ها و جریان اصلاح حضور استفاده کن.

| الگوی بصری مرجع | صفحه | Node ID |
|---|---|---|
| کامپوننت‌های `Booking/Ticket`, `Status/Badge`, `Overlay/Sheet`, `Overlay/Dialog` | `64:421` | `69:233`, `68:281`, `70:258`, `70:208` |
| الگوی جریان ثبت و اصلاح حضور با دلیل (اقتباس‌شده به موبایل) | `926:20029` | `1005:1262`, `1005:1263`, `1014:8423`, `1014:8424` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-host.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی و خطاها |
|---|---|---|---|---|
| `list` | `POST /api/v1/host/assignments/list` | `{ period?: 'FUTURE' \| 'PAST', limit?, offset? }` | `{ total, limit, offset, items }` | برنامه‌های میزبانی من |
| `get` | `POST /api/v1/host/assignments/get` | `{ type: 'AREA' \| 'GROUP', assignmentId: uuid }` | برنامه + `participants` (بدون شماره تماس مهمان‌ها) | `404` اگر خارج از دامنه میزبان باشد |
| `confirm` | `POST /api/v1/host/assignments/confirm` | `{ type: 'AREA' \| 'GROUP', assignmentId: uuid }` | برنامه | تأیید حضور میزبان |
| `decline` | `POST /api/v1/host/assignments/decline` | `{ type: 'AREA' \| 'GROUP', assignmentId: uuid, reason: string (≤1000) }` | برنامه | اعلام عدم امکان حضور (`reason` الزامی) |
| `setAttendance` | `POST /api/v1/host/assignments/attendance/set` | `{ bookingId: uuid, attendance: 'PRESENT' \| 'ABSENT' \| 'UNKNOWN', version: int (0..1000000), reason?: string (≤1000) }` | `{ bookingId, attendance, version }` | **اصلاح حضور ثبت‌شده به `reason` نیاز دارد**؛ `version` از آخرین خواندن؛ `409` در تعارض هم‌زمان → بارگذاری دوباره |

---

## ۵. نکات پیاده‌سازی و جلوگیری از خطای هم‌زمانی

1. **جداسازی pending به ازای هر ردیف (`bookingId`):** هنگام ثبت سریع حضور مهمان‌ها، یک `Set`/map محلی از `bookingId`های در حال ارسال (در ref یا local state، نه Zustand با `Set`!) نگه دارید تا کلیک روی مهمان اول، کل لیست را قفل نکند اما از دابل‌کلیک روی همان ردیف جلوگیری شود.
2. **invalidate تمیز پس از `setAttendance`:** پس از پاسخ موفق، `assignments.get` را invalidate کنید تا `version` و شمارنده‌ها همیشه با سرور همگام باشند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryTab`, `PrimaryCard`, `StatusBadge`, `SearchInput`, `PrimaryButton`, `PrimaryDrawer`, `ConfirmModal`, `PrimaryCallout`, `RefreshButton`, `EmptyState`, `ContentFailed`, `PrimarySkeleton`, `DateAPI` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/assignments/{type,model,endpoints,index}.ts` (شامل برچسب‌ها و `attendanceTone` در `model.ts`) + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/host-assignments/index.ts` (فقط تب فعال `period: 'FUTURE' | 'PAST'`).
- **صفحات و روت‌ها (`src/app/(host)/`):**
  - `src/components/page/host-assignments/` → `src/app/(host)/assignments/page.tsx` و `src/app/(host)/page.tsx` (redirect به `paths.assignments()` یا رندر مستقیم `HostAssignments`)
  - `src/components/page/host-assignment-detail/` (شامل `components/assignment-header-card`, `components/decline-sheet`, `components/participants-checkin-list`, `components/edit-attendance-sheet`) → `src/app/(host)/assignments/[type]/[assignmentId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/host-assignments.test.ts` (تست هر ۵ endpoint و تابع خالص تشخیص نیاز به `reason` هنگام تغییر از `PRESENT`/`ABSENT`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` کامل سبز باشد (کل پروژه به عنوان آخرین تسک پنل میزبان!).
- [ ] `pnpm test` کامل سبز باشد (شامل `host-assignments.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] الزام `reason` هنگام اصلاح حضور ثبت‌شده، مدیریت `409` با بارگذاری دوباره، جستجوی سریع کد ورود روی مهمان‌ها و نبود هرگونه شماره تماس مهمان در UI تایید شده باشند.
- [ ] تغییر وضعیت تسک `02` در `plans/03-host/MASTER-PLAN.md` به `DONE` (تکمیل کل پک `03-host`!).
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
