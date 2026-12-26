# تسک ۰۵ — مرور و پرداخت رزرو و نتیجهٔ بازگشت از درگاه

- **شناسه تسک:** `customer-05`
- **پیش‌نیازها:** `04-member-home-and-event-detail.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. شروع سرویس رزرو (`src/services/api/bookings/`) با `quote` و `create` (و `get` برای صفحه نتیجه پرداخت؛ در تسک `06` بقیه اکشن‌ها به همین ماژول اضافه می‌شوند).
2. **صفحه مرور و ثبت رزرو** (`/events/[eventId]/checkout?areaId=...`):
   - فراخوانی `POST /api/v1/customer/bookings/quote` با `{ eventId, areaId, discountCode?, useWallet }` و نمایش خلاصهٔ کامل سفارش: عنوان، زمان، نام عضو + حوالی (`vicinity`)، نکات شرکت (`tips`)، هزینه جانبی (`sideCost`, `sideCostAmount`)، شیت کامل شرایط لغو (`cancellationPolicy` — اسکرین `285:2375`)، و چک‌باکس «شرایط لغو را خواندم و می‌پذیرم».
   - کنترل تاگل «استفاده از کیف پول» (نمایش موجودی قابل استفاده از `wallet/get` یا پاسخ quote + حالات موجودی صفر، پرداخت بانکی خالص، پرداخت ترکیبی، پرداخت کامل با کیف پول، و رزرو رایگان).
   - فیلد بازشوندهٔ اختیاری «کد تخفیف» (`discountCode` ≤۵۰) با فراخوانی مجدد `quote` و نمایش ردیف تخفیف (`discountAmount`).
   - تفکیک دقیق مبالغ به تومان: مبلغ بلیت (`price`)، تخفیف (`discountAmount`)، سهم کیف پول (`walletAmount`)، پرداخت بانکی (`gatewayAmount`).
   - ارسال `POST /api/v1/customer/bookings/create` دقیقاً با `quoteToken`، `expectedWalletAmount` (ریال) و `expectedGatewayAmount` (ریال).
   - **مدیریت سخت‌گیرانهٔ خطاهای `409` (هرگز خودکار تکرار نکنید!):**
     - تغییر موجودی کیف پول / سهم‌ها (`841:14157`): بارگذاری دوبارهٔ `quote`، نمایش سهم‌های تازه و گرفتن تأیید مجدد کاربر.
     - تغییر زمان، محدوده یا شرایط لغو (`841:14233`): بارگذاری دوبارهٔ `quote` و نمایش خلاصهٔ تازه.
     - تداخل زمانی با رزرو فعال دیگر یا رزرو تکراری (`841:14769`): نمایش پیام سرور و لینک به رزروهای من.
   - پس از `create` موفق:
     - اگر `paymentUrl` وجود داشت → نمایش حالت «در حال انتقال به درگاه» (`841:14377`) همراه با شمارش معکوس ۱۰ دقیقه‌ای از `holdExpiresAt` و انتقال مرورگر به `paymentUrl`.
     - اگر `paymentUrl` نبود و `status === 'CONFIRMED'` (پرداخت کامل با کیف پول یا رایگان) → انتقال مستقیم به صفحه تأیید رزرو قطعی (`841:14489`).
3. **صفحه نتیجهٔ بازگشت از درگاه** (`/payment/result?status=...&bookingId=...`):
   - پوشش کامل هر ۵ وضعیت قرارداد `api-customer.md`:
     - `SUCCESS`: نمایش رزرو قطعی (`841:14489`) با کد بلیت (`code` از `bookings/get`) و دکمه‌های «مشاهدهٔ بلیت» و «رزروهای من».
     - `FAILED`: پرداخت ناموفق و آزاد شدن صندلی (`841:14545` / `841:14601` / `841:14657`) + دکمه بازگشت به جزئیات دورهمی.
     - `PENDING`: حالت «در حال بررسی پرداخت» (`841:14433`) با پولینگ محدود و امن روی `bookings/get` (مثلاً هر ۳ ثانیه تا رسیدن نتیجه یا دکمه «بررسی دوباره» — هرگز پیشنهاد پرداخت مجدد ندهید!).
     - `REVIEW`: وجه پس از پایان مهلت رسیده و در حال تطبیق است (`841:14713`) — نمایش `bookingId` (چون `code === null`) و دکمه «پیگیری بازگشت وجه» → رزروهای من.
     - `NOT_FOUND`: تراکنش ناشناخته (در این حالت `bookingId` خالی است) + لینک به خانه و رزروهای من.

### خارج از دامنه (Non-Scope)
- صفحه فهرست «رزروهای من»، جزئیات کامل بلیت و جریان لغو رزرو (تسک `06`).
- صفحه کیف پول و برداشت (تسک `07` و `08`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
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
| `۱۱ / مرور و پرداخت` (`841:13707`) | `۰۱ / مرور و پذیرش شرایط` | `841:13708` |
| `۱۱` | `۰۲ / پرداخت بانکی` | `841:13781` |
| `۱۱` | `۰۳ / پرداخت ترکیبی` | `841:13857` |
| `۱۱` | `۰۴ / پرداخت با کیف پول` | `841:13933` |
| `۱۱.۱ / کیف پول، تغییر مبلغ و قوانین` (`871:19661`) | `۰۱ / پرداخت ترکیبی پیش از تأیید` | `844:19723` |
| `۱۱.۱` | `۰۲ / موجودی صفر` | `841:14009` |
| `۱۱.۱` | `۰۳ / خطای موجودی` | `841:14085` |
| `۱۱.۱` | `۰۴ / تغییر موجودی` (۴۰۹) | `841:14157` |
| `۱۱.۱` | `۰۵ / تغییر شرایط` (۴۰۹) | `841:14233` |
| `۱۱.۲ / شرایط لغو پیش از خرید` (`285:2333`) | `۰۱ / شرایط لغو` | `285:2375` |
| `۱۲ / درگاه و تأیید رزرو` (`841:14376`) | `۰۱ / در حال انتقال به درگاه` | `841:14377` |
| `۱۲` | `۰۲ / در حال بررسی پرداخت` (`PENDING`) | `841:14433` |
| `۱۲` | `۰۳ / رزرو قطعی / رایگان یا پرداخت‌شده` (`SUCCESS`) | `841:14489` |
| `۱۲.۱ / پرداخت ناموفق یا ناتمام` (`871:19662`) | `۰۱ / پرداخت ناموفق بود` (`FAILED`) | `841:14545` |
| `۱۲.۱` | `۰۲ / از پرداخت برگشتی` | `841:14601` |
| `۱۲.۱` | `۰۳ / فرصت پرداخت تموم شد` | `841:14657` |
| `۱۲.۱` | `۰۴ / پرداخت در حال تطبیق` (`REVIEW`) | `841:14713` |
| `۱۲.۱` | `۰۵ / قبلاً رزرو کردی` | `841:14769` |
| کامپوننت‌های `64:421` | `Booking/Amount` (`69:336`), `Payment/Result` (`70:312`), `Booking/Compact summary` (`282:1009`) | `70:312` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین حیاتی و خطاها |
|---|---|---|---|---|
| `quote` | `POST /api/v1/customer/bookings/quote` | `{ eventId: uuid, areaId: uuid, discountCode?: string (≤50), useWallet?: boolean }` | `{ price, discountAmount, walletAmount, gatewayAmount, title, startsAt, endsAt, areaTitle, vicinity, tips, sideCost, sideCostAmount, cancellationPolicy, quoteToken }` | `409` تداخل زمانی یا تکمیل ظرفیت؛ مبالغ به **ریال** |
| `create` | `POST /api/v1/customer/bookings/create` | `{ eventId: uuid, areaId: uuid, discountCode?: string (≤50), useWallet?: boolean, quoteToken: string, expectedWalletAmount: int, expectedGatewayAmount: int }` | `{ bookingId, code: string \| null, status: 'HELD' \| 'CONFIRMED', holdExpiresAt, payable?, paymentUrl? }` | `409`: تغییر سهم/موجودی یا زمان/محدوده/شرایط لغو یا تداخل زمانی → **هیچ مبلغی مسدود نمی‌شود؛ خودکار تکرار نکنید!** دوباره `quote` بگیرید و تأیید مجدد بخواهید. مهلت پرداخت ۱۰ دقیقه (`holdExpiresAt`) |
| `get` | `POST /api/v1/customer/bookings/get` | `{ bookingId: uuid }` | جزئیات رزرو (شامل `status`, `code`, `paymentFollowUp`) | استفاده در صفحه `/payment/result` برای نمایش رسید و پولینگ `PENDING` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **کد تخفیف (`discountCode`):** در Figma ورودی کد تخفیف وجود ندارد اما در `quote` و `create` پشتیبانی می‌شود → بخش بازشوندهٔ «کد تخفیف داری؟» در صفحه مرور اضافه شود.
2. **شمارش معکوس `holdExpiresAt`:** در Figma فقط متن ثابت ۱۰ دقیقه است → هنگام دریافت `holdExpiresAt`، تایمر زنده (`useTimer`) نمایش داده شود.
3. **کد سفارش در `REVIEW` (`841:14713`):** در Figma عدد `۲۸۵۴۷۱` نشان داده شده ولی در API تا پیش از `CONFIRMED` مقدار `code` برابر `null` است → در حالت `REVIEW` شناسه کوتاه `bookingId` با دکمه `CopyButton` نمایش داده شود.
4. **امنیت `paymentUrl`:** پیش از `window.location.assign(paymentUrl)` بررسی کنید URL با `https://` (یا در dev با `http://`) شروع شود تا تزریق `javascript:` غیرممکن باشد.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`، `PrimaryToggleButton`، `PrimaryCheckbox`، `PrimaryInput`، `PrimaryDrawer`، `PrimaryCallout`، `CopyButton`، `PrimaryButton`، `useTimer`، `useApiQuery`، `useApiMutation`، `CurrencyAPI`، `DateAPI` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/bookings/{type,model,endpoints,index}.ts` (شامل `quote`, `create`, `get` — در تسک `06` اکشن‌های `list`, `cancelPreview`, `cancel` اضافه می‌شوند) + ثبت در `src/services/api/index.ts`.
- **حداقل `wallet/get` (فقط اگر لازم برای نمایش موجودی کیف پول):** می‌توان `src/services/api/wallet/` را با `get` شروع کرد و در تسک `07` تکمیل نمود (یا از `wallet/get` سبک استفاده کرد؛ بدون تکرار ماژول!).
- **صفحات و روت‌ها:**
  - `src/components/page/event-checkout/` (شامل `components/amount-breakdown`, `components/discount-code-box`, `components/conflict-notice`) → `src/app/(customer)/events/[eventId]/checkout/page.tsx`
  - `src/components/page/payment-result/` (شامل ۵ وضعیت + پولینگ امن `PENDING`) → `src/app/(public)/payment/result/page.tsx` (در `(public)` و `PUBLIC_PATHS` تا بازگشت از درگاه حتی با سشن منقضی نشکند و در `Suspense` قرار گیرد).
- **تست واحد:** `src/tests/unit/services/bookings-checkout.test.ts` (تست `quote`, `create`, ارسال دقیق `expectedWalletAmount`/`expectedGatewayAmount` به ریال و گارد امن `paymentUrl`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `bookings-checkout.test.ts`).
- [ ] `pnpm build` سبز باشد (`/payment/result` بدون خطای `useSearchParams` بدون `Suspense`).
- [ ] هیچ تکرار خودکاری روی خطای `409` در `bookings/create` وجود نداشته باشد و در `PENDING` پیشنهاد پرداخت مجدد نمایش داده نشود.
- [ ] تغییر وضعیت تسک `05` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
