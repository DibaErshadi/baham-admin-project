# تسک ۰۸ — صف برداشت وجه، بررسی سه‌گانه، واریز دستی و صف مدارک KYC

- **شناسه تسک:** `console-08`
- **پیش‌نیازها:** `07-customers-and-profiles.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس برداشت‌ها (`src/services/api/withdrawals/` شامل ۱۱ endpoint عملیاتی؛ `terms/get|set` در تسک `11` به همین ماژول یا `settings` اضافه می‌شوند) و سرویس KYC (`src/services/api/kyc/` شامل ۳ endpoint از جمله `download('api/v1/console/kyc-files/get', 'post')`).
2. **صف درخواست‌های برداشت (`/finance/withdrawals` — `1005:1313`):**
   - کارت‌های شمارنده وضعیت (`statusCounts: { status, count, amount }` از پاسخ `withdrawals/list`) + فیلتر سریع با کلیک روی هر وضعیت.
   - `DataTable` با فیلترهای `status` (۱۰ وضعیت رسمی)، `customerId`, `assigneeId` (با فیلتر سریع «پرونده‌های من» و «بدون مسئول»), `search` (کد، نام یا همراه), `fromDate`/`toDate` و صفحه‌بندی (`limit`/`offset`).
3. **صفحه پروندهٔ برداشت (`/finance/withdrawals/[withdrawalId]` — `1005:1314` تا `1005:1332` و `1005:1343`–`1005:1345`):**
   - **قاعدهٔ طلایی هم‌زمانی (`version`):** همهٔ اکشن‌ها `version` آخرین خواندن را می‌فرستند؛ روی `409` هرگز تکرار خودکار نکنید و با `VersionConflictBanner` پرونده را دوباره `withdrawals/get` کنید.
   - نمایش اطلاعات کامل: `identityStatus` (`APPROVED`/`PENDING`/`REJECTED`/`MISSING`), `cardStatus`, `shebaStatus`, `documentType`, شماره کارت و شبا (فقط با `BAHAM_WITHDRAWAL_CARD_VIEW` باز نمایش داده می‌شود و در غیر این صورت پوشیده از سرور می‌آید), `assigneeId`, `history` (`VerticalTimeline`).
   - **مشاهدهٔ تصویر مدرک هویتی (`1005:1316` / `1014:8420`):** با دکمه «مشاهده مدرک» (دسترسی `BAHAM_KYC_FILE_VIEW`)، فراخوانی `POST /api/v1/console/kyc-files/get` با `{ kycId }` از طریق `download(..., 'post')` و نمایش در مودال امن (با `URL.revokeObjectURL` در بستن).
   - **مسیر مرحله‌به‌مرحلهٔ عملیات:**
     1. **برعهده گرفتن (`withdrawals/claim`):** با `version` (همچنان لازم وقتی راهبر دیگری پرونده `PAYING`/`RECONCILING` را تحویل می‌گیرد).
     2. **سه بررسی مجزا (`withdrawals/review` — `1005:1315`, `1005:1317`):** برای هر سه مورد `IDENTITY`, `CARD`, `SHEBA` امکان تأیید یا رد (`approved`, `reference`, `note` [الزامی در رد], `internalNote`). هشدار واضح هنگام `approved=false`: مغایرت قطعی باعث رد کامل درخواست و آزادسازی مبلغ می‌شود!
     3. **درخواست اصلاح مدرک (`withdrawals/request-correction` — `1005:1320`–`1005:1322`):** مهلت ۷ روزه (`correctionDueAt`)، فیلد الزامی `note` (قابل نمایش به مشتری — یادآوری: بدون شماره کارت، حساب و کد ملی!) + `internalNote`.
     4. **تأیید و ورود به صف واریز (`withdrawals/approve` — `1005:1318`):** فقط وقتی هر سه بررسی تأیید شده باشند!
     5. **رد قطعی (`withdrawals/reject` — `1005:1323`–`1005:1324`):** فقط پیش از شروع واریز، با `note` الزامی (مشتری می‌بیند) و `internalNote`.
     6. **شروع واریز (`withdrawals/start-payment` — `1005:1327`–`1005:1328`):** هشدار صریح: «**پیش از** انتقال در بانک بزنید؛ پس از آن رد و اصلاح بسته است و فقط مسئول پرونده نتیجه را ثبت می‌کند».
     7. **ثبت واریز قطعی (`withdrawals/mark-paid` — `1005:1329`–`1005:1331`):** `amount` (ریال برابر مبلغ درخواست)، `bankName`, `trackingCode` (یکتا در هر بانک — مدیریت خطای مرجع تکراری `1005:1331`), `paidAt` (ISO-8601 با offset), `internalNote`.
     8. **مغایرت واریز (`withdrawals/mark-uncertain` و `withdrawals/mark-failed` — `1005:1332`, `1005:1343`–`1005:1345`):**
        - `mark-uncertain`: نتیجه بانک نامعلوم (مبلغ مسدود می‌ماند — هشدار: انتقال را تکرار نکنید!).
        - `mark-failed`: شکست قطعی واریز و آزادسازی مبلغ (با `note` برای مشتری و `internalNote`).
4. **صف مستقل مدارک احراز هویت (`/finance/kyc`):**
   - `DataTable` با `kyc/list` (فیلتر `status`: `PENDING`/`APPROVED`/`REJECTED`/`REPLACED`, `level`: `3`/`4`, `customerId`), نمایش تصویر/ویدئو مدرک با `kyc-files/get` (`download(..., 'post')`) و تأیید/رد با `kyc/review` (مدیریت خطای `409`: مدرکِ برداشتِ در انتظار بررسی فقط از داخل پرونده برداشت با `withdrawals/review` بررسی می‌شود + لینک مستقیم به پرونده برداشت!).

### خارج از دامنه (Non-Scope)
- متن زمان‌بندی واریز `withdrawals/terms/get|set` (تسک `11`).
- تراکنش‌های درگاه و تطبیق پرداخت (`payments/*`) (تسک `09`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md` (`download('api/v1/console/kyc-files/get', 'post')`)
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
| `۱۰ / استرداد و بررسی مدارک` (`1005:1312`) | `۱۰.۰۱ / صف استرداد` (`1005:1313`), `۱۰.۰۲ / پروندهٔ استرداد` (`1005:1314`), `۱۰.۰۳ / بررسی دستی` (`1005:1315`), `۱۰.۰۴ / مشاهدهٔ مدرک نمونه` (`1005:1316`), `۱۰.۰۵ / تأیید سه بررسی` (`1005:1317`), `۱۰.۰۶ / در انتظار واریز` (`1005:1318`) | `1005:1313`..`1005:1318` |
| `۱۱ / اصلاح و رد درخواست` (`1005:1319`) | `۱۱.۰۱`..`۱۱.۰۹` (`1005:1320`..`1005:1325`, `1014:8419`..`1014:8421`) | `1005:1320`, `1005:1323`, `1014:8420` |
| `۱۲ / واریز دستی` (`1005:1326`) | `۱۲.۰۱ / شروع واریز` (`1005:1327`), `۱۲.۰۲ / در حال واریز` (`1005:1328`), `۱۲.۰۳ / ثبت نتیجه` (`1005:1329`), `۱۲.۰۴ / ثبت موفق` (`1005:1330`), `۱۲.۰۵ / مرجع تکراری` (`1005:1331`), `۱۲.۰۶ / نتیجهٔ نامشخص` (`1005:1332`) | `1005:1327`..`1005:1332` |
| `۱۴ / مغایرت‌های مالی` (بخش واریز) | `۱۴.۰۲ / مغایرت واریز` (`1005:1343`), `۱۴.۰۳ / ثبت نتیجهٔ بانک` (`1005:1344`), `۱۴.۰۴ / شکست قطعی` (`1005:1345`) | `1005:1343`..`1005:1345` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `list` | `POST /api/v1/console/withdrawals/list` | `BAHAM_WITHDRAWAL_LIST` | `{ status?, customerId?, assigneeId?, search?, fromDate?, toDate?, limit?, offset? }` → صفحه + `statusCounts` |
| `get` | `POST /api/v1/console/withdrawals/get` | `BAHAM_WITHDRAWAL_GET` | `{ withdrawalId }` → درخواست + `identityStatus`, `cardStatus`, `shebaStatus`, `kycId`, `documentType`, `version`, `assigneeId`, `history` |
| `claim` | `POST /api/v1/console/withdrawals/claim` | `BAHAM_WITHDRAWAL_CLAIM` | `{ withdrawalId, version }` |
| `review` | `POST /api/v1/console/withdrawals/review` | `BAHAM_WITHDRAWAL_REVIEW` | `{ withdrawalId, version, check: 'IDENTITY'\|'CARD'\|'SHEBA', approved, reference?, note? (الزامی در رد), internalNote? }` |
| `requestCorrection` | `POST /api/v1/console/withdrawals/request-correction` | `BAHAM_WITHDRAWAL_CORRECTION` | `{ withdrawalId, version, note (الزامی برای مشتری), internalNote? }` → + `correctionDueAt` |
| `approve` | `POST /api/v1/console/withdrawals/approve` | `BAHAM_WITHDRAWAL_APPROVE` | `{ withdrawalId, version, internalNote? }` |
| `reject` | `POST /api/v1/console/withdrawals/reject` | `BAHAM_WITHDRAWAL_REJECT` | `{ withdrawalId, version, note (الزامی), internalNote? }` |
| `startPayment` | `POST /api/v1/console/withdrawals/start-payment` | `BAHAM_WITHDRAWAL_START` | `{ withdrawalId, version }` |
| `markPaid` | `POST /api/v1/console/withdrawals/mark-paid` | `BAHAM_WITHDRAWAL_PAY` | `{ withdrawalId, version, amount (ریال), bankName, trackingCode, paidAt (ISO+offset), internalNote? }` |
| `markUncertain` | `POST /api/v1/console/withdrawals/mark-uncertain` | `BAHAM_WITHDRAWAL_RECONCILE` | `{ withdrawalId, version, internalNote (الزامی) }` |
| `markFailed` | `POST /api/v1/console/withdrawals/mark-failed` | `BAHAM_WITHDRAWAL_RECONCILE` | `{ withdrawalId, version, note (الزامی), internalNote? }` |
| `kyc.list` | `POST /api/v1/console/kyc/list` | `BAHAM_KYC_LIST` | `{ status?, level? (3..4), customerId?, limit?, offset? }` |
| `kyc.review` | `POST /api/v1/console/kyc/review` | `BAHAM_KYC_REVIEW` | `{ kycId, approved, note? }` (`409` برای مدرک برداشت در انتظار بررسی) |
| `kyc.getFile` | `POST /api/v1/console/kyc-files/get` | `BAHAM_KYC_FILE_VIEW` | `{ kycId }` → باینری (`download(..., 'post')`) |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **صف مستقل KYC (`kyc/list`, `kyc/review`):** در Figma فقط بررسی مدرک داخل پرونده برداشت دیده می‌شود → صفحه `/finance/kyc` با جدول و مودال مشاهده مدرک/ویدئو (سطح ۳ و ۴) اضافه شود.
2. **هشدار متن مشتری (`note`):** در `request-correction`, `reject`, `mark-failed` راهنمای واضح زیر فیلد `note` باشد: «این متن به مشتری نمایش داده می‌شود؛ از نوشتن شماره کارت، شبا یا کد ملی در آن خودداری کنید».

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `StatCard`, `StatusBadge`, `VerticalTimeline`, `FormModal`, `ConfirmModal`, `PrimaryModal` (مشاهده مدرک باینری), `PrimaryCallout`, `CopyButton`, `VersionConflictBanner`, `CurrencyAPI`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - `src/services/api/withdrawals/{type,model,endpoints,index}.ts`
  - `src/services/api/kyc/{type,model,endpoints,index}.ts` (با `download('api/v1/console/kyc-files/get', 'post')`)
  - ثبت در `src/services/api/index.ts`.
- **ارگانیسم قابل استفاده مجدد:** `src/components/organism/kyc-file-viewer-modal/index.tsx` (دریافت باینری `kyc-files/get` و رندر تصویر یا ویدئو با cleanup `URL.revokeObjectURL`).
- **صفحات و روت‌ها (`src/app/(dashboard)/finance/`):**
  - `src/components/page/withdrawals/` → `src/app/(dashboard)/finance/withdrawals/page.tsx`
  - `src/components/page/withdrawal-detail/` (شامل مودال‌های `review`, `correction`, `reject`, `mark-paid`, `mark-uncertain`, `mark-failed`) → `src/app/(dashboard)/finance/withdrawals/[withdrawalId]/page.tsx`
  - `src/components/page/kyc-queue/` → `src/app/(dashboard)/finance/kyc/page.tsx`
  - اتصال لیست برداشت‌های فیلترشده در تب «استردادها» پرونده کاربر (`src/components/page/customer-detail/`).
- **تست واحد:** `src/tests/unit/services/withdrawals-kyc-console.test.ts` (تست هر ۱۴ endpoint و `download(..., 'post')`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `withdrawals-kyc-console.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] کنترل دقیق `version` در همهٔ اکشن‌ها، آزادسازی `ObjectURL` پس از بستن مودال مدرک، و مدیریت `409` در `kyc/review` تایید شده باشند.
- [ ] تغییر وضعیت تسک `08` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
