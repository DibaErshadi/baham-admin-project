# تسک ۱۰ — مرکز اعلان‌ها، صفحه «حساب من»، نشست‌های فعال و خروج

- **شناسه تسک:** `customer-10`
- **پیش‌نیازها:** `03`، `06`، `08` و `09` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس اعلان‌ها (`src/services/api/notifications/`) شامل `list` و `read`.
2. تکمیل سرویس `src/services/api/profile/` با `sessionsList` و `sessionsTerminate` (خروج از طریق `API.Auth.Endpoint.logout` انجام می‌شود تا کوکی BFF هم پاک شود!).
3. **مرکز اعلان‌ها (`/notifications`) + نشانگر زنگوله در هدر خانه:**
   - خواندن `POST /api/v1/customer/notifications/list` (پشتیبانی از `unreadOnly`، `limit`/`offset` و دکمه «اعلان‌های قبلی» `1220:15676`). **قانون API:** دیدن فهرست چیزی را خوانده نمی‌کند!
   - نمایش شمارنده `unreadCount` روی زنگولهٔ اعلان‌ها (`Icon/Bell`) در هدر صفحه خانه.
   - دکمه «خواندن همه»: فراخوانی `notifications/read` با **`{ before: data.asOf }`** (حتماً `asOf` همان فهرست را بفرستید تا اعلان تازه‌رسیده پس از آن خوانده‌نشده بماند!).
   - کلیک روی هر اعلان: علامت‌گذاری تکی با `notifications/read` (`{ notificationIds: [id] }`) و مدیریت خطای ثبت خواندن (`1220:15606`) + هدایت دقیق بر اساس هر ۷ مقدار `destination`:
     - `BOOKING` → `paths.bookingDetail(bookingId)`
     - `TICKET` → `paths.ticketDetail(ticketId)`
     - `WITHDRAWAL` → `paths.withdrawalDetail(withdrawalId)`
     - `WITHDRAWAL_CORRECTION` → `paths.withdrawalDetail(withdrawalId)` (با باز کردن شیت اصلاح مدرک و نمایش `correctionDueAt`)
     - `SURVEY` → `paths.bookingSurvey(bookingId)`
     - `KYC` → `paths.accountKyc()`
     - `MESSAGE` → باز کردن شیت/صفحه متن کامل همین اعلان (`1220:15501`)
   - حالت مقصد ناموجود (`1220:15641` — مثلاً شناسه مقصد حذف یا نامعتبر)، حالت بدون اعلان (`1220:15536`) و خطای دریافت (`1220:15571`).
4. **صفحه «حساب من» (`/account` — تب چهارم نوار پایین `CustomerTemplate`):**
   - کارت خلاصه پروفایل: نام و نام خانوادگی، شماره همراه پوشیده، وضعیت تکمیل مشخصات، انتخاب/تغییر شهر فعلی (`CityPickerSheet` + `profile/set-city`) و سوییچ تم روشن/تاریک (`ToggleThemeButton`).
   - کارت/ردیف «تکمیل پرسش‌ها» (با شمارشگر زنده از `profile/questions/list` — شامل پرسش‌های `PROFILE` و هر سؤال جدید `SIGNUP` اضافه‌شده برای عضو قدیمی — باز کردن `SocialQuestionsFlow` از تسک `03`).
   - ردیف‌های ناوبری (`Navigation/List row`):
     - «اطلاعات هویتی» → `/account/identity` (`844:16503`: نمایش فقط‌خواندنی نام، نام خانوادگی، **جنسیت**، تاریخ تولد شمسی، شماره همراه + لینک «پیگیری اصلاح مشخصات» به `/support/new?topic=ACCOUNT`)
     - «احراز هویت» → `paths.accountKyc()` (ساخته‌شده در تسک `08`)
     - «حساب‌های بانکی من» → `paths.walletCards()`
     - «نشست‌های فعال» → `/account/sessions` (لیست نشست‌ها از `profile/sessions/list` + پایان هر نشست با `ConfirmModal` و `profile/sessions/terminate`)
     - «پشتیبانی» → `paths.support()`
     - «قوانین شرکت» (`/rules`)، «حریم خصوصی» (`/privacy`)، «راهنمای شرکت» (`/guide`)
   - ردیف «خروج از حساب» با `ConfirmModal` (`844:16696`) → فراخوانی `API.Auth.Endpoint.logout` (که `POST /api/v1/customer/profile/logout` را از BFF صدا می‌زند و کوکی را پاک می‌کند)، پاک‌سازی استور حساب، کش Query و انتقال به `paths.home()` + `router.refresh()`.

### خارج از دامنه (Non-Scope)
- صفحه ثبت تیکت و گفت‌وگوی پشتیبانی (تسک `11` — در این تسک فقط لینک‌ها به `paths.support()` و `paths.ticketNew()` وصل می‌شوند).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/bff-auth.md` (رفتار خروج و پاک‌سازی نشست/کش)
- `.claude/rules/routing.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۹.۲ / مرکز اعلان‌ها` (`1220:15465`) | `۰۱ / اعلان‌ها` | `1220:15466` |
| `۰۹.۲` | `۰۲ / پیام عمومی` (`MESSAGE`) | `1220:15501` |
| `۰۹.۲` | `۰۳ / هنوز اعلانی نداری` | `1220:15536` |
| `۰۹.۲` | `۰۴ / خطای دریافت` | `1220:15571` |
| `۰۹.۲` | `۰۵ / خطای ثبت خواندن` | `1220:15606` |
| `۰۹.۲` | `۰۶ / مقصد ناموجود` | `1220:15641` |
| `۰۹.۲` | `۰۷ / اعلان‌های قبلی` | `1220:15676` |
| `۲۰ / حساب، مشخصات و درخواست اصلاح` (`844:16383`) | `۰۱ / حساب من` | `844:16384` |
| `۲۰` | `۰۲ / اطلاعات هویتی` | `844:16503` |
| `۲۰` | `۰۳ / پیگیری اصلاح مشخصات` (مسیر به تیکت `ACCOUNT`) | `844:16568` |
| `۲۲ / خروج و بازگشت به شروع` (`871:19671`) | `۰۱ / تأیید خروج` | `844:16696` |
| کامپوننت `64:421` | `Icon/Bell` (`1220:15714`), `Navigation/List row` (`68:184`) | `68:184` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی |
|---|---|---|---|---|
| `notifications.list` | `POST /api/v1/customer/notifications/list` | `{ unreadOnly?: boolean, limit?, offset? }` | `{ total, limit, offset, items, unreadCount, asOf }` | دیدن فهرست چیزی را خوانده نمی‌کند. ۷ مقصد `destination`: `BOOKING`, `TICKET`, `WITHDRAWAL`, `WITHDRAWAL_CORRECTION`, `SURVEY`, `KYC`, `MESSAGE` |
| `notifications.read` | `POST /api/v1/customer/notifications/read` | `{ notificationIds?: uuid[], before?: ISO-8601 }` | `{ count }` | بدون شناسه = همه؛ برای «خواندن همه» حتماً `before: asOf` ارسال شود |
| `auth.logout` (BFF) | `POST /api/v1/customer/profile/logout` | `{}` | `{ loggedOut: true }` (پس از BFF) | از طریق `API.Auth.Endpoint.logout` و اکشن خروج استور حساب |
| `profile.sessionsList` | `POST /api/v1/customer/profile/sessions/list` | `{}` | `{ items }` | نشست‌های فعال عضو |
| `profile.sessionsTerminate` | `POST /api/v1/customer/profile/sessions/terminate` | `{ tokenId: uuid }` | `{}` | پایان یک نشست فعال |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **نشست‌های فعال من (`sessions/list` و `sessions/terminate`):** در Figma طراحی نشده اما در API وجود دارد → ردیف «نشست‌های فعال» در `/account` و صفحه `/account/sessions` با کامپوننت `SettingsRow` / `PrimaryCard` و `ConfirmModal` ساخته شود.
2. **جنسیت در `اطلاعات هویتی` (`844:16503`):** ردیف خواندنی جنسیت کنار نام و تاریخ تولد نمایش داده شود.
3. **سؤالات `SIGNUP` جدید برای عضو قدیمی:** در بخش «تکمیل پرسش‌ها» در حساب من، هم سؤالات `PROFILE` و هم سؤالات `SIGNUP` پاسخ‌داده‌نشدهٔ جدید قابل دسترسی باشند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `NotificationItem`، `SettingsRow`، `ToggleThemeButton`، `ProfileAvatar`، `ConfirmModal`، `PrimaryDrawer`، `StatusBadge`، `EmptyState`، `ContentFailed`، `CityPickerSheet` (تسک `01`)، `SocialQuestionsFlow` (تسک `03`) و `universal_account` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - `src/services/api/notifications/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
  - تکمیل `src/services/api/profile/{type,endpoints}.ts` با `sessionsList` و `sessionsTerminate`.
- **توابع خالص نگاشت مقصد اعلان:** `src/components/page/notifications/resolve-destination.ts` (تست‌پذیر برای هر ۷ مقدار `destination` + حالت مقصد ناموجود).
- **صفحات و روت‌ها (`src/app/(customer)/`):**
  - `src/components/page/notifications/` → `src/app/(customer)/notifications/page.tsx`
  - `src/components/page/account-hub/` → `src/app/(customer)/account/page.tsx`
  - `src/components/page/account-identity/` → `src/app/(customer)/account/identity/page.tsx`
  - `src/components/page/account-sessions/` → `src/app/(customer)/account/sessions/page.tsx`
  - اتصال بج `unreadCount` به آیکون زنگوله در هدر خانه (تسک `04`).
- **تست واحد:** `src/tests/unit/services/notifications-and-sessions.test.ts` + تست خالص `resolve-destination.ts` برای هر ۷ `destination` و `before: asOf`.

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل تست `resolve-destination` و `notifications-and-sessions`).
- [ ] `pnpm build` سبز باشد.
- [ ] دکمه «خواندن همه» حتماً `before: asOf` ارسال کند، خروج از طریق BFF کوکی و کش Query را پاک کند، و هر ۷ مقصد اعلان درست مسیریابی شوند.
- [ ] تغییر وضعیت تسک `10` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
