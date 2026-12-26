# تسک ۱۰ — پشتیبانی، یادداشت داخلی، ارجاع، پیوست باینری و گزارش‌های محرمانه

- **شناسه تسک:** `console-10`
- **پیش‌نیازها:** `07-customers-and-profiles.md` و `08-withdrawals-and-kyc.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس تیکت‌های کنسول (`src/services/api/tickets/`) شامل هر **۹ endpoint** (از جمله `download('api/v1/console/ticket-files/get', 'post')`).
2. **صفحه فهرست تیکت‌ها و گزارش‌های محرمانه (`/support/tickets` — `1005:1349` و `1005:1355`):**
   - دو تب: «تیکت‌های پشتیبانی» و «گزارش‌های محرمانه» (تب محرمانه **فقط** با دسترسی `BAHAM_TICKET_CONFIDENTIAL` نمایش داده شود — بدون این دسترسی سرور تیکت محرمانه را در فهرست نمی‌آورد و مسیر مستقیمش `404` می‌دهد).
   - `DataTable` با فیلترهای `search` (شماره تیکت، شناسه کاربر، همراه یا عنوان), `topic` (۹ موضوع رسمی), `status` (`NEW`, `IN_REVIEW`, `WAITING_CUSTOMER`, `ANSWERED`, `CLOSED`), `eventId`, `customerId`, `assigneeId`, `fromDate`/`toDate` و صفحه‌بندی.
   - لینک سریع روی هر ردیف به پرونده مشتری (`customerId`)، دورهمی (`eventId`)، رزرو (`bookingId`) یا برداشت (`withdrawalId`) در صورت وجود.
3. **صفحه پروندهٔ پشتیبانی / گفت‌وگوی تیکت (`/support/tickets/[ticketId]` — `1005:1350` تا `1014:14224`):**
   - هدر با `ticketNo`، بج `isConfidential` (`1005:1356`)، وضعیت، مسئول فعلی (`assigneeName`)، اطلاعات مشتری (شماره کامل فقط با `BAHAM_CUSTOMER_CONTACT`) و کارت‌های مرجع (رزرو/دورهمی/برداشت).
   - رشتهٔ پیام‌ها (`messages`) با تفکیک بصری شفاف پیام‌های مشتری، پاسخ راهبر و **یادداشت‌های داخلی (`isInternal === true`)** که مشتری هرگز نمی‌بیند.
   - **مشاهدهٔ پیوست پیام (`hasFile === true` — دسترسی `BAHAM_TICKET_FILE_VIEW`):** دریافت باینری با `download('api/v1/console/ticket-files/get', 'post')` (`{ messageId }`) و نمایش در مودال تصویر با `URL.revokeObjectURL`.
   - سایدبار/تب تاریخچه تیکت (`history`: `action`, `fromStatus`, `toStatus`, `assigneeName`, `note`, `actorType`, `actorName`, `createdAt`) با `VerticalTimeline`.
   - **عملیات کامل مجوزدار:**
     - **شروع رسیدگی (`tickets/start` — `BAHAM_TICKET_START`):** برای `NEW` → تغییر به `IN_REVIEW` و انتساب خودکار به راهبر جاری در صورت نبود مسئول.
     - **یادداشت داخلی (`tickets/note` — `BAHAM_TICKET_NOTE` — `1005:1351`, `1014:14224`):** ارسال `{ ticketId, body (≤4000), requestId (uuid) }` با یادآوری «به مشتری ارسال نمی‌شود و اعلان ندارد».
     - **ارجاع به راهبر مجاز (`tickets/assignees` + `tickets/assign` — `BAHAM_TICKET_ASSIGN` — `1005:1357`):** دریافت لیست دقیق راهبران مجاز برای این تیکت از `tickets/assignees` (مهم برای تیکت‌های محرمانه!) ← ارسال `{ ticketId, assigneeId, reason? }` (مدیریت `409` راهبر بدون مجوز).
     - **ارسال پاسخ به مشتری (`tickets/reply` — `BAHAM_TICKET_REPLY` — `1005:1352`):** `{ ticketId, body (≤4000), requestId (uuid), askInfo?: boolean }` با تاگل واضح: `askInfo=true` → وضعیت «در انتظار پاسخ کاربر» (`WAITING_CUSTOMER`)، `askInfo=false` → «پاسخ داده شده» (`ANSWERED`). حفظ `requestId` در تلاش مجدد!
     - **بستن تیکت (`tickets/close` — `BAHAM_TICKET_CLOSE` — `1005:1353`–`1005:1354`):** فرم `result` الزامی (≤۴۰۰۰ — قابل نمایش به مشتری) با هشدار صریح: «درخواست مالی مرتبط و مبلغ مسدود تغییری نمی‌کند». در حالت `CLOSED` فرم‌های پاسخ/ارجاع قفل و `result` نمایش داده شود.

### خارج از دامنه (Non-Scope)
- ثبت تیکت از سمت مشتری (در پنل مشتری `01-customer`).
- تغییر وضعیت مالی رزرو یا برداشت از داخل تیکت (این عملیات در تسک‌های `06` و `08` انجام می‌شود).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md` (`download(..., 'post')`)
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
| `۱۵ / پشتیبانی` (`1005:1348`) | `۱۵.۰۱ / تیکت‌ها` (`1005:1349`), `۱۵.۰۲ / پروندهٔ پشتیبانی` (`1005:1350`), `۱۵.۰۳ / یادداشت داخلی` (`1005:1351`), `۱۵.۰۴ / ارسال پاسخ` (`1005:1352`), `۱۵.۰۵ / بستن تیکت` (`1005:1353`), `۱۵.۰۶ / نتیجهٔ رسیدگی` (`1005:1354`), `۱۵.۰۷ / گزارش‌های محرمانه` (`1005:1355`), `۱۵.۰۸ / گزارش فوری` (`1005:1356`), `۱۵.۰۹ / ارجاع به مدیر` (`1005:1357`), `۱۵.۱۰ / یادداشت ذخیره شد` (`1014:14224`) | `1005:1349`..`1005:1357`, `1014:14224` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `list` | `POST /api/v1/console/tickets/list` | `BAHAM_TICKET_LIST` (+ `CONFIDENTIAL` برای محرمانه) | `{ search?, topic?, status?, eventId?, customerId?, assigneeId?, fromDate?, toDate?, limit?, offset? }` |
| `get` | `POST /api/v1/console/tickets/get` | `BAHAM_TICKET_GET` | `{ ticketId }` → تیکت + `messages` (`isInternal`, `hasFile`) + `history` |
| `start` | `POST /api/v1/console/tickets/start` | `BAHAM_TICKET_START` | `{ ticketId }` |
| `note` | `POST /api/v1/console/tickets/note` | `BAHAM_TICKET_NOTE` | `{ ticketId, body (≤4000), requestId (uuid) }` |
| `assignees` | `POST /api/v1/console/tickets/assignees` | `BAHAM_TICKET_ASSIGN` | `{ ticketId }` → `{ items: [{ userId, name }] }` |
| `assign` | `POST /api/v1/console/tickets/assign` | `BAHAM_TICKET_ASSIGN` | `{ ticketId, assigneeId, reason? (≤1000) }` |
| `getFile` | `POST /api/v1/console/ticket-files/get` | `BAHAM_TICKET_FILE_VIEW` | `{ messageId }` → باینری (`download(..., 'post')`) |
| `reply` | `POST /api/v1/console/tickets/reply` | `BAHAM_TICKET_REPLY` | `{ ticketId, body (≤4000), requestId (uuid), askInfo? }` |
| `close` | `POST /api/v1/console/tickets/close` | `BAHAM_TICKET_CLOSE` | `{ ticketId, result (≤4000) }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **ایدمپوتنسی `requestId` در `note` و `reply`:** هنگام نوشتن پیام یک `requestId` ساخته شده و تا موفقیت ارسال حفظ شود؛ پس از ارسال موفق تازه شود.
2. **ستون «اولویت (فوری/عادی)» در `1005:1355`:** در خروجی `tickets/list` فیلد `priority` وجود ندارد، بلکه `isConfidential` و `topic === 'MISCONDUCT'` داریم → به جای ستون خیالی، بج «محرمانه / رفتار نامناسب» و آخرین زمان پیام نمایش داده شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `StatusBadge`, `VerticalTimeline`, `FormModal`, `PrimaryModal`, `PrimaryCallout`, `PrimaryToggleButton`, `PrimarySelect`, `useAccess`, `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/tickets/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/tickets/index.ts` (فیلترهای صف تیکت و تب عادی/محرمانه).
- **صفحات و روت‌ها (`src/app/(dashboard)/support/`):**
  - `src/components/page/tickets/` → `src/app/(dashboard)/support/tickets/page.tsx`
  - `src/components/page/ticket-detail/` (شامل `components/message-thread`, `components/reply-note-composer`, `components/assign-modal`, `components/close-ticket-modal`, `components/attachment-viewer-modal`) → `src/app/(dashboard)/support/tickets/[ticketId]/page.tsx`
  - اتصال لیست تیکت‌های مشتری در تب «ارتباطات» پرونده کاربر (`src/components/page/customer-detail/`).
- **تست واحد:** `src/tests/unit/services/tickets-console.test.ts` (تست هر ۹ endpoint و `download(..., 'post')`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `tickets-console.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] تفکیک کامل یادداشت داخلی از پاسخ مشتری، گیت `BAHAM_TICKET_CONFIDENTIAL`، لیست `assignees` مجاز، `askInfo` و ثبات `requestId` تایید شده باشند.
- [ ] تغییر وضعیت تسک `10` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
