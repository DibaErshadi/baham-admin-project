# نقشه کلان توسعه — پنل مشتری (`01-customer`)

> **دامنه:** اپلیکیشن وب موبایل‌محور مشتریان «پایتم / هم‌نشین»
> **مرجع API (Read-Only):** `../../frontend-doc/api-common.md` و `../../frontend-doc/api-customer.md` (۴۹ endpoint: ۴۷ JSON/Binary + ۲ آپلود KYC)
> **مرجع Figma:** فایل `tYWlZ472P7bcbISAjz9kEh` — صفحات `64:420` (`۰۲ / رنگ و استایل`)، `64:421` (`۰۳ / کامپوننت ها`) و `116:845` (`۰۴ / طراحی موبایل` — ۵۹ سکشن / ۲۰۵ اسکرین)
> **پروتکل اجرا:** هر فایل در `tasks/` دقیقاً در **یک سشن تازهٔ Claude Code** اجرا شود (مطابق `../README.md`).
> **نقطهٔ شروع، نه اتکای کورکورانه:** این پلن‌ها نقشهٔ راه ساختاریافته هستند؛ در هر سشن، Figma (Node IDهای همین تسک)، بخش مرتبط `frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن، جاماندگی‌ها و edge-caseها را در مرز همان تسک حرفه‌ای‌تر پیاده‌سازی کن و مغایرت‌های تازه را در جدول بخش ۴ همین فایل ثبت کن.

---

## ۱. نمودار وابستگی تسک‌ها

```mermaid
flowchart TD
  T00["00 · Setup & Design System"] --> T01["01 · Guest Landing & Public Catalog"]
  T00 --> T02["02 · Auth OTP & Session"]
  T01 --> T02
  T02 --> T03["03 · Profile Completion & Questions"]
  T03 --> T04["04 · Member Home & Event Detail"]
  T01 --> T04
  T04 --> T05["05 · Booking Checkout & Payment Result"]
  T05 --> T06["06 · My Bookings, Ticket & Cancellation"]
  T03 --> T07["07 · Wallet & Bank Cards"]
  T07 --> T08["08 · Withdrawals & KYC Documents"]
  T06 --> T09["09 · Surveys & Feedback"]
  T03 --> T10["10 · Notifications & Account Hub"]
  T06 --> T10
  T08 --> T10
  T09 --> T10
  T06 --> T11["11 · Support Tickets"]
  T08 --> T11
  T10 --> T11
```

---

## ۲. جدول وضعیت تسک‌ها (Checklist)

> پس از تکمیل و سبز شدن همهٔ گیت‌های هر تسک، وضعیت آن را در همین جدول به `DONE` تغییر دهید.

| # | فایل تسک | عنوان | پیش‌نیاز | تعداد API | سکشن‌های Figma (`116:845`) | وضعیت |
|---|---|---|---|---|---|---|
| `00` | `tasks/00-panel-setup-and-design-system.md` | راه‌اندازی پنل مشتری، دیزاین‌سیستم و تطبیق BFF | فاز ۱ | ۰ (تطبیق Auth BFF) | `64:420` + `64:421` | `TODO` |
| `01` | `tasks/01-guest-landing-and-public-catalog.md` | لندینگ مهمان، آشنایی و کاتالوگ عمومی دورهمی‌ها | `00` | ۶ | `۰۱`, `۰۱.۱`, `۰۱.۲`, `۰۱.۳`, `۰۱.۴`, `۰۲`, `۰۲.۱`, `۰۲.۲`, `۰۳.۲` | `TODO` |
| `02` | `tasks/02-auth-otp-and-session.md` | ورود و ثبت‌نام پیامکی (OTP) و مدیریت نشست | `00`, `01` | ۲ (+ `session/me`) | `۰۳`, `۰۳.۱`, `۰۴`, `۰۴.۱`, `۰۸.۱` | `TODO` |
| `03` | `tasks/03-profile-completion-and-questions.md` | تکمیل مشخصات شناسنامه‌ای، شهر و پرسش‌های شناخت اجتماعی | `02` | ۵ (+ `catalog/rules`) | `۰۵`, `۰۵.۱`, `۰۶`, `۰۶.۱`, `۰۷`, `۰۷.۱`, `۰۸` | `TODO` |
| `04` | `tasks/04-member-home-and-event-detail.md` | خانهٔ عضو، فیلترها، جزئیات دورهمی و انتخاب محدوده | `01`, `03` | ۲ (+ کاتالوگ) | `۰۹`, `۰۹.۱`, `۱۰`, `۱۰.۱`, `۱۰.۲`, `۱۰.۳` | `TODO` |
| `05` | `tasks/05-booking-checkout-and-payment-result.md` | مرور و پرداخت رزرو و نتیجهٔ بازگشت از درگاه | `04` | ۲ (+ کیف پول/بلیت) | `۱۱`, `۱۱.۱`, `۱۱.۲`, `۱۲`, `۱۲.۱` | `TODO` |
| `06` | `tasks/06-my-bookings-ticket-and-cancellation.md` | رزروهای من، بلیت قطعی، انتشار نشانی و لغو رزرو | `05` | ۴ | `۱۳`, `۱۳.۱`, `۱۳.۲`, `۱۳.۳`, `۱۶`, `۱۶.۱` | `TODO` |
| `07` | `tasks/07-wallet-and-bank-cards.md` | کیف پول، گردش حساب، احراز کد ملی و حساب‌های بانکی | `03` | ۷ | `۱۷`, `۱۷.۱`, `۱۸.۲` | `TODO` |
| `08` | `tasks/08-withdrawals-and-kyc-documents.md` | درخواست برداشت وجه، مدارک احراز هویت و پیگیری واریز | `07` | ۸ | `۱۸`, `۱۸.۱`, `۱۸.۳`, `۱۹`, `۱۹.۱`, `۱۹.۲` | `TODO` |
| `09` | `tasks/09-surveys-and-feedback.md` | جزئیات رزرو گذشته و نظرسنجی دورهمی و هم‌گروهی‌ها | `06` | ۲ | `۱۴`, `۱۴.۱`, `۱۴.۲` | `TODO` |
| `10` | `tasks/10-notifications-and-account-hub.md` | مرکز اعلان‌ها، صفحه حساب من، نشست‌های فعال و خروج | `03`, `06`, `08`, `09` | ۵ | `۰۹.۲`, `۲۰`, `۲۲` | `TODO` |
| `11` | `tasks/11-support-tickets.md` | پشتیبانی، ثبت گزارش محرمانه و گفت‌وگوی تیکت با پیوست | `06`, `08`, `10` | ۶ | `۱۵`, `۲۱`, `۲۱.۱`, `۲۱.۲`, `۲۱.۳`, `۲۱.۴` | `TODO` |

---

## ۳. پوشش کامل ۴۹ Endpoint پنل مشتری

- **Auth & Session (3):** `auth/request-otp`, `auth/verify-otp` (تسک `02`) · `profile/logout`, `profile/sessions/list`, `profile/sessions/terminate` (تسک `10`)
- **Public Catalog (6):** `catalog/rules`, `catalog/provinces`, `catalog/cities`, `catalog/categories`, `catalog/events/list`, `catalog/events/get` (تسک `01`)
- **Profile & Onboarding (5):** `profile/get`, `profile/complete`, `profile/set-city`, `profile/questions/list`, `profile/questions/answer` (تسک `03`)
- **Member Events (2):** `events/list`, `events/get` (تسک `04`)
- **Bookings & Cancellation (6):** `bookings/quote`, `bookings/create` (تسک `05`) · `bookings/list`, `bookings/get`, `bookings/cancel-preview`, `bookings/cancel` (تسک `06`)
- **Wallet, Cards & KYC Level 2 (7):** `wallet/get`, `wallet/transactions`, `wallet/cards/list`, `wallet/cards/create`, `wallet/cards/delete`, `kyc/status`, `kyc/national-code` (تسک `07`)
- **Withdrawals & KYC Level 3/4 Uploads (8):** `wallet/withdrawals/terms`, `wallet/withdrawals/create`, `wallet/withdrawals/list`, `wallet/withdrawals/get`, `wallet/withdrawals/submit-correction`, `wallet/withdrawals/cancel`, `uploads/kyc/3`, `uploads/kyc/4` (تسک `08`)
- **Surveys (2):** `surveys/get`, `surveys/submit` (تسک `09`)
- **Notifications (2):** `notifications/list`, `notifications/read` (تسک `10`)
- **Support Tickets (6):** `tickets/create`, `tickets/list`, `tickets/get`, `tickets/reply`, `uploads/ticket`, `ticket-files/get` (تسک `11`)

---

## ۴. جدول جامع مغایرت‌های Figma ↔ `api-customer.md`

تمامی موارد زیر با بررسی مستقیم نودهای Figma (`64:420`، `64:421`، `116:845`) در برابر `frontend-doc/api-customer.md` و `api-common.md` استخراج شده‌اند:

| # | حوزه | وضعیت در Figma | وضعیت در Backend API | تصمیم الزامی پیاده‌سازی | تسک مرتبط |
|---|---|---|---|---|---|
| ۱ | نام برند | در اسکرین‌های ۱.۶ نام برند **«پایتم»** است (در نام فایل و برخی سکشن‌های قدیمی «هم‌نشین») | — | نام برند به صورت متمرکز در `src/lib/site-config.ts` و `manifest.ts` («پایتم») تعریف شود تا تک‌منبع باشد | `00`, `01` |
| ۲ | واحد پولی | همهٔ مبالغ در UI به **تومان** (`۵۰۰٬۰۰۰ تومان`) نمایش و وارد می‌شوند | همهٔ مبالغ API عدد صحیح به **ریال** هستند | ساخت هلپر مرکزی `src/helper/currency-api` (یا در `math-api`/هلپر جدید): نمایش ریال÷۱۰ به تومان فارسی و ارسال تومان×۱۰ به ریال در API | `00`, `04`, `05`, `06`, `07`, `08` |
| ۳ | فونت و وزن‌ها | `IRANSansX` (تا `ExtraBold`/`Heavy`) + `DM Mono` برای کدها | — | استفاده از فونت لوکال `iransans` موجود + `font-mono tabular-nums` برای کدها (یا جایگزینی با فایل‌های `IRANSansX`/`DM Mono` هنگام تحویل فایل فونت؛ بدون CDN) | `00` |
| ۴ | BFF ورود OTP مشتری | ورود دو مرحله‌ای موبایل + کد پیامکی | `request-otp` فقط `{expiresIn}` برمی‌گرداند (بدون `challengeId` و بدون `token`) و `verify-otp` با `{cellphone, code}` توکن می‌دهد | تطبیق `src/app/api/_lib/auth-profile.ts` و `auth.ts` برای پذیرش `{expiresIn}` در `request-otp` و نگهداری فقط `customerId` در `SessionIdentity` (تا فیلدهای متغیر مثل `profileCompleted` و `questionsCompleted` توسط `resolveProfile` از `profile/get` بازنویسی نشوند!) | `00`, `02` |
| ۵ | فیلد `gender` در تکمیل پروفایل | در اسکرین‌های `558:8039` و `844:16503` فیلد جنسیت طراحی نشده است | `gender: 'FEMALE' \| 'MALE'` در `profile/complete` **الزامی** است | افزودن انتخابگر `جنسیت` (`خانم` / `آقا`) منطبق با دیزاین‌سیستم به فرم تکمیل مشخصات و نمایش خواندنی آن در `اطلاعات هویتی` | `03`, `10` |
| ۶ | انتخاب شهر و استان | همهٔ اسکرین‌ها روی «تهران» ثابت شده‌اند و اسکرین انتخاب شهر ندارد | `cityId` در `catalog/events/list` و `events/list` **الزامی** است؛ `profile/set-city` پس از ثبت‌نام لازم است | ساخت Bottom Sheet انتخاب شهر (`catalog/provinces` + `catalog/cities`) برای مهمان (ذخیرهٔ لوکال) و عضو (`profile/set-city`) با انتخاب خودکار اگر فقط یک شهر فعال وجود داشت | `01`, `03`, `04`, `10` |
| ۷ | ظرفیت و قیمت در نمای مهمان | در کارت مهمان (`840:12032`, `841:13048`) عبارت `۶ نفر دور هر میز` دیده می‌شود | `catalog/events/list` و `get` صریحاً قیمت، مبلغ هزینه جانبی، ظرفیت، جای خالی، میزبان و نشانی ندارند | در نمای مهمان هیچ عدد ظرفیت یا قیمت ساختگی نمایش داده نشود؛ فقط فیلدهای موجود در پاسخ (`hasSideCost`, `areas`, `soldOut`, معرفی‌ها) رندر شوند | `01` |
| ۸ | صفحات ایستا بدون API | اسکرین‌های راهنما (`840:12111`)، درباره ما (`840:12179`)، حریم خصوصی (`558:8112`) و آشنایی (`133:712`) | API جداگانه ندارند (فقط قوانین از `catalog/rules` می‌آید) | پیاده‌سازی ایستا برای راهنما/درباره/حریم خصوصی/آشنایی، اما خواندن «قوانین» الزاماً از `catalog/rules` (با مدیریت پاسخ `{}`) | `01`, `03`, `10` |
| ۹ | طول کد OTP | متغیر `07 · OTP` حالت‌های ۴/۵/۶ رقم دارد (پیش‌فرض ۶ رقم در اسکرین‌ها) | API کد ۴ تا ۸ رقم می‌پذیرد | `OtpInput` پیش‌فرض ۶ رقمی (قابل تنظیم) با پشتیبانی Paste یکپارچه و تبدیل ارقام فارسی/عربی به انگلیسی | `02` |
| ۱۰ | داینامیک بودن پرسش‌ها | در Figma دقیقاً ۷ سؤال ثبت‌نام + ۶ سؤال اختیاری (مجموع ۱۳) با تصاویر ثابت است | API لیست داینامیک `items` با `stage: SIGNUP \| PROFILE`، `signup`/`profile` و `nextQuestionId` برمی‌گرداند؛ عضو قدیمی ممکن است سؤال `SIGNUP` جدید را در حساب من ببیند | رندر ۱۰۰٪ داینامیک از API بدون هاردکد تعداد ۱۳؛ نگاشت تصاویر صحنه با fallback؛ الزام فقط وقتی `questionsCompleted === false` | `03`, `10` |
| ۱۱ | جستجوی متنی ایونت‌ها | اسکرین خانه (`840:12452`) فقط فیلتر روز و دسته دارد | `catalog/events/list` و `events/list` پارامتر `search` (≤۲۵۵) دارند | افزودن کنترل جستجوی بازشونده/سبک (`SearchInput` با `useDebouncedValue`) به فهرست عمومی و خانه | `01`, `04` |
| ۱۲ | کد تخفیف در چک‌اوت | اسکرین مرور (`841:13708`) فیلد کد تخفیف ندارد | `bookings/quote` و `create` فیلد `discountCode` و خروجی `discountAmount` دارند | افزودن ردیف «کد تخفیف» بازشونده در صفحه مرور رزرو که `quote` را دوباره صدا می‌زند و `discountAmount` را در خلاصه نشان می‌دهد | `05` |
| ۱۳ | تایمر ۱۰ دقیقه‌ای `holdExpiresAt` | در مرور فقط متن ثابت ۱۰ دقیقه است | `bookings/create` فیلد `holdExpiresAt` برمی‌گرداند و شمارش معکوس باید با آن نمایش داده شود | نمایش شمارش معکوس زنده (`useTimer`) در حالت انتقال/بازگشت ناتمام بر اساس `holdExpiresAt` | `05` |
| ۱۴ | کد سفارش در `PAYMENT_FOLLOW_UP` | روی کارت `841:14713` و `842:14300` عدد `۲۸۵۴۷۱` نشان داده شده است | در `HELD` و `PAYMENT_FOLLOW_UP` مقدار `code` برابر `null` است و پیگیری با `bookingId` است | هنگام `code == null` شناسه کوتاه‌شده `bookingId` (با قابلیت کپی) نشان داده شود و هرگز متن `null` نمایش داده نشود | `05`, `06` |
| ۱۵ | سابقهٔ تغییرات بلیت (`1222:16018`) | صفحه و بنر تغییر ساعت/نشانی/میز در Figma وجود دارد | خروجی `bookings/get` آرایهٔ `changes` را صریح مستند نکرده است | پیاده‌سازی دفاعی: اگر فیلد تغییرات در DTO برگردد (یا از اعلان‌های مرتبط موجود باشد) نمایش داده شود؛ در نبود آن دکمه مخفی بماند | `06` |
| ۱۶ | دلیل اختیاری لغو رزرو | دیالوگ تأیید لغو (`842:15075`) فیلد دلیل ندارد | `bookings/cancel` فیلد اختیاری `reason` (≤۱۰۰۰) می‌پذیرد | افزودن فیلد اختیاری «علت لغو (اختیاری)» در مرحله تأیید نهایی لغو | `06` |
| ۱۷ | احراز هویت سطح ۲ (کد ملی) و سطح ۴ (ویدئو) | اسکرین اختصاصی وارد کردن کد ملی (`kyc/national-code`) و آپلود ویدئو (`uploads/kyc/4`) در Figma نیست | افزودن کارت بانکی نیازمند `kycLevel >= 2` است؛ `kyc/status` و `uploads/kyc/4` و مقصد اعلان `KYC` در API هستند | ساخت صفحه/شیت «احراز هویت» (سطح ۲ کد ملی شاهکار + سطح ۳ مدرک تصویری + سطح ۴ ویدئو تا ۵۰MB) و گیت خودکار سطح ۲ پیش از افزودن کارت بانکی | `07`, `08`, `10` |
| ۱۸ | حذف کارت بانکی و کارت `REJECTED` | در `1216:15672` دکمه حذف و بج کارت ردشده دیده نمی‌شود | `wallet/cards/delete` و وضعیت `REJECTED` روی `cardStatus`/`shebaStatus` وجود دارد | افزودن دکمه حذف با `ConfirmModal` و نمایش بج خطا + غیرفعال‌سازی انتخاب برای کارت‌های `REJECTED` | `07` |
| ۱۹ | متن شرایط برداشت (`withdrawals/terms`) | در مرور برداشت (`843:16188`) متن داینامیک زمان‌بندی واریز مجزا دیده نمی‌شود | API الزام دارد متن `withdrawals/terms` نمایش داده شده و در صورت غیرخالی بودن `termsVersion` ارسال شود | فراخوانی `withdrawals/terms` در فرم/مرور برداشت، نمایش `body` در کارت/کال‌اوت و ارسال `termsVersion` فقط وقتی پاسخ `{}` نیست | `08` |
| ۲۰ | امتیازدهی به هم‌گروهی‌ها در نظرسنجی | در `844:17569` فقط امتیاز کلی دورهمی طراحی شده است | `surveys/get` آرایه `participants` برمی‌گرداند و `surveys/submit` امتیاز و نظر برای هر هم‌گروهی می‌گیرد | رندر بخش اختیاری «بازخورد هم‌گروهی‌ها» زیر فرم امتیاز کلی، تنها وقتی `participants.length > 0` است | `09` |
| ۲۱ | نشست‌های فعال من | در `844:16384` فقط دکمه خروج وجود دارد | `profile/sessions/list` و `profile/sessions/terminate` در API هستند | افزودن ردیف «نشست‌های فعال» در صفحه حساب من با صفحه لیست دستگاه‌ها و پایان نشست با `ConfirmModal` | `10` |
| ۲۲ | گالری تصاویر دورهمی | نمایش تمام‌صفحه تصویر (`841:13399`) | تصاویر عمومی از طریق `publicFileUrl(fileId)` بارگذاری می‌شوند | استفاده از `publicFileUrl(fileId)` برای تصاویر API با fallback تصویرسازی در صورت نبود عکس | `01`, `04` |
