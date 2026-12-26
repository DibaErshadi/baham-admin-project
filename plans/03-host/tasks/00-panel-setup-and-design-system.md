# تسک ۰۰ — راه‌اندازی پنل میزبان، دیزاین‌سیستم موبایل و تطبیق BFF

- **شناسه تسک:** `host-00`
- **پیش‌نیازها:** تکمیل فاز ۱ (تاییدشده روی برنچ `develop-frontend`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. **پیاده‌سازی توکن‌های دیزاین‌سیستم «هم‌نشین / پایتم» (Light & Dark)** در `src/assets/styles/theme/{primitive,semantic,media}.css` مطابق مقادیر استخراج‌شده از Figma صفحه `64:420` (۸ طیف `Pine`, `Peach`, `Sand`, `Ink`, `Rose`, `Amber`, `Lake`, `Leaf`، حالت Dark، شعاع‌ها `12/20/24px`، سایه‌ها و تایپوگرافی فارسی).
2. **تطبیق لایهٔ BFF و Auth برای پنل میزبان:**
   - `src/services/api/auth/paths.ts`:
     - `AUTH_PATH.login = 'api/v1/host/auth/request-otp'`
     - `AUTH_PATH.verifyOtp = 'api/v1/host/auth/verify-otp'`
     - `AUTH_PATH.logout = 'api/v1/host/account/logout'`
     - `AUTH_PATH.me = 'session/me'`
     - `AUTH_INFO_PATH = 'api/v1/host/account/info'`
   - `src/app/api/_lib/auth-profile.ts`: پذیرش پاسخ `{ expiresIn }` (بدون `challengeId` و بدون `token`) در `readOtpChallenge` برای `request-otp` بدون شکستن محافظت rate-limit و بدون نوشتن کوکی پیش از `verify-otp`.
   - `src/app/api/_lib/session.ts`: تغییر `SessionIdentity` به `{ personId, displayName }` (به‌علاوه بالا بردن `SESSION_VERSION`) تا فهرست `hosts` همیشه زنده از `AUTH_INFO_PATH` (`host/account/info`) بازسازی شود.
   - `src/services/api/auth/{type,endpoints}.ts`: تعریف `LoginDTO` (`{ personId: string; displayName: string; hosts?: Array<...>; expiresAt?: number }` با `[key: string]: any;`), `OtpRequestDTO` (`{ expiresIn: number }`), و `Endpoint` (`requestOtp`, `verifyOtp`, `logout`, `me`).
   - به‌روزرسانی تست‌های واحد `src/tests/unit/bff/*` مطابق `SessionIdentity` جدید بدون تضعیف هیچ assertion امنیتی.
3. **ساخت پوستهٔ موبایل‌محور پنل میزبان (`HostTemplate`):**
   - عرض مرجع موبایل (`max-w-[430px]` مرکزچین در دسکتاپ با پس‌زمینه `bg-surface-secondary`، واکنش‌گرا در تبلت و موبایل).
   - نوار بالای ثابت (عنوان صفحه، دکمه بازگشت سمت راست در صفحات داخلی، نام نمایشی/اکشن) و نوار پایین ۲ مقصده (`برنامه‌های من` و `حساب من`) با `LinkPending` داخل `<Link>` و `pb-[env(safe-area-inset-bottom)]`.
4. **مسیرهای پنل میزبان در `src/lib/paths.ts` و `src/proxy.ts`:**
   - `paths`: `home()` (`/` — ریدایرکت یا معادل `assignments`), `login()` (`/login`), `assignments()` (`/assignments`), `assignmentDetail(type: 'AREA' | 'GROUP', assignmentId: string)` (`/assignments/${type.toLowerCase()}/${assignmentId}`), `account()` (`/account`), `accountSessions()` (`/account/sessions`).
   - `PUBLIC_PATHS = [paths.login()]` در `src/proxy.ts` (کل پنل میزبان به‌جز `/login` خصوصی و نیازمند نشست معتبر است).
5. **پیکربندی برند و PWA** در `src/lib/site-config.ts` («پنل میزبان پایتم / هم‌نشین»)، `src/app/layout.tsx` (`viewport.themeColor: '#176458'`) و `src/app/manifest.ts`.

### خارج از دامنه (Non-Scope)
- فرم ورود OTP، حساب من و نشست‌ها (تسک `01`).
- لیست برنامه‌های میزبانی و حضور و غیاب (تسک `02`).
- تغییر در پوشه‌های بک‌اند، `frontend-doc/` یا `public/`.

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/bff-auth.md`
- `.claude/rules/routing.md`
- `.claude/rules/components.md`
- `.claude/rules/services.md`
- `.claude/rules/platform.md`
- `.claude/rules/testing.md`
- `.agents/skills/new-component/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **دستور صریح برای Claude:** پنل میزبان صفحه اختصاصی ندارد؛ فقط برای مطابقت بصری با دیزاین‌سیستم از این Node IDهای صفحات `64:420` و `64:421` استفاده کن.

| مرجع Figma | صفحه | Node ID | کاربرد |
|---|---|---|---|
| `01 / Color scales` & `02 / Light and dark` | `64:420` | `71:2`, `71:328` | مقادیر دقیق رنگ Light/Dark |
| `03 / Type` & `04 / Layout` | `64:420` | `72:6`, `72:160` | تایپ فارسی، گرید ۳۹۰px، لمس ۴۴/۴۸px، شعاع ۱۲/۲۰/۲۴px |
| `02 / Actions` & `04 / Navigation` | `64:421` | `66:2`, `68:44` | `Top bar` (`68:57`), `Bottom bar` (`68:93`), `Tabs` (`68:152`), `List row` (`68:184`) |
| `05 / Feedback` & `07 / Overlays` | `64:421` | `68:265`, `70:195` | `Status/Badge` (`68:281`), `Feedback/Notice` (`68:296`), `Overlay/Dialog` (`70:208`), `Overlay/Sheet` (`70:258`) |

### توکن‌های واقعی کلیدی (از `64:420`)
- **Primary (Pine):** `700: #176458` (Light) / `200: #bcdfd2` (Dark) · Hover/Pressed `800: #104d42` · Subtle `100: #dfefe9`
- **Secondary (Peach):** `300: #f5af83` · Subtle `100: #ffebda`
- **Surfaces:** Canvas `Sand/50 #faf8f3` (`surface-secondary`) · Card `#ffffff` (`surface-primary`) · Muted `Ink/50 #f5f8f6` (`surface-tertiary`) · Dark: `Ink/950 #11221e` / `Ink/900 #20332e` / `Ink/800 #30443d`
- **Feedback:** Success `Leaf/700 #1c6434` (`#f0faf2`) · Danger `Rose/700 #a62632` (`#fff3f3`) · Warning `Amber/800 #733b09` (`#fff9e8`) · Info `Lake/700 #195399` (`#f0f7ff`)

---

## ۴. قرارداد BFF و Auth پنل میزبان

- تمام درخواست‌ها از `/api/bff/api/v1/host/...` می‌گذرند.
- `request-otp` فقط `{ expiresIn }` برمی‌گرداند و نباید کوکی بنویسد؛ rate-limit BFF روی `login:*` فعال می‌ماند.
- `verify-otp` توکن را در کوکی AES-256-GCM مهروموم می‌کند و `{ personId, displayName }` (بدون `token`) برمی‌گرداند.
- هر `resolveProfile` روی نشست فعال، `POST /api/v1/host/account/info` را سمت سرور صدا می‌زند و `hosts` تازه را با `session.identity` ادغام می‌کند.

---

## ۵. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن.

### فایل‌های ویرایشی / جدید
- `src/assets/styles/theme/{primitive,semantic,media}.css`
- `src/services/api/auth/{paths,type,endpoints}.ts`
- `src/app/api/_lib/{auth-profile,session,auth}.ts`
- `src/tests/unit/bff/*`
- `src/lib/paths.ts`, `src/lib/site-config.ts`, `src/proxy.ts`, `src/app/layout.tsx`, `src/app/manifest.ts`
- `src/components/template/host/index.tsx` + `components/top-bar/top-bar.tsx` + `components/bottom-nav/bottom-nav.tsx` + `components/index.ts` + export در `src/components/template/index.ts`.
- `src/app/(host)/layout.tsx` و `src/app/(host)/template.tsx` (گروه روت محافظت‌شده با `readSession` + `resolveProfile` + `AccountSeed` + `HostTemplate` و redirect به `paths.login()` در نبود نشست).

---

## ۶. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` کامل سبز باشد (`typecheck`, `biome`, `validate:ai`, `check:arch`, `check:tailwind`).
- [ ] `pnpm test` کامل سبز باشد (به‌ویژه کل تست‌های امنیتی BFF).
- [ ] `pnpm build` سبز باشد (`/login` و روت‌های محافظت‌شده `(host)` با `ƒ` صحیح).
- [ ] تغییر وضعیت تسک `00` در `plans/03-host/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
