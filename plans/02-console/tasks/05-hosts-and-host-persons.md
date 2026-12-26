# تسک ۰۵ — مدیریت میزبان‌ها، افراد حاضر و پیش‌نمایش غیرفعال‌سازی

- **شناسه تسک:** `console-05`
- **پیش‌نیازها:** `01-admin-auth-and-dashboard.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس میزبان‌ها و افراد حاضر (`src/services/api/hosts/`) شامل هر **۱۰ endpoint** (`hosts/*` و `hosts/persons/*`).
2. **صفحه میزبان‌ها (`/hosts` — `1005:1283`):**
   - دو تب: «میزبان‌ها» و «افراد حاضر» (`hosts/persons/list`).
   - جدول میزبان‌ها (`DataTable`) با فیلترهای `search`, `type` (`PERSON` / `VENUE`), `approvalStatus` (`PENDING` / `APPROVED` / `REJECTED`), `isActive` و صفحه‌بندی (`limit`/`offset`) + ستون `futureCount` (تعداد برنامه‌های آینده).
   - **ثبت میزبان جدید (`1005:1285`):** انتخاب نوع `PERSON` یا `VENUE` (با فیلدهای `venueName`, `branchName`, `coordinatorName`, `coordinatorPhone`) + انتخاب افراد حاضر موجود (`personIds`) و/یا تعریف هم‌زمان افراد جدید (`persons: [{ firstName, lastName, displayName, cellphone }]`) در یک درخواست `hosts/create`.
3. **پروندهٔ میزبان (`/hosts/[hostId]` — `1005:1284`, `1005:1286`):**
   - نمایش مشخصات میزبان، فهرست `persons`، جدول اجراهای آینده (`future`) و اجراهای گذشته (`past`) از `hosts/get`.
   - ویرایش میزبان (`hosts/update` با ارسال `version` و `personIds` + مدیریت `409` تعارض نسخه).
   - تأیید یا رد میزبان (`hosts/set-approval`: `PENDING`, `APPROVED`, `REJECTED` با دسترسی `BAHAM_HOST_APPROVE`).
   - **الگوی پیش‌نمایش قبل از غیرفعال‌سازی:** هنگام کلیک روی «غیرفعال‌سازی میزبان»، ابتدا `POST /api/v1/console/hosts/deactivation-preview` را صدا بزنید و لیست اجراهای مسدودکننده (`blocking`) و پیش‌نویس‌های وابسته (`drafts`) را نمایش دهید؛ تنها در نبود مانع (یا پس از تأیید مطابق رفتار سرور) `hosts/set-active` را اجرا کنید.
4. **مدیریت افراد حاضر (`hosts/persons/*`):**
   - فهرست صفحه‌بندی‌شده با جستجو (`search`)، افزودن فرد جدید (`hosts/persons/create`) و ویرایش فرد (`hosts/persons/update` با `version` و مدیریت `409`).

### خارج از دامنه (Non-Scope)
- انتساب میزبان به محدوده‌های دورهمی (در تسک `02` انجام می‌شود؛ سرویس این تسک در تسک `02` reuse می‌شود).
- پنل مستقل میزبان‌ها (`03-host`).

---

## ۲. قواعد و اسکیل‌های الزامی (قبل از کدزدن بخوان)

- `.claude/rules/services.md`
- `.claude/rules/stores.md`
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
| `۰۶ / میزبان‌ها` (`1005:1282`) | `۰۶.۰۱ / فهرست میزبان‌ها` | `1005:1283` |
| `۰۶` | `۰۶.۰۲ / پروندهٔ میزبان` | `1005:1284` |
| `۰۶` | `۰۶.۰۳ / افزودن میزبان` | `1005:1285` |
| `۰۶` | `۰۶.۰۴ / ویرایش میزبان` | `1005:1286` |
| `۰۶` | `۰۶.۰۵ / ذخیرهٔ میزبان` | `1005:1287` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی | خروجی `data` |
|---|---|---|---|---|
| `create` | `POST /api/v1/console/hosts/create` | `BAHAM_HOST_CREATE` | `{ type: 'PERSON'\|'VENUE', venueName?, branchName?, coordinatorName?, coordinatorPhone?, personIds?, persons? }` | میزبان + `persons` |
| `list` | `POST /api/v1/console/hosts/list` | `BAHAM_HOST_LIST` | `{ search?, type?, approvalStatus?, isActive?, limit?, offset? }` | صفحه با `futureCount` |
| `get` | `POST /api/v1/console/hosts/get` | `BAHAM_HOST_GET` | `{ hostId }` | میزبان + `persons`, `past`, `future` |
| `update` | `POST /api/v1/console/hosts/update` | `BAHAM_HOST_UPDATE` | `{ hostId, version, venueName?, branchName?, coordinatorName?, coordinatorPhone?, personIds }` | میزبان (`409` در تعارض نسخه) |
| `setApproval` | `POST /api/v1/console/hosts/set-approval` | `BAHAM_HOST_APPROVE` | `{ hostId, approvalStatus: 'PENDING'\|'APPROVED'\|'REJECTED' }` | میزبان |
| `deactivationPreview` | `POST /api/v1/console/hosts/deactivation-preview` | `BAHAM_HOST_DEACTIVATE_PREVIEW` | `{ hostId }` | `{ blocking: [...], drafts: [...] }` |
| `setActive` | `POST /api/v1/console/hosts/set-active` | `BAHAM_HOST_SET_ACTIVE` | `{ hostId, isActive }` | میزبان |
| `personsList` | `POST /api/v1/console/hosts/persons/list` | `BAHAM_HOST_PERSON_LIST` | `{ search?, limit?, offset? }` | صفحه |
| `personsCreate` | `POST /api/v1/console/hosts/persons/create` | `BAHAM_HOST_PERSON_CREATE` | `{ firstName, lastName, displayName, cellphone }` | فرد |
| `personsUpdate` | `POST /api/v1/console/hosts/persons/update` | `BAHAM_HOST_PERSON_UPDATE` | `{ personId, version, firstName, lastName, displayName, cellphone }` | فرد (`409` در تعارض نسخه) |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **افراد حاضر (`hosts/persons/*`) و نوع `PERSON`/`VENUE`:** در Figma ساختار یکپارچهٔ میزبان نشان داده شده اما در API هر میزبان (فرد یا مجموعه/کافه) به یک یا چند «فرد حاضر» وصل است → تب مستقل «افراد حاضر» کنار «میزبان‌ها» و انتخابگر چندتایی `personIds` + افزودن سریع فرد جدید در فرم میزبان پیاده‌سازی شود.
2. **پیش‌نمایش غیرفعال‌سازی (`deactivation-preview`):** در Figma دیالوگ وابستگی‌ها دیده نمی‌شود → قبل از هر `set-active(false)` مودال پیش‌نمایش با لیست `blocking` و `drafts` باز شود.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `FormModal`, `ConfirmModal`, `StatusBadge`, `PrimarySelect`, `PrimaryCallout`, `VersionConflictBanner`, `zodValidate.Schema.cellphone` استفاده کن.

### فایل‌های جدید
- **سرویس:** `src/services/api/hosts/{type,model,endpoints,index}.ts` + ثبت در `src/services/api/index.ts`.
- **استور UI:** `src/zustand/page/hosts/index.ts` (فیلترها و مودال‌های ساخت/ویرایش/غیرفعال‌سازی).
- **صفحات و روت‌ها (`src/app/(dashboard)/hosts/`):**
  - `src/components/page/hosts/` (تب میزبان‌ها + تب افراد حاضر + مودال‌های ساخت/ویرایش) → `src/app/(dashboard)/hosts/page.tsx`
  - `src/components/page/host-detail/` (پرونده، تایید/رد، پیش‌نمایش غیرفعال‌سازی، اجراهای آینده/گذشته) → `src/app/(dashboard)/hosts/[hostId]/page.tsx`
- **تست واحد:** `src/tests/unit/services/hosts.test.ts` (تست هر ۱۰ endpoint و ارسال `version`).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` سبز باشد.
- [ ] `pnpm test` سبز (شامل `hosts.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] پیش‌نمایش `deactivation-preview` قبل از غیرفعال‌سازی نمایش داده شود و `409` تعارض نسخه در ویرایش میزبان و فرد مدیریت شود.
- [ ] تغییر وضعیت تسک `05` در `plans/02-console/MASTER-PLAN.md` به `DONE`.
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
