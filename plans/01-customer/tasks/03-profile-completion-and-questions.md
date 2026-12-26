# تسک ۰۳ — تکمیل مشخصات شناسنامه‌ای، انتخاب شهر و پرسش‌های شناخت اجتماعی

- **شناسه تسک:** `customer-03`
- **پیش‌نیازها:** `02-auth-otp-and-session.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس پروفایل مشتری (`src/services/api/profile/`) برای `get`، `complete`، `setCity`، `questionsList` و `questionsAnswer`.
2. **صفحه تکمیل یک‌بارهٔ مشخصات شناسنامه‌ای و پذیرش قوانین** (`/onboarding/profile`):
   - نمایش شمارهٔ همراه تأییدشده (پوشیده).
   - فیلدها: نام (`firstName` ≤۱۰۰)، نام خانوادگی (`lastName` ≤۱۰۰)، **جنسیت** (`gender: 'FEMALE' | 'MALE'` — الزامی در API)، تاریخ تولد شمسی (انتخابگر تاریخ شمسی با `DateAPI`، تبدیل به `YYYY-MM-DD` میلادی، بررسی شرط حداقل ۱۸ سال و خطای تاریخ نامعتبر/زیر ۱۸ سال)، تذکر یک‌باره‌بودن و اصلاح فقط از طریق پشتیبانی.
   - خواندن آخرین نسخهٔ قوانین از `catalog/rules`: اگر منتشر شده بود نمایش چک‌باکس پذیرش + شیت متن قوانین و ارسال `rulesVersion`؛ اگر پاسخ `{}` بود ارسال بدون `rulesVersion`.
   - **مدیریت خطای `409` تغییر نسخهٔ قوانین:** نمایش پیام «قوانین به‌روز شده است»، بارگذاری دوبارهٔ `catalog/rules`، برداشتن تیک پذیرش و الزام به بازبینی و تأیید نسخهٔ تازه (`838:9338`).
3. **انتخاب شهر پس از ثبت‌نام (`profile/set-city`):**
   - پس از `profile/complete` و `questions/answer` (یا اگر عضو هنوز `cityId` نداشت): اگر شهر مهمان در استور ذخیره شده و معتبر است ارسال `set-city` یا نمایش شیت انتخاب شهر (Reuse `CityPickerSheet` از تسک `01`).
4. **جریان پرسش‌های شناخت اجتماعی** (`/onboarding/questions` و قابل استفاده مجدد از «حساب من» برای پرسش‌های `PROFILE` یا سؤالات `SIGNUP` تازه‌اضافه‌شده):
   - صفحه معرفی پرسش‌ها (`839:9525`) + نمایش پیشرفت مرحله (`Preference/Flight progress`).
   - رندر ۱۰۰٪ داینامیک از `profile/questions/list` (تفکیک `stage: 'SIGNUP'` اجباری هنگام ثبت‌نام از `stage: 'PROFILE'` اختیاری با دکمه «رد کردن»).
   - باز کردن خودکار از `signup.nextQuestionId` (در حالت ثبت‌نام) یا `profile.nextQuestionId` (در حالت اختیاری/حساب من).
   - **ذخیرهٔ فوری پس از هر انتخاب:** فراخوانی `profile/questions/answer` پس از انتخاب هر گزینه؛ در خطای ذخیره، حفظ انتخاب کاربر و نمایش حالت تلاش مجدد (`1223:16684`) و بازگشت به اولین سؤال ناقص (`1223:16719`).
   - قانون اجبار: فقط وقتی `questionsCompleted === false` مسیر ثبت‌نام اجباری است؛ عضو قدیمی حتی با اضافه شدن سؤال جدید `SIGNUP` قفل نمی‌شود و از «حساب من» پاسخ می‌دهد.

### خارج از دامنه (Non-Scope)
- صفحه «حساب من»، «اطلاعات هویتی»، نشست‌های فعال و خروج (تسک `10`).
- صفحه خانهٔ عضو و فهرست دورهمی‌ها (تسک `04`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.claude/rules/shared-code.md` (قواعد `DateAPI` و `zodValidate`)
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `116:845`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۵ / تکمیل مشخصات و قوانین` (`558:7972`) | `۰۱ / مشخصات و پذیرش قوانین` | `558:8039` |
| `۰۵` | `۰۲ / ورود نام` | `560:9332` |
| `۰۵` | `۰۳ / نام و نام خانوادگی` | `558:8061` |
| `۰۵` | `۰۴ / تأیید تاریخ تولد` | `558:8072` |
| `۰۵.۱ / نام الزامی` (`871:19655`) | `۰۵ / نام الزامی` | `558:8050` |
| `۰۶ / تاریخ تولد و تأیید قوانین` (`838:9337`) | `۰۶ / تغییر نسخهٔ قوانین` (۴۰۹) | `838:9338` |
| `۰۶` | `۰۷ / انتخاب تاریخ شمسی` (شیت روز/ماه/سال) | `838:9402` |
| `۰۶` | `۰۸ / آمادهٔ ثبت` | `838:9615` |
| `۰۶.۱ / خطاهای تاریخ و سن` (`871:19656`) | `۰۹ / تاریخ نامعتبر` | `838:9551` |
| `۰۶.۱` | `۱۰ / کمتر از ۱۸ سال` | `838:9487` |
| `۰۷ / ثبت‌نام و شناخت اجتماعی / ۱ تا ۷` (`839:9524`) | `۰۰ / آشنایی با پرسش‌ها` | `839:9525` |
| `۰۷` | سؤالات ۱ تا ۷ (`839:9713`, `839:9848`, `839:10035`, `839:10179`, `839:10413`, `839:10602`, `839:10746`) | `839:9713` |
| `۰۷.۱ / حفظ پاسخ و تلاش مجدد` (`1223:16683`) | `۰۱ / خطای ذخیرهٔ پاسخ` | `1223:16684` |
| `۰۷.۱` | `۰۲ / ادامه از اولین سؤال ناقص` | `1223:16719` |
| `۰۸ / پرسش‌های اختیاری / ۸ تا ۱۳` (`871:19657`) | سؤالات ۸ تا ۱۳ (`839:10870`, `839:11007`, `839:11151`, `839:11395`, `839:11584`, `839:11708`) | `839:10870` |
| کامپوننت‌های `64:421` | `14 / Social preferences` (`499:1147`: `Flight progress` `500:1765`, `Single choice` `500:1787`), `17 / انتخاب پاسخ` (`851:18983`), `19 / تصاویر ۷ تا ۱۳` (`875:1952`) | `499:1147` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

همهٔ این endpointها با نشست معتبر (کوکی BFF) فراخوانی می‌شوند:

| اکشن | مسیر | ورودی | خروجی `data` | قوانین دامنه و خطاها |
|---|---|---|---|---|
| `get` | `POST /api/v1/customer/profile/get` | `{}` | مشتری + `profileCompleted`, `questionsCompleted` | منبع وضعیت تکمیل پروفایل و شهر فعلی |
| `complete` | `POST /api/v1/customer/profile/complete` | `{ firstName: string (≤100), lastName: string (≤100), gender: 'FEMALE' \| 'MALE', birthDate: 'YYYY-MM-DD', rulesVersion?: number }` | مشتری | یک‌باره و پس از ثبت فقط‌خواندنی؛ `birthDate` حداقل ۱۸ سال؛ `rulesVersion` در صورت انتشار قوانین الزامی؛ `409` «قوانین به‌روز شده است» → بازخوانی `catalog/rules` و تأیید مجدد |
| `setCity` | `POST /api/v1/customer/profile/set-city` | `{ cityId: string }` | مشتری | انتخاب شهر عضو |
| `questionsList` | `POST /api/v1/customer/profile/questions/list` | `{}` | `{ items: [{ questionId, title, stage: 'SIGNUP' \| 'PROFILE', options, selectedOptionId }], questionsCompleted, signup: { total, answered, completed, nextQuestionId }, profile: { total, answered, completed, nextQuestionId } }` | باز کردن فرم از `nextQuestionId` همان مرحله |
| `questionsAnswer` | `POST /api/v1/customer/profile/questions/answer` | `{ answers: [{ questionId: string, optionId: string }] }` | `{ questionsCompleted, signup, profile }` | پس از **هر انتخاب** صدا زده شود (ذخیرهٔ فوری) |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **فیلد الزامی `gender`:** در اسکرین `558:8039` فیلد جنسیت وجود ندارد اما API آن را اجباری می‌داند → یک انتخابگر دوگزینه‌ای (`خانم` / `آقا`) با استایل `Selection/Control` دیزاین‌سیستم به فرم اضافه شود.
2. **تعداد و محتوای پرسش‌ها:** در Figma دقیقاً ۱۳ سؤال ثابت دیده می‌شود، ولی API لیست داینامیک با `stage` و `nextQuestionId` می‌دهد → تمام متن سؤالات و گزینه‌ها از API رندر شوند و نوار پیشرفت از `total`/`answered` همان مرحله محاسبه شود (تصاویر صحنه بر اساس اندیس با fallback ملایم).
3. **انتخاب شهر (`set-city`):** پس از پایان مرحله `SIGNUP` (و رد کردن یا پایان `PROFILE`)، اگر عضو هنوز `cityId` نداشت، قبل از ورود به خانه شهر انتخاب و `profile/set-city` فراخوانی شود.
4. **به‌روزرسانی نشست پس از تکمیل:** پس از `profile/complete` و پایان سؤالات `SIGNUP`، علاوه بر invalidate کردن `API.Profile.Endpoint.get.key()` و `API.Auth.Endpoint.me.key()`، `router.refresh()` اجرا شود تا سرور لایوت پروفایل تازه را از `AUTH_INFO_PATH` ببیند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryInput`، `PrimaryCheckbox`، `PrimaryRadioButton`، `PrimaryDrawer` (شیت تاریخ شمسی و متن قوانین)، `PrimaryButton`، `PrimaryCallout`، `PrimaryProgress`، `DateAPI` (تبدیل شمسی↔میلادی و محاسبه سن ۱۸+)، `useObjectState`، `useFormValidation` و `CityPickerSheet` (تسک `01`) استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/profile/{type,model,endpoints,index}.ts` (شامل `get`, `complete`, `setCity`, `questionsList`, `questionsAnswer` — در تسک `10` اکشن‌های `sessionsList` و `sessionsTerminate` به همین ماژول اضافه می‌شوند) + ثبت در `src/services/api/index.ts`.
- **ارگانیسم قابل استفاده مجدد (از آنبوردینگ و حساب من):**
  - `src/components/organism/social-questions-flow/index.tsx` (props: `mode: 'signup' | 'profile' | 'all'`, `onComplete`, `onSkipOptional?`) — مدیریت `nextQuestionId`، ذخیرهٔ فوری هر گزینه و بازیابی خطا.
  - `src/components/organism/jalali-birth-date-sheet/index.tsx` (انتخابگر روز/ماه/سال شمسی منطبق با `838:9402` با `DateAPI` و اعتبارسنجی ۱۸+).
- **صفحات و روت‌ها (`src/app/(customer)/onboarding/`):**
  - `src/components/page/complete-profile/` → `src/app/(customer)/onboarding/profile/page.tsx`
  - `src/components/page/onboarding-questions/` → `src/app/(customer)/onboarding/questions/page.tsx`
- **تست واحد:** `src/tests/unit/services/profile.test.ts` + تست خالص محاسبه سن ۱۸ سال و تبدیل تاریخ تولد شمسی→`YYYY-MM-DD`.

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل تست سرویس `profile` و اعتبارسنجی سن ۱۸+ و تاریخ شمسی).
- [ ] `pnpm build` سبز باشد.
- [ ] سناریوی `409` تغییر نسخهٔ قوانین (بازخوانی `catalog/rules` + بازتأیید) و ذخیرهٔ فوری هر پاسخ سؤال پیاده‌سازی شده باشد.
- [ ] تغییر وضعیت تسک `03` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
