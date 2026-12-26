# تسک ۰۳ — عملیات پس از انتشار دورهمی، حضور و غیاب و نتایج نظرسنجی

- **شناسه تسک:** `console-03`
- **پیش‌نیازها:** `02-events-list-wizard-and-areas.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. تکمیل سرویس `src/services/api/events/` با `setSales` و `areasSetCapacityClosed` + ساخت سرویس‌های `src/services/api/event-operations/` (۶ endpoint)، `src/services/api/attendance/` (۲ endpoint) و `src/services/api/surveys/` (۱ endpoint).
2. **توقف و ازسرگیری پذیرش کل ایونت و یک محدوده (`1005:1275`–`1005:1277`):**
   - `events/set-sales` (`stopped: true` با `reason` الزامی؛ `stopped: false` برای ازسرگیری با یادآوری اینکه توقف جداگانهٔ محدوده‌ها برداشته نمی‌شود و سفارش موقت معتبر تا پایان مهلتش قابل پرداخت است).
   - `events/areas/set-capacity-closed` (`closed: true` با `reason` الزامی / `closed: false` بازگشایی) با تفکیک بصری `isFull` (تکمیل واقعی) از `capacityClosed` (بسته‌شده توسط راهبر).
3. **الگوی اجباری «پیش‌نمایش و سپس تأیید» برای تغییر زمان یا محل (`1005:1278`–`1005:1279`):**
   - مرحله ۱: فرم تغییر (`startsAt`, `endsAt` و یا برای یک `areaId`: `address`, `latitude`, `longitude`, `visitGuide`, `vicinity`) → `POST /api/v1/console/event-operations/change-preview`.
   - مرحله ۲: نمایش `changes`، تعداد افراد متأثر (`affectedCount`)، `conflicts` (تداخل میزبان/مشتری) و `version` + دریافت فیلد الزامی `reason` (≤۱۰۰۰) → `POST /api/v1/console/event-operations/change` با همان `version` و `expectedAffected: preview.affectedCount`.
   - **مدیریت `409`:** اگر در این فاصله داده تغییر کرد، هرگز خودکار تکرار نکنید؛ `change-preview` تازه بگیرید و تأیید مجدد بخواهید.
4. **الگوی اجباری «پیش‌نمایش و سپس تأیید» برای لغو کل ایونت یا یک محدوده (`1005:1280`–`1005:1281`):**
   - مرحله ۱: `POST /api/v1/console/event-operations/cancel-preview` (`areaId` اختیاری؛ خطای `409` روی آخرین محدوده فعال → راهنمایی به لغو کل ایونت).
   - نمایش خلاصهٔ مالی دقیق (به تومان): `affectedCount`، `paidTotal`، `refundTotal` (بر اساس نرخ برگزارکننده در نسخه پذیرفته‌شده هر رزرو) و `heldCount`.
   - مرحله ۲: فرم `reason` (الزامی داخلی، ≤۱۰۰۰) و `publicReason` (اختیاری ≤۵۰۰ — با توضیح اینکه خریداران در رزرو و در لغو کل ایونت در صفحه عمومی می‌بینند) → `POST /api/v1/console/event-operations/cancel` با `version` و `expectedAffected`.
   - **پیگیری عودت‌های لغو و تلاش دوباره:** نمایش وضعیت عودت هر رزرو (`event-operations/cancel-status`: `PENDING`, `CREDITED`, `FAILED`) + دکمه «تلاش دوباره برای عودت‌های ناموفق» (`event-operations/retry-refunds`) وقتی مورد `FAILED` وجود دارد.
5. **تب حضور و غیاب درون جزئیات دورهمی (`1005:1262`–`1014:8424`):**
   - فهرست `POST /api/v1/console/attendance/list` با فیلتر `areaId`، `groupId` و جستجوی سریع `code` + کارت خلاصه `summary`.
   - ثبت یا اصلاح وضعیت هر شرکت‌کننده (`PRESENT`, `ABSENT`, `UNKNOWN`) با `POST /api/v1/console/attendance/set` همراه با `version` و `reason` (هنگام اصلاح حضور ثبت‌شده `1005:1263` / `1014:8424`) + مدیریت `409` تعارض نسخه.
6. **تب نتایج نظرسنجی در جزئیات دورهمی:**
   - خواندن `POST /api/v1/console/surveys/results` (دسترسی `BAHAM_SURVEY_RESULTS`) با نمایش `averageScore`, `count`, جدول صفحه‌بندی‌شده `ratings` و خلاصه `participants`.

### خارج از دامنه (Non-Scope)
- چیدمان میزها `groups/*` (تسک `04`).
- مدیریت کل رزروهای سیستم و لغو تکی یک رزرو (تسک `06`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `926:20029`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۳ / مدیریت دورهمی‌ها` (`1005:1258`) | `۰۳.۰۳ / رزروهای برنامه` (`1005:1261`), `۰۳.۰۴ / حضور و غیاب` (`1005:1262`), `۰۳.۰۵ / اصلاح حضور` (`1005:1263`), `۰۳.۰۶ / ثبت حضور` (`1005:1264`), `۰۳.۰۷ / غیبت ثبت‌شده` (`1014:8423`), `۰۳.۰۸ / اصلاح حضور ثبت‌شده` (`1014:8424`) | `1005:1262`, `1005:1263`, `1014:8423` |
| `۰۵ / تغییر و لغو دورهمی` (`1005:1274`) | `۰۵.۰۱ / توقف رزرو` (`1005:1275`), `۰۵.۰۲ / توقف پذیرش` (`1005:1276`), `۰۵.۰۳ / ازسرگیری` (`1005:1277`), `۰۵.۰۴ / تغییر زمان و مکان` (`1005:1278`), `۰۵.۰۵ / نتیجهٔ تغییر` (`1005:1279`), `۰۵.۰۶ / لغو دورهمی` (`1005:1280`), `۰۵.۰۷ / نتیجهٔ گروهی` (`1005:1281`) | `1005:1275`..`1005:1281` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `events.setSales` | `POST /api/v1/console/events/set-sales` | `BAHAM_EVENT_SET_SALES` | `{ eventId, stopped, reason? (الزامی در توقف) }` | `{}` |
| `events.areasSetCapacityClosed` | `POST /api/v1/console/events/areas/set-capacity-closed` | `BAHAM_EVENT_AREA_CLOSE` | `{ areaId, closed, reason? (الزامی در توقف) }` | `{}` |
| `eventOps.changePreview` | `POST /api/v1/console/event-operations/change-preview` | `BAHAM_EVENT_OP_CHANGE_PREVIEW` | `{ eventId, startsAt?, endsAt?, areaId?, address?, latitude?, longitude?, visitGuide?, vicinity? }` | `{ version, affectedCount, changes, conflicts }` |
| `eventOps.change` | `POST /api/v1/console/event-operations/change` | `BAHAM_EVENT_OP_CHANGE` | `{ eventId, version, expectedAffected, reason, ...همان فیلدها }` | `{ eventId, version, affectedCount }` (`409` در تغییر هم‌زمان) |
| `eventOps.cancelPreview` | `POST /api/v1/console/event-operations/cancel-preview` | `BAHAM_EVENT_OP_CANCEL_PREVIEW` | `{ eventId, areaId? }` (`409` در آخرین محدوده فعال) | `{ version, affectedCount, paidTotal, refundTotal, heldCount }` |
| `eventOps.cancel` | `POST /api/v1/console/event-operations/cancel` | `BAHAM_EVENT_OP_CANCEL` | `{ eventId, areaId?, version, expectedAffected, reason, publicReason? }` | وضعیت عودت‌ها (`409` در تکرار یا تغییر نسخه) |
| `eventOps.cancelStatus` | `POST /api/v1/console/event-operations/cancel-status` | `BAHAM_EVENT_OP_CANCEL_STATUS` | `{ eventId, areaId? }` | `{ eventId, areaId, summary, items }` |
| `eventOps.retryRefunds` | `POST /api/v1/console/event-operations/retry-refunds` | `BAHAM_EVENT_OP_RETRY_REFUND` | `{ eventId }` | وضعیت عودت‌ها |
| `attendance.list` | `POST /api/v1/console/attendance/list` | `BAHAM_ATTENDANCE_LIST` | `{ eventId, areaId?, groupId?, code? }` | `{ summary, items }` |
| `attendance.set` | `POST /api/v1/console/attendance/set` | `BAHAM_ATTENDANCE_SET` | `{ bookingId, attendance: 'PRESENT'\|'ABSENT'\|'UNKNOWN', version, reason? }` | `{ bookingId, attendance, version }` |
| `surveys.results` | `POST /api/v1/console/surveys/results` | `BAHAM_SURVEY_RESULTS` | `{ eventId, limit?, offset? }` | `{ averageScore, count, ratings (صفحه), participants }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **لغو تک‌محدوده و `publicReason`:** در Figma بیشتر لغو کل دورهمی نشان داده شده؛ در API امکان لغو یک `areaId` (به‌جز آخرین محدوده فعال که `409` می‌دهد) و فیلد `publicReason` جدا از `reason` داخلی وجود دارد → در مودال لغو انتخاب دامنه (کل دورهمی یا یک محدوده) و هر دو فیلد دلیل داخلی و عمومی پیاده‌سازی شوند.
2. **تضمین `version` و `expectedAffected`:** هر تغییر در فرم تغییر زمان/محل پس از گرفتن `change-preview` باید پیش‌نمایش قبلی را باطل کند تا `expectedAffected` قدیمی ارسال نشود!

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `FormModal`, `ConfirmModal`, `PrimaryCallout`, `StatusBadge`, `StatCard`, `VersionConflictBanner`, `CurrencyAPI`, `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - تکمیل `src/services/api/events/{endpoints,type}.ts` (`setSales`, `areasSetCapacityClosed`)
  - `src/services/api/event-operations/{type,model,endpoints,index}.ts`
  - `src/services/api/attendance/{type,model,endpoints,index}.ts`
  - `src/services/api/surveys/{type,endpoints,index}.ts`
  - ثبت در `src/services/api/index.ts`.
- **زیربخش‌های `src/components/page/event-detail/components/`:**
  - `sales-control-modal/` (`set-sales` و `set-capacity-closed`)
  - `change-event-modal/` (۲ مرحله: `change-preview` ← تأیید با `version`/`expectedAffected`/`reason`)
  - `cancel-event-modal/` (۲ مرحله: `cancel-preview` ← تأیید + نمایش `cancel-status` و `retry-refunds`)
  - `attendance-tab/` (فیلتر محدوده/میز/کد + ثبت و اصلاح حضور با `version`)
  - `surveys-tab/` (نتایج نظرسنجی ایونت)
- **تست واحد:** `src/tests/unit/services/event-operations-attendance.test.ts` (تست ۱۱ endpoint و باطل شدن پیش‌نمایش).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `event-operations-attendance.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] در هیچ‌یک از `change` و `cancel` بدون `preview` تازه و ارسال `version`+`expectedAffected` امکان ثبت وجود نداشته باشد و خطای `409` با بارگذاری مجدد پیش‌نمایش مدیریت شود.
- [ ] تغییر وضعیت تسک `03` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
