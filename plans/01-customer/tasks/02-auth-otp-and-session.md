# تسک ۰۲ — ورود و ثبت‌نام پیامکی (OTP) و مدیریت نشست

- **شناسه تسک:** `customer-02`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` و `01-guest-landing-and-public-catalog.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. **مرحله ۱ ورود (شمارهٔ همراه):** صفحه `/login` با ورودی شمارهٔ ۱۱ رقمی شروع با `09` (تبدیل خودکار ارقام فارسی/عربی به انگلیسی، چیدمان LTR برای عدد، بدون تغییر جهت ارقام)، لینک به قوانین و حریم خصوصی (شیت یا مسیر `/rules` و `/privacy`)، حالت در حال ارسال و خطای شماره نامعتبر.
2. **مرحله ۲ ورود (تأیید کد پیامکی):** نمایش شماره با دکمه «ویرایش شماره»، ورودی کد OTP (پشتیبانی Paste یکپارچه، کیبورد عددی موبایل، پیش‌فرض ۶ رقم و سازگار با ۴–۸ رقم)، شمارش معکوس ارسال دوباره بر اساس `expiresIn` با `useTimer`، حالت بررسی کد.
3. **مدیریت دقیق همهٔ خطاهای OTP:**
   - `400` / `401`: کد اشتباه، کد منقضی یا مصرف‌شده (نمایش دقیق پیام فارسی سرور کنار ورودی کد).
   - `429`: مسدودی موقت ۱۰ دقیقه‌ای پس از ۵ کد اشتباه — نمایش حالت قفل موقت با زمان باقی‌مانده و غیرفعال‌سازی ارسال.
   - `503`: خطای موقت سرویس پیامک با دکمه تلاش دوباره.
4. **مسیریابی هوشمند پس از ورود موفق (`verify-otp`):**
   - فراخوانی `router.replace(...)` **و** `router.refresh()` تا لایوت سرور کوکی جدید را بخواند (هرگز `redirect()` در کلاینت نزنید).
   - منطق مقصد پس از ورود (با بررسی امنیت مسیر داخلی `returnTo` و جلوگیری از Open Redirect):
     1. اگر `profileCompleted === false` → انتقال به `paths.completeProfile()` (با حفظ `returnTo`).
     2. وگرنه اگر `questionsCompleted === false` → انتقال به `paths.questions()` (با حفظ `returnTo`).
     3. وگرنه اگر `returnTo` معتبر وجود داشت → نمایش حالت بررسی مقصد (`558:8083`) و بازگشت به همان دورهمی (در صورت پر بودن ظرفیت در مقصد، نمایش حالت `558:8097`).
     4. وگرنه → `paths.home()` (خانه عضو).

### خارج از دامنه (Non-Scope)
- فرم تکمیل مشخصات شناسنامه‌ای و پرسش‌های شناخت اجتماعی (تسک `03`).
- صفحه خانه عضو (تسک `04`) و خروج/نشست‌ها (تسک `10`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/bff-auth.md`
- `.claude/rules/routing.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/hooks.md`
- `.claude/rules/stores.md`
- `.claude/rules/testing.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۳ / ورود با شمارهٔ همراه` (`285:2831`) | `۰۱ / شمارهٔ همراه` (خالی) | `285:2832` |
| `۰۳` | `۰۲ / ورود شماره` (در حال تایپ) | `285:2926` |
| `۰۳` | `۰۳ / آمادهٔ دریافت کد` | `283:1632` |
| `۰۳` | `۰۴ / در حال ارسال` | `558:7974` |
| `۰۳.۱ / خطای شماره` (`871:19653`) | `۰۱ / شمارهٔ نامعتبر` | `198:1910` |
| `۰۴ / تأیید کد پیامک` (`283:1631`) | `۰۱ / دریافت پیامک` | `283:1729` |
| `۰۴` | `۰۲ / ورود کد` | `285:3018` |
| `۰۴` | `۰۳ / آمادهٔ تأیید` | `283:1769` |
| `۰۴` | `۰۴ / بررسی کد` | `558:7986` |
| `۰۴.۱ / خطاهای کد و ارسال دوباره` (`871:19654`) | `۰۱ / کد اشتباه` | `283:1814` |
| `۰۴.۱` | `۰۲ / کد منقضی` | `283:1863` |
| `۰۴.۱` | `۰۳ / کد مصرف‌شده` | `558:8000` |
| `۰۴.۱` | `۰۴ / محدودیت موقت` (۴۲۹ — ۱۰ دقیقه) | `558:8013` |
| `۰۴.۱` | `۰۵ / کد دوباره ارسال شد` | `558:8026` |
| `۰۸.۱ / بازگشت به دورهمی انتخابی` (`558:7973`) | `۰۱ / بررسی مقصد` | `558:8083` |
| `۰۸.۱` | `۰۲ / تکمیل ظرفیت` | `558:8097` |
| کامپوننت‌های `64:421` | `12 / Sign-in illustration` (`238:1011`), `15 / ورود و تأیید شماره` (`558:1586`: `Auth/Resend countdown`, `Auth/Lock countdown`, `Auth/Code`) | `558:1586` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` (پس از BFF) | خطاهای کلیدی |
|---|---|---|---|---|
| `requestOtp` | `POST /api/v1/customer/auth/request-otp` (بدون توکن، تحت rate-limit BFF) | `{ cellphone: '09xxxxxxxxx' }` | `{ expiresIn: number }` | `400` شماره نامعتبر · `429` تلاش زیاد · `503` پیامک در دسترس نیست |
| `verifyOtp` | `POST /api/v1/customer/auth/verify-otp` (BFF توکن را در کوکی `httpOnly` مهروموم و از پاسخ حذف می‌کند) | `{ cellphone: '09xxxxxxxxx', code: string (4–8 digits) }` | `{ isNew: boolean, customerId: string, profileCompleted: boolean, questionsCompleted: boolean }` | `400`/`401` کد اشتباه/منقضی/مصرف‌شده · `429` مسدودی ۱۰ دقیقه‌ای پس از ۵ خطا |
| `me` | `GET /api/bff/session/me` | — | `LoginDTO \| null` | در نشست نامعتبر کوکی پاک و `null` برمی‌گردد |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **کیبورد عددی اختصاصی (`558:1588`):** در Figma برای پروتوتایپ موبایل کیبورد عددی ترسیم شده؛ در وب‌اپ واقعی از کیبورد بومی سیستم‌عامل (`inputMode="numeric"` و `autoComplete="one-time-code"` / `tel`) استفاده کنید تا WebOTP و Paste بومی مرورگر کار کند و فیلد زیر کیبورد نرود.
2. **طول کد OTP:** API عدد ۴ تا ۸ رقمی می‌پذیرد و در Figma ۶ خانه نشان داده شده → `OtpInput` پیش‌فرض ۶ رقمی باشد و در صورت تغییر طول پیکربندی با prop سازگار بماند.
3. **بازگشت به مقصد (`returnTo`):** `returnTo` را فقط برای مسیرهای نسبی داخلی شروع‌شده با `/` (و نه `//` یا URL خارجی) بپذیرید تا آسیب‌پذیری Open Redirect ایجاد نشود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryInput`، `OtpInput`، `PrimaryButton`، `PrimaryCallout`، `useTimer`، `useFormValidation`، `zodValidate.Schema.cellphone` / `otp`، `useApiMutation`، `useRoutes`، `StringAPI` (تبدیل ارقام فارسی به انگلیسی) و `SignTemplate` (یا `CustomerTemplate` بدون نوار پایین) استفاده کن.

### فایل‌های ویرایشی / جایگزین‌شونده
- `src/components/organism/login/` — بازنویسی تمیز برای جریان ۲ مرحله‌ای OTP مشتری (پاسخ‌محور، نه ویزارد: مرحله شماره ← مرحله کد با حالت قفل ۴۲۹؛ بدون وابستگی به استور صفحه).
- `src/zustand/organism/login/` — ساده‌سازی به وضعیت UI مجاز (`step: 'phone' | 'otp'`, `cellphone`, `resendEndsAt` یا ثانیه، `lockMessage`, `returnTo`) — بدون ذخیرهٔ کد OTP یا توکن!
- `src/components/page/login/index.tsx` و `src/app/(sign)/login/page.tsx` — دریافت امن `returnTo` از `searchParams` در Server Component (یا `Suspense`) و پاس دادن به `Login`.
- `src/app/(sign)/layout.tsx` — در صورت داشتن `readSession()` معتبر، ریدایرکت سمت سرور بر اساس وضعیت پروفایل (`completeProfile` / `questions` / `home`).

### فایل‌های جدید
- `src/helper/safe-redirect/safe-redirect.ts` (یا تابع کوچک خالص در `src/components/organism/login/utils.ts` با تست واحد) برای اعتبارسنجی `returnTo` و انتخاب مقصد پس از ورود (`resolvePostLoginPath`).
- `src/tests/unit/organism/post-login-routing.test.ts` (تست واحد منطق مسیر پس از ورود و جلوگیری از Open Redirect).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check:changed` (و `pnpm check` در صورت تغییر ساختاری) سبز باشد.
- [ ] `pnpm test` سبز (شامل تست‌های BFF و `post-login-routing.test.ts`).
- [ ] `pnpm build` سبز (`(sign)/login` بدون خطای `useSearchParams`).
- [ ] پس از `verifyOtp` موفق، هم `router.replace` و هم `router.refresh()` اجرا شود و هیچ توکنی در پاسخ یا استور نماند.
- [ ] تغییر وضعیت تسک `02` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
