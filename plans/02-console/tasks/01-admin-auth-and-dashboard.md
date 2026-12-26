# تسک ۰۱ — ورود دومرحله‌ای با کپچا، حساب مدیر، نمای امروز و گزارش‌های تحلیلی

- **شناسه تسک:** `console-01`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. **ورود دومرحله‌ای راهبر (`/login`):**
   - چیدمان دو ستونه دسکتاپ منطبق با `1005:1246` (`Admin/Sign-in artwork` `1004:2032` در یک سمت و فرم در سمت دیگر).
   - مرحله ۱: نام کاربری (`username`), رمز عبور (`PasswordInput`), تصویر امنیتی کپچا (`POST /api/v1/console/auth/captcha` + دکمه نوسازی + ورودی `captchaCode`), و لینک «رمز را فراموش کرده‌ام» با دیالوگ راهنمای تماس با مدیر کل (بدون API فیک).
   - مرحله ۲: تأیید کد پیامک (`1005:1247`) با نمایش `cellphone` پوشیده، `OtpInput` (پشتیبانی ۴–۸ رقم)، شمارش معکوس بر اساس `expiresIn` (`useTimer`)، ارسال `verify-otp` با `{ challengeId, code }`، مدیریت خطاهای `401` (`1005:1250`, `1005:1251`) و `429` محدودیت تلاش (`1005:1252`).
   - پس از ورود موفق: `router.replace(paths.home())` و `router.refresh()`.
2. **صفحه «حساب من» مدیر (`/account` — `1017:14358`):**
   - نمایش مشخصات راهبر جاری از `account/info` (`username`, `firstName`, `lastName`, `roleName`, دامنه شهر/دورهمی `allCities`/`allEvents`).
   - فرم «تغییر رمز عبور» (`POST /api/v1/console/account/change-password`: `currentPassword`, `newPassword` ۱۲ تا ۱۲۸ کاراکتر + تکرار رمز) با اطلاع‌رسانی اینکه نشست‌های دیگر بسته می‌شوند.
   - دکمه «خروج از حساب» با `ConfirmModal` و `API.Auth.Endpoint.logout`.
3. **سرویس گزارش‌ها (`src/services/api/reports/`)** شامل هر ۶ endpoint.
4. **صفحه نمای کلی / داشبورد (`/`) با تب‌های مجوزدار:**
   - **تب «امروز» (`1005:1254` — دسترسی `BAHAM_REPORT_DASHBOARD`):** کارت‌های KPI (`StatCard`: مشتریان، دورهمی‌ها، رزروهای قطعی/موقت/ظرفیت آزاد، موارد نیازمند رسیدگی `pending`)، هشدارهای حیاتی `addressAlerts` (موعد انتشار نشانی رسیده ولی محل ناقص است) و `tableAlerts` (محدوده‌های آینده با فرد بدون میز یا میز تأییدنشده — لینک مستقیم به چیدمان میزها)، جدول «برنامه‌های امروز» (`1005:1256`–`1005:1257` از `reports/events` با `runningOnly`/تاریخ امروز) و زمان `generatedAt`.
   - **تب «گزارش عملکرد و قیف» (`1005:1255` — دسترسی `BAHAM_REPORT_PERFORMANCE` و `BAHAM_REPORT_EVENTS`):** فیلتر بازه زمانی (`fromDate`/`toDate` حداکثر ۳۶۶ روز) + فیلتر اختیاری `eventId`؛ نمایش `firstAttendance` (`registered`, `matured`, `notMatured`, `attended`, `percent` از `matured`) و قیف تبدیل (`funnel`: `login` با توجه به `null` بودن در فیلتر `eventId` یا راهبر محدود، `view`, `review`, `paymentStarted`, `confirmed`, `cancelled`, `attended`) و جدول گزارش ایونت‌ها (`absencePercent` در حالت `null` «ثبت نشده»، `ratingCount`, `openTickets`).
   - **تب «گزارش درآمد روزانه» (دسترسی `BAHAM_REPORT_REVENUE`):** نمودار (`LineChart`/`BarChart`) و جدول روزانه `gatewayPaid`، `refunded`، `withdrawn` (به تومان با `CurrencyAPI`) و تعداد `bookings`.
   - **تب «شناخت اعضا» (دسترسی `BAHAM_REPORT_INSIGHT`):**
     - زیرتب **ترجیحات** (`reports/insight/preferences` با فیلتر `joinedFrom`, `joinedTo`, `isBlacklisted`): نمایش توزیع پاسخ هر سؤال؛ **قانون حیاتی:** وقتی مخرج صفر و مقدار `null` است، متن «قابل محاسبه نیست» نمایش داده شود (هرگز `0%` نمایش ندهید!).
     - زیرتب **مشارکت** (`reports/insight/participation` با ۵ شاخص `CONFIRMED`, `ATTENDED`, `REPEAT`, `CANCELLED`, `ABSENT` + لینک کلیک‌پذیر هر شاخص به `paths.customers()` با ارسال دقیق `fromDate`/`toDate` بازگشتی و `participation` به `customers/list`!).

### خارج از دامنه (Non-Scope)
- ایجاد/ویرایش دورهمی، رزروها یا پرونده مشتریان (تسک‌های `02`، `06` و `07`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/bff-auth.md`
- `.claude/rules/services.md`
- `.claude/rules/routing.md`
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
| `۰۱ / ورود مدیر` (`1005:1245`) | `۰۱.۰۱ / ورود به پنل` (`1005:1246`), `۰۱.۰۲ / تأیید دومرحله‌ای` (`1005:1247`), `۰۱.۰۳ / بازیابی دسترسی` (`1005:1248`), `۰۱.۰۴ / ارسال راهنما` (`1005:1249`), `۰۱.۰۵ / خطای ورود` (`1005:1250`), `۰۱.۰۶ / کد نامعتبر` (`1005:1251`), `۰۱.۰۷ / محدودیت تلاش` (`1005:1252`) | `1005:1246`, `1005:1247` |
| `۰۲ / نمای کلی` (`1005:1253`) | `۰۲.۰۱ / امروز` (`1005:1254`), `۰۲.۰۲ / گزارش عملکرد` (`1005:1255`), `۰۲.۰۳ / برنامه‌های امروز` (`1005:1256`), `۰۲.۰۴ / فیلتر برنامه‌ها` (`1005:1257`) | `1005:1254`, `1005:1255` |
| `۱۸ / مدیران و مجوزها` | `۱۸.۰۸ / حساب من` | `1017:14358` |
| کامپوننت `64:421` | `Admin/Sign-in artwork` | `1004:2032` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی | خروجی `data` |
|---|---|---|---|---|
| `auth.captcha` | `POST /api/v1/console/auth/captcha` | عمومی | `{}` | `{ captchaId, image }` |
| `auth.login` | `POST /api/v1/console/auth/login` | عمومی (BFF rate-limit) | `{ username, password, captchaId?, captchaCode? }` | `{ challengeId, cellphone, expiresIn }` |
| `auth.verifyOtp` | `POST /api/v1/console/auth/verify-otp` | عمومی (BFF cookie) | `{ challengeId, code (4–8 digits) }` | `{ userId, username, firstName, lastName, roleName, accesses, allCities, cityIds, allEvents, eventIds }` (بدون token) |
| `account.info` | `POST /api/v1/console/account/info` | نشست معتبر | `{}` | مثل ورود بدون token (در BFF به عنوان `AUTH_INFO_PATH` نیز استفاده می‌شود) |
| `auth.logout` | `POST /api/v1/console/account/logout` | نشست معتبر (BFF) | `{}` | `{ loggedOut: true }` |
| `account.changePassword` | `POST /api/v1/console/account/change-password` | نشست معتبر | `{ currentPassword (1–128), newPassword (12–128) }` | `{}` (نشست‌های دیگر بسته می‌شوند) |
| `reports.dashboard` | `POST /api/v1/console/reports/dashboard` | `BAHAM_REPORT_DASHBOARD` | `{ fromDate?, toDate? }` (`YYYY-MM-DD`) | `{ generatedAt, customers, events, bookings, pending, addressAlerts, tableAlerts }` |
| `reports.events` | `POST /api/v1/console/reports/events` | `BAHAM_REPORT_EVENTS` | `{ status?, runningOnly?, cityId?, fromDate?, toDate?, limit?, offset? }` | صفحه (`absencePercent` ممکن است `null`, `ratingCount`, `openTickets`) |
| `reports.revenue` | `POST /api/v1/console/reports/revenue` | `BAHAM_REPORT_REVENUE` | `{ fromDate (الزامی), toDate (الزامی) }` | `{ items: [{ day, gatewayPaid, refunded, withdrawn, bookings }] }` |
| `reports.insightPreferences` | `POST /api/v1/console/reports/insight/preferences` | `BAHAM_REPORT_INSIGHT` | `{ joinedFrom?, joinedTo?, isBlacklisted? }` | `{ totalMembers, generatedAt, questions: [{ questionId, title, stage, isActive, answered, unanswered, unansweredPercent, options: [{ optionId, title, count, percent }] }] }` |
| `reports.insightParticipation` | `POST /api/v1/console/reports/insight/participation` | `BAHAM_REPORT_INSIGHT` | `{ joinedFrom?, joinedTo?, isBlacklisted?, fromDate?, toDate?, eventId?, areaId? }` | `{ totalMembers, generatedAt, fromDate, toDate, indicators: [{ key, count, base, baseCount, percent }] }` |
| `reports.performance` | `POST /api/v1/console/reports/performance` | `BAHAM_REPORT_PERFORMANCE` | `{ fromDate (الزامی), toDate (الزامی، ≤366 روز), eventId? }` | `{ generatedAt, firstAttendance: { registered, matured, notMatured, attended, percent }, funnel: { login, view, review, paymentStarted, confirmed, cancelled, attended } }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **کپچا و بازیابی رمز:** در Figma کپچا نیست و «بازیابی دسترسی» هست؛ در API برعکس است → کپچا (`auth/captcha`) به فرم ورود اضافه شود و دکمه «فراموشی رمز» پیام راهنمای تماس با مدیر سیستم را نمایش دهد.
2. **مخرج صفر (`null`) در گزارش‌ها:** در `insight/preferences`، `insight/participation`، `reports/events` (`absencePercent`) و `reports/performance` (`funnel.login`) مقدار `null` باید به صورت «قابل محاسبه نیست» / «ثبت نشده» نمایش داده شود نه صفر.
3. **باز کردن فهرست اعضا از گزارش مشارکت:** هنگام کلیک روی هر شاخص `CONFIRMED`/`ATTENDED`/`REPEAT`/`CANCELLED`/`ABSENT`، دقیقاً `fromDate` و `toDate` بازگشتی از سرور را به صفحه مشتریان (`paths.customers()`) پاس بدهید.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PasswordInput`, `OtpInput`, `StatCard`, `DataTable`, `PageTabs`, `PageHeader`, `DateRangePicker`, `LineChart`, `BarChart`, `DonutChart`, `PrimaryCallout`, `ConfirmModal`, `useAccess`, `useTimer`, `CurrencyAPI`, `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - افزودن `changePassword` به `src/services/api/auth/{endpoints,type}.ts` (یا `src/services/api/account/` — اگر فقط ۱ اکشن اضافی دارد در `account/` بسازید تا `auth/` فقط session-sensitive بماند).
  - `src/services/api/reports/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **کامپوننت‌ها و صفحات:**
  - تطبیق `src/components/organism/login/` و `src/components/page/login/` با طراحی `1005:1246–1252` و کپچای زنده.
  - `src/components/page/admin-account/` → `src/app/(dashboard)/account/page.tsx`
  - `src/components/page/dashboard/` (جایگزینی داشبورد نمونه با تب‌های «امروز»، «گزارش عملکرد»، «گزارش درآمد» و «شناخت اعضا» با گیت `useAccess`) → `src/app/(dashboard)/page.tsx`
- **تست واحد:** `src/tests/unit/services/reports.test.ts` (تست همهٔ ۶ endpoint گزارش و هندل `null` در درصدها).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `reports.test.ts` و تست‌های BFF).
- [ ] `pnpm build` سبز باشد.
- [ ] هر تب داشبورد فقط با دسترسی `useAccess().can(...)` متناظر نمایش داده شود و `null` در درصدها هرگز به `0%` تبدیل نشود.
- [ ] تغییر وضعیت تسک `01` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
