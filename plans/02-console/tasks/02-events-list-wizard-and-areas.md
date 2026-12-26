# تسک ۰۲ — فهرست دورهمی‌ها، ویزارد ۴ مرحله‌ای ایجاد/انتشار، محدوده‌ها و تصاویر

- **شناسه تسک:** `console-02`
- **پیش‌نیازها:** `01`، `05` (میزبان‌ها)، `11` (سیاست‌های لغو) و `13` (شهرها، دسته‌ها، پرسش‌ها) (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس دورهمی‌ها (`src/services/api/events/`) با ۱۸ endpoint این تسک (اکشن‌های `setSales` و `areasSetCapacityClosed` در تسک `03` به همین ماژول اضافه می‌شوند).
2. **فهرست دورهمی‌ها (`/events` — `1005:1259`):**
   - `DataTable` با ستون‌های عنوان، میزبان، زمان شروع، ظرفیت کل (`capacity`)، قطعی (`confirmed`)، موقت (`held`)، آزاد (`free`) و وضعیت (`DRAFT`, `PUBLISHED`, `CANCELLED`, `FINISHED` + بج `salesStopped`).
   - فیلترها: جستجو (`search`), وضعیت (`status`), توقف پذیرش (`salesStopped`), شهر (`cityId`), دسته (`categoryId`), بازه تاریخ (`fromDate`/`toDate`) و صفحه‌بندی (`limit`/`offset`).
   - اکشن‌های مجوزدار ردیف: مشاهده جزئیات، ویرایش، تکثیر به نوبت تازه (`events/duplicate` با `startsAt`/`endsAt` — بدون میزبان)، فعال/غیرفعال‌سازی (`events/set-active`) و حذف پیش‌نویس (`events/delete` با `ConfirmModal` فقط برای `DRAFT`).
3. **ویزارد ۴ مرحله‌ای ایجاد و ویرایش دورهمی (`/events/new` و `/events/[eventId]/edit` — `1005:1266` تا `1014:8422`):**
   - استور ویزارد تخت (`form` + `currentStep` در `src/zustand/page/event-wizard/` با هشدار خروج بدون ذخیره `1005:1392`):
     - **مرحله ۱ (`1005:1266`): مشخصات، معرفی و برچسب تطابق:** `title`, `description`, `conditions`, `activity`, `goal`, `iceBreaker`, `structure`, `atmosphere`, `accessibility`, `tips`, `sideCost`, `sideCostAmount` (ریال — هشدار واضح: نوشتن عدد مبلغ داخل متن `tips` یا `sideCost` توسط سرور با `400` رد می‌شود!), `categoryIds`, و `matchOptionIds` (حداکثر یک گزینه از هر سؤال، حداکثر ۵۰).
     - **مرحله ۲ (`1005:1267`): شهر، زمان و محدوده‌ها (`areas`):** `cityId`, `startsAt`, `endsAt`, `displayFrom`, `displayUntil`, `addressMode` (`EXACT` / `AFTER_BOOKING`) و آرایه محدوده‌ها (`title`, `vicinity`, `capacity`, `address`, `latitude`, `longitude`, `visitGuide`, `hostId`, `hostPersonId`). **قانون ویرایش پس از انتشار:** در حالت `PUBLISHED` فیلدهای `startsAt`, `endsAt`, `cityId` و `price` فقط‌خواندنی باشند (تغییر زمان/شهر فقط از طریق `event-operations/change` در تسک `03` است و قیمت پس از انتشار `409` می‌دهد).
     - **مرحله ۳ (`1005:1268`): ظرفیت، قوانین و تصاویر:** `price` (تومان در UI → ریال در API), `genderRule` (`ANY`/`FEMALE`/`MALE`), `minAge`, `maxAge`, `minKycLevel` (۱..۴), `groupSize` (۲..۱۰۰), `policyId` (از نسخه‌های `ACTIVE` شرایط لغو؛ خالی = همیشه تازه‌ترین نسخه فعال)، و گالری تصاویر پس از ذخیره پیش‌نویس (`uploads/event-image/{eventId}` تا ۵MB با `upload()`, نمایش با `publicFileUrl(fileId)`, انتخاب کاور `images/set-cover` و حذف `images/delete`).
     - **مرحله ۴ (`1005:1269`–`1005:1270`): پیش‌نمایش و انتشار (`events/preview` + `events/publish`):**
       - نمایش هم‌زمان «نمای مهمان» (`guest`)، «نمای عضو» (`member`) و پیش‌نمایش بلیت هر محدوده (`tickets`).
       - نمایش چک‌لیست موارد ناقص `missing` (`START_TIME`, `CATEGORY`, `AREA`, `VICINITY`, `HOST`, `ADDRESS`, `POLICY`) با نام محدوده و دکمه پرش مستقیم به مرحله مرتبط.
       - دکمه «تأیید و انتشار» با ارسال `{ eventId, version }` و مدیریت خطاهای `400`/`409` (شامل تداخل زمانی میزبان `1005:1273`).
4. **صفحه جزئیات دورهمی (`/events/[eventId]` — `1005:1260`):**
   - نمایش مشخصات کامل + تب‌های محدوده‌ها، تصاویر، رزروها (اتصال به تسک `03`/`06`)، حضور (تسک `03`)، میزها (تسک `04`) و عملیات (تسک `03`).
   - **مدیریت محدوده‌ها در جزئیات:** افزودن محدوده (`areas/create`), ویرایش (`areas/update` — پس از انتشار نشانی و `vicinity` ثبت‌شده قفل و فقط از طریق `change`), حذف محدوده پیش‌نویس (`areas/delete`), تعیین/جایگزینی میزبان محدوده (`areas/assign-host` با `hostId` + `hostPersonId`), زمان‌بندی انتشار نشانی (`areas/schedule-address` در بازه ۷۲ تا ۲۴ ساعت پیش از شروع، یا ارسال بدون `publishAt` برای حذف زمان‌بندی) و انتشار فوری نشانی (`areas/publish-address` با نمایش تعداد گیرندگان `confirmed` و مدیریت `409` بیش از ۷۲ ساعت/ناقص/منتشرشده).

### خارج از دامنه (Non-Scope)
- عملیات توقف پذیرش/بستن ظرفیت، `event-operations/change` و `cancel`، حضور و غیاب و نظرسنجی (تسک `03`).
- چیدمان میزها `groups/*` (تسک `04`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md` (`upload()` و `withPathParams` برای `:eventId`)
- `.claude/rules/stores.md` (ویزارد با `form` تخت + `currentStep`)
- `.claude/rules/components.md` (`DataTable` با TanStack Table v9)
- `.claude/rules/feature-composition.md` (Multi-step forms در § Nested scopes & wizards)
- `.claude/rules/routing.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `926:20029`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۳ / مدیریت دورهمی‌ها` (`1005:1258`) | `۰۳.۰۱ / برنامه‌ها` (`1005:1259`), `۰۳.۰۲ / مشخصات دورهمی` (`1005:1260`) | `1005:1259`, `1005:1260` |
| `۰۴ / ایجاد و انتشار دورهمی` (`1005:1265`) | `۰۴.۰۱ / مشخصات و میزبان` (`1005:1266`), `۰۴.۰۲ / زمان و مکان` (`1005:1267`), `۰۴.۰۳ / ظرفیت و قوانین` (`1005:1268`), `۰۴.۰۴ / پیش‌نمایش مهمان و عضو` (`1005:1269`), `۰۴.۰۵ / انتشار موفق` (`1005:1270`), `۰۴.۰۶ / ویرایش برنامه` (`1005:1271`), `۰۴.۰۷ / پیش‌نویس` (`1005:1272`), `۰۴.۰۸ / تداخل میزبان` (`1005:1273`), `۰۴.۰۹ / ثبت پیش‌نویس` (`1014:8422`) | `1005:1266`..`1005:1273`, `1014:8422` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | نکات کلیدی ورودی/خروجی و خطاها |
|---|---|---|---|
| `create` | `POST /api/v1/console/events/create` | `BAHAM_EVENT_CREATE` | `title`, `cityId`, `startsAt`, `endsAt` (با offset), `price` (ریال), `areas[]` الزامی. مبلغ در متن `tips`/`sideCost` خطای `400` می‌دهد |
| `list` | `POST /api/v1/console/events/list` | `BAHAM_EVENT_LIST` | فیلتر: `search`, `status`, `salesStopped`, `cityId`, `categoryId`, `fromDate`, `toDate`, `limit`, `offset` → خروجی با `capacity, confirmed, held, free` |
| `get` | `POST /api/v1/console/events/get` | `BAHAM_EVENT_GET` | `{ eventId }` → ایونت + `areas`, `categories`, `images`, `matchOptions`, `version`, `publishedAt` |
| `update` | `POST /api/v1/console/events/update` | `BAHAM_EVENT_UPDATE` | نیاز به `eventId` + `version` (`409` در تعارض نسخه/تغییر قیمت پس از انتشار). `matchOptionIds: []` پاک می‌کند؛ نفرستادن = بدون تغییر |
| `preview` | `POST /api/v1/console/events/preview` | `BAHAM_EVENT_PREVIEW` | خروجی `{ eventId, version, status, guest, member, tickets, missing }` |
| `publish` | `POST /api/v1/console/events/publish` | `BAHAM_EVENT_PUBLISH` | `{ eventId, version }` → `400`/`409` با نام محدوده و مورد ناقص یا تداخل میزبان |
| `duplicate` | `POST /api/v1/console/events/duplicate` | `BAHAM_EVENT_DUPLICATE` | `{ eventId, startsAt, endsAt }` → نوبت تازه بدون میزبان |
| `setActive` | `POST /api/v1/console/events/set-active` | `BAHAM_EVENT_SET_ACTIVE` | `{ eventId, isActive }` |
| `delete` | `POST /api/v1/console/events/delete` | `BAHAM_EVENT_DELETE` | `{ eventId }` (فقط پیش‌نویس) |
| `areasCreate` | `POST /api/v1/console/events/areas/create` | `BAHAM_EVENT_AREA_CREATE` | `{ eventId, title, vicinity?, capacity?, address?, latitude?, longitude?, visitGuide?, hostId?, hostPersonId? }` (`vicinity` در منتشرشده الزامی) |
| `areasUpdate` | `POST /api/v1/console/events/areas/update` | `BAHAM_EVENT_AREA_UPDATE` | `{ areaId, title, ... }` — پس از انتشار نشانی و `vicinity` ثبت‌شده قفل؛ لغوشده `409` |
| `areasDelete` | `POST /api/v1/console/events/areas/delete` | `BAHAM_EVENT_AREA_DELETE` | `{ areaId }` (فقط پیش‌نویس) |
| `areasAssignHost` | `POST /api/v1/console/events/areas/assign-host` | `BAHAM_EVENT_AREA_HOST` | `{ areaId, hostId, hostPersonId }` |
| `areasScheduleAddress` | `POST /api/v1/console/events/areas/schedule-address` | `BAHAM_EVENT_ADDRESS_SCHEDULE` | `{ areaId, publishAt? }` (۷۲ تا ۲۴ ساعت قبل از شروع؛ بدون `publishAt` زمان‌بندی را حذف می‌کند) |
| `areasPublishAddress` | `POST /api/v1/console/events/areas/publish-address` | `BAHAM_EVENT_ADDRESS_PUBLISH` | `{ areaId }` → انتشار فوری + پیامک؛ `409`: بیش از ۷۲ ساعت مانده، ناقص یا قبلاً منتشر شده |
| `uploadImage` | `POST /api/v1/console/uploads/event-image/:eventId` | `BAHAM_EVENT_IMAGE_UPLOAD` | `upload()` multipart فیلد `file` (JPEG/PNG/WebP تا ۵MB) → `{ imageId, fileId }` |
| `imagesSetCover` | `POST /api/v1/console/events/images/set-cover` | `BAHAM_EVENT_IMAGE_COVER` | `{ imageId }` |
| `imagesDelete` | `POST /api/v1/console/events/images/delete` | `BAHAM_EVENT_IMAGE_DELETE` | `{ imageId }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **محدوده‌های متعدد و زمان‌بندی نشانی:** در Figma ویزارد یک محدوده ساده نشان داده شده، اما در API هر ایونت آرایه `areas[]` دارد و هر محدوده `addressPublishAt`/`addressPublishedAt` مستقل دارد → در مرحله ۲ و صفحه جزئیات، مدیریت کامل چند محدوده + زمان‌بندی/انتشار نشانی هر محدوده پیاده‌سازی شود.
2. **زمان با Offset (`+03:30`):** تمام فیلدهای `startsAt`, `endsAt`, `displayFrom`, `displayUntil`, `publishAt` باید با `DateAPI` به ISO-8601 دارای offset تبدیل شوند.
3. **تعارض نسخه (`version`):** روی `409` در `update`/`publish`، `VersionConflictBanner` نمایش داده و آخرین نسخه با `events/get` بارگذاری شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `FilterRow`, `PageHeader`, `PageTabs`, `VerticalControlledFormStepper`, `PrimaryUploadFile`, `PrimaryTimeDatePicker`, `PrimarySelect`, `ConfirmModal`, `FormModal`, `StatusBadge`, `publicFileUrl`, `CurrencyAPI`, `DateAPI` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/events/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استورهای UI:** `src/zustand/page/events/index.ts` (فیلتر فهرست و مودال تکثیر) و `src/zustand/page/event-wizard/index.ts` (ویزارد ۴ مرحله‌ای تخت + `currentStep` + `use-validation.ts`).
- **صفحات و روت‌ها (`src/app/(dashboard)/events/`):**
  - `src/components/page/events/` → `src/app/(dashboard)/events/page.tsx`
  - `src/components/page/event-wizard/` (۴ مرحله + `use-validation.ts`) → `src/app/(dashboard)/events/new/page.tsx` و `src/app/(dashboard)/events/[eventId]/edit/page.tsx`
  - `src/components/page/event-detail/` (مشخصات، محدوده‌ها، تصاویر، زمان‌بندی/انتشار نشانی، جایگاه تب‌های تسک `03` و `04`) → `src/app/(dashboard)/events/[eventId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/events-console.test.ts` (تست `uploadImage` با `:eventId` و `preview`/`publish`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `events-console.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] ویزارد ۴ مرحله‌ای هنگام تعویض مرحله پیش‌نویس را حفظ کند، چک‌لیست `missing` و پیش‌نمایش مهمان/عضو کار کند، و فیلدهای قفل‌شده پس از انتشار (`price`, `startsAt`, `cityId`) ایمن باشند.
- [ ] تغییر وضعیت تسک `02` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
