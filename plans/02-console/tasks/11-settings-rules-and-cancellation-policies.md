# تسک ۱۱ — تنظیمات سامانه، قوانین سرویس، قوانین لغو و متن زمان‌بندی برداشت

- **شناسه تسک:** `console-11`
- **پیش‌نیازها:** `00-panel-setup-and-design-system.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس تنظیمات و قوانین (`src/services/api/settings/`) شامل ۱۲ endpoint (`settings/list|update`, `settings/rules/get|set`, `settings/cancellation-policies/*` ۸ اکشن) + افزودن `termsGet` و `termsSet` به `src/services/api/withdrawals/` (یا زیر `settings/` — یکپارچه و بدون تکرار!).
2. **صفحه مدیریت قوانین لغو (`/settings/cancellation-policies` — `1005:1359` تا `1015:11656`):**
   - فهرست نسخه‌ها و پیش‌نویس‌ها (`cancellation-policies/list`): ستون‌های نام، نسخه (`version`), وضعیت (`DRAFT`, `ACTIVE`, `INACTIVE` + نشان `isDefault`), تعداد ایونت و رزرو (`eventCount`, `bookingCount`), تاریخ اجرا و ثبت‌کننده.
   - **جریان رسمی `create/update` ← `preview` ← `publish` با `revision`:**
     - ساخت پیش‌نویس تازه (`create`) یا «کپی از نسخهٔ فعال به پیش‌نویس تازه» (`1005:1362` — چون نسخهٔ منتشرشده ویرایش یا حذف نمی‌شود، مقادیر آخرین نسخه در فرم `create` پیش‌پر می‌شود).
     - ویرایشگر ردیف‌های بازه (`tiers`: ۱ تا ۲۰ ردیف): هر ردیف `{ minMinutesBefore, cancellable, refundPercent? }`. **قوانین حیاتی فرم:**
       - یک ردیف حتماً از `0` دقیقه شروع شود و `minMinutesBefore`ها یکتا باشند (مدیریت خطای بازه تکراری `1015:11655` و نمایش خطای سرور «ردیف ۲: …» کنار همان ردیف!).
       - وقتی `cancellable === false` (لغو ممنوع)، فیلد `refundPercent` **نباید ارسال شود** (متمایز از `cancellable === true` با `refundPercent === 0`).
       - `organizerRefundPercent` (۰..۱۰۰) و `description` (≤۵۰۰۰، متنی که مشتری می‌بیند).
     - ویرایش پیش‌نویس (`update` با `revision` و مدیریت `409`) و حذف پیش‌نویس (`delete` با `ConfirmModal` — فقط برای `DRAFT`).
     - **پیش‌نمایش زنده با مبلغ نمونه (`cancellation-policies/preview` — `1005:1363`, `1015:11656`):** ورودی `sampleAmount` (پیش‌فرض ۱٬۰۰۰٬۰۰۰ ریال) ← نمایش جدول دقیق `rows: [{ minMinutesBefore, maxMinutesBefore, cancellable, refundPercent, refundAmount, penaltyAmount }]`, `organizerRefundAmount` و `affectedEvents` در مقایسه با نسخه جاری (`current`).
     - **انتشار (`publish` با `revision` — دسترسی `BAHAM_SETTING_RULE_PUBLISH`):** هشدار «فقط برای خریدهای بعدی اعمال می‌شود».
     - **غیرفعال‌سازی (`deactivate` — `1005:1365`, `1014:14225`):** بستن انتخاب تازهٔ نسخه؛ مدیریت `409` روی آخرین نسخهٔ فعال («آخرین نسخهٔ فعال بسته نمی‌شود»).
3. **صفحه متن زمان‌بندی برداشت وجه (`/settings/withdrawal-terms` — `1005:1366`–`1005:1367`):**
   - خواندن `withdrawals/terms/get` (مدیریت پاسخ `{}` در اولین بار ← `currentVersion: 0`)، ویرایشگر `body` (≤۲۰۰۰) با پیش‌نمایش زنده نمای مشتری (در فرم ثبت و جزئیات برداشت) و ذخیرهٔ نسخه تازه (`withdrawals/terms/set` با `currentVersion` و مدیریت `409`).
4. **صفحه قوانین سامانه (`/settings/service-rules`):**
   - خواندن `settings/rules/get` (آخرین نسخه یا نسخه انتخابی؛ مدیریت `{}` ← `currentVersion: 0`) و انتشار نسخه تازه با `settings/rules/set` (`body` ≤۲۰۰۰۰، `currentVersion` — با یادآوری اینکه پذیرش اعضای فعلی عوض نمی‌شود).
5. **صفحه تنظیمات عددی سامانه (`/settings/general`):**
   - نمایش فهرست کلیدها از `settings/list` و ویرایش ایمن هر تنظیم با `settings/update` (`key` ≤۲۰۰، `value` عدد صحیح `0..1000000000`) و `ConfirmModal` / تأیید ذخیره.

### خارج از دامنه (Non-Scope)
- پیام‌ها/یادآورها (تسک `12`) و مدیران/مجوزها (تسک `14`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/components.md`
- `.claude/rules/feature-composition.md`
- `.claude/rules/routing.md`
- `.agents/skills/new-api-entity/SKILL.md`
- `.agents/skills/new-feature/SKILL.md`

---

## ۳. مرجع دقیق Figma (`fileKey: tYWlZ472P7bcbISAjz9kEh`, صفحه `926:20029`)

> **دستور صریح برای Claude:** فقط Node IDهای جدول زیر را بررسی کن.

| سکشن Figma | اسکرین / حالت | Node ID |
|---|---|---|
| `۱۶ / قوانین لغو و استرداد` (`1005:1358`) | `۱۶.۰۱ / قوانین لغو` (`1005:1359`), `۱۶.۰۲ / نسخهٔ فعال` (`1005:1360`), `۱۶.۰۳ / ایجاد نسخه` (`1005:1361`), `۱۶.۰۴ / کپی و ویرایش` (`1005:1362`), `۱۶.۰۵ / پیش‌نمایش` (`1005:1363`), `۱۶.۰۶ / نسخهٔ منتشرشده` (`1005:1364`), `۱۶.۰۷ / غیرفعال‌سازی` (`1005:1365`), `۱۶.۰۸ / متن استرداد` (`1005:1366`), `۱۶.۰۹ / نسخهٔ تازه` (`1005:1367`), `۱۶.۱۰ / نسخه غیرفعال شد` (`1014:14225`), `۱۶.۱۱ / خطای بازهٔ تکراری` (`1015:11655`), `۱۶.۱۲ / مرور تغییرات نسخه` (`1015:11656`) | `1005:1359`..`1005:1367`, `1015:11655` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `settings.list` | `POST /api/v1/console/settings/list` | `BAHAM_SETTING_LIST` | `{}` → `{ items }` |
| `settings.update` | `POST /api/v1/console/settings/update` | `BAHAM_SETTING_UPDATE` | `{ key (≤200), value (int 0..1000000000) }` |
| `rules.get` | `POST /api/v1/console/settings/rules/get` | `BAHAM_SETTING_SERVICE_RULES_GET` | `{ version? }` → `{ version, body, createdAt }` یا `{}` |
| `rules.set` | `POST /api/v1/console/settings/rules/set` | `BAHAM_SETTING_SERVICE_RULES_SET` | `{ body (≤20000), currentVersion (بار اول 0) }` |
| `policies.list` | `POST /api/v1/console/settings/cancellation-policies/list` | `BAHAM_SETTING_RULE_LIST` | `{}` → `{ items }` |
| `policies.get` | `POST /api/v1/console/settings/cancellation-policies/get` | `BAHAM_SETTING_RULE_LIST` | `{ policyId }` |
| `policies.preview` | `POST /api/v1/console/settings/cancellation-policies/preview` | `BAHAM_SETTING_RULE_LIST` | `{ policyId, sampleAmount? (پیش‌فرض 1000000 ریال) }` → `{ policy, current, sampleAmount, rows, organizerRefundAmount, affectedEvents }` |
| `policies.create` | `POST /api/v1/console/settings/cancellation-policies/create` | `BAHAM_SETTING_RULE_SET` | `{ name, tiers (1..20), organizerRefundPercent (0..100), description }` |
| `policies.update` | `POST /api/v1/console/settings/cancellation-policies/update` | `BAHAM_SETTING_RULE_SET` | `{ policyId, revision, name, tiers, organizerRefundPercent, description }` |
| `policies.delete` | `POST /api/v1/console/settings/cancellation-policies/delete` | `BAHAM_SETTING_RULE_SET` | `{ policyId }` |
| `policies.publish` | `POST /api/v1/console/settings/cancellation-policies/publish` | `BAHAM_SETTING_RULE_PUBLISH` | `{ policyId, revision }` |
| `policies.deactivate` | `POST /api/v1/console/settings/cancellation-policies/deactivate` | `BAHAM_SETTING_RULE_PUBLISH` | `{ policyId }` (`409` در آخرین نسخه فعال) |
| `withdrawalTerms.get` | `POST /api/v1/console/withdrawals/terms/get` | `BAHAM_WITHDRAWAL_TERMS_GET` | `{}` → `{ version, body, createdAt }` یا `{}` |
| `withdrawalTerms.set` | `POST /api/v1/console/withdrawals/terms/set` | `BAHAM_WITHDRAWAL_TERMS_SET` | `{ body (≤2000), currentVersion (بار اول 0) }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **قوانین سامانه و تنظیمات عددی:** در تب‌های تنظیمات Figma (`1005:1359`) فقط «قوانین لغو» و «متن استرداد» دیده می‌شود → دو تب «قوانین سامانه» (`settings/rules`) و «تنظیمات عمومی» (`settings/list|update`) با همان `PageTabs` و گیت `useAccess` اضافه شوند.
2. **حذف `refundPercent` هنگام `cancellable: false`:** برای جلوگیری از `400`، تابع serialization ردیف‌های `tiers` باید وقتی `cancellable === false` است کلید `refundPercent` را اصلاً در JSON ارسال نکند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `StatusBadge`, `FormModal`, `ConfirmModal`, `PrimaryCallout`, `VersionConflictBanner`, `CurrencyAPI`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/settings/{type,model,endpoints,index}.ts` (شامل ۱۴ endpoint این تسک یا ۲ اکشن `terms` در `withdrawals` در صورت ایجاد قبلی) + ثبت در `src/services/api/index.ts`.
- **صفحات و روت‌ها (`src/app/(dashboard)/settings/`):**
  - `src/components/page/cancellation-policies/` (فهرست + ویرایشگر ردیف‌های `tiers` با اعتبارسنجی مرز ۰ و یکتایی + مودال پیش‌نمایش و انتشار/غیرفعال‌سازی) → `src/app/(dashboard)/settings/cancellation-policies/page.tsx`
  - `src/components/page/withdrawal-terms/` → `src/app/(dashboard)/settings/withdrawal-terms/page.tsx`
  - `src/components/page/service-rules/` → `src/app/(dashboard)/settings/service-rules/page.tsx`
  - `src/components/page/general-settings/` → `src/app/(dashboard)/settings/general/page.tsx`
- **تست واحد:** `src/tests/unit/services/settings.test.ts` + تست خالص اعتبارسنجی و serialize ردیف‌های `tiers` (شروع از ۰، یکتایی، حذف `refundPercent` وقتی `cancellable=false`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `settings.test.ts` و تست ردیف‌های `tiers`).
- [ ] `pnpm build` سبز باشد.
- [ ] کپی نسخه فعال به پیش‌نویس، `preview` با `sampleAmount`، ارسال `revision`/`currentVersion` و مدیریت `409` آخرین نسخه فعال تایید شده باشند.
- [ ] تغییر وضعیت تسک `11` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
