# تسک ۱۲ — پیام‌ها، ارسال دستی اعلان و پیامک (دو فرم مستقل) و یادآورها

- **شناسه تسک:** `console-12`
- **پیش‌نیازها:** `02-events-list-wizard-and-areas.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس پیام‌ها و اعلان‌های کنسول (`src/services/api/notifications/`) شامل هر **۱۰ endpoint**.
2. **صفحه مانیتورینگ وضعیت ارسال پیام‌ها (`/notifications` — `1005:1369` تا `1005:1372`):**
   - **تب‌های `origin` در `notifications/groups` (دسترسی `BAHAM_NOTIFICATION_MESSAGES`):** تب «خودکار» (`origin: 'AUTO'`) و تب «دستی» (`origin: 'MANUAL'`) + کارت‌های خلاصه `counters` (`recipients` افراد یکتا، `app: { stored, read }`، `sms: { pending, sent, delivered, failed, unknown, superseded }`).
   - **تب/دریل گیرندگان (`notifications/messages`):** فیلترهای کامل (`eventId`, `areaId`, `bookingId`, `bookingCode`, `customerId`, `broadcastId`, `groupId`, `type`, `channel: APP|SMS`, `status: STORED|PENDING|SENDING|SENT|DELIVERED|FAILED|UNKNOWN|SUPERSEDED`, `origin`, `fromDate`/`toDate`). **قانون نمایش وضعیت پیامک (`1005:1372`):** `SENT` یعنی پذیرش نزد ارائه‌دهنده نه تحویل؛ `DELIVERED` فقط با رسید؛ `STORED` اعلان ثبت‌شده (خواندن در `readAt`).
   - **سابقهٔ تلاش‌های پیامک (`notifications/attempts` — `1005:1370`):** دروار/مودال نمایش `attempts`, `validUntil`, و ردیف‌های `items: [{ attemptNo, queuedAt, startedAt, finishedAt, status, error, initiatorType: SYSTEM|ADMIN, initiatorName }]`.
   - **ارسال مجدد پیامک‌های ناموفق (`notifications/retry-sms` — `1005:1371` — دسترسی `BAHAM_NOTIFICATION_RETRY`):** انتخاب تکی یا گروهی (`BulkActionBar`) فقط برای ردیف‌های `retryable === true` ← نمایش `{ queued, skipped }` (توضیح اینکه اعلان داخل اپ تغییر نمی‌کند).
   - **تاریخچه ارسال‌های دستی (`notifications/list` — دسترسی `BAHAM_NOTIFICATION_LIST`):** فیلتر `channel` (`APP` / `SMS`) با نمایش `senderName`, `recipients`, `readCount`, `smsSent`, `smsDelivered`, `smsFailed` (پذیرش `channel` خالی برای ارسال‌های قدیمی).
3. **دو فرم کاملاً مستقل ارسال دستی (قانون صریح API — هرگز در یک فرم ترکیب نشوند!):**
   - **فرم ۱ — ایجاد اعلان داخل سامانه (`notifications/app/preview` ← `notifications/app/send` — دسترسی `BAHAM_NOTIFICATION_SEND`):**
     - نوع `type`: `REMINDER` یا `GENERAL`، `title` (≤۲۰۰)، `body` (≤۲۰۰۰).
     - انتخاب مخاطب: کل ایونت (`eventId` + `wholeEvent` + اختیاری `areaId`)، انتخاب افراد از `notifications/reminders/status` (`bookingIds` ≤۱۰۰۰)، ورود دستی `customerIds` (≤۱۰۰۰)، یا فقط برای `GENERAL` بدون ایونت/افراد: `audience: 'ALL' | 'CITY'` (+ `cityId`).
     - نمایش خروجی `preview`: `count`، لیست `recipients` (با `lastReminderAt`/`lastReminderChannel`)، جدول ردشده‌ها `rejected` (`INVALID_ID`, `NOT_FOUND`, `NO_BOOKING` — مانع ارسال به بقیه نیستند)، حالت `needsEvent === true` (نمایش `events` و انتخاب نوبت و پیش‌نمایش مجدد)، و غیرفعال‌سازی دکمه ارسال وقتی `confirmToken` خالی است.
     - ارسال با همان ورودی + `confirmToken` + `requestId` تازه (UUID ثابت در تلاش مجدد!). روی `409` دوباره پیش‌نمایش بگیرید. یادآوری `400`: متن حاوی نشانی/مختصات/لینک نقشه برای محل منتشرنشده رد می‌شود.
   - **فرم ۲ — ایجاد پیامک دستی (`notifications/sms/preview` ← `notifications/sms/send` — دسترسی `BAHAM_NOTIFICATION_REMINDER_SEND`):**
     - همیشه مربوط به یک نوبت آینده، بدون عنوان، `body` (≤۱۰۰۰) دقیقاً همان متنی که می‌رسد، و همان الگوی `preview` ← `confirmToken` ← `send` با `requestId`.
4. **صفحه یادآورهای یک دورهمی (`/notifications/reminders` — `1005:1373`–`1005:1374` — دسترسی `BAHAM_NOTIFICATION_REMINDER_STATUS`):**
   - انتخاب دورهمی → جدول `notifications/reminders/status` (دارندگان رزرو قطعی و آخرین یادآوری `lastType`, `lastChannel`, `lastReminderAt`, `lastStatus`) با قابلیت انتخاب چندتایی برای باز کردن مستقیم فرم اعلان یا پیامک دستی.

### خارج از دامنه (Non-Scope)
- مرکز اعلان‌های سمت مشتری (در `01-customer`).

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
| `۱۷ / پیام‌ها و یادآورها` (`1005:1368`) | `۱۷.۰۱ / وضعیت ارسال` (`1005:1369`), `۱۷.۰۲ / جزئیات گیرنده` (`1005:1370`), `۱۷.۰۳ / ارسال مجدد` (`1005:1371`), `۱۷.۰۴ / پذیرش پیامک` (`1005:1372`), `۱۷.۰۵ / یادآورها` (`1005:1373`), `۱۷.۰۶ / تغییر زمان یادآور` (`1005:1374`) | `1005:1369`..`1005:1374` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `appPreview` | `POST /api/v1/console/notifications/app/preview` | `BAHAM_NOTIFICATION_SEND` | `{ type: 'REMINDER'\|'GENERAL', title, body, eventId?, wholeEvent?, areaId?, bookingIds?, customerIds?, audience?: 'ALL'\|'CITY', cityId? }` → `{ ..., needsEvent, events?, recipients, rejected, count, confirmToken }` |
| `appSend` | `POST /api/v1/console/notifications/app/send` | `BAHAM_NOTIFICATION_SEND` | همان ورودی + `{ requestId, confirmToken }` → `{ broadcastId, recipients }` (`409` → پیش‌نمایش تازه) |
| `smsPreview` | `POST /api/v1/console/notifications/sms/preview` | `BAHAM_NOTIFICATION_REMINDER_SEND` | `{ body (≤1000), eventId?, wholeEvent?, areaId?, bookingIds?, customerIds? }` |
| `smsSend` | `POST /api/v1/console/notifications/sms/send` | `BAHAM_NOTIFICATION_REMINDER_SEND` | همان ورودی + `{ requestId, confirmToken }` |
| `list` | `POST /api/v1/console/notifications/list` | `BAHAM_NOTIFICATION_LIST` | `{ channel?: 'APP'\|'SMS', limit?, offset? }` |
| `groups` | `POST /api/v1/console/notifications/groups` | `BAHAM_NOTIFICATION_MESSAGES` | فیلترهای مشترک + `origin: 'AUTO'\|'MANUAL'` → صفحه + `counters` |
| `messages` | `POST /api/v1/console/notifications/messages` | `BAHAM_NOTIFICATION_MESSAGES` | فیلترهای مشترک (`customerId` برای پرونده عضو) → صفحه + `counters` (`retryable`) |
| `attempts` | `POST /api/v1/console/notifications/attempts` | `BAHAM_NOTIFICATION_MESSAGES` | `{ smsId }` → `{ smsId, type, status, attempts, validUntil, items }` |
| `retrySms` | `POST /api/v1/console/notifications/retry-sms` | `BAHAM_NOTIFICATION_RETRY` | `{ smsIds: uuid[] }` → `{ queued, skipped }` |
| `remindersStatus` | `POST /api/v1/console/notifications/reminders/status` | `BAHAM_NOTIFICATION_REMINDER_STATUS` | `{ eventId }` → `{ items }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **اسکرین «تغییر زمان یادآور» (`1005:1374`):** در `api-console.md` اندپوینت تغییر زمان‌بندی یادآور خودکار وجود ندارد (زمان یادآور خودکار بر اساس ساعت شروع دورهمی و تنظیمات سامانه محاسبه می‌شود) → در صفحه یادآورها توضیح «زمان ارسال خودکار بر اساس آخرین ساعت شروع دورهمی محاسبه می‌شود» و دسترسی مستقیم به فرم ارسال دستی یادآور قرار گیرد.
2. **جداسازی کامل فرم `app` و `sms`:** حتی اگر راهبر هر دو دسترسی را دارد، دو فرم مستقل با دو پیش‌نمایش و دو `confirmToken` جدا باشند تا هرگز کانال اشتباهی ارسال نشود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `StatCard`, `StatusBadge`, `BulkActionBar`, `PrimaryDrawer`, `FormModal`, `PrimaryCallout`, `VerticalTimeline`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/notifications/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **صفحات و روت‌ها (`src/app/(dashboard)/notifications/`):**
  - `src/components/page/notifications/` (تب‌های خودکار/دستی `groups`، گیرندگان `messages` با `attempts` و `retry-sms`، سابقه ارسال دستی `list`، و مودال/فرم‌های مستقل «ایجاد اعلان» و «ایجاد پیامک») → `src/app/(dashboard)/notifications/page.tsx`
  - `src/components/page/reminders/` (`reminders/status` با انتخاب چندتایی به فرم اعلان/پیامک) → `src/app/(dashboard)/notifications/reminders/page.tsx`
  - اتصال لیست پیام‌های مشتری (`notifications/messages` با `customerId`) به تب «پیام‌ها» پرونده کاربر (`src/components/page/customer-detail/`).
- **تست واحد:** `src/tests/unit/services/notifications-console.test.ts` (تست ۱۰ endpoint + باطل شدن `confirmToken` هنگام تغییر متن یا مخاطب).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `notifications-console.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] دو فرم `app` و `sms` کاملاً مستقل باشند، هر تغییر فرم `confirmToken` را باطل کند، و فقط ردیف‌های `retryable=true` قابل انتخاب برای `retry-sms` باشند.
- [ ] تغییر وضعیت تسک `12` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
