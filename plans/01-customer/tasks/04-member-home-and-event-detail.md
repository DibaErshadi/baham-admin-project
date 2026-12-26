# تسک ۰۴ — خانهٔ عضو، فیلترها، جزئیات دورهمی و انتخاب محدوده

- **شناسه تسک:** `customer-04`
- **پیش‌نیازها:** `01-guest-landing-and-public-catalog.md` و `03-profile-completion-and-questions.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس دورهمی‌های عضو (`src/services/api/events/`) برای `list` و `get`.
2. **صفحه خانهٔ عضو** (`/home` یا `/` وقتی سشن معتبر و ثبت‌نام تکمیل است — با نوار پایین ۴ مقصده روی تب `خانه` و زنگولهٔ اعلان در نوار بالا):
   - نمایش شهر فعلی عضو در هدر با امکان تغییر آن (`CityPickerSheet` + `profile/set-city` + invalidate `events.list`).
   - فیلتر روز (`DateFilterSheet`)، چیپ‌های دسته‌بندی (`catalog/categories` + حالت بدون دسته‌بندی)، و جستجوی متنی (`search`).
   - رندر کارت‌های دورهمی **دقیقاً به ترتیب بازگشتی سرور** (هرگز در فرانت سورت مجدد نکنید!).
   - نمایش فیلدهای اختصاصی عضو: `price` (به تومان با `CurrencyAPI` یا برچسب «رایگان» برای `0`)، `sideCostAmount` (در محل پرداخت می‌شود)، برچسب‌های تطابق `matchReasons` (حداکثر ۲ مورد)، بج وضعیت رزرو فعال `bookingStatus` (`HELD` / `CONFIRMED`)، هشدار `timeConflict` (تداخل زمانی با رزرو فعال دیگر) و بج `soldOut`.
   - حالات کامل: در حال بارگذاری (`PrimarySkeleton`)، خطای دریافت (`ContentFailed` با حفظ فیلترها)، بدون نتیجه برای فیلتر روز/دسته، بدون دسته‌بندی، بدون دورهمی در شهر.
   - صفحهٔ `home` عضو اگر `profileCompleted === false` یا `questionsCompleted === false` بود، او را به مسیر تکمیل هدایت کند.
3. **صفحه جزئیات دورهمی برای عضو** (`/events/[eventId]` وقتی کاربر وارد شده است):
   - بررسی اول `closed: true` (با `EventClosedView` + اگر `bookingId` غیرخالی بود دکمهٔ «مشاهدهٔ رزرو»).
   - نمایش اطلاعات کامل: عنوان، تاریخ و ساعت جلالی، تصویر/گالری تمام‌صفحه (`publicFileUrl(fileId)` با `841:13399`)، معرفی‌ها (`activity`, `goal`, `iceBreaker`, `structure`, `atmosphere`, `accessibility`, `tips`)، قیمت بلیت، هزینهٔ جانبی (`sideCost` + `sideCostAmount`)، خلاصهٔ سیاست لغو (`cancellationPolicy`: `name`, `description`, `tiers`, `organizerRefundPercent`) و یادآوری اعلام نشانی از ۷۲ تا ۲۴ ساعت پیش از شروع.
   - نمایش همهٔ حالات ویژه: همهٔ محدوده‌ها پر (`soldOut`)، توقف رزرو، رزرو قبلی (`bookingStatus`), تداخل زمانی با رزرو فعال (`timeConflict` — اسکرین `1227:15608`)، مسیر رایگان (`price === 0`).
4. **مرحله انتخاب محدوده (`areaId`):**
   - نمایش لیست `areas` (`areaId`, `title`, `vicinity`, `soldOut`) با امکان انتخاب رادیویی یک محدودهٔ آزاد و غیرفعال بودن محدوده‌های `soldOut`.
   - دکمه «بررسی رزرو» → انتقال به `paths.eventCheckout(eventId)` با `areaId` (از طریق query param یا استور checkout) و مدیریت تغییر ظرفیت (`841:13575`).

### خارج از دامنه (Non-Scope)
- صفحه مرور و پرداخت (`bookings/quote` و `bookings/create`) و بازگشت از درگاه (تسک `05`).
- صفحه مرکز اعلان‌ها (تسک `10` — در این تسک فقط آیکون زنگوله در هدر به `paths.notifications()` وصل شود).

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
| `۰۹ / خانه و انتخاب دورهمی` (`840:12451`) | `۰۱ / همهٔ دورهمی‌ها` | `840:12452` |
| `۰۹` | `۰۲ / فیلتر روز` | `840:12561` |
| `۰۹` | `۰۳ / دسته و روز فعال` | `840:12687` |
| `۰۹.۱ / نتیجهٔ خالی و وضعیت فهرست` (`871:19658`) | `۰۱ / بدون نتیجه / روز یا دسته` | `840:12789` |
| `۰۹.۱` | `۰۲ / در حال بارگذاری` | `840:12881` |
| `۰۹.۱` | `۰۳ / خطای دریافت` | `840:12942` |
| `۰۹.۱` | `۰۴ / بدون دسته‌بندی` | `840:13009` |
| `۰۹.۱` | `۰۵ / بدون دورهمی` | `840:13088` |
| `۱۰ / جزئیات و انتخاب محدوده` (`841:13047`) | `۰۱ / جزئیات برای عضو` | `841:13100` |
| `۱۰` | `۰۲ / انتخاب اولیه` | `841:13446` |
| `۱۰` | `۰۳ / انتخاب محدوده` | `841:13510` |
| `۱۰.۱ / گالری و شرایط ویژهٔ رزرو` (`871:19659`) | `۰۱ / نمایش تصویر` | `841:13399` |
| `۱۰.۱` | `۰۲ / همهٔ محدوده‌ها پر` | `841:13159` |
| `۱۰.۱` | `۰۳ / توقف رزرو` | `841:13221` |
| `۱۰.۱` | `۰۴ / رزرو قبلی` | `841:13281` |
| `۱۰.۱` | `۰۵ / تغییر ظرفیت` | `841:13575` |
| `۱۰.۲ / مسیر رایگان` (`871:19660`) | `۰۱ / بدون هزینه` | `841:13340` |
| `۱۰.۲` | `۰۲ / رزرو رایگان` | `841:14306` |
| `۱۰.۳ / تداخل زمانی` (`1227:15607`) | `۰۱ / تداخل با رزرو فعال` | `1227:15608` |
| کامپوننت‌های `64:421` | `Booking/Action bar` (`69:300`), `Event/Card` (`69:165`), `Event/Detail` (`69:133`) | `69:300` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-customer.md`)

| اکشن | مسیر | ورودی | خروجی `data` | قوانین دامنه |
|---|---|---|---|---|
| `list` | `POST /api/v1/customer/events/list` | `{ cityId: string, date?: 'YYYY-MM-DD', categoryId?: string, search?: string (≤255), limit?, offset? }` | `{ total, limit, offset, items }` با همهٔ فیلدهای عمومی + `price` (ریال), `sideCostAmount` (ریال), `bookingStatus: 'HELD' \| 'CONFIRMED' \| null`, `timeConflict: boolean`, `matchReasons: string[]` | **فرانت ترتیب را عوض نکند!** هیچ ایونتی حذف نمی‌شود |
| `get` | `POST /api/v1/customer/events/get` | `{ eventId: string }` | ایونت + `price`, `sideCostAmount`, `cancellationPolicy: { policyId, version, name, description, tiers, organizerRefundPercent }` + `closed: false` **یا** شیء `closed: true` (شامل `bookingId` برای «مشاهدهٔ رزرو») | تکمیل مشخصات برای دیدن جزئیات لازم نیست. پیش‌نویس/نامعتبر `404` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **ترتیب فهرست:** در خانه عضو ترتیب کارت‌ها بر اساس تطابق با پاسخ‌های شناخت اجتماعی عضو توسط سرور تنظیم می‌شود؛ هرگز در فرانت سورت اضافه نکنید.
2. **واحد پولی:** `price` و `sideCostAmount` به ریال می‌آیند و با `CurrencyAPI.formatToman()` نمایش داده می‌شوند (`0` → «رایگان»).
3. **جستجو و انتخاب شهر:** API از `search` و `cityId` پشتیبانی می‌کند؛ در نوار فیلترها کنترل جستجوی سبک و در هدر انتخابگر شهر با فراخوانی `profile/set-city` قرار گیرد.
4. **گالری تصویر (`841:13399`):** فایل‌های تصویر از `publicFileUrl(fileId)` بارگذاری شوند و روی کلیک، مودال نمایش تصویر باز شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. کامپوننت‌های `EventCard`، `EventClosedView`، `CityPickerSheet`، `DateFilterSheet` (تسک `01`) و `PrimaryDrawer`، `PrimaryModal`، `PrimaryCallout`، `StatusBadge`، `PrimarySkeleton`، `EmptyState`، `ContentFailed`، `SearchInput`، `CurrencyAPI`، `DateAPI` را مجدداً استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس:** `src/services/api/events/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI صفحه خانه:** `src/zustand/page/member-home/index.ts` (فقط فیلترهای متعهدشده: `categoryId`, `date`, `search`, `offset` — بدون ذخیره لیست ایونت‌ها!).
- **صفحات و روت‌ها:**
  - `src/components/page/member-home/` (شامل `components/filter-bar`, `components/events-feed`) → `src/app/(customer)/home/page.tsx` (یا روت `/` وقتی احراز شده است — سازگار با تسک `01`).
  - `src/components/page/event-detail/` (یکپارچه‌سازی یا تفکیک تمیز بین مهمان و عضو در `/events/[eventId]/page.tsx` بر اساس `readSession()` سمت سرور؛ شامل `components/area-selector-sheet`, `components/cancellation-policy-sheet`, `components/image-gallery-modal`).
- **تست واحد:** `src/tests/unit/services/events.test.ts` (تست `events/list` و `events/get` شامل `closed: true` و حفظ ترتیب).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `src/tests/unit/services/events.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] ترتیب بازگشتی سرور در `events/list` دست‌نخورده باشد، `closed: true` اول بررسی شود و `timeConflict`/`bookingStatus`/`soldOut` دقیق نمایش داده شوند.
- [ ] تغییر وضعیت تسک `04` در `plans/01-customer/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
