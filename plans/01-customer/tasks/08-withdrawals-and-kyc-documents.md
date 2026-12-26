# تسک ۰۸ — درخواست برداشت وجه، مدارک احراز هویت (سطح ۳ و ۴) و پیگیری واریز

- **شناسه تسک:** `customer-08`
- **پیش‌نیازها:** `07-wallet-and-bank-cards.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. تکمیل سرویس `src/services/api/wallet/` با ۶ endpoint برداشت (`withdrawalsTerms`, `withdrawalsCreate`, `withdrawalsList`, `withdrawalsGet`, `withdrawalsSubmitCorrection`, `withdrawalsCancel`) و تکمیل سرویس `src/services/api/kyc/` با ۲ endpoint آپلود multipart (`uploadKycLevel3`, `uploadKycLevel4` از طریق `upload(...)` در `endpoints.ts` — بدون `new FormData()` در UI).
2. **تکمیل تب «درخواست‌های من» در `/wallet` (`843:15104`):** نمایش لیست صفحه‌بندی‌شده برداشت‌ها (`wallet/withdrawals/list`)، بج وضعیت هر درخواست (۱۰ وضعیت `api-common.md`)، و حالت «برداشت فعال موجود» (`1217:16335` — هر عضو فقط یک برداشت باز دارد).
3. **جریان ثبت درخواست برداشت جدید (`/wallet/withdrawals/new`):**
   - ورودی مبلغ به **تومان** با اعتبارسنجی بازه (`amount` ریال بین `1` تا `100000000000` و حداکثر برابر `wallet.available`) و خطای خارج از بازه (`843:15545`).
   - انتخاب حساب بانکی از کارت‌های تأییدشده (`1216:15882`، عدم امکان انتخاب `REJECTED`، لینک به افزودن حساب بانکی در صورت نبود کارت).
   - **قانون اولین برداشت (`kycLevel < 3`):** انتخاب نوع مدرک `documentType: 'NATIONAL_CARD' | 'BIRTH_CERTIFICATE'` (`1227:15821`)، انتخاب تصویر از دوربین یا گالری (`843:15687` با مدیریت مجوز دوربین `843:15781`)، بررسی سقف حجم ۵MB (`413`)، بارگذاری با `POST /api/v1/customer/uploads/kyc/3`، پیش‌نمایش و تغییر (`843:16005`) و نمایش تمام‌صفحه (`843:16088`). در دفعات بعد (`kycLevel >= 3`) نمایش حالت «هویتت قبلاً تأیید شده» (`1216:15917` و `1227:15856`) بدون درخواست مجدد مدرک.
   - **شرایط و زمان‌بندی واریز (`withdrawals/terms`):** خواندن `POST /api/v1/customer/wallet/withdrawals/terms`؛ اگر پاسخ غیرخالی بود (`version` و `body`) نمایش متن در صفحه «مرور برداشت» (`843:16188`) و ارسال `termsVersion` در `withdrawals/create`؛ اگر پاسخ `{}` بود فیلد `termsVersion` اصلاً ارسال نشود.
   - ارسال `withdrawals/create` (با `amount` به **ریال**) ← نمایش رسید درخواست (`843:16254`) با `code` و لینک به پیگیری برداشت.
4. **صفحه جزئیات و مسیر پیگیری برداشت (`/wallet/withdrawals/[withdrawalId]`):**
   - نمایش همهٔ ۱۰ وضعیت برداشت با `VerticalTimeline` از آرایه `timeline: [{ status, note, createdAt }]`: `PENDING` (`843:16315`)، `NEEDS_CORRECTION` (`843:16381`)، `APPROVED` (`843:16520` و `1217:16475`)، `PAYING` (`843:16586`)، `RECONCILING` (`843:16652`)، `PAID` (`843:16718` شامل `paidBank`, `trackingCode` + `CopyButton`, `paidAt`)، `REJECTED` (`843:16787`)، `FAILED` (`843:16853`)، `CANCELLED` (`1217:16405`) و `EXPIRED` (`1217:16440`).
   - **جریان اصلاح مدرک در `NEEDS_CORRECTION` (`843:16447`):** نمایش مهلت اصلاح (`correctionDueAt` با `DateAPI`) و `note` ادمین ← آپلود مدرک تازه با `uploads/kyc/3` ← **فراخوانی الزامی `wallet/withdrawals/submit-correction`** (آپلود به‌تنهایی کافی نیست!).
   - **لغو برداشت:** نمایش دکمه «لغو برداشت» **فقط وقتی `canCancel === true`** (`PENDING` یا `NEEDS_CORRECTION`) ← دیالوگ تأیید (`1217:16370` با `ConfirmModal`) ← `wallet/withdrawals/cancel` + invalidate کیف پول و لیست برداشت‌ها.
   - **لینک پشتیبانی برداشت:** اگر `openTicketId` غیرخالی بود لینک مستقیم به `paths.ticketDetail(openTicketId)`؛ وگرنه لینک به `paths.ticketNew()` با `withdrawalId` (آماده برای تسک `11`).
5. **صفحه وضعیت احراز هویت (`/account/kyc`) — مقصد اعلان `destination: 'KYC'`:**
   - نمایش سطح فعلی `kycLevel` از `kyc/status`، کد ملی تأییدشده (یا باز کردن `NationalCodeKycSheet` تسک `07`)، وضعیت درخواست‌های احراز (`requests`)، آپلود مدرک سطح ۳ (`uploads/kyc/3`) و بخش آپلود ویدئوی سطح ۴ (`uploads/kyc/4` با محدودیت ۵۰MB و خطای `413`).

### خارج از دامنه (Non-Scope)
- صفحه اصلی پشتیبانی و گفت‌وگوی تیکت (تسک `11`).
- صفحه اصلی «حساب من» و مرکز اعلان‌ها (تسک `10`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md` (به‌ویژه `upload()` و ۱۸۰ ثانیه تایم‌اوت، ممنوعیت `FormData` در UI)
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۸ / درخواست برداشت و مدرک هویتی` (`843:15473`) | `۰۱ / فرم درخواست` (`843:15474`), `۰۲ / انتخاب روش بارگذاری` (`843:15687`), `۰۳ / در حال بارگذاری` (`843:15863`), `۰۴ / پیش‌نمایش و تغییر` (`843:16005`), `۰۵ / نمایش مدرک` (`843:16088`), `۰۶ / مرور برداشت` (`843:16188`), `۰۷ / رسید درخواست` (`843:16254`) | `843:15474` |
| `۱۸.۱ / خطای فرم و بارگذاری مدرک` (`871:19667`) | `۰۱ / مبلغ خارج از بازه` (`843:15545`), `۰۲ / خطای شماره کارت` (`843:15616`), `۰۳ / مجوز دوربین` (`843:15781`), `۰۴ / خطای بارگذاری` (`843:15934`) | `843:15545` |
| `۱۸.۲` (ادامه از تسک ۰۷) | `۰۷ / انتخاب حساب برای برداشت` (`1216:15882`), `۰۸ / هویت تأییدشده` (`1216:15917`) | `1216:15882` |
| `۱۸.۳ / مدرک و تأیید هویت` (`1227:15820`) | `۰۱ / انتخاب نوع مدرک` (`1227:15821`), `۰۲ / مرور با هویت معتبر` (`1227:15856`) | `1227:15821` |
| `۱۹ / پیگیری برداشت تا واریز` (`843:16314`) | `۰۱ / در انتظار بررسی` (`843:16315`), `۰۲ / در انتظار واریز` (`843:16520`), `۰۳ / در حال واریز` (`843:16586`), `۰۴ / در حال تطبیق` (`843:16652`), `۰۵ / واریز شده` (`843:16718`) | `843:16315` |
| `۱۹.۱ / اصلاح مدرک، رد و عدم واریز` (`871:19668`) | `۰۱ / نیازمند اصلاح` (`843:16381`), `۰۲ / جایگزینی مدرک` (`843:16447`), `۰۳ / رد شده` (`843:16787`), `۰۴ / واریز ناموفق` (`843:16853`) | `843:16381` |
| `۱۹.۲ / برداشت فعال، لغو و پایان مهلت` (`1217:16334`) | `۰۱ / برداشت فعال` (`1217:16335`), `۰۲ / تأیید لغو برداشت` (`1217:16370`), `۰۳ / برداشت لغو شد` (`1217:16405`), `۰۴ / مهلت اصلاح تمام شد` (`1217:16440`), `۰۵ / ورود به صف واریز` (`1217:16475`) | `1217:16335` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی و خطاها |
|---|---|---|---|---|
| `withdrawalsTerms` | `POST /api/v1/customer/wallet/withdrawals/terms` | `{}` | `{ version, body, createdAt }` یا `{}` | اگر `{}` بود `termsVersion` را در `create` نفرستید |
| `withdrawalsCreate` | `POST /api/v1/customer/wallet/withdrawals/create` | `{ cardId: uuid, amount: int (1..100000000000 ریال), termsVersion?: int }` | درخواست + `timeline` | هر عضو فقط یک برداشت باز دارد (`409` اگر باز باشد)؛ اولین برداشت (`kycLevel < 3`) پیش از آن `uploads/kyc/3` می‌خواهد |
| `withdrawalsList` | `POST /api/v1/customer/wallet/withdrawals/list` | `{ limit?, offset? }` | `{ total, limit, offset, items }` | برداشت‌های من |
| `withdrawalsGet` | `POST /api/v1/customer/wallet/withdrawals/get` | `{ withdrawalId: uuid }` | `{ withdrawalId, code, amount, status, cardNumber, sheba, bankName, note, correctionDueAt, paidBank, trackingCode, paidAt, terms, canCancel, openTicketId, timeline: [{ status, note, createdAt }] }` | دکمه لغو فقط با `canCancel`؛ لینک تیکت باز با `openTicketId` |
| `withdrawalsSubmitCorrection` | `POST /api/v1/customer/wallet/withdrawals/submit-correction` | `{ withdrawalId: uuid }` | درخواست + `timeline` | پس از بارگذاری مدرک تازه در `NEEDS_CORRECTION` پیش از `correctionDueAt` الزامی است |
| `withdrawalsCancel` | `POST /api/v1/customer/wallet/withdrawals/cancel` | `{ withdrawalId: uuid }` | درخواست + `timeline` | فقط در `PENDING` یا `NEEDS_CORRECTION` |
| `uploadKyc3` | `POST /api/v1/customer/uploads/kyc/3` (multipart) | `{ file: File, documentType?: 'NATIONAL_CARD' \| 'BIRTH_CERTIFICATE' }` | نتیجه آپلود مدرک | حداکثر ۵MB (`413`)؛ جایگزین مدرک بررسی‌نشده می‌شود |
| `uploadKyc4` | `POST /api/v1/customer/uploads/kyc/4` (multipart) | `{ file: File }` | نتیجه آپلود ویدئو | حداکثر ۵۰MB (`413`)؛ تایم‌اوت ۱۸۰s توسط `upload()` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **شرایط برداشت (`withdrawals/terms`):** در اسکرین مرور برداشت (`843:16188`) متن داینامیک زمان‌بندی دیده نمی‌شود → بلوک `PrimaryCallout` برای نمایش `terms.body` اضافه و `termsVersion` در صورت وجود ارسال شود.
2. **صفحه KYC و ویدئو سطح ۴ (`uploads/kyc/4`):** در Figma صفحه جداگانه برای سطح ۴ و مقصد اعلان `KYC` طراحی نشده → صفحه `/account/kyc` با استفاده از همان کامپوننت‌های دیزاین‌سیستم ساخته شود تا هم سطح ۲، هم مدرک سطح ۳ و هم ویدئو سطح ۴ در یک مسیر شفاف پوشش داده شوند.
3. **آپلود `documentType`:** بررسی کنید `httpClient.upload` فیلدهای غیرفایل (`documentType`) را به `FormData` داخلی خود اضافه می‌کند (در صورت نیاز فقط query param `?documentType=...` یا بررسی `src/services/adapters/http-client.ts` بدون شکستن قرارداد `upload`).

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryUploadFile`، `AttachmentPicker`، `VerticalTimeline`، `StatusBadge`، `PrimaryCard`، `PrimaryDrawer`، `ConfirmModal`، `CopyButton`، `PrimaryCallout`، `PrimaryModal` (پیش‌نمایش تمام‌صفحه مدرک)، `NationalCodeKycSheet` (تسک `07`)، `CurrencyAPI`، `DateAPI` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها (تکمیل):**
  - `src/services/api/wallet/{type,model,endpoints}.ts` (افزودن ۶ اکشن برداشت + نگاشت رنگ ۱۰ وضعیت برداشت در `model.ts`).
  - `src/services/api/kyc/{type,endpoints}.ts` (افزودن `uploadLevel3` و `uploadLevel4` با `upload(...)`).
- **صفحات و روت‌ها:**
  - ویرایش `src/components/page/wallet-hub/` برای اتصال کامل تب «درخواست‌های من» به `withdrawalsList`.
  - `src/components/page/withdrawal-new/` (جریان ۳ مرحله‌ای محلی: فرم مبلغ/حساب + مدرک در صورت `kycLevel < 3` ← مرور با `terms` ← رسید) → `src/app/(customer)/wallet/withdrawals/new/page.tsx`
  - `src/components/page/withdrawal-detail/` (جزئیات + `VerticalTimeline` + شیت اصلاح مدرک با آپلود و `submit-correction` + `ConfirmModal` لغو) → `src/app/(customer)/wallet/withdrawals/[withdrawalId]/page.tsx`
  - `src/components/page/account-kyc/` (وضعیت سطوح ۲/۳/۴ + آپلود مدرک و ویدئو) → `src/app/(customer)/account/kyc/page.tsx`
- **تست واحد:** `src/tests/unit/services/withdrawals-and-kyc-uploads.test.ts` (تست ۶ اکشن برداشت، ارسال `amount` به ریال، شرط نبود `termsVersion` در `{}` و آپلود `kyc/3` و `kyc/4`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `withdrawals-and-kyc-uploads.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] در حالت `NEEDS_CORRECTION` پس از آپلود مدرک، `submit-correction` حتماً فراخوانی شود و دکمه لغو فقط با `canCancel === true` نمایش داده شود.
- [ ] تغییر وضعیت تسک `08` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
