# تسک ۱۱ — پشتیبانی، ثبت گزارش محرمانه و گفت‌وگوی تیکت با پیوست

- **شناسه تسک:** `customer-11`
- **پیش‌نیازها:** `06`، `08` و `10` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس پشتیبانی و تیکت‌ها (`src/services/api/tickets/`) شامل همهٔ ۶ endpoint: `create`، `list`، `get`، `reply`، `uploadAttachment` (`upload`) و `downloadAttachment` (`download(..., 'post')`).
2. **صفحه منوی پشتیبانی و لیست تیکت‌های من (`/support`):**
   - منوی پشتیبانی (`1221:16205`) با اقدام «ثبت درخواست جدید» و فهرست «درخواست‌های من» (`844:16821`).
   - فیلتر وضعیت (`NEW`, `IN_REVIEW`, `WAITING_CUSTOMER`, `ANSWERED`, `CLOSED`) و فیلتر اختیاری از طریق query param (`bookingId` یا `withdrawalId`) برای پیگیری مستقیم از بلیت (`844:16991`) یا برداشت (`844:17048`).
   - نمایش شماره پیگیری (`ticketNo`)، موضوع، بج وضعیت، برچسب «محرمانه» برای `isConfidential === true`، آخرین زمان پاسخ و صفحه‌بندی (`limit`/`offset`).
   - حالت بدون درخواست (`844:16885`)، بارگذاری و خطای دریافت.
3. **صفحه ثبت تیکت جدید (`/support/new`):**
   - پشتیبانی از پیش‌پر کردن از query params: `topic` (مثلاً `ACCOUNT` از `اطلاعات هویتی` `844:16568` یا `MISCONDUCT` از رزرو گذشته `844:17274`)، `bookingId`، `eventId`، `withdrawalId`.
   - **قاعدهٔ ایدمپوتنسی (`requestId`):** ساخت یک UUID یکتا (`crypto.randomUUID()`) **هنگام باز شدن فرم** و ارسال همان `requestId` در تلاش‌های مجدد تا در خطای شبکه تیکت دوم ساخته نشود!
   - انتخاب موضوع از ۹ موضوع رسمی (`BOOKING`, `PAYMENT`, `WALLET`, `CANCELLATION`, `ACCOUNT`, `EVENT_PROBLEM`, `MISCONDUCT`, `SUGGESTION`, `OTHER`) در شیت `1221:16240`.
   - **قانون `MISCONDUCT`:** هنگام انتخاب موضوع «گزارش رفتار نامناسب»، نمایش فوری کادر هشدار: *«فقط تیم مجاز رسیدگی این درخواست را می‌بیند»* (`844:17274`) و نمایش رسید محرمانه پس از ثبت (`844:17332`).
   - **قانون الزامی `EVENT_PROBLEM` و `MISCONDUCT`:** الزام به انتخاب دورهمی/رزرو (`eventId` یا `bookingId` — شیت انتخاب دورهمی `1221:16275` از `bookings/list`).
   - **قانون ادغام تیکت باز برداشت:** اگر از برداشت با `openTicketId` آمده باشد مستقیم به آن تیکت برود؛ و اگر در `tickets/create` با `withdrawalId` همان تیکت باز برگردد، مستقیم به صفحه گفت‌وگوی همان `ticketId` هدایت شود.
   - فیلدها: عنوان (`subject` ≤۲۵۵)، متن (`body` ≤۴۰۰۰)، و پیوست تصویر اختیاری (`1227:15715` با تذکر حذف اطلاعات خصوصی مثل شماره کارت/مدرک): آپلود از طریق `POST /api/v1/customer/uploads/ticket` (JPEG/PNG/WebP، حداکثر ۵MB، مدیریت خطاهای `413` حجم زیاد و `429` سقف ۱۰ تصویر استفاده‌نشده در روز) و ارسال `fileId` دریافتی.
   - نمایش رسید ثبت تیکت (`1227:15750`) با `ticketNo` و لینک مستقیم به گفت‌وگو.
4. **صفحه گفت‌وگوی تیکت (`/support/[ticketId]`):**
   - نمایش هدر تیکت: `ticketNo`، موضوع، وضعیت، بج محرمانه (در `isConfidential` — `844:17390` تا `844:17511`)، لینک به `bookingCode`/`withdrawalCode` مرتبط در صورت وجود.
   - نمایش رشتهٔ پیام‌ها (`messages`: `senderType`, `senderName`, `body`, `hasFile`, `createdAt`).
   - **مشاهده/دانلود پیوست پیام (`hasFile === true`):** فراخوانی `POST /api/v1/customer/ticket-files/get` با `{ messageId }` از طریق `download('api/v1/customer/ticket-files/get', 'post')` و نمایش ایمن در مودال پیش‌نمایش با آزادسازی `URL.revokeObjectURL` در cleanup (یا `FileAPI`).
   - **فرم پاسخ (`tickets/reply`):**
     - ساخت `requestId` تازه برای هر پیام پاسخ (و حفظ همان `requestId` در تلاش مجدد هنگام خطا `844:17163`)، امکان پیوست تصویر تازه (`uploads/ticket`) و ارسال `tickets/reply` (`body` ≤۴۰۰۰).
     - **قانون تیکت بسته (`status === 'CLOSED'` — `844:17217` و `844:17511`):** فرم پاسخ را **مخفی کنید** (چون سرور `409` می‌دهد) و کادر نتیجهٔ رسیدگی (`result`) و `closedAt` را نمایش دهید.

### خارج از دامنه (Non-Scope)
- تغییر در پنل ادمین یا میزبان.
- ساخت وب‌سوکت یا چت لحظه‌ای (پشتیبانی مبتنی بر REST `POST` + invalidate Query پس از ارسال/رفرش است).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md` (به‌ویژه `upload()` و `download(url, 'post')`)
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۵ / پشتیبانی و پیگیری محرمانه` (`871:19665`) | `۰۱ / ثبت گزارش` (`844:17274`), `۰۲ / رسید محرمانه` (`844:17332`), `۰۳ / گفت‌وگوی محرمانه` (`844:17390`), `۰۴ / در حال رسیدگی` (`844:17453`), `۰۵ / نتیجهٔ رسیدگی` (`844:17511`) | `844:17274` |
| `۲۱ / پشتیبانی و گفت‌وگو` (`844:16820`) | `۰۱ / درخواست‌های من` (`844:16821`), `۰۲ / درخواست عمومی` (`844:16936`), `۰۳ / گفت‌وگوی فعال` (`844:17107`), `۰۴ / پاسخ ارسال‌شده` (`844:18988`), `۰۵ / گفت‌وگوی بسته` (`844:17217`) | `844:16821` |
| `۲۱.۱ / پشتیبانی رزرو و برداشت` (`871:19669`) | `۰۱ / پیگیری رزرو` (`844:16991`), `۰۲ / پیگیری برداشت` (`844:17048`) | `844:16991` |
| `۲۱.۲ / گفت‌وگوی خالی و خطای پیام` (`871:19670`) | `۰۱ / بدون درخواست` (`844:16885`), `۰۲ / ارسال ناموفق` (`844:17163`) | `844:16885` |
| `۲۱.۳ / منوی پشتیبانی و موضوع درخواست` (`1221:16204`) | `۰۱ / پشتیبانی` (`1221:16205`), `۰۲ / انتخاب موضوع` (`1221:16240`), `۰۳ / انتخاب دورهمی` (`1221:16275`), `۰۴ / تکمیل فیلدهای الزامی` (`1221:16310`) | `1221:16205` |
| `۲۱.۴ / پیوست و پیگیری پاسخ` (`1227:15714`) | `۰۱ / پیوست درخواست` (`1227:15715`), `۰۲ / تیکت ثبت شد` (`1227:15750`), `۰۳ / پاسخ به درخواست جدید` (`1227:15785`) | `1227:15715` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی و خطاها |
|---|---|---|---|---|
| `create` | `POST /api/v1/customer/tickets/create` | `{ topic, subject (≤255), body (≤4000), requestId: uuid, eventId?, bookingId?, withdrawalId?, fileId? }` | `{ ticketId, ticketNo, topic, isConfidential, subject, status, eventId, eventTitle, bookingId, bookingCode, withdrawalId, withdrawalCode, result, closedAt, lastReplyAt, createdAt, updatedAt, messages: [{ messageId, senderType, senderName, body, hasFile, createdAt }] }` | `requestId` یکتا در باز شدن فرم؛ `eventId`/`bookingId` برای `EVENT_PROBLEM` و `MISCONDUCT` الزامی؛ `MISCONDUCT` خودکار محرمانه؛ پوشاندن خودکار شماره کارت/شبا توسط سرور |
| `list` | `POST /api/v1/customer/tickets/list` | `{ status?: 'NEW' \| 'IN_REVIEW' \| 'WAITING_CUSTOMER' \| 'ANSWERED' \| 'CLOSED', bookingId?: uuid, withdrawalId?: uuid, limit?, offset? }` | `{ total, limit, offset, items }` | تیکت‌های من |
| `get` | `POST /api/v1/customer/tickets/get` | `{ ticketId: uuid }` | تیکت + `messages` | مشاهده تیکت |
| `reply` | `POST /api/v1/customer/tickets/reply` | `{ ticketId: uuid, body (≤4000), requestId: uuid, fileId? }` | تیکت + `messages` | `409` اگر تیکت `CLOSED` باشد — فرم پاسخ در `CLOSED` مخفی شود |
| `uploadFile` | `POST /api/v1/customer/uploads/ticket` (multipart) | `{ file: File }` | `{ fileId }` | JPEG/PNG/WebP حداکثر ۵MB (`413`)؛ بیش از ۱۰ تصویر استفاده‌نشده در روز `429` |
| `getFile` | `POST /api/v1/customer/ticket-files/get` (binary) | `{ messageId: uuid }` | `{ blob, filename }` (via `download(..., 'post')`) | نمایش امن پیوست پیام تیکت خودم |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **ایدمپوتنسی `requestId`:** در UI دیدنی نیست اما در `tickets/create` و `tickets/reply` الزامی است → در state/ref فرم ساخته شده و فقط پس از ارسال موفق بازتولید شود تا در تلاش مجدد تیکت/پیام تکراری ثبت نشود.
2. **سقف ۱۰ پیوست استفاده‌نشده (`429`):** پیام فارسی سرور در `429` کنار بخش پیوست نمایش داده شود و فرم متن بدون پیوست همچنان قابل ارسال بماند.
3. **اتصال نقاط ورود از سایر صفحات:** بررسی کنید لینک‌های «پشتیبانی» در بلیت (تسک `06`)، برداشت (تسک `08` با اولویت `openTicketId`)، رزرو گذشته (تسک `09` با `MISCONDUCT`) و اطلاعات هویتی (تسک `10` با `ACCOUNT`) همگی درست به `/support/new` یا `/support/[ticketId]` هدایت شوند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`، `StatusBadge`، `PrimaryInput`، `PrimaryDrawer`، `PrimaryModal` (پیش‌نمایش تصویر پیوست)، `AttachmentPicker`، `PrimaryCallout`، `CopyButton`، `EmptyState`، `ContentFailed`، `RefreshButton`، `DateAPI` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/tickets/{type,model,endpoints,index}.ts` (شامل برچسب‌های فارسی ۹ موضوع و ۵ وضعیت + `statusTone` در `model.ts` و `download('api/v1/customer/ticket-files/get', 'post')`) + ثبت در `src/services/api/index.ts`.
- **صفحات و روت‌ها (`src/app/(customer)/support/`):**
  - `src/components/page/support-hub/` (منوی پشتیبانی + لیست تیکت‌ها با فیلتر وضعیت و `bookingId`/`withdrawalId`) → `src/app/(customer)/support/page.tsx`
  - `src/components/page/ticket-create/` (انتخاب موضوع در شیت + انتخاب دورهمی در شیت + هشدار `MISCONDUCT` + آپلود پیوست + `requestId` ایدمپوتنت + رسید ثبت) → `src/app/(customer)/support/new/page.tsx`
  - `src/components/page/ticket-detail/` (گفت‌وگو + پیش‌نمایش باینری `ticket-files/get` + فرم پاسخ با `requestId` + حالت بسته و نمایش `result`) → `src/app/(customer)/support/[ticketId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/tickets.test.ts` (تست همهٔ ۶ endpoint از جمله `upload`, `download('...', 'post')` و ثبات `requestId` در تلاش مجدد).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد (کل پروژه به عنوان آخرین تسک پنل مشتری!).
- [ ] `pnpm test` کامل سبز باشد (شامل `tickets.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] قوانین `MISCONDUCT` (هشدار محرمانه + الزام `eventId`/`bookingId`)، `CLOSED` (مخفی کردن فرم پاسخ + نمایش `result`)، `requestId` ایدمپوتنت و دریافت باینری پیوست با `download(..., 'post')` کاملاً تایید شده باشند.
- [ ] تغییر وضعیت تسک `11` در `plans/01-customer/MASTER-PLAN.md` به `DONE` (تکمیل کل پک `01-customer`!).
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
