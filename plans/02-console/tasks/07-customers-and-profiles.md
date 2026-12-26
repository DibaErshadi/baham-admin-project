# تسک ۰۷ — مدیریت کاربران، فیلترهای پیشرفته، پرونده عضو، کیف پول و لیست سیاه

- **شناسه تسک:** `console-07`
- **پیش‌نیازها:** `06-bookings-management.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس مشتریان (`src/services/api/customers/`) شامل هر **۶ endpoint**.
2. **صفحه فهرست و جستجوی کاربران (`/customers` — `1005:1297`):**
   - `DataTable` با نمایش شناسه، نام، شماره پوشیده (`0912****567`), شهر، سطح KYC، وضعیت پرسشنامه (`questionnaireStatus`)، وضعیت حساب (فعال / لیست سیاه).
   - **راهنمای جستجو بر اساس مجوز (`BAHAM_CUSTOMER_CONTACT`):** بدون این مجوز راهنما نشان دهد جستجو با شماره فقط با شمارهٔ کامل کار می‌کند؛ جستجو با کد ملی برای همه فقط با ۱۰ رقم کامل.
   - **فیلترهای پایه:** `search`, `cityId`, `gender`, `kycLevel` (۱..۴), `isBlacklisted`, `joinedFrom`/`joinedTo`.
   - **فیلترهای پیشرفته مجوزدار (گیت دقیق با `useAccess` تا `403` ناخواسته نخورد):**
     - `questionnaire` (`NOT_STARTED`, `SIGNUP_INCOMPLETE`, `PROFILE_PENDING`, `COMPLETE`) — فقط با `BAHAM_CUSTOMER_FILTER`.
     - `optionIds` (حداکثر ۱۰۰ گزینه از پرسش‌ها؛ گزینه‌های یک سؤال با «یا» و سؤال‌های مختلف با «و») — فقط با **هر دو** `BAHAM_CUSTOMER_FILTER` و `BAHAM_CUSTOMER_ANSWERS`.
     - `participation` (`CONFIRMED`, `ATTENDED`, `REPEAT`, `CANCELLED`, `ABSENT`) همراه با `fromDate`, `toDate`, `eventId`, `areaId` — فقط با `BAHAM_CUSTOMER_PARTICIPATION`.
   - پشتیبانی از query params ورودی از گزارش «شناخت اعضا: مشارکت» (تسک `01`) تا عدد `total` دقیقاً با گزارش یکی باشد.
3. **صفحه پروندهٔ کاربر (`/customers/[customerId]` — `1005:1298` تا `1005:1311`):**
   - هدر پرونده با وضعیت حساب، سطح KYC، `participantScore`، تعداد تیکت باز (`openTicketCount`)، `rulesVersion`/`rulesAcceptedAt` و شماره تماس (کامل فقط با `BAHAM_CUSTOMER_CONTACT`).
   - **تب ۱ — مشخصات و ثبت‌نام (`1005:1298`):** اطلاعات شناسنامه‌ای + بخش پاسخ‌های شناخت اجتماعی (`answers` — **نکته حیاتی:** بدون `BAHAM_CUSTOMER_ANSWERS` کلید `answers` اصلاً در پاسخ نیست؛ نمایش «دسترسی به پاسخ‌ها ندارید» نه «بدون پاسخ»!).
     - اکشن **اصلاح مشخصات (`customers/correct-profile` — دسترسی `BAHAM_CUSTOMER_PROFILE_CORRECT`):** مودال ویرایش `firstName`, `lastName`, `gender`, `birthDate` (۱۸+ با `DateAPI`) و `reason` الزامی — **اگر `kycLevel >= 2` بود غیرفعال با توضیح «پس از احراز هویت سطح ۲ اصلاح مشخصات بسته است»**.
   - **تب ۲ — رزروها و سابقه مشارکت (`1005:1299`–`1005:1300`):** خواندن `customers/participation` (با `BAHAM_CUSTOMER_PARTICIPATION` + فیلتر `fromDate`/`toDate`)، نمایش کارت‌های `totals` (`confirmed`, `attended`, `absent`, `cancelled`) و جدول ردیف‌ها با ۷ وضعیت `outcome` (`UPCOMING`, `ATTENDED`, `ABSENT`, `NOT_RECORDED`, `MEMBER_CANCELLED`, `ADMIN_CANCELLED`, `ORGANIZER_CANCELLED` — توضیح اینکه لغو برگزارکننده در `totals` شمرده نمی‌شود).
   - **تب ۳ — گردش کیف پول (فقط‌خواندنی، `1005:1301` — دسترسی `BAHAM_CUSTOMER_WALLET`):** خواندن `customers/wallet`، نمایش ۵ عدد موجودی (`balance`, `available`, `blocked`, `blockedForBooking`, `blockedForWithdrawal`) و جدول صفحه‌بندی‌شده `transactions` با فیلترهای `type` (`BOOKING_PAYMENT`, `CANCEL_REFUND`, `EVENT_CANCEL_REFUND`, `ADMIN_REFUND`, `LATE_PAYMENT`, `WITHDRAWAL`), `direction` (`IN`/`OUT`), `fromDate`, `toDate` (فیلتر فقط روی گردش اثر دارد نه موجودی).
   - **تب ۴ — استردادها، ارتباطات/پیام‌ها، امتیازها و سوابق (`1005:1302`–`1005:1307`):** اتصال مجوزدار به لیست‌های فیلترشده بر اساس `customerId` (تیکت‌ها، برداشت‌ها، پیام‌ها `notifications/messages` و تاریخچه ممیزی `audit/history` با `entityType: 'CUSTOMER'` به مرور در تسک‌های `08`، `10`، `12` و `14`).
   - **اکشن تعلیق / رفع تعلیق حساب (`customers/blacklist` — `1005:1308`–`1005:1310` — دسترسی `BAHAM_CUSTOMER_BLACKLIST`):** مودال با فیلد الزامی `reason` (≤۱۰۰۰) برای افزودن به لیست سیاه یا خروج از آن.

### خارج از دامنه (Non-Scope)
- ساخت خود صفحات تیکت، برداشت یا ممیزی (این‌ها در تسک‌های `08`، `10` و `14` به تب‌های مرتبط متصل می‌شوند).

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
| `۰۸ / کاربران و پروندهٔ کاربر` (`1005:1296`) | `۰۸.۰۱ / کاربران` (`1005:1297`), `۰۸.۰۲ / مشخصات و ثبت‌نام` (`1005:1298`), `۰۸.۰۳ / رزرو و حضور` (`1005:1299`), `۰۸.۰۴ / سفارش‌ها` (`1005:1300`), `۰۸.۰۵ / گردش کیف` (`1005:1301`), `۰۸.۰۶ / استردادها` (`1005:1302`), `۰۸.۰۷ / ارتباطات` (`1005:1303`), `۰۸.۰۸ / سوابق` (`1005:1304`) | `1005:1297`..`1005:1304` |
| `۰۹ / دسترسی و ارتباط با کاربر` (`1005:1305`) | `۰۹.۰۱ / امتیازها` (`1005:1306`), `۰۹.۰۲ / پیام‌ها` (`1005:1307`), `۰۹.۰۳ / تعلیق حساب` (`1005:1308`), `۰۹.۰۴ / حساب معلق` (`1005:1309`), `۰۹.۰۵ / رفع تعلیق` (`1005:1310`), `۰۹.۰۶ / نمای پشتیبان` (`1005:1311`) | `1005:1306`..`1005:1311` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `list` | `POST /api/v1/console/customers/list` | `BAHAM_CUSTOMER_LIST` (+ گیت فیلترها) | `{ search?, cityId?, gender?, kycLevel?, isBlacklisted?, joinedFrom?, joinedTo?, optionIds? (≤100), questionnaire?, participation?, fromDate?, toDate?, eventId?, areaId?, limit?, offset? }` | صفحه با `questionnaireStatus`؛ گزینه حذف‌شده `400` و فیلتر بدون مجوز `403` می‌دهد |
| `participation` | `POST /api/v1/console/customers/participation` | `BAHAM_CUSTOMER_PARTICIPATION` | `{ customerId, fromDate?, toDate?, limit?, offset? }` | صفحه `{ bookingId, eventId, eventTitle, startsAt, areaTitle, confirmedAt, updatedAt, outcome }` + `totals: { confirmed, attended, absent, cancelled }` |
| `get` | `POST /api/v1/console/customers/get` | `BAHAM_CUSTOMER_GET` | `{ customerId }` | مشتری + `bookings`, `participantScore`, `openTicketCount`, `rulesVersion`, `rulesAcceptedAt` (+ `answers` فقط با `BAHAM_CUSTOMER_ANSWERS`) |
| `correctProfile` | `POST /api/v1/console/customers/correct-profile` | `BAHAM_CUSTOMER_PROFILE_CORRECT` | `{ customerId, firstName, lastName, gender, birthDate (YYYY-MM-DD, ≥18), reason (≤1000) }` | مشتری (پس از KYC سطح ۲ بسته است) |
| `wallet` | `POST /api/v1/console/customers/wallet` | `BAHAM_CUSTOMER_WALLET` | `{ customerId, type?, direction?, fromDate?, toDate?, limit?, offset? }` | `{ balance, available, blocked, blockedForBooking, blockedForWithdrawal, transactions (صفحه) }` |
| `blacklist` | `POST /api/v1/console/customers/blacklist` | `BAHAM_CUSTOMER_BLACKLIST` | `{ customerId, blacklisted, reason (≤1000) }` | مشتری |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **نبود کلید `answers` بدون مجوز:** در کد باید `'answers' in customer && Array.isArray(customer.answers)` (همراه با `can('BAHAM_CUSTOMER_ANSWERS')`) چک شود تا فقدان مجوز با «پاسخ نداده» اشتباه نشود.
2. **اصلاح مشخصات و فیلترهای پیشرفته:** در Figma دیده نمی‌شوند اما در API رسمی‌اند → در پرونده عضو و نوار فیلترها با گیت دقیق مجوز قرار گیرند.
3. **کیف پول عضو برای استفاده مجدد در منوی مالی (`09`):** کامپوننت `CustomerWalletPanel` را به صورت ارگانیسم مستقل بسازید تا هم در تب «گردش کیف» پرونده کاربر (`1005:1301`) و هم در صفحه «استعلام کیف پول» منوی مالی (تسک `09`) reuse شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `ActiveFilterBar`, `StatCard`, `StatusBadge`, `DescriptionList`, `FormModal`, `ConfirmModal`, `PrimaryCallout`, `CurrencyAPI`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/customers/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/customers/index.ts` (فیلترهای متعهدشده فهرست).
- **ارگانیسم قابل استفاده مجدد:** `src/components/organism/customer-wallet-panel/index.tsx` (props: `customerId`, نمایش ۵ موجودی + جدول فیلتردار `transactions`).
- **صفحات و روت‌ها (`src/app/(dashboard)/customers/`):**
  - `src/components/page/customers/` → `src/app/(dashboard)/customers/page.tsx`
  - `src/components/page/customer-detail/` (شامل `components/profile-tab`, `components/participation-tab`, `components/correct-profile-modal`, `components/blacklist-modal`) → `src/app/(dashboard)/customers/[customerId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/customers.test.ts` (تست هر ۶ endpoint و شرط ارسال `fromDate`/`toDate` فقط همراه `participation`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `customers.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] فیلترهای مجوزدار (`optionIds`, `questionnaire`, `participation`) فقط با دسترسی‌های دقیق خود ارسال شوند، `correct-profile` برای `kycLevel >= 2` قفل باشد و نبود `answers` با «پاسخ نداده» اشتباه نشود.
- [ ] تغییر وضعیت تسک `07` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
