# تسک ۰۹ — جزئیات رزرو گذشته و نظرسنجی دورهمی و هم‌گروهی‌ها

- **شناسه تسک:** `customer-09`
- **پیش‌نیازها:** `06-my-bookings-ticket-and-cancellation.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس نظرسنجی (`src/services/api/surveys/`) شامل `get` و `submit`.
2. **تکمیل نمای جزئیات رزرو گذشته** (`842:14735`) در `/bookings/[bookingId]` برای رزروهای با `phase === 'FINISHED'` شامل دکمه «ثبت بازخورد» (لینک به `paths.bookingSurvey(bookingId)`) یا نشان «بازخورد ثبت شده» و لینک «گزارش رفتار نامناسب / پشتیبانی» (متصل به تسک `11`).
3. **صفحه نظرسنجی و بازخورد** (`/bookings/[bookingId]/survey` — همچنین مقصد اعلان `destination: 'SURVEY'`):
   - فراخوانی `POST /api/v1/customer/surveys/get` با `{ bookingId }`.
   - اگر `submitted === true`: نمایش حالت «امتیاز قبلی ثبت شده» (`1227:15644`) با دکمه بازگشت به بلیت/رزروهای من (بدون فرم تکراری).
   - اگر `submitted === false`:
     - بخش اصلی امتیاز به دورهمی: انتخاب ۱ تا ۵ ستاره با موشن روان انتخاب (`motionPresets` + انطباق با حالت‌های ۱ تا ۵ ستاره در `844:18298` تا `844:18652` و برچسب توصیفی مانند `۴ از ۵ · خوب`) + توضیح اختیاری (`comment` ≤۲۰۰۰ کاراکتر با شمارنده کاراکتر).
     - **بخش هم‌گروهی‌ها (`participants` از پاسخ `surveys/get`):** در صورتی که `participants` غیرخالی باشد، نمایش لیست هم‌گروهی‌ها با امکان ثبت امتیاز ۱ تا ۵ ستاره و توضیح اختیاری برای هرکدام (`participants: [{ bookingId, score, comment? }]`).
     - دکمه «ثبت بازخورد» → `POST /api/v1/customer/surveys/submit`.
   - حالات نتیجه:
     - موفقیت: نمایش رسید ثبت امتیاز (`844:17685`) + invalidate `surveys/get` و `bookings/get`.
     - خطا (`400`/`409`/`500`): نمایش حالت «ثبت ناموفق نظر» (`1227:15679`) با حفظ امتیاز و متن واردشده و دکمه «تلاش دوباره».

### خارج از دامنه (Non-Scope)
- ثبت گزارش رفتار نامناسب (`MISCONDUCT`) و تیکت‌ها (تسک `11`).
- صفحه مرکز اعلان‌ها (تسک `10` فقط لینک اعلان `SURVEY` را به همین مسیر `/bookings/[bookingId]/survey` وصل می‌کند).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/hooks.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۴ / پایان دورهمی و بازخورد` (`844:17273`) | `۰۱ / جزئیات رزرو گذشته` | `842:14735` |
| `۱۴` | `۰۲ / امتیاز به دورهمی` (خالی) | `844:17569` |
| `۱۴` | `۰۳ / انتخاب امتیاز و نوشتن نظر` | `844:17627` |
| `۱۴` | `۰۴ / رسید ثبت امتیاز` | `844:17685` |
| `۱۴.۱ / موشن امتیاز / سایر انتخاب‌ها` (`871:19664`) | `۰۱ / ۱ ستاره` (`844:18298`), `۰۲ / ۲ ستاره` (`844:18416`), `۰۳ / ۳ ستاره` (`844:18534`), `۰۴ / ۵ ستاره` (`844:18652`) | `844:18298` |
| `۱۴.۲ / وضعیت ثبت امتیاز` (`1227:15643`) | `۰۱ / امتیاز قبلی` (`submitted: true`) | `1227:15644` |
| `۱۴.۲` | `۰۲ / ثبت ناموفق نظر` | `1227:15679` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین دامنه و خطاها |
|---|---|---|---|---|
| `get` | `POST /api/v1/customer/surveys/get` | `{ bookingId: uuid }` | `{ submitted: boolean, participants: Array<...> }` | `404` اگر رزرو متعلق به کاربر نباشد؛ بررسی `submitted` قبل از نمایش فرم |
| `submit` | `POST /api/v1/customer/surveys/submit` | `{ bookingId: uuid, score: int (1..5), comment?: string (≤2000), participants?: Array<{ bookingId: uuid, score: int (1..5), comment?: string }> }` | `{}` | `score` بین ۱ تا ۵ الزامی؛ `409` اگر قبلاً ثبت شده باشد |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **امتیاز هم‌گروهی‌ها (`participants`):** در Figma فقط امتیاز کلی دورهمی طراحی شده، ولی `surveys/get` آرایه `participants` برمی‌گرداند و `surveys/submit` اجازه امتیازدهی اختیاری به هر هم‌گروهی را می‌دهد → در صورت وجود `participants` در پاسخ، بخش کارت هم‌گروهی‌ها با همان کنترل ستاره‌ای دیزاین‌سیستم زیر بخش کلی رندر شود و فقط هم‌گروهی‌هایی که کاربر به آن‌ها امتیاز داده در آرایه `participants` ارسالی قرار گیرند.
2. **دسترسی‌پذیری انتخاب ستاره:** کنترل ستاره‌ها باید با `role="radiogroup"` و دکمه‌های دسترس‌پذیر (`aria-label` فارسی مثل «امتیاز ۴ از ۵») و پشتیبانی کیبورد پیاده‌سازی شود، و انیمیشن انتخاب فقط روی `transform`/`opacity` با `motionPresets` باشد.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`، `PrimaryButton`، `PrimaryCallout`، `EmptyState`، `ContentFailed`، `PrimarySkeleton`، `useObjectState`، `useApiQuery`، `useApiMutation`، `motionPresets` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/surveys/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **کامپوننت محلی:** `src/components/page/booking-survey/` شامل `components/star-rating/star-rating.tsx`، `components/participants-rating/participants-rating.tsx`، `components/survey-receipt/survey-receipt.tsx` و `index.tsx`.
- **روت:** `src/app/(customer)/bookings/[bookingId]/survey/page.tsx` (Server Component با `await params`).
- **ویرایش جزئی:** `src/components/page/booking-detail/` برای نمایش دکمه/وضعیت بازخورد در رزرو `FINISHED` (`842:14735`).
- **تست واحد:** `src/tests/unit/services/surveys.test.ts` (تست `get`, `submit` با و بدون `participants` و فیلتر هم‌گروهی‌های بدون امتیاز).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `surveys.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] حالت `submitted: true`، موشن ۱ تا ۵ ستاره، بخش اختیاری `participants` و حفظ ورودی هنگام خطای ثبت (`1227:15679`) بررسی شده باشند.
- [ ] تغییر وضعیت تسک `09` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
