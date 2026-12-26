# تسک ۰۱ — ورود پیامکی میزبان، صفحه «حساب من» و مدیریت نشست‌های فعال

- **شناسه تسک:** `host-01`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس حساب میزبان (`src/services/api/account/`) برای `info`, `sessionsList` و `sessionsTerminate` (ورود و خروج از طریق `API.Auth.Endpoint` جهت مدیریت کوکی BFF).
2. **صفحه ورود پیامکی میزبان (`/login`):**
   - مرحله ۱ (شمارهٔ همراه): ورودی شمارهٔ ۱۱ رقمی شروع با `09` (تبدیل ارقام فارسی/عربی به انگلیسی، نمایش LTR، کیبورد عددی `inputMode="tel"`), دکمه «دریافت کد» → `POST /api/v1/host/auth/request-otp`.
   - **قاعدهٔ امنیتی ضد افشا (Anti-Enumeration):** درخواست کد برای شمارهٔ ناشناس هم پاسخ موفق `{ expiresIn }` می‌دهد. UI باید متن بی‌طرف نمایش دهد: *«اگر این شماره به‌عنوان میزبان ثبت شده باشد، کد تأیید پیامک می‌شود»*.
   - مرحله ۲ (تأیید کد پیامک): نمایش شماره + دکمه «ویرایش شماره»، `OtpInput` (پشتیبانی ۴–۸ رقم و Paste یکپارچه)، شمارش معکوس ارسال دوباره بر اساس `expiresIn` با `useTimer`، دکمه «تأیید و ورود» → `POST /api/v1/host/auth/verify-otp`.
   - مدیریت خطاها: `400`/`401` (کد اشتباه/منقضی کنار فیلد)، `429` (مسدودی ۱۰ دقیقه‌ای پس از ۵ خطا با قفل موقت دکمه و نمایش متن سرور)، `503` (خطای سرویس پیامک با دکمه تلاش دوباره).
   - پس از ورود موفق: `router.replace(paths.assignments())` **و** `router.refresh()`.
3. **صفحه «حساب من» (`/account` — تب دوم نوار پایین `HostTemplate`):**
   - نمایش اطلاعات زنده از `POST /api/v1/host/account/info`: نام نمایشی (`displayName`)، شناسه و کارت/فهرست میزبان‌ها و مجموعه‌های مرتبط (`hosts`).
   - ردیف تغییر تم روشن/تاریک (`ToggleThemeButton`) — کاربردی برای کار در کافه‌های کم‌نور!
   - ردیف «نشست‌های فعال من» → `/account/sessions`.
   - ردیف «خروج از حساب» با `ConfirmModal` → `API.Auth.Endpoint.logout` (پاک‌سازی کوکی BFF، استور حساب، کش Query) + `router.replace(paths.login())` و `router.refresh()`.
4. **صفحه «نشست‌های فعال من» (`/account/sessions`):**
   - خواندن `POST /api/v1/host/account/sessions/list` و نمایش لیست دستگاه‌ها/نشست‌های فعال (تاریخ ایجاد/آخرین فعالیت با `DateAPI`).
   - دکمه «پایان نشست» با `ConfirmModal` → `POST /api/v1/host/account/sessions/terminate` (`{ tokenId }`) + invalidate لیست نشست‌ها.

### خارج از دامنه (Non-Scope)
- لیست برنامه‌های میزبانی، تأیید/انصراف و حضور و غیاب مهمان‌ها (تسک `02`).
- ثبت‌نام میزبان جدید (میزبان فقط توسط راهبر در کنسول تعریف می‌شود).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/bff-auth.md`
- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/routing.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع الگوی UI در Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **دستور صریح برای Claude:** از این Node IDها صرفاً به عنوان الگوی بصری موبایل (بدون کپی کردن متن‌ها یا مسیرهای مشتری) استفاده کن.

| الگوی بصری مرجع | صفحه | Node ID |
|---|---|---|
| فرم شماره همراه و خطای شماره | `116:845` | `285:2832`, `198:1910` |
| فرم کد OTP، شمارش معکوس و محدودیت موقت `429` | `116:845` | `283:1729`, `558:8013` |
| کامپوننت‌های `Auth/Resend countdown` و `Auth/Lock countdown` | `64:421` | `558:1586` |
| الگوی صفحه «حساب من» و دیالوگ تأیید خروج | `116:845` | `844:16384`, `844:16696` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-host.md`)

| اکشن | مسیر | ورودی | خروجی `data` | خطاها و نکات امنیتی |
|---|---|---|---|---|
| `auth.requestOtp` | `POST /api/v1/host/auth/request-otp` (بدون توکن، BFF rate-limit) | `{ cellphone: '09xxxxxxxxx' }` | `{ expiresIn: number }` | برای شماره ناشناس هم موفق برمی‌گردد (ضد افشا)؛ `429`, `503` |
| `auth.verifyOtp` | `POST /api/v1/host/auth/verify-otp` (BFF cookie) | `{ cellphone: '09xxxxxxxxx', code (4–8 digits) }` | `{ personId, displayName }` (بدون token پس از BFF) | `400`/`401` کد اشتباه، `429` مسدودی ۱۰ دقیقه‌ای پس از ۵ خطا |
| `account.info` | `POST /api/v1/host/account/info` | `{}` | `{ personId, displayName, hosts }` | مشخصات میزبان و مجموعه‌های مرتبط |
| `auth.logout` | `POST /api/v1/host/account/logout` (BFF) | `{}` | `{ loggedOut: true }` | خروج و پاک‌سازی کوکی و کش Query |
| `account.sessionsList` | `POST /api/v1/host/account/sessions/list` | `{}` | `{ items }` | نشست‌های فعال میزبان |
| `account.sessionsTerminate` | `POST /api/v1/host/account/sessions/terminate` | `{ tokenId: uuid }` | `{}` | پایان نشست انتخابی |

---

## ۵. نکات عدم وجود صفحه Figma اختصاصی

1. در صفحه ورود پنل میزبان هیچ لینک ثبت‌نام یا ورود مهمان نمایش ندهید؛ زیر عنوان راهنمای کوتاه قرار دهید: *«ورود ویژهٔ میزبان‌های تأییدشده با شمارهٔ همراه ثبت‌شده نزد هم‌نشین»*.
2. در صفحه «حساب من» هیچ گزینهٔ کیف پول، پرسشنامه یا پشتیبانی مشتری قرار نگیرد؛ فقط `displayName`، `hosts`، «نشست‌های فعال»، سوییچ تم و «خروج از حساب».

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryInput`, `OtpInput`, `PrimaryButton`, `PrimaryCallout`, `PrimaryCard`, `SettingsRow`, `ToggleThemeButton`, `ConfirmModal`, `EmptyState`, `ContentFailed`, `useTimer`, `useFormValidation`, `zodValidate.Schema.cellphone`, `StringAPI`, `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/account/{type,endpoints,index}.ts` (`info`, `sessionsList`, `sessionsTerminate`) + ثبت در `src/services/api/index.ts`.
- **ورود:** بازنویسی `src/components/organism/login/` و `src/zustand/organism/login/` برای OTP میزبان → `src/components/page/login/` → `src/app/(sign)/login/page.tsx` (با redirect سمت سرور در `(sign)/layout.tsx` به `paths.assignments()` در صورت داشتن نشست).
- **حساب من و نشست‌ها (`src/app/(host)/account/`):**
  - `src/components/page/host-account/` → `src/app/(host)/account/page.tsx`
  - `src/components/page/host-sessions/` → `src/app/(host)/account/sessions/page.tsx`
- **تست واحد:** `src/tests/unit/services/host-account.test.ts` (تست `info`, `sessionsList`, `sessionsTerminate` و تست `auth/request-otp` + `verify-otp`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `host-account.test.ts` و تست‌های BFF).
- [ ] `pnpm build` سبز باشد.
- [ ] پیام ضد افشای شماره در مرحله ۱ ورود، مدیریت ۴۲۹ و `router.replace` + `router.refresh` پس از ورود تایید شده باشند.
- [ ] تغییر وضعیت تسک `01` در `plans/03-host/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
