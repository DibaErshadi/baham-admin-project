# تسک ۱۴ — راهبران، نقش‌ها و درخت دسترسی، نشست‌های سیستم و لاگ ممیزی

- **شناسه تسک:** `console-14`
- **پیش‌نیازها:** `01-admin-auth-and-dashboard.md` (`DONE`)
- **مدت هدف:** ۱ سشن تازهٔ Claude Code

> **نقطهٔ شروع، نه اتکای کورکورانه (Verify & Elevate):** این پلن چارچوب شروع تو است؛ پیش از کدزدن، Node IDهای همین تسک در Figma (و نودهای فرزند/هم‌جوار لازم)، بخش مرتبط در `../frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن. هر نقص، جاماندگی، edge-case یا جزئیات UX/a11y/RTL/خطا را **در مرز همین تسک** حرفه‌ای‌تر و کامل‌تر پیاده‌سازی کن، هیچ API یا فیلد خیالی نساز، و مغایرت‌های تازه را در `MASTER-PLAN.md` ثبت کن (مطابق `plans/README.md` § ۲.۵).

---

## ۱. مرز کار (Scope & Non-Scope)

### در دامنه (Scope)
1. سرویس‌های مدیریت دسترسی و ممیزی:
   - `src/services/api/users/` (۷ endpoint راهبران)
   - `src/services/api/roles/` (۷ endpoint نقش‌ها و درخت دسترسی)
   - `src/services/api/audit/` (۵ endpoint ممیزی)
   - `src/services/api/sessions/` (۳ endpoint نشست‌ها)
2. **صفحه مدیریت راهبران (`/security/admins` — `1005:1376`):**
   - `DataTable` با `users/list` (فیلتر `search`, `roleId`, `isActive` و صفحه‌بندی).
   - **فرم ساخت (`users/create`) و ویرایش کامل (`users/update`):**
     - فیلدهای هویتی: `username` (فقط در ساخت)، `password` (۱۲..۱۲۸ در ساخت)، `firstName`, `lastName`, `cellphone`, `roleId`, `isActive` (در ویرایش), `whiteIpAccess` (≤۵۰۰).
     - **کنترل دقیق دامنه شهر و دورهمی (قانون حیاتی API):**
       - `allCities` + `cityIds[]`
       - `allEvents` (پیش‌فرض `true`) + `eventIds[]` (حداکثر ۵۰۰، الزامی وقتی `allEvents === false`).
       - **قانون خودکار UI:** وقتی `allEvents === false` انتخاب شد، `allCities` را خودکار `false` کنید و `cityIds` را غیرفعال/مخفی کنید همراه با توضیح واضح: «راهبر محدود به دورهمی فقط به دورهمی‌های انتخاب‌شده و عملیات دورهمی دسترسی دارد؛ تغییر دامنه فوری اعمال می‌شود».
   - اکشن‌های مجوزدار روی هر راهبر (`users/get` برای جزئیات): ویرایش، رفع قفل (`users/unlock` با `ConfirmModal`), بازنشانی رمز (`users/reset-password` با رمز ۱۲..۱۲۸ کاراکتر)، و حذف (`users/delete` با `ConfirmModal`).
3. **صفحه مدیریت نقش‌ها و درخت دسترسی‌ها (`/security/roles` — `1005:1377` تا `1005:1379`, `1014:14226`):**
   - فهرست نقش‌ها (`roles/list` با `search`), ساخت نقش (`roles/create`: `name`, `symbol`, `description`), ویرایش (`roles/update`: `name`, `description`) و حذف (`roles/delete` با `ConfirmModal`).
   - **ویرایشگر درخت دسترسی‌ها (`roles/accesses/tree` + `roles/accesses/set`):**
     - نمایش درخت سلسله‌مراتبی `{ accessId, name, symbol, granted, children }` با انتخاب/لغو شاخه و جستجو.
     - **مقایسه تغییرات قبل از ذخیره (`1005:1379`):** نمایش لیست دقیق دسترسی‌های اضافه‌شده (+) و حذف‌شده (-) قبل از فراخوانی `roles/accesses/set` (`{ roleId, accessIds }`, جایگزینی کامل!) و هشدار خروج بدون ذخیره (`1005:1392`).
4. **صفحه نشست‌های کل سیستم (`/security/sessions`):**
   - `DataTable` با `sessions/list` (فیلتر `actorType: ADMIN|CUSTOMER|HOST`, `actorId`, `activeOnly`, `search` و صفحه‌بندی).
   - پایان یک نشست (`sessions/terminate` با `tokenId` و `ConfirmModal`) و پایان همهٔ نشست‌های یک فرد (`sessions/terminate-all` با `{ actorType, actorId }` و نمایش تعداد `{ count }`).
5. **صفحه لاگ ممیزی و تاریخچه تغییرات (`/security/audit` — `1005:1380`–`1005:1381`):**
   - دو تب اصلی: «لاگ اقدامات (`audit/business-logs`)» و «لاگ ورود، خروج و رد دسترسی (`audit/system-logs`)» با فیلترهای کامل (`userId`, `operation`, `status: S|F`, `panel`, `fromDate`/`toDate` با ISO-8601 + offset، `orderBy: user_id|operation|status|created_at`, `order: asc|desc` و صفحه‌بندی).
   - **دروار جزئیات لاگ (`audit/get` — `1005:1381`):** نمایش `input` و `output` با `JsonViewer` (یادآوری: شماره‌ها پوشیده و پاسخ‌ها `***` هستند) + **دکمه راستی‌آزمایی یکپارچگی لاگ (`audit/verify`)** با نمایش بج معتبر/نامعتبر `{ valid }`.
   - **ارگانیسم قابل استفاده مجدد «تاریخچه موجودیت» (`audit/history`):** `EntityAuditHistory` (props: `entityType: 'USER'|'ROLE'|'HOST'|'HOST_PERSON'|'EVENT'|'BOOKING'|'GROUP'|'PAYMENT'|'CUSTOMER'`, `entityId`) قابل اتصال در تب «سوابق» پرونده کاربر (`1005:1304`)، میزبان، دورهمی و رزرو!

### خارج از دامنه (Non-Scope)
- صفحه حساب مدیر جاری و تغییر رمز خودش (در تسک `01` انجام شده است).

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
| `۱۸ / مدیران و مجوزها` (`1005:1375`) | `۱۸.۰۱ / دسترسی‌ها` (`1005:1376`), `۱۸.۰۲ / نقش مدیر` (`1005:1377`), `۱۸.۰۳ / ویرایش مجوزها` (`1005:1378`), `۱۸.۰۴ / مقایسه تغییرات` (`1005:1379`), `۱۸.۰۵ / سوابق مدیران` (`1005:1380`), `۱۸.۰۶ / جزئیات تغییر` (`1005:1381`), `۱۸.۰۷ / مجوزها ذخیره شدند` (`1014:14226`) | `1005:1376`..`1005:1381`, `1014:14226` |
| `۰۸ / کاربران` | `۰۸.۰۸ / سوابق` (اتصال `EntityAuditHistory`) | `1005:1304` |

---

## ۴. قرارداد دقیق Backend API (از `frontend-doc/api-console.md`)

| اکشن | مسیر | دسترسی | ورودی کلیدی |
|---|---|---|---|
| `users.create` | `POST /api/v1/console/users/create` | `BAHAM_USER_CREATE` | `{ username, password (12–128), firstName, lastName, cellphone, roleId, allCities, cityIds?, allEvents?, eventIds? (≤500), whiteIpAccess? }` |
| `users.list` | `POST /api/v1/console/users/list` | `BAHAM_USER_LIST` | `{ search?, roleId?, isActive?, limit?, offset? }` |
| `users.get` | `POST /api/v1/console/users/get` | `BAHAM_USER_GET` | `{ userId }` → راهبر + `cityIds`, `allEvents`, `eventIds` |
| `users.update` | `POST /api/v1/console/users/update` | `BAHAM_USER_UPDATE` | `{ userId, firstName, lastName, cellphone, roleId, allCities, cityIds?, allEvents, eventIds?, isActive, whiteIpAccess? }` (جایگزینی کامل) |
| `users.delete` | `POST /api/v1/console/users/delete` | `BAHAM_USER_DELETE` | `{ userId }` |
| `users.unlock` | `POST /api/v1/console/users/unlock` | `BAHAM_USER_UNLOCK` | `{ userId }` |
| `users.resetPassword` | `POST /api/v1/console/users/reset-password` | `BAHAM_USER_RESET_PASSWORD` | `{ userId, newPassword (12–128) }` |
| `roles.create` | `POST /api/v1/console/roles/create` | `BAHAM_ROLE_CREATE` | `{ name, symbol, description? }` |
| `roles.list` | `POST /api/v1/console/roles/list` | `BAHAM_ROLE_LIST` | `{ search?, limit?, offset? }` |
| `roles.get` | `POST /api/v1/console/roles/get` | `BAHAM_ROLE_GET` | `{ roleId }` |
| `roles.update` | `POST /api/v1/console/roles/update` | `BAHAM_ROLE_UPDATE` | `{ roleId, name, description? }` |
| `roles.delete` | `POST /api/v1/console/roles/delete` | `BAHAM_ROLE_DELETE` | `{ roleId }` |
| `roles.accessesSet` | `POST /api/v1/console/roles/accesses/set` | `BAHAM_ROLE_ACCESS_SET` | `{ roleId, accessIds: uuid[] }` → `{ count }` |
| `roles.accessesTree` | `POST /api/v1/console/roles/accesses/tree` | `BAHAM_ROLE_ACCESS_LIST` | `{ roleId? }` → `{ items: [{ accessId, name, symbol, granted, children }] }` |
| `audit.businessLogs` | `POST /api/v1/console/audit/business-logs` | `BAHAM_AUDIT_BUSINESS_LIST` | `{ userId?, operation?, status?: 'S'\|'F', panel?, fromDate?, toDate?, orderBy?, order?, limit?, offset? }` |
| `audit.systemLogs` | `POST /api/v1/console/audit/system-logs` | `BAHAM_AUDIT_SYSTEM_LIST` | همان فیلترهای `businessLogs` |
| `audit.get` | `POST /api/v1/console/audit/get` | `BAHAM_AUDIT_GET` | `{ auditId }` → لاگ با `input` و `output` |
| `audit.verify` | `POST /api/v1/console/audit/verify` | `BAHAM_AUDIT_VERIFY` | `{ auditId }` → `{ valid: boolean }` |
| `audit.history` | `POST /api/v1/console/audit/history` | `BAHAM_AUDIT_HISTORY` | `{ entityType, entityId, limit?, offset? }` |
| `sessions.list` | `POST /api/v1/console/sessions/list` | `BAHAM_SESSION_LIST` | `{ actorType?: 'ADMIN'\|'CUSTOMER'\|'HOST', actorId?, activeOnly?, search?, limit?, offset? }` |
| `sessions.terminate` | `POST /api/v1/console/sessions/terminate` | `BAHAM_SESSION_TERMINATE` | `{ tokenId }` |
| `sessions.terminateAll` | `POST /api/v1/console/sessions/terminate-all` | `BAHAM_SESSION_TERMINATE_ALL` | `{ actorType, actorId }` → `{ count }` |

---

## ۵. مغایرت‌های Figma ↔ Backend API در این تسک

1. **دامنهٔ `allEvents=false`:** در فرم ساخت/ویرایش راهبر حتماً الزام `allCities=false` هنگام `allEvents=false` و سقف ۵۰۰ `eventIds` اعمال شود.
2. **نشست‌های سیستم و راستی‌آزمایی لاگ:** در Figma دیده نمی‌شوند اما در API هستند → صفحه `/security/sessions` و دکمه `audit/verify` در دروار جزئیات لاگ اضافه شوند.

---

## ۶. نقشهٔ فایل‌ها و Reuse-First

ابتدا `pnpm ai:inventory` را اجرا کن. از `DataTable`, `PageHeader`, `PageTabs`, `FilterRow`, `FormModal`, `ConfirmModal`, `PrimaryDrawer`, `PrimaryCheckbox`, `PasswordInput`, `JsonViewer`, `StatusBadge`, `PrimaryCallout`, `DateAPI`, `useAccess` استفاده کن.

### فایل‌های جدید / ویرایشی
- **سرویس‌ها:**
  - `src/services/api/users/{type,endpoints,index}.ts`
  - `src/services/api/roles/{type,endpoints,index}.ts`
  - `src/services/api/audit/{type,model,endpoints,index}.ts`
  - `src/services/api/sessions/{type,model,endpoints,index}.ts`
  - ثبت در `src/services/api/index.ts`.
- **ارگانیسم قابل استفاده مجدد:** `src/components/organism/entity-audit-history/index.tsx` (`audit/history` + اتصال به تب «سوابق» در `src/components/page/customer-detail/`).
- **صفحات و روت‌ها (`src/app/(dashboard)/security/`):**
  - `src/components/page/admins/` (فهرست + فرم ساخت/ویرایش با کنترل دامنه شهر/دورهمی + بازنشانی رمز و رفع قفل) → `src/app/(dashboard)/security/admins/page.tsx`
  - `src/components/page/roles/` (فهرست + ویرایشگر درخت دسترسی + مقایسه diff قبل از ذخیره `1005:1379`) → `src/app/(dashboard)/security/roles/page.tsx`
  - `src/components/page/sessions/` → `src/app/(dashboard)/security/sessions/page.tsx`
  - `src/components/page/audit-logs/` (لاگ اقدامات + لاگ سیستم + دروار `JsonViewer` و `audit/verify`) → `src/app/(dashboard)/security/audit/page.tsx`
- **تست واحد:** `src/tests/unit/services/security-and-audit.test.ts` (تست ۲۲ endpoint و تابع خالص محاسبه diff درخت دسترسی‌ها).

---

## ۷. چک‌لیست پذیرش و پایان سشن (Definition of Done)

- [ ] `pnpm check` کامل سبز باشد (کل پروژه به عنوان آخرین تسک پنل کنسول!).
- [ ] `pnpm test` کامل سبز باشد (شامل `security-and-audit.test.ts`).
- [ ] `pnpm build` سبز باشد.
- [ ] قانون `allEvents=false → allCities=false`، مقایسه diff قبل از `roles/accesses/set`، `audit/verify` و `sessions/terminate-all` تایید شده باشند.
- [ ] تغییر وضعیت تسک `14` در `plans/02-console/MASTER-PLAN.md` به `DONE` (تکمیل کل پک `02-console`!).
- [ ] **پایان سشن:** گزارش کوتاه فارسی ارائه و سشن بسته شود.
