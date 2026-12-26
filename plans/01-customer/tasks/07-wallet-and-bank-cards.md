# تسک ۰۷ — کیف پول، گردش حساب، احراز کد ملی (سطح ۲) و حساب‌های بانکی

- **شناسه تسک:** `customer-07`
- **پیش‌نیازها:** `03-profile-completion-and-questions.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس کیف پول و کارت‌های بانکی (`src/services/api/wallet/`) شامل `get`، `transactions`، `cardsList`، `cardsCreate` و `cardsDelete` (اکشن‌های برداشت در تسک `08` به همین ماژول اضافه می‌شوند).
2. سرویس احراز هویت (`src/services/api/kyc/`) شامل `status` و `nationalCode` (آپلودهای سطح ۳ و ۴ در تسک `08` اضافه می‌شوند).
3. **صفحه اصلی کیف پول** (`/wallet` — تب سوم نوار پایین `CustomerTemplate`):
   - کارت موجودی با نمایش دقیق تفکیک مبالغ به تومان: موجودی قابل استفاده (`available`)، مسدود برای رزرو (`blockedForBooking`)، مسدود برای برداشت (`blockedForWithdrawal`) و کل (`balance`).
   - دکمه‌های اقدام: «درخواست برداشت» (لینک به `paths.withdrawalNew()`، یا در صورت داشتن برداشت باز لینک به پیگیری آن) و «حساب‌های بانکی من» (لینک به `paths.walletCards()`).
   - دو تب: «گردش کیف پول» (`wallet/transactions` با صفحه‌بندی `limit`/`offset` و شیت جزئیات تراکنش `843:15401` با لینک به رزرو مرتبط یا پشتیبانی) و «درخواست‌های من» (اسکلت/لینک آماده برای لیست برداشت‌های تسک `08`).
   - حالات خالی (`843:15192`, `843:15264`) و خطای دریافت (`843:15336`).
4. **مدیریت حساب‌های بانکی من** (`/wallet/cards`):
   - لیست حساب‌های بانکی (`wallet/cards/list`) با شماره کارت و شبا پوشیده، نام بانک، بج وضعیت `cardStatus` و `shebaStatus` (از جمله نمایش واضح `REJECTED` که برای برداشت پذیرفته نمی‌شود).
   - **گیت احراز هویت سطح ۲ (کد ملی — شاهکار):** پیش از ثبت اولین کارت بانکی، بررسی `kyc/status`؛ اگر `kycLevel < 2` بود، نمایش شیت/مرحله دریافت کد ملی ۱۰ رقمی (`POST /api/v1/customer/kyc/national-code`) با مدیریت خطای `400`/`403` (عدم تطابق با شماره همراه) و `503` (استعلام شاهکار در دسترس نیست).
   - **افزودن حساب بانکی** (`wallet/cards/create`): ورودی ۱۶ رقمی کارت (فرمت ۴تایی LTR با تبدیل ارقام فارسی)، استعلام خودکار شبا و نمایش صفحه بازبینی مقصد (`1216:15742`: نام بانک + شبا + کارت)، مدیریت خطاهای `503` (استعلام ناموفق و چیزی ثبت نشده — `1216:15777`)، عدم تطابق مالک (`1216:15812`) و جایگزینی کارت تازه همان حساب (`1216:15847`).
   - **حذف کارت بانکی** (`wallet/cards/delete`): دکمه حذف روی هر کارت با `ConfirmModal` و invalidate لیست کارت‌ها.

### خارج از دامنه (Non-Scope)
- ثبت درخواست برداشت وجه، آپلود مدارک سطح ۳/۴ و پیگیری برداشت (تسک `08`).
- صفحه مستقل «احراز هویت» از مسیر حساب من (در تسک `08`/`10` با استفاده مجدد از ارگانیسم کد ملی همین تسک کامل می‌شود).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/shared-code.md` (`zodValidate.Schema.nationalNumber`)
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۷ / کیف پول و گردش حساب` (`843:15000`) | `۰۱ / گردش کیف پول` | `843:15001` |
| `۱۷` | `۰۲ / جزئیات تراکنش` | `843:15401` |
| `۱۷` | `۰۳ / درخواست‌های من` | `843:15104` |
| `۱۷.۱ / کیف پول خالی و خطای دریافت` (`871:19666`) | `۰۱ / بدون گردش` | `843:15192` |
| `۱۷.۱` | `۰۲ / بدون درخواست` | `843:15264` |
| `۱۷.۱` | `۰۳ / دریافت ناموفق` | `843:15336` |
| `۱۸.۲ / حساب‌های بانکی و تأیید مقصد` (`1216:15671`) | `۰۱ / حساب‌های بانکی من` | `1216:15672` |
| `۱۸.۲` | `۰۲ / افزودن حساب بانکی` | `1216:15707` |
| `۱۸.۲` | `۰۳ / بازبینی مقصد` | `1216:15742` |
| `۱۸.۲` | `۰۴ / استعلام ناموفق` (`503`) | `1216:15777` |
| `۱۸.۲` | `۰۵ / عدم تطابق مالک` | `1216:15812` |
| `۱۸.۲` | `۰۶ / حساب تکراری` | `1216:15847` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین دامنه و خطاها |
|---|---|---|---|---|
| `wallet.get` | `POST /api/v1/customer/wallet/get` | `{}` | `{ balance, blocked, available, blockedForBooking, blockedForWithdrawal }` | همه مبالغ به **ریال** |
| `wallet.transactions` | `POST /api/v1/customer/wallet/transactions` | `{ limit?, offset? }` | `{ total, limit, offset, items }` | گردش کیف پول |
| `wallet.cardsList` | `POST /api/v1/customer/wallet/cards/list` | `{}` | `{ items: [{ cardId, cardNumber, sheba, bankName, cardStatus, shebaStatus, createdAt }] }` | شماره‌ها پوشیده؛ `REJECTED` برای برداشت پذیرفته نمی‌شود |
| `wallet.cardsCreate` | `POST /api/v1/customer/wallet/cards/create` | `{ cardNumber: '16 digits' }` | کارت + شبا و نام بانک برای بازبینی | نیازمند **سطح ۲**؛ شبا خودکار استعلام می‌شود؛ کارت تازهٔ همان حساب جای قبلی را می‌گیرد؛ `503`: استعلام در دسترس نیست و چیزی ثبت نشده |
| `wallet.cardsDelete` | `POST /api/v1/customer/wallet/cards/delete` | `{ cardId: uuid }` | `{}` | حذف کارت |
| `kyc.status` | `POST /api/v1/customer/kyc/status` | `{}` | `{ kycLevel, nationalCode, requests }` | سطح احراز هویت فعلی عضو |
| `kyc.nationalCode` | `POST /api/v1/customer/kyc/national-code` | `{ nationalCode: '10 digits' }` | `{ kycLevel, ... }` | سطح ۲: تطبیق کد ملی با شماره همراه در شاهکار (`503` اگر استعلام در دسترس نباشد) |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **فرم کد ملی (سطح ۲):** در Figma صفحه جداگانه وارد کردن `nationalCode` نیست، اما `wallet/cards/create` به `kycLevel >= 2` وابسته است → ساخت ارگانیسم `NationalCodeKycSheet` با استایل دقیق `Overlay/Sheet` + `Input/Text` که در صورت `kycLevel < 2` خودکار قبل از افزودن کارت نمایش داده شود (و در تسک `08`/`10` نیز قابل استفاده مجدد باشد).
2. **حذف کارت و وضعیت `REJECTED`:** در `1216:15672` دکمه حذف و حالت `REJECTED` دیده نمی‌شود → دکمه حذف با `ConfirmModal` و بج خطای `REJECTED` با پیام «این حساب برای برداشت پذیرفته نمی‌شود» اضافه شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`، `PrimaryTab`، `StatusBadge`، `PrimaryInput`، `PrimaryDrawer`، `ConfirmModal`، `PrimaryCallout`، `EmptyState`، `ContentFailed`، `CopyButton`، `zodValidate.Schema.nationalNumber`، `CurrencyAPI`، `DateAPI`، `StringAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - `src/services/api/wallet/{type,model,endpoints,index}.ts` (تکمیل یا ساخت با `get`, `transactions`, `cardsList`, `cardsCreate`, `cardsDelete`) + ثبت در `src/services/api/index.ts`.
  - `src/services/api/kyc/{type,model,endpoints,index}.ts` (`status`, `nationalCode`) + ثبت در `src/services/api/index.ts`.
- **ارگانیسم قابل استفاده مجدد:** `src/components/organism/national-code-kyc-sheet/index.tsx` (تایید کد ملی ۱۰ رقمی با اعتبارسنجی الگوریتم کد ملی ایران و مدیریت `503`).
- **صفحات و روت‌ها (`src/app/(customer)/wallet/`):**
  - `src/components/page/wallet-hub/` (شامل `components/balance-card`, `components/transactions-tab`, `components/transaction-detail-sheet`) → `src/app/(customer)/wallet/page.tsx`
  - `src/components/page/wallet-cards/` (شامل `components/add-card-sheet`, `components/card-review-view`) → `src/app/(customer)/wallet/cards/page.tsx`
- **تست واحد:** `src/tests/unit/services/wallet-and-kyc.test.ts` (تست ۷ endpoint + فرمت شماره کارت ۱۶ رقمی بدون خط تیره در ارسال).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `wallet-and-kyc.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] گیت `kycLevel < 2` پیش از افزودن کارت، نمایش بازبینی شبا، مدیریت `503` و حذف کارت با `ConfirmModal` کار کنند.
- [ ] تغییر وضعیت تسک `07` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
