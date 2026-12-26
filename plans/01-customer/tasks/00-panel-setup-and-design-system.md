# تسک ۰۰ — راه‌اندازی پنل مشتری، دیزاین‌سیستم «پایتم / هم‌نشین» و تطبیق BFF

- **شناسه تسک:** `customer-00`
- **پیش‌نیازها:** تکمیل فاز ۱ (تاییدشده روی برنچ `develop-frontend`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. **بازنگری کامل توکن‌های دیزاین‌سیستم (Light & Dark)** در `src/assets/styles/theme/{primitive,semantic,media}.css` مطابق مقادیر واقعی استخراج‌شده از Figma صفحه `64:420` (`۰۲ / رنگ و استایل`).
2. **تطبیق کامپوننت‌های پایهٔ موبایل** (یا افزودن کامپوننت‌های مکمل مورد نیاز) بر اساس صفحه `64:421` (`۰۳ / کامپوننت ها`) با رعایت کامل Reuse-First روی `src/components/{atom,molecule}`.
3. **ساخت پوستهٔ ناوبری پنل مشتری (`CustomerTemplate`)** با نوار پایین ۴ مقصده (`خانه`، `رزروهای من`، `کیف پول`، `حساب من`)، نوار بالای موبایل (عنوان وسط + دکمه بازگشت سمت راست + اکشن چپ)، پشتیبانی safe-area پایین و عرض مرجع موبایل (`max-w-[430px]` مرکزچین در دسکتاپ یا واکنش‌گرا).
4. **تعریف کامل مسیرهای پنل مشتری در `src/lib/paths.ts`** و همگام‌سازی `PUBLIC_PATHS` در `src/proxy.ts` برای صفحات عمومی مهمان.
5. **تطبیق لایهٔ BFF و Auth برای پنل مشتری:**
   - تغییر `src/services/api/auth/paths.ts` به مسیرهای مشتری (`request-otp`، `verify-otp`، `profile/logout`، `profile/get`).
   - اصلاح `src/app/api/_lib/auth-profile.ts`، `src/app/api/_lib/session.ts` و `src/services/api/auth/{endpoints,type}.ts` مطابق قرارداد `api-customer.md` (بدون شکستن تست‌های امنیتی BFF).
   - به‌روزرسانی تست‌های واحد `src/tests/unit/bff/*` و `src/tests/unit/services/auth*`.
6. **ساخت هلپر واحد پول ریال ↔ تومان** (`src/helper/currency-api/` و export در `src/helper/index.ts`) + تست واحد کامل.
7. **به‌روزرسانی متادیتا و پیکربندی سایت** در `src/lib/site-config.ts`، `src/app/layout.tsx` (`viewport.themeColor`) و `src/app/manifest.ts` (`theme_color` همگام با `#176458`).

### خارج از دامنه (Non-Scope)
- ساخت صفحات فیچرهای دامنه (لندینگ، کاتالوگ، فرم OTP، خانه، رزرو، کیف پول، تیکت و ...) — این‌ها در تسک‌های `01` تا `11` ساخته می‌شوند.
- تغییر در پوشه‌های بک‌اند یا `frontend-doc/` یا پوشهٔ `public/`.
- نصب کتابخانه‌های تاریخ یا UI خارجی جدید.

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/components.md`
- `.claude/rules/routing.md`
- `.claude/rules/bff-auth.md`
- `.claude/rules/services.md`
- `.claude/rules/shared-code.md`
- `.claude/rules/platform.md`
- `.claude/rules/testing.md`
- `.agents/skills/new-component/SKILL.md`

---

## ۳. مرجع دقیق Figma و توکن‌های استخراج‌شده

> **دستور صریح برای Claude:** کل صفحهٔ Figma را نخوان! برای بررسی بصری فقط در صورت نیاز Node IDهای زیر را با `get_design_context` / `get_screenshot` بخوان (`fileKey: tYWlZ472P7bcbISAjz9kEh`).

### ۳.۱. صفحه `64:420` (`۰۲ / رنگ و استایل`) — فریم‌ها

| فریم | Node ID | کاربرد |
|---|---|---|
| `01 / Color scales` | `71:2` | ۸ طیف رنگی پایه (`Pine`, `Peach`, `Sand`, `Ink`, `Rose`, `Amber`, `Lake`, `Leaf`) |
| `02 / Light and dark` | `71:328` | مقایسه کامل توکن‌های معنایی Light و Dark |
| `03 / Type` | `72:6` | مقیاس تایپوگرافی `IRANSansX` و `DM Mono` |
| `04 / Layout` | `72:160` | گرید موبایل (۳۹۰ / ۴۳۰ / ۳۶۰ / ۳۲۰)، Spacing، Radius، Elevation و قواعد تعامل موبایل |

### ۳.۲. توکن‌های واقعی استخراج‌شده از کلکسیون‌های متغیر Figma

#### کلکسیون `01 · Core` (پالت پایه برای `src/assets/styles/theme/primitive.css`)
- **Pine (برند اصلی — Primary):** `50: #f1f8f5` · `100: #dfefe9` · `200: #bcdfd2` · `300: #8ec9b7` · `400: #58ac98` · `500: #328b79` · `600: #217565` · `700: #176458` · `800: #104d42` · `900: #103e37` · `950: #082c27`
- **Peach (تأکید گرم — Secondary / Accent):** `50: #fff6ed` · `100: #ffebda` · `200: #ffd2b2` · `300: #f5af83` · `400: #ed945d` · `500: #d97337` · `600: #b65320` · `700: #903d19` · `800: #74321a` · `900: #5f2b18` · `950: #36170d`
- **Sand (بوم گرم — Tertiary / Canvas):** `50: #faf8f3` · `100: #f5f1e8` · `200: #eae3d5` · `300: #dbceba` · `400: #c4b39b` · `500: #ac9578` · `600: #8e765a` · `700: #715c45` · `800: #574737` · `900: #40362b` · `950: #251f19`
- **Ink (خنثی — Neutral):** `50: #f5f8f6` · `100: #e4eae7` · `200: #dee6e0` · `300: #bccdc5` · `400: #8ca49b` · `500: #677d74` · `600: #596963` · `700: #40534c` · `800: #30443d` · `900: #20332e` · `950: #11221e`
- **Rose (خطا — Danger):** `50: #fff3f3` · `100: #ffe3e3` · `200: #ffcaca` · `300: #ffa1a1` · `400: #f87172` · `500: #e64c52` · `600: #ca333e` · `700: #a62632` · `800: #8d212d` · `900: #761e29` · `950: #481019`
- **Amber (هشدار — Warning):** `50: #fff9e8` · `100: #fff0c4` · `200: #ffe08c` · `300: #ffcc52` · `400: #f8ae22` · `500: #db8708` · `600: #b46204` · `700: #8b4906` · `800: #733b09` · `900: #5f310c` · `950: #371a05`
- **Lake (اطلاع — Info):** `50: #f0f7ff` · `100: #e0eeff` · `200: #bedcff` · `300: #94c5ff` · `400: #63a7eb` · `500: #3586d2` · `600: #226bbb` · `700: #195399` · `800: #19477b` · `900: #193c61` · `950: #0f2847`
- **Leaf (موفقیت — Success):** `50: #f0faf2` · `100: #dcf5e2` · `200: #bcecc7` · `300: #8edaa2` · `400: #58bf75` · `500: #339e51` · `600: #267d40` · `700: #1c6434` · `800: #1b502e` · `900: #184328` · `950: #0b2918`
- **Base / Alpha:** `White: #ffffff`, `Black: #000000`, `Scrim: #071d2b / 53%`, `Shadow: #103e37 / 8%`, `Glow: #103e37 / 15%`.

#### کلکسیون `02 · Color` (نگاشت دقیق به `src/assets/styles/theme/semantic.css`)
> **نکته حیاتی معماری:** نام توکن‌های معنایی موجود استارتر (`surface-primary`, `surface-secondary`, `surface-tertiary`, `primary`, `primary-hover`, `primary-active`, `primary-disabled`, `secondary`, `danger`, `warning`, `success`, `info`, `on-*`, `text-primary/secondary/tertiary`, `divider`, `--shadow-color`) باید حفظ شوند تا همهٔ کامپوننت‌های `[CORE]` بدون شکستن به پالت پایتم/هم‌نشین منتقل شوند.

| نقش در Figma | مقدار Light | مقدار Dark | نگاشت به توکن `semantic.css` |
|---|---|---|---|
| `Surface/Card` / `Raised` | `#ffffff` | `Ink/900` (`#20332e`) / `Ink/800` (`#30443d`) | `--color-surface-primary` |
| `Surface/Canvas` | `Sand/50` (`#faf8f3`) | `Ink/950` (`#11221e`) | `--color-surface-secondary` |
| `Surface/Muted` | `Ink/50` (`#f5f8f6`) | `Ink/800` (`#30443d`) | `--color-surface-tertiary` |
| `Surface/Brand` / `Hero` / `Inverse` | `Pine/100` (`#dfefe9`) / `Pine/700` (`#176458`) / `Pine/950` (`#082c27`) | `Pine/900` (`#103e37`) / `Pine/900` / `Pine/100` | `--color-surface-brand`، `--color-surface-hero` (در صورت افزودن) |
| `Action/Primary` / `Pressed` / `Disabled` | `Pine/700` (`#176458`) / `Pine/800` (`#104d42`) / `Ink/100` (`#e4eae7`) | `Pine/200` (`#bcdfd2`) / `Pine/300` (`#8ec9b7`) / `Ink/700` (`#40534c`) | `--color-primary`, `--color-primary-hover`, `--color-primary-active`, `--color-primary-disabled` |
| `Action/Accent` (`Surface/Accent`) | `Peach/300` (`#f5af83`) / `Peach/100` (`#ffebda`) | `Peach/300` (`#f5af83`) / `Peach/950` (`#36170d`) | `--color-secondary` (طبق قانون بدون `accent`) |
| `Text/Primary` / `Secondary` / `Muted` | `Ink/900` (`#20332e`) / `Ink/600` (`#596963`) | `Ink/50` (`#f5f8f6`) / `Ink/300` (`#bccdc5`) | `--color-text-primary`, `--color-text-secondary`, `--color-text-tertiary` |
| `Text/OnBrand` / `OnAccent` / `OnDanger` | `#ffffff` / `Ink/900` / `#ffffff` | `Pine/950` (`#082c27`) / `Ink/950` / `Rose/950` (`#481019`) | `--color-on-primary`, `--color-on-secondary`, `--color-on-danger` |
| `Border/Soft` / `Default` | `Ink/200` (`#dee6e0`) / `Ink/500` (`#677d74`) | `Ink/700` (`#40534c`) / `Ink/400` (`#8ca49b`) | `--color-divider` (در ترکیب با `/20` تا `/50`) |
| `Feedback/Error` & `ErrorBg` | `Rose/700` (`#a62632`) & `Rose/50` (`#fff3f3`) | `Rose/200` (`#ffcaca`) & `Rose/950` (`#481019`) | `--color-danger`, `--color-danger-fill` |
| `Feedback/Warning` & `WarningBg` | `Amber/800` (`#733b09`) & `Amber/50` (`#fff9e8`) | `Amber/200` (`#ffe08c`) & `Amber/950` (`#371a05`) | `--color-warning`, `--color-warning-fill` |
| `Feedback/Success` & `SuccessBg` | `Leaf/700` (`#1c6434`) & `Leaf/50` (`#f0faf2`) | `Leaf/200` (`#bcecc7`) & `Leaf/950` (`#0b2918`) | `--color-success`, `--color-success-fill` |
| `Feedback/Info` & `InfoBg` | `Lake/700` (`#195399`) & `Lake/50` (`#f0f7ff`) | `Lake/200` (`#bedcff`) & `Lake/950` (`#0f2847`) | `--color-info`, `--color-info-fill` |
| `Effect/Low` & `High` | `rgb(16 62 55 / 0.08)` & `0.15` | `rgb(0 0 0 / 0.45)` | `--shadow-color` و سایه‌های `Card/Floating/Sheet/Dialog` |

#### تایپوگرافی، شعاع و گرید (`src/assets/styles/theme/media.css`)
- **شعاع گوشه‌ها (طبق `72:160`):** فیلد و دکمه `12px` (`--radius-lg: 0.75rem`)، کارت `20px` (`--radius-xl: 1.25rem`)، پنجره/شیت/دیالوگ `24px` (`--radius-2xl: 1.5rem`)، چیپ/بج `Pill: 999px`.
- **ارتفاع کنترل‌ها و لمس:** هدف لمسی حداقل `44×44px`، ارتفاع دکمه اصلی و فیلد موبایل `48px` (`Mobile/Control: 48`)، حاشیه افقی موبایل ۳۹۰px برابر `20px` (و ۳۶۰px برابر `16px`).
- **تایپوگرافی `IRANSansX`:** `Caption/S` 12/20، `Caption/M` 13/22، `Body/Small` 14/24، `Body/S` 15/26، `Body/M` 16/28، `Body/L` 18/32، `Title/XS` 18/30 Bold، `Title/S` 20/32 Bold، `Title/M` 22/34 Bold، `Title/L` 24/36 Bold، `Title/XL` 28/44 ExtraBold، `Display/S` 32/48 Heavy. کدها: `Code/M` 14/22، `Code/S` 12/20 با `font-mono tabular-nums`.
- **سایه‌ها (`EffectStyles`):** `Card: 0 3px 12px #103e37/8%`، `Floating: 0 6px 20px #103e37/8%`، `Sheet: 0 -6px 32px #103e37/15%`، `Dialog: 0 12px 40px #103e37/15%`.

### ۳.۳. صفحه `64:421` (`۰۳ / کامپوننت ها`) — کامپوننت‌های موبایل مرجع

| دسته در Figma | Node ID | کامپوننت‌های کلیدی | معادل / استراتژی Reuse |
|---|---|---|---|
| `01 / Icon & media` | `65:2` | آیکون‌های ۲۴px با stroke 2 | `lucide-react` / `SVGIcon` موجود |
| `02 / Actions` | `66:2` | `Action/Button` (`66:32`), `Icon button` (`66:130`), `Filter/Chip` (`66:169`), `Action/Link` (`66:186`) | بازتنظیم توکن روی `PrimaryButton`, `ActionIconButton` + افزودن چیپ فیلتر در صورت نبود |
| `03 / Forms` | `67:36` | `Input/Text` (`67:52`), `Input/Phone` (`67:93`), `Input/OTP` (`67:134`), `Selection/Control` (`67:215`) | استفاده از `PrimaryInput`, `OtpInput`, `PrimaryCheckbox`, `PrimaryRadioButton`, `PrimaryToggleButton` |
| `04 / Navigation` | `68:44` | `Top bar` (`68:57`), `Bottom bar` (`68:93`), `Tabs` (`68:152`), `List row` (`68:184`), `Progress` (`68:214`), `Pagination` (`68:237`) | استفاده از `PrimaryTab`, `PureTab`, `PrimaryProgress` + ساخت `CustomerTemplate` (TopBar + BottomBar 4 مقصده) |
| `05 / Feedback` | `68:265` | `Status/Badge` (`68:281`), `Feedback/Notice` (`68:296`), `Toast` (`68:329`), `Feedback/State` (`68:358`) | استفاده از `StatusBadge`, `PrimaryCallout`, `EmptyState`, `ContentFailed`, `sonner` |
| `06 / Gatherings` | `69:117` | `Event/Detail` (`69:133`), `Event/Card` (`69:165`), `Booking/Ticket` (`69:233`), `Booking/Action bar` (`69:300`), `Booking/Amount` (`69:336`) | در تسک‌های `01`، `04`، `05` و `06` به عنوان کامپوننت دامنه‌ای ساخته می‌شوند |
| `07 / Overlays` | `70:195` | `Overlay/Dialog` (`70:208`), `Overlay/Sheet` (`70:258`), `Payment/Result` (`70:312`) | استفاده از `PrimaryModal`, `ConfirmModal`, `PrimaryDrawer` (bottom sheet) |
| `16 / ناوبری مشتری` | `838:9256` | ۴ مقصد: `Home` (`838:9257`), `Bookings` (`838:9277`), `Wallet` (`838:9297`), `Profile` (`838:9317`) | پیاده‌سازی در `src/components/template/customer/` |
| `18 / آیکون‌های ناوبری` | `856:19922` | `Home` (`856:19931`), `Ticket` (`856:19941`), `Wallet` (`856:19953`), `Profile` (`856:19965`) + `Icon/Bell` (`1220:15714`) | آیکون‌های نوار پایین و زنگوله اعلان‌ها |

---

## ۴. قرارداد BFF و Auth پنل مشتری (حیاتی)

تطبیق فایل‌های موجود فاز ۱ از حالت پیش‌فرض `console` به حالت `customer`:

1. **`src/services/api/auth/paths.ts`:**
   - `AUTH_PATH.login = 'api/v1/customer/auth/request-otp'`
   - `AUTH_PATH.verifyOtp = 'api/v1/customer/auth/verify-otp'`
   - `AUTH_PATH.logout = 'api/v1/customer/profile/logout'`
   - `AUTH_PATH.me = 'session/me'`
   - `AUTH_INFO_PATH = 'api/v1/customer/profile/get'`
2. **`src/app/api/_lib/auth-profile.ts`:**
   - **باگ بالقوه‌ای که باید الان حل شود:** `POST /api/v1/customer/auth/request-otp` فقط `{ expiresIn }` برمی‌گرداند (**بدون `challengeId` و بدون `token`**). `readOtpChallenge(dto)` باید علاوه بر `challengeId`، حالت `expiresIn`-only را نیز بپذیرد (یا `handleLogin` برای `request-otp` پاسخ `{ expiresIn }` را بدون خطای `tokenMissing` و بدون نوشتن کوکی عبور دهد — نرخ‌محدودیت `login:*` همچنان حفظ شود).
   - **`SessionIdentity` در `src/app/api/_lib/session.ts`:** فقط فیلدهای غیرمتغیر هویتی مثل `{ customerId }` را در کوکی نگه دارید (`SESSION_VERSION` را یک شماره بالا ببرید، مثلاً به `3`). **هشدار:** `profileCompleted` و `questionsCompleted` و `cityId` و `kycLevel` تغییرپذیرند و در `resolveProfile` مقادیر `session.identity` روی خروجی زندهٔ `AUTH_INFO_PATH` بازنویسی می‌شوند؛ بنابراین نباید در `SessionIdentity` مهروموم شوند تا پس از تکمیل پروفایل مقدار کهنهٔ `false` جایگزین مقدار تازه نشود!
3. **`src/services/api/auth/type.ts` و `endpoints.ts`:**
   - `LoginDTO` مطابق خروجی مشترک `verify-otp` و `profile/get`: `{ customerId: string; isNew?: boolean; profileCompleted: boolean; questionsCompleted: boolean; firstName?: string | null; lastName?: string | null; cellphone?: string; gender?: 'FEMALE' | 'MALE' | null; birthDate?: string | null; cityId?: string | null; cityName?: string | null; kycLevel?: number; expiresAt?: number }` (با `[key: string]: any;`).
   - `OtpRequestDTO`: `{ expiresIn: number }` (با `[key: string]: any;`).
   - `Endpoint`: `requestOtp` (روی `AUTH_PATH.login` با `{ cellphone }`), `verifyOtp` (`{ cellphone, code }`), `logout`, `me`. (اگر `login` در جاهای `[SAMPLE]` رفرنس داشت، متناسب با cleanup فاز ۱ یا حذف/جایگزین شود تا `typecheck` سبز بماند).

---

## ۵. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن.

### فایل‌های ویرایشی
- `src/assets/styles/theme/primitive.css` (جایگزینی پالت با ۸ طیف Figma)
- `src/assets/styles/theme/semantic.css` (مقادیر Light و `:root[data-theme='dark']` واقعی)
- `src/assets/styles/theme/media.css` (شعاع‌ها، سایه‌ها، مقیاس تایپ فارسی)
- `src/lib/site-config.ts`، `src/app/layout.tsx` (`themeColor: '#176458'`)، `src/app/manifest.ts`
- `src/lib/paths.ts` — افزودن همهٔ سازنده‌های مسیر پنل مشتری:
  - عمومی: `home()` (`/`)، `onboarding()` (`/onboarding`)، `events()` (`/events`)، `eventDetail(eventId)` (`/events/${eventId}`)، `guide()` (`/guide`)، `about()` (`/about`)، `rules()` (`/rules`)، `privacy()` (`/privacy`)، `login()` (`/login`)
  - احراز و آنبوردینگ عضو: `completeProfile()` (`/onboarding/profile`)، `questions()` (`/onboarding/questions`)
  - رزرو و پرداخت: `eventCheckout(eventId)` (`/events/${eventId}/checkout`)، `paymentResult()` (`/payment/result`)
  - تب‌های اصلی: `bookings()` (`/bookings`)، `bookingDetail(bookingId)` (`/bookings/${bookingId}`)، `bookingSurvey(bookingId)` (`/bookings/${bookingId}/survey`)، `wallet()` (`/wallet`)، `walletCards()` (`/wallet/cards`)، `withdrawalNew()` (`/wallet/withdrawals/new`)، `withdrawalDetail(withdrawalId)` (`/wallet/withdrawals/${withdrawalId}`)، `account()` (`/account`)، `accountIdentity()` (`/account/identity`)، `accountKyc()` (`/account/kyc`)، `accountSessions()` (`/account/sessions`)، `notifications()` (`/notifications`)، `support()` (`/support`)، `ticketNew()` (`/support/new`)، `ticketDetail(ticketId)` (`/support/${ticketId}`)
- `src/proxy.ts` — همگام‌سازی `PUBLIC_PATHS` با مسیرهای مهمان (`/`, `/onboarding`, `/events`, `/guide`, `/about`, `/rules`, `/privacy`, `/login`, `/payment/result`).
- `src/services/api/auth/{paths,type,endpoints}.ts`
- `src/app/api/_lib/{auth-profile,session,auth}.ts`
- `src/tests/unit/bff/*` (تطبیق fixtureهای `SessionIdentity` و `readOtpChallenge` بدون تضعیف هیچ assertion امنیتی)

### فایل‌های جدید
- `src/helper/currency-api/currency-api.ts` + `index.ts` (تبدیل امن `rialToToman`, `tomanToRial`, `formatToman(rial, { freeLabel? })` با جداکننده هزارگان فارسی و پشتیبانی `0`) + re-export در `src/helper/index.ts`.
- `src/tests/unit/helper/currency-api.test.ts`
- `src/components/template/customer/index.tsx` + `components/top-bar/top-bar.tsx` + `components/bottom-nav/bottom-nav.tsx` + `components/index.ts` (شامل `LinkPending` داخل `<Link>` و ناحیه امن پایین `pb-[env(safe-area-inset-bottom)]`) + export در `src/components/template/index.ts`.
- `src/app/(customer)/layout.tsx` و `src/app/(customer)/template.tsx` (گروه روت محافظت‌شدهٔ مشتری با `readSession` + `resolveProfile` + `AccountSeed` + `CustomerTemplate`).

---

## ۶. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` (ساختاری است — `typecheck` + `biome` + `validate:ai` + `check:arch` + `check:tailwind`) کاملاً سبز باشد.
- [ ] `pnpm test` کامل اجرا شود (همهٔ تست‌های امنیتی BFF + تست `currency-api` سبز باشند).
- [ ] `pnpm build` اجرا شود و مسیرهای عمومی `○` و روت‌های محافظت‌شده `ƒ` تایید شوند.
- [ ] وضعیت تسک `00` در `plans/01-customer/MASTER-PLAN.md` به `DONE` تغییر داده شود.
- [ ] **پایان سشن:** پس از تحویل گزارش کوتاه فارسی، سشن را ببندید و تسک `01` را در سشن تازه شروع کنید.
