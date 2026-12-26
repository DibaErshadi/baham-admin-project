# تسک ۰۰ — راه‌اندازی کنسول راهبری، دیزاین‌سیستم دسکتاپ، منوی دسترسی و حالات مشترک

- **شناسه تسک:** `console-00`
- **پیش‌نیازها:** تکمیل فاز ۱ (تاییدشده روی برنچ `develop-frontend`؛ توجه: پیش‌فرض BFF/Auth در فاز ۱ از پیش روی کنسول `/api/v1/console/*` تنظیم شده است)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. **توکن‌های دیزاین‌سیستم همنشین (Light & Dark)** در `src/assets/styles/theme/{primitive,semantic,media}.css` مطابق مقادیر واقعی صفحه `64:420` (`Pine/Peach/Sand/Ink/Rose/Amber/Lake/Leaf`، شعاع‌ها، سایه‌ها و مقیاس تایپ فارسی — مشترک با پنل مشتری اما با کنترل‌های دسکتاپ `44px` برای فیلتر/جستجو و `48px` برای فرم‌ها/تب‌ها طبق `1004:1973`).
2. **تطبیق پوستهٔ دسکتاپ و ریسپانسیو (`DashboardTemplate`)** با طراحی سکشن `۲۰ / پنل مدیریت · دسکتاپ` (`1004:1973`) و `۲۰ / نمای فشرده` (`1005:1393`):
   - به‌روزرسانی `src/components/template/dashboard/routes.ts` با ساختار کامل منوی کنسول (نمای کلی، دورهمی‌ها، میزبان‌ها، رزروها، کاربران، مالی [استردادها، مدارک KYC، تراکنش‌ها و تطبیق، کدهای تخفیف، استعلام کیف پول]، پشتیبانی [تیکت‌ها، گزارش‌های محرمانه]، پیام‌ها و یادآورها، کاتالوگ پایه [جغرافیا، دسته‌بندی‌ها، پرسش‌ها]، تنظیمات [قوانین لغو، متن استرداد، قوانین سامانه، تنظیمات عددی]، مدیران و امنیت [راهبران، نقش‌ها، نشست‌ها، لاگ ممیزی]) — **هر ردیف با کد دقیق `accesses` جهت فیلتر خودکار توسط `filterRoutesByAccess`**.
   - اطمینان از کارکرد `NotAccess` در دسترسی مستقیم به URL بدون مجوز (`1005:1388`)، هدر پروفایل مدیر (نام، نقش، لینک «حساب من» و خروج)، و `MobileNav` کشویی در عرض کم (`1005:1394`–`1005:1397`).
3. **حالت‌های مشترک استاندارد (`۱۹ / حالت‌های مشترک`):** بررسی و یکپارچه‌سازی کامپوننت‌های `[CORE]` موجود (`PrimarySkeleton`, `EmptyState`, `ContentFailed`, `NotAccess`, `ConfirmModal`, `PrimaryCallout`) و ساخت ۲ الگوی کمکی قابل استفاده در همهٔ صفحات کنسول:
   - `VersionConflictBanner` / دیالوگ تعارض نسخه `409` (`1005:1391` — دکمه «بارگذاری نسخهٔ تازه»).
   - هوک/دیالوگ هشدار خروج بدون ذخیره (`1005:1392`) برای فرم‌های طولانی (ویزارد ایونت، ویرایش قانون لغو، ویرایش مجوز نقش).
4. **تعریف کامل همهٔ سازنده‌های مسیر در `src/lib/paths.ts`** برای کل ۱۵ ماژول کنسول (همهٔ مسیرهای لیست و جزئیات با شناسه UUID) و تأیید `PUBLIC_PATHS = [paths.login()]` در `src/proxy.ts`.
5. **تأیید و تکمیل لایهٔ BFF/Auth کنسول:**
   - بررسی `src/services/api/auth/{paths,type,endpoints}.ts` و `src/app/api/_lib/{auth-profile,session}.ts` که با `/api/v1/console/auth/{captcha,login,verify-otp}`، `/api/v1/console/account/{logout,info}` و فیلدهای `{ userId, username, firstName, lastName, roleName, accesses, allCities, cityIds, allEvents, eventIds }` همتراز باشند (تضمین اینکه `accesses`, `allCities`, `cityIds`, `allEvents`, `eventIds` در کوکی ذخیره نشوند و زنده از `AUTH_INFO_PATH` خوانده شوند).
6. **ساخت هلپر واحد پول ریال ↔ تومان (`src/helper/currency-api/`)** با تست واحد کامل (نمایش تومان با جداکننده هزارگان فارسی و تبدیل دقیق به ریال هنگام ارسال به API).
7. **متادیتای پنل مدیریت** در `src/lib/site-config.ts`، `src/app/layout.tsx` (`themeColor: '#176458'`) و `src/app/manifest.ts`.

### خارج از دامنه (Non-Scope)
- پیاده‌سازی صفحات دامنه‌ای (تسک‌های `01` تا `14`).
- تغییر در کدهای بک‌اند، `frontend-doc/` یا پوشهٔ `public/`.

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/components.md`
- `.claude/rules/routing.md`
- `.claude/rules/bff-auth.md`
- `.claude/rules/shared-code.md`
- `.claude/rules/platform.md`
- `.claude/rules/testing.md`
- `.agents/skills/new-component/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **دستور صریح برای Claude:** کل صفحه را نخوان! فقط Node IDهای جدول زیر را با `get_design_context` / `get_screenshot` بررسی کن.

| بخش Figma | صفحه | اسکرین / کامپوننت | Node ID |
|---|---|---|---|
| `01 / Color scales` & `02 / Light and dark` | `64:420` | پالت ۸ رنگ (`Pine/Peach/Sand/Ink/Rose/Amber/Lake/Leaf`) و Light/Dark | `71:2`, `71:328` |
| `03 / Type` & `04 / Layout` | `64:420` | تایپوگرافی `IRANSansX` + `DM Mono`، شعاع‌ها، سایه‌ها | `72:6`, `72:160` |
| `۲۰ / پنل مدیریت · دسکتاپ` | `64:421` | `Admin/Navigation`, `Admin/Brand`, `Admin/Search` (44px), `Admin/Filter` (44px), `Admin/Date` (44px), `Admin/Tab` (48px), `Admin/Field/*` (48px), `Admin/Cell/*` (44px), `Admin/Property`, `Admin/Avatar` | `1004:1973` |
| `۱۹ / حالت‌های مشترک` (`1005:1382`) | `926:20029` | بارگذاری (`1005:1383`), بدون داده (`1005:1384`), بدون نتیجه (`1005:1385`), خطای دریافت (`1005:1386`), خطای بخشی (`1005:1387`), دسترسی محدود (`1005:1388`), رکورد ناموجود (`1005:1389`), انقضای نشست (`1005:1390`), تعارض نسخه (`1005:1391`), خروج بدون ذخیره (`1005:1392`) | `1005:1383`..`1005:1392` |
| `۲۰ / نمای فشرده` (`1005:1393`) | `926:20029` | نمای امروز (`1005:1394`), منوی کشویی (`1005:1395`), فهرست رزروها (`1005:1396`), جزئیات رزرو (`1005:1397`) | `1005:1394`..`1005:1397` |

### توکن‌های واقعی کلیدی (از `64:420`)
- **Primary (Pine):** `700: #176458` (Light) / `200: #bcdfd2` (Dark) · Pressed `800: #104d42` · Subtle `100: #dfefe9`
- **Secondary (Peach):** `300: #f5af83` · Subtle `100: #ffebda`
- **Surfaces:** Canvas `Sand/50 #faf8f3` (`surface-secondary`) · Card `#ffffff` (`surface-primary`) · Muted `Ink/50 #f5f8f6` (`surface-tertiary`) · Dark: Canvas `Ink/950 #11221e` · Card `Ink/900 #20332e` · Raised/Muted `Ink/800 #30443d`
- **Text:** Primary `Ink/900 #20332e` (Dark `Ink/50 #f5f8f6`) · Secondary `Ink/600 #596963` (Dark `Ink/300 #bccdc5`)
- **Feedback:** Error `Rose/700 #a62632` (`Rose/50 #fff3f3`) · Warning `Amber/800 #733b09` (`Amber/50 #fff9e8`) · Success `Leaf/700 #1c6434` (`Leaf/50 #f0faf2`) · Info `Lake/700 #195399` (`Lake/50 #f0f7ff`)
- **Elevation:** `--shadow-color: rgb(16 62 55 / 0.08)` (Light) / `rgb(0 0 0 / 0.45)` (Dark) · Radius: کنترل‌ها `12px`، کارت‌ها `20px`، دیالوگ/شیت `24px`.

---

## ۴. قرارداد BFF و مسیرهای کنسول

- `AUTH_PATH` در `src/services/api/auth/paths.ts` روی مسیرهای کنسول باقی می‌ماند (`api/v1/console/auth/login`, `verify-otp`, `account/logout`, `session/me`) و `AUTH_INFO_PATH = 'api/v1/console/account/info'`.
- `SessionIdentity` در `src/app/api/_lib/session.ts` فقط `{ userId, username, firstName, lastName, roleName }` نگه می‌دارد تا `accesses`, `allCities`, `cityIds`, `allEvents`, `eventIds` همیشه زنده از `account/info` بارگذاری شوند (تغییر دامنه راهبر فوری اعمال می‌شود!).
- نکتهٔ مهم کنسول: هر راهبر فقط یک نشست فعال دارد؛ اگر نشست توسط ورود تازه بسته شود، `httpClient` روی ۴۰۱ رویداد `token-expired` می‌دهد و کاربر با پیام «انقضای نشست» (`1005:1390`) به `/login` هدایت می‌شود.

---

## ۵. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DashboardTemplate`, `DataTable`, `PageHeader`, `FilterRow`, `ActiveFilterBar`, `PageTabs`, `StatCard`, `ConfirmModal`, `FormModal`, `PrimaryDrawer`, `PrimaryModal`, `NotAccess`, `EmptyState`, `ContentFailed`, `PrimaryCallout` و `useAccess` حداکثر استفاده را ببر.

### فایل‌های ویرایشی / جدید
- `src/assets/styles/theme/{primitive,semantic,media}.css`
- `src/lib/site-config.ts`, `src/app/layout.tsx`, `src/app/manifest.ts`
- `src/lib/paths.ts` (کل سازنده‌های مسیر کنسول: `home`, `login`, `account`, `reports`, `events`, `eventNew`, `eventDetail(id)`, `eventEdit(id)`, `eventGroups(id)`, `hosts`, `hostDetail(id)`, `bookings`, `bookingDetail(id)`, `customers`, `customerDetail(id)`, `withdrawals`, `withdrawalDetail(id)`, `kyc`, `payments`, `discounts`, `walletLookup`, `tickets`, `ticketDetail(id)`, `confidentialTickets`, `notifications`, `reminders`, `settings`, `cancellationPolicies`, `withdrawalTerms`, `serviceRules`, `geo`, `categories`, `questions`, `admins`, `roles`, `sessions`, `auditLogs`)
- `src/components/template/dashboard/routes.ts` و تطبیق ظاهر `DashboardTemplate` با پالت و عرض `1004:1973` و نمای فشرده `1005:1393`
- `src/helper/currency-api/` + `src/tests/unit/helper/currency-api.test.ts` (در صورت نبود از قبل)
- `src/components/molecule/version-conflict-banner/` (یا `src/components/molecule/modals/` — الگوی `1005:1391` برای `409` تعارض نسخه) + تست واحد `filterRoutesByAccess` برای منوی جدید در `src/tests/unit/template/`.

---

## ۶. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` کامل سبز باشد (`typecheck`, `biome`, `validate:ai`, `check:arch`, `check:tailwind`).
- [ ] `pnpm test` کامل سبز باشد (همهٔ تست‌های امنیتی BFF + `currency-api` + تست فیلتر منوی `accesses`).
- [ ] `pnpm build` سبز باشد.
- [ ] وضعیت تسک `00` در `plans/02-console/MASTER-PLAN.md` به `DONE` تغییر داده شود.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
