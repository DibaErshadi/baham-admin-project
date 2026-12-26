# تسک ۰۱ — لندینگ مهمان، آشنایی و کاتالوگ عمومی دورهمی‌ها

- **شناسه تسک:** `customer-01`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس کاتالوگ عمومی (`src/services/api/catalog/`) شامل ۶ endpoint بدون توکن.
2. **صفحه شروع/معرفی مهمان** (`/` در حالت مهمان یا ریدایرکت به خانه عضو در صورت داشتن نشست معتبر) + **جریان آشنایی ۳ اسلایدی** (`/onboarding`) با موشن روان (`motionPresets`).
3. **صفحات اطلاعاتی مهمان:** راهنما و پرسش‌های متداول (`/guide`)، درباره ما و ارتباط (`/about`)، قوانین سامانه (`/rules` — خوانده‌شده از `catalog/rules` با مدیریت `{}`) و حریم خصوصی (`/privacy`).
4. **فهرست عمومی دورهمی‌ها برای مهمان** (`/events`) با انتخابگر شهر (Bottom Sheet از `catalog/provinces` + `catalog/cities`، ذخیرهٔ `cityId` انتخابی در استور persist)، فیلتر روز (Bottom Sheet)، چیپ دسته‌بندی (`catalog/categories`)، جستجوی متنی (`search` با `useDebouncedValue`)، صفحه‌بندی و حالت «بدون نتیجه».
5. **صفحه جزئیات دورهمی برای مهمان** (`/events/[eventId]`):
   - بررسی اول `closed: true` (برنامهٔ لغوشده/بسته با `closedStatus`, `closedMessage`, `closedReason` و دکمه «برنامه‌های فعال» متصل به `cityId`).
   - نمایش فیلدهای معرفی (`activity`, `goal`, `iceBreaker`, `structure`, `atmosphere`, `accessibility`, `tips`, `sideCost`, `hasSideCost`)، لیست `areas` و `soldOut`، بدون نمایش قیمت یا ظرفیت.
   - اگر `hasSideCost === true`: نمایش یادآوری وجود هزینهٔ حضوری و موکول‌کردن مبلغ به پس از ورود.
   - دکمه «مشاهده قیمت و رزرو» با ذخیرهٔ مقصد (`returnTo`) برای بازگشت دقیق پس از ورود.

### خارج از دامنه (Non-Scope)
- فرم OTP و ورود (تسک `02`) و فهرست/جزئیات عضو واردشده (تسک `04`).
- انتخاب محدوده و رزرو (تسک `04` و `05`).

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

> **دستور صریح برای Claude:** کل صفحه را نخوان! فقط Node IDهای جدول زیر را بر حسب نیاز با `get_design_context` / `get_screenshot` بخوان.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۰۱ / شروع و ورود به هم‌نشین` (`840:11827`) | `۰۱ / معرفی و شروع` | `840:11828` |
| `۰۱.۱ / مسیر مهمان پیش از ورود` (`871:19650`) | `۰۱ / فهرست عمومی` | `840:12032` |
| `۰۱.۱` | `۰۲ / معرفی برای مهمان` | `841:13048` |
| `۰۱.۱` | `۰۳ / حفظ مقصد پس از ورود` | `840:12397` |
| `۰۱.۱` | `۰۴ / تکمیل ظرفیت برای مهمان` | `851:20532` |
| `۰۱.۲ / فیلترهای مهمان` (`871:19651`) | `۰۱ / روز مهمان` (شیت انتخاب روز) | `840:13155` |
| `۰۱.۲` | `۰۲ / فیلتر مهمان` (چیپ فعال) | `840:13258` |
| `۰۱.۲` | `۰۳ / بدون نتیجه برای مهمان` | `840:13337` |
| `۰۱.۳ / درباره و راهنما` (`871:19652`) | `۰۱ / راهنما و پرسش‌ها` | `840:12111` |
| `۰۱.۳` | `۰۲ / درباره و ارتباط` | `840:12179` |
| `۰۱.۴ / پیوند عمومی` (`1227:15571`) | `۰۱ / برنامهٔ لغوشده` (`closed: true`) | `1227:15572` |
| `۰۲ / آشنایی با برنامه` (`133:712`) | اسلاید ۱: `یه صندلی هم برای تو` | `133:713` |
| `۰۲` | اسلاید ۲: `جمع دلخواهت رو پیدا کن` | `133:789` |
| `۰۲` | اسلاید ۳: `از هم‌بازی تا دوست` | `133:863` |
| `۰۲.۱ / موشن رفت و برگشت` (`154:4084`) | پرواز ۱↔۲↔۳ (`154:4085`, `154:4626`, `154:5297`, `154:5967`) | `154:4085` |
| `۰۲.۲ / پخش خودکار معرفی` (`133:948`) | پخش کامل Figma Motion | `133:949` |
| `۰۳.۲ / قوانین و حریم خصوصی` (`558:7971`) | `۰۱ / قوانین هم‌نشین` | `558:8111` |
| `۰۳.۲` | `۰۲ / حریم خصوصی` | `558:8112` |
| کامپوننت‌های `64:421` | `Event/Card` (`69:165`), `Event/Detail` (`69:133`), `Onboarding illustrations` (`131:649`) | `69:165` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

همهٔ این ۶ endpoint **بدون توکن** (`POST` JSON به `/api/bff/...`) هستند:

| اکشن | مسیر | ورودی | خروجی `data` | نکات و خطاها |
|---|---|---|---|---|
| `rules` | `POST /api/v1/customer/catalog/rules` | `{ version?: number }` | `{ version, body, createdAt }` یا `{}` پیش از نخستین انتشار | همیشه حالت `{}` (بدون قوانین منتشرشده) را امن هندل کن |
| `provinces` | `POST /api/v1/customer/catalog/provinces` | `{}` | `{ items: [...] }` | استان‌های فعال |
| `cities` | `POST /api/v1/customer/catalog/cities` | `{ provinceId?: string }` | `{ items: [...] }` | شهرهای فعال |
| `categories` | `POST /api/v1/customer/catalog/categories` | `{}` | `{ items: [...] }` | به ترتیب نمایش سرور — ترتیب را عوض نکن |
| `eventsList` | `POST /api/v1/customer/catalog/events/list` | `{ cityId: string, date?: 'YYYY-MM-DD', categoryId?: string, search?: string (≤255), limit?, offset? }` | `{ total, limit, offset, items }` با `areas: {areaId, title, vicinity, soldOut}[]`, `soldOut`, و فیلدهای معرفی (`activity`, `goal`, `iceBreaker`, `structure`, `atmosphere`, `accessibility`, `tips`, `sideCost`, `hasSideCost`) | `cityId` **الزامی** است؛ قیمت/ظرفیت/جای خالی/میزبان/نشانی در پاسخ نیست |
| `eventGet` | `POST /api/v1/customer/catalog/events/get` | `{ eventId: string }` | ایونت + `closed: false` **یا** اگر بسته/لغو باشد `200` با `{ closed: true, eventId, title, startsAt, cityId, cityName, closedStatus: 'CANCELLED'\|'STARTED'\|'FINISHED'\|'CLOSED', closedMessage, closedReason: string\|null, bookingId: string\|null }` | پیش‌نویس و شناسه نامعتبر `404` می‌دهند. اول `closed` را بررسی کن! |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **ظرفیت در نمای مهمان:** Figma متن «۶ نفر دور هر میز» را روی کارت مهمان نشان می‌دهد، اما API هیچ فیلد ظرفیت یا جای خالی برای مهمان نمی‌فرستد → فقط فیلدهای موجود در پاسخ API رندر شوند.
2. **انتخاب شهر:** Figma شهر را «تهران» ثابت فرض کرده اما `cityId` در API الزامی است → دکمه انتخاب شهر در هدر فهرست عمومی اضافه شود (اگر `catalog/cities` فقط یک شهر برگرداند همان پیش‌فرض انتخاب شود؛ در غیر این صورت از انتخاب ذخیره شده یا شیت انتخاب شهر استفاده شود).
3. **جستجو:** API از `search` پشتیبانی می‌کند ولی در Figma ورودی جستجو دیده نمی‌شود → دکمه/ورودی سبک `SearchInput` با `useDebouncedValue` در نوار فیلترها قرار داده شود.
4. **محتوای ایستا:** صفحات راهنما (`/guide`)، درباره ما (`/about`)، حریم خصوصی (`/privacy`) و اسلایدهای `/onboarding` API ندارند و ایستا پیاده‌سازی می‌شوند؛ ولی `/rules` حتماً از `catalog/rules` خوانده می‌شود.
5. **حفظ مقصد پس از ورود (`840:12397`):** دکمه «مشاهده قیمت و رزرو» کاربر مهمان را به `paths.login()` با پارامتر `next` (مثلاً `/events/<id>`) یا ذخیرهٔ مقصد معتبر هدایت کند تا پس از ورود مستقیم به صفحه جزئیات عضو همان ایونت برگردد (فقط مسیرهای داخلی مجاز — بدون Open Redirect!).

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `PrimaryCard`، `PrimaryDrawer` (شیت روز/شهر)، `PrimaryButton`، `StatusBadge`، `EmptyState`، `ContentFailed`، `PrimarySkeleton`، `SearchInput`، `PrimaryAccordion` (پرسش‌های متداول)، `DateAPI`، `publicFileUrl` و `motionPresets` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/catalog/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI (فقط فیلتر و انتخاب شهر مهمان):** `src/zustand/universal/city/index.ts` (با `persist: { name: 'baham-city', keys: ['selectedCityId', 'selectedCityName'] }` و `hydrate()`).
- **کامپوننت‌های قابل استفاده مجدد بین مهمان و عضو (ارگانیسم):**
  - `src/components/organism/event-card/index.tsx` (پشتیبانی از هر دو حالت مهمان و عضو با props تایپ‌شده — بدون وابستگی به استور صفحه)
  - `src/components/organism/event-closed-view/index.tsx` (نمایش استاندارد `closed: true` و دکمه «برنامه‌های فعال» با `cityId`)
  - `src/components/organism/city-picker-sheet/index.tsx` (شیت انتخاب استان/شهر با `PrimaryDrawer`)
  - `src/components/organism/date-filter-sheet/index.tsx` (شیت انتخاب روز با تاریخ جلالی از `DateAPI`)
- **صفحات و روت‌های عمومی (`src/app/(public)/`):**
  - `src/components/page/guest-landing/` → `src/app/(public)/page.tsx` (اگر سشن معتبر داشت redirect سمت سرور به خانه عضو)
  - `src/components/page/onboarding-slides/` → `src/app/(public)/onboarding/page.tsx`
  - `src/components/page/public-events/` → `src/app/(public)/events/page.tsx`
  - `src/components/page/public-event-detail/` → `src/app/(public)/events/[eventId]/page.tsx` (await Next 16 `params`)
  - `src/components/page/static-info/` (راهنما، درباره، قوانین، حریم خصوصی) → `src/app/(public)/{guide,about,rules,privacy}/page.tsx`
- **تست واحد:** `src/tests/unit/services/catalog.test.ts` (تست `fetch` stub برای هر ۶ endpoint و حالت `closed: true`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز (به‌دلیل افزودن سرویس، استور و روت‌های جدید).
- [ ] `pnpm test` سبز (شامل `src/tests/unit/services/catalog.test.ts`).
- [ ] `pnpm build` سبز (روت‌های عمومی static/dynamic صحیح بدون خطای `useSearchParams` بدون `Suspense`).
- [ ] بررسی اینکه در نمای مهمان هیچ قیمت/ظرفیتی نمایش داده نمی‌شود و `closed: true` قبل از رندر جزئیات چک می‌شود.
- [ ] تغییر وضعیت تسک `01` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
