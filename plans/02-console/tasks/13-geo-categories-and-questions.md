# تسک ۱۳ — مدیریت پایه و کاتالوگ: استان‌ها، شهرها، دسته‌بندی‌ها و پرسش‌های شناخت اجتماعی

- **شناسه تسک:** `console-13`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس‌های کاتالوگ مدیریت:
   - `src/services/api/geo/` (۸ endpoint: ۴ استان + ۴ شهر)
   - `src/services/api/categories/` (۳ endpoint: `create`, `list`, `update`)
   - `src/services/api/questions/` (۶ endpoint: `create`, `list`, `update`, `setActive`, `reorder`, `delete`)
2. **صفحه استان‌ها و شهرها (`/catalog/geo`):**
   - چیدمان دو پنلی یا دو تب هم‌بسته:
     - **استان‌ها (`geo/provinces/*`):** فهرست با جستجو، ساخت (`name`, `sortOrder`), ویرایش (`name`, `isActive`, `sortOrder`) و حذف (`delete` با `ConfirmModal` — فقط استان بدون شهر؛ مدیریت خطای `409`).
     - **شهرها (`geo/cities/*`):** فیلتر بر اساس `provinceId` و جستجو، ساخت (`provinceId`, `name`, `sortOrder`), ویرایش (`name`, `isActive`, `sortOrder`) و حذف (`delete` با `ConfirmModal` — فقط شهر استفاده‌نشده؛ مدیریت `409`).
3. **صفحه دسته‌بندی‌های دورهمی (`/catalog/categories`):**
   - `DataTable` با فیلتر `isActive`, ساخت (`title`, `icon?`, `sortOrder?`, `isActive?`) و ویرایش (`title`, `icon?`, `sortOrder`, `isActive`).
4. **صفحه پرسش‌های شناخت اجتماعی (`/catalog/questions`):**
   - فهرست مرتب‌شده پرسش‌ها (`questions/list`) با نمایش مرحله (`SIGNUP` ثبت‌نام اجباری / `PROFILE` اختیاری حساب من)، `trait` (با تذکر مقادیر ثابت در پیشنهاد میز: `SMOKING`, `SMOKE_COMFORT`, `CONVERSATION_START`)، وزن تطابق (`matchWeight` ۰ تا ۱۰ — ۰ بی‌اثر در ترتیب خانه عضو)، وضعیت فعال و گزینه‌ها (`title`, `score`).
   - **تعریف سؤال (`questions/create`):** `title` (≤۵۰۰), `stage` (`SIGNUP`/`PROFILE`), `trait` (اختیاری + پیشنهاد مقادیر ثابت), `matchWeight` (۰..۱۰), `isActive`, و ویرایشگر آرایه ۲ تا ۵تایی `options: [{ title, score? }]` (اگر `score` خالی بود، توضیح پخش یکنواخت خودکار سرور روی ۱..۴ یا ۱..۵).
   - **ویرایش سؤال (`questions/update`):** حفظ دقیق `optionId` برای گزینه‌های موجود؛ گزینه بدون `optionId` اضافه و گزینه حذف‌شده از آرایه حذف می‌شود. **مدیریت `409`:** گزینه‌ای که عضوی انتخاب کرده یا روی ایونتی ثبت شده حذف نمی‌شود + راهنمای رسمی بک‌اند («اگر معنای سؤال یا گزینه عوض می‌شود، سؤال تازه تعریف و قبلی را غیرفعال کنید»).
   - **فعال/غیرفعال (`questions/set-active`)، تغییر ترتیب کل سؤالات (`questions/reorder` با دکمه‌های بالا/پایین دسترس‌پذیر و ذخیره `questionIds[]`) و حذف سؤال (`questions/delete` با `ConfirmModal`).**

### خارج از دامنه (Non-Scope)
- کدهای تخفیف (در تسک `09`) و قوانین لغو/تنظیمات عددی (در تسک `11`).
- کتابخانه Drag-and-Drop اضافه برای `reorder` (دکمه‌های دسترس‌پذیر جابه‌جایی بالا/پایین + ذخیره ترتیب `questionIds[]` سبک، کیبورددوست و بدون وابستگی جدید است).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`)

> **توضیح شفاف:** مدیریت استان/شهر، دسته‌بندی و پرسش‌ها در `926:20029` اسکرین اختصاصی ندارند؛ با کامپوننت‌های دسکتاپ `1004:1973` (صفحه `64:421`) و حالات مشترک `1005:1382` ساخته شوند.

| مرجع Figma | Node ID | کاربرد |
|---|---|---|
| `۲۰ / پنل مدیریت · دسکتاپ` (`64:421`) | `1004:1973` | فرم‌ها، جدول، تب‌ها، فیلتر و جستجو |
| `۱۹ / حالت‌های مشترک` (`926:20029`) | `1005:1382` | حالت خالی، خطای دریافت، دسترسی محدود |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `geo.provincesList` | `POST /api/v1/console/geo/provinces/list` | `BAHAM_GEO_PROVINCE_LIST` | `{ search? }` → `{ items }` |
| `geo.provincesCreate` | `POST /api/v1/console/geo/provinces/create` | `BAHAM_GEO_PROVINCE_CREATE` | `{ name, sortOrder? (0..10000) }` |
| `geo.provincesUpdate` | `POST /api/v1/console/geo/provinces/update` | `BAHAM_GEO_PROVINCE_UPDATE` | `{ provinceId, name, isActive, sortOrder }` |
| `geo.provincesDelete` | `POST /api/v1/console/geo/provinces/delete` | `BAHAM_GEO_PROVINCE_DELETE` | `{ provinceId }` (`409` اگر شهر داشته باشد) |
| `geo.citiesList` | `POST /api/v1/console/geo/cities/list` | `BAHAM_GEO_CITY_LIST` | `{ provinceId?, search? }` → `{ items }` |
| `geo.citiesCreate` | `POST /api/v1/console/geo/cities/create` | `BAHAM_GEO_CITY_CREATE` | `{ provinceId, name, sortOrder? }` |
| `geo.citiesUpdate` | `POST /api/v1/console/geo/cities/update` | `BAHAM_GEO_CITY_UPDATE` | `{ cityId, name, isActive, sortOrder }` |
| `geo.citiesDelete` | `POST /api/v1/console/geo/cities/delete` | `BAHAM_GEO_CITY_DELETE` | `{ cityId }` (`409` اگر استفاده شده باشد) |
| `categories.create` | `POST /api/v1/console/categories/create` | `BAHAM_CATEGORY_CREATE` | `{ title, icon?, sortOrder?, isActive? }` |
| `categories.list` | `POST /api/v1/console/categories/list` | `BAHAM_CATEGORY_LIST` | `{ isActive? }` → `{ items }` |
| `categories.update` | `POST /api/v1/console/categories/update` | `BAHAM_CATEGORY_UPDATE` | `{ categoryId, title, icon?, sortOrder, isActive }` |
| `questions.create` | `POST /api/v1/console/questions/create` | `BAHAM_QUESTION_CREATE` | `{ title, stage: 'SIGNUP'\|'PROFILE', trait?, matchWeight? (0..10), isActive?, options (2..5: { title, score? }) }` |
| `questions.list` | `POST /api/v1/console/questions/list` | `BAHAM_QUESTION_LIST` | `{}` → `{ items }` |
| `questions.update` | `POST /api/v1/console/questions/update` | `BAHAM_QUESTION_UPDATE` | `{ questionId, title, stage?, trait?, matchWeight?, options (2..5: { optionId?, title, score }) }` (`409` روی حذف گزینه استفاده‌شده) |
| `questions.setActive` | `POST /api/v1/console/questions/set-active` | `BAHAM_QUESTION_SET_ACTIVE` | `{ questionId, isActive }` |
| `questions.reorder` | `POST /api/v1/console/questions/reorder` | `BAHAM_QUESTION_REORDER` | `{ questionIds: uuid[] }` → `{ items }` |
| `questions.delete` | `POST /api/v1/console/questions/delete` | `BAHAM_QUESTION_DELETE` | `{ questionId }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **نبود اسکرین اختصاصی در Figma:** این ۱۷ endpoint پیش‌نیاز مستقیم ویزارد دورهمی (`02`) و فیلترهای مشتریان (`07`) هستند و باید با همان هویت بصری `1004:1973` ساخته شوند.
2. **قانون ویرایش گزینه‌های سؤال:** در فرم ویرایش سؤال حتماً `optionId` گزینه‌های موجود حفظ شود تا سرور آن‌ها را حذف/ایجاد مجدد نکند و `409` نخورد!

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `FormModal`, `ConfirmModal`, `StatusBadge`, `PrimaryToggleButton`, `PrimarySelect`, `PrimaryCallout`, `useAccess` استفاده کن.

### فایل‌های جدید
- **سرویس‌ها:**
  - `src/services/api/geo/{type,endpoints,index}.ts`
  - `src/services/api/categories/{type,endpoints,index}.ts`
  - `src/services/api/questions/{type,model,endpoints,index}.ts`
  - ثبت در `src/services/api/index.ts`.
- **صفحات و روت‌ها (`src/app/(dashboard)/catalog/`):**
  - `src/components/page/geo-catalog/` → `src/app/(dashboard)/catalog/geo/page.tsx`
  - `src/components/page/categories/` → `src/app/(dashboard)/catalog/categories/page.tsx`
  - `src/components/page/questions/` (شامل ویرایشگر ۲–۵ گزینه و حالت مرتب‌سازی `reorder`) → `src/app/(dashboard)/catalog/questions/page.tsx`
- **تست واحد:** `src/tests/unit/services/catalog-admin.test.ts` (تست ۱۷ endpoint و حفظ `optionId` در ویرایش سؤال).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `catalog-admin.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] حفظ `optionId` در ویرایش سؤال، محدودیت ۲ تا ۵ گزینه، `reorder` و گیت‌های `useAccess` روی کل دکمه‌های CRUD تایید شده باشند.
- [ ] تغییر وضعیت تسک `13` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
