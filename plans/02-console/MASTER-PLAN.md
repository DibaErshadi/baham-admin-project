# نقشه کلان توسعه — کنسول راهبری / پنل ادمین (`02-console`)

> **دامنه:** پنل مدیریت دسکتاپ (و ریسپانسیو) «هم‌نشین / پایتم»
> **مرجع API (Read-Only):** `../../frontend-doc/api-common.md` و `../../frontend-doc/api-console.md` (**۱۶۹ endpoint**: ۱۶۷ در فهرست اصلی + ۲ endpoint فایل `uploads/event-image/{eventId}` و `kyc-files/get` + دریافت تصویر عمومی با `publicFileUrl`)
> **مرجع Figma:** فایل `tYWlZ472P7bcbISAjz9kEh` — صفحات `64:420` (`۰۲ / رنگ و استایل`)، `64:421` (`۲۰ / پنل مدیریت · دسکتاپ` `1004:1973`) و `926:20029` (`۰۵ / طراحی پنل ادمین` — ۲۱ سکشن / ۱۴۷ اسکرین)
> **پروتکل اجرا:** هر فایل در `tasks/` دقیقاً در **یک سشن تازهٔ Claude Code** اجرا شود (مطابق `../README.md`).
> **نقطهٔ شروع، نه اتکای کورکورانه:** این پلن‌ها نقشهٔ راه ساختاریافته هستند؛ در هر سشن، Figma (Node IDهای همین تسک)، بخش مرتبط `frontend-doc/` و کد زندهٔ `src/` را مستقیم راستی‌آزمایی کن، جاماندگی‌ها و edge-caseها را در مرز همان تسک حرفه‌ای‌تر پیاده‌سازی کن و مغایرت‌های تازه را در جدول بخش ۴ همین فایل ثبت کن.

---

## ۱. نمودار وابستگی تسک‌ها

```mermaid
flowchart TD
  C00["00 · Setup & Desktop DS"] --> C01["01 · Auth, Account & Reports"]
  C00 --> C13["13 · Geo, Categories & Questions"]
  C00 --> C11["11 · Settings, Rules & Policies"]
  C01 --> C05["05 · Hosts & Host Persons"]
  C05 --> C02["02 · Events Wizard, Areas & Images"]
  C11 --> C02
  C13 --> C02
  C02 --> C03["03 · Event Ops, Attendance & Surveys"]
  C02 --> C04["04 · Table Groups & Matching"]
  C02 --> C06["06 · Bookings Management"]
  C06 --> C07["07 · Customers & Profiles"]
  C07 --> C08["08 · Withdrawals & KYC"]
  C06 --> C09["09 · Payments, Reconcile & Discounts"]
  C07 --> C10["10 · Support Tickets & Confidential"]
  C08 --> C10
  C02 --> C12["12 · Notifications, SMS & Reminders"]
  C01 --> C14["14 · Admins, Roles, Sessions & Audit"]
```

---

## ۲. جدول وضعیت تسک‌ها (Checklist)

| # | فایل تسک | عنوان | پیش‌نیاز | تعداد API | سکشن‌های Figma (`926:20029`) | وضعیت |
|---|---|---|---|---|---|---|
| `00` | `tasks/00-panel-setup-and-design-system.md` | راه‌اندازی کنسول، دیزاین‌سیستم دسکتاپ، منوی دسترسی و حالات مشترک | فاز ۱ | ۰ (BFF پیش‌فرض کنسول است) | `64:420`, `1004:1973`, `۱۹`, `۲۰` | `TODO` |
| `01` | `tasks/01-admin-auth-and-dashboard.md` | ورود دومرحله‌ای با کپچا، حساب مدیر، نمای امروز و گزارش‌های تحلیلی | `00` | ۱۲ | `۰۱`, `۰۲`, `1017:14358` | `TODO` |
| `02` | `tasks/02-events-list-wizard-and-areas.md` | فهرست دورهمی‌ها، ویزارد ۴ مرحله‌ای ایجاد/انتشار، محدوده‌ها و تصاویر | `01`, `05`, `11`, `13` | ۱۸ | `۰۳.۰۱–۰۳.۰۲`, `۰۴` | `TODO` |
| `03` | `tasks/03-event-operations-attendance-and-surveys.md` | عملیات پس از انتشار (توقف/تغییر/لغو)، حضور و غیاب و نتایج نظرسنجی | `02` | ۱۱ | `۰۳.۰۳–۰۳.۰۸`, `۰۵` | `TODO` |
| `04` | `tasks/04-table-groups-and-matching.md` | چیدمان میزها، پیشنهاد هوشمند، جابه‌جایی و تأیید پیش‌نمایش‌دار | `02` | ۱۳ | بدون اسکرین اختصاصی (الگوی `1004:1973`) | `TODO` |
| `05` | `tasks/05-hosts-and-host-persons.md` | مدیریت میزبان‌ها (`PERSON`/`VENUE`)، افراد حاضر و پیش‌نمایش غیرفعال‌سازی | `01` | ۱۰ | `۰۶` | `TODO` |
| `06` | `tasks/06-bookings-management.md` | فهرست و جزئیات رزروها، لغو، عودت دستی و جایگزینی رزرو | `02` | ۶ | `۰۷` | `TODO` |
| `07` | `tasks/07-customers-and-profiles.md` | کاربران، فیلترهای پیشرفته، پرونده عضو، اصلاح مشخصات، کیف پول و لیست سیاه | `06` | ۶ | `۰۸`, `۰۹` | `TODO` |
| `08` | `tasks/08-withdrawals-and-kyc.md` | صف برداشت وجه، بررسی سه‌گانه، اصلاح/رد، واریز دستی و صف مدارک KYC | `07` | ۱۴ | `۱۰`, `۱۱`, `۱۲`, `۱۴.۰۲–۱۴.۰۴` | `TODO` |
| `09` | `tasks/09-payments-reconciliation-and-discounts.md` | تراکنش‌ها، استعلام/تطبیق پرداخت دیرهنگام، کدهای تخفیف و استعلام کیف پول | `06`, `07` | ۷ | `۱۳`, `۱۴` | `TODO` |
| `10` | `tasks/10-support-tickets-and-confidential.md` | پشتیبانی، یادداشت داخلی، ارجاع، پیوست باینری و گزارش‌های محرمانه | `07`, `08` | ۹ | `۱۵` | `TODO` |
| `11` | `tasks/11-settings-rules-and-cancellation-policies.md` | تنظیمات عددی، قوانین سامانه، قوانین لغو (پیش‌نویس/انتشار) و متن برداشت | `00` | ۱۴ | `۱۶` | `TODO` |
| `12` | `tasks/12-notifications-broadcasts-and-reminders.md` | ارسال دستی اعلان و پیامک (دو فرم مستقل)، مانیتورینگ تحویل و یادآورها | `02` | ۱۰ | `۱۷` | `TODO` |
| `13` | `tasks/13-geo-categories-and-questions.md` | مدیریت پایه: استان‌ها، شهرها، دسته‌بندی‌ها و پرسش‌های شناخت اجتماعی | `00` | ۱۷ | بدون اسکرین اختصاصی (الگوی `1004:1973`) | `TODO` |
| `14` | `tasks/14-admins-roles-and-audit.md` | راهبران، دامنه شهر/دورهمی، نقش‌ها و درخت دسترسی، نشست‌ها و لاگ ممیزی | `01` | ۲۲ | `۱۸` | `TODO` |

---

## ۳. جدول کامل کدهای دسترسی (`accesses`) و قوانین حریم خصوصی کنسول

> **منبع حقیقت منو و کنترل‌ها:** `LoginDTO.accesses` (بازسازی زنده در هر نشست از `POST /api/v1/console/account/info`) از طریق `useAccess().can(code)` و `filterRoutesByAccess`. این گیت صرفاً UX است و بک‌اند هر درخواست را مستقل مجوزسنجی می‌کند.
> **محدودیت دامنه:** راهبر محدود به شهر موارد خارج از شهرش را `404` می‌بیند. راهبر محدود به دورهمی (`allEvents=false`, `allCities=false`) فقط دسترسی‌های مرتبط با دورهمی دارد و بقیه بخش‌ها در `accesses` حذف و با `403` مسدودند.

| بخش / منو | کدهای دسترسی (`accesses`) | تسک |
|---|---|---|
| گزارش‌ها و نمای کلی | `BAHAM_REPORT_DASHBOARD`, `BAHAM_REPORT_EVENTS`, `BAHAM_REPORT_REVENUE`, `BAHAM_REPORT_INSIGHT`, `BAHAM_REPORT_PERFORMANCE` | `01` |
| دورهمی‌ها، محدوده‌ها و تصاویر | `BAHAM_EVENT_LIST`, `BAHAM_EVENT_GET`, `BAHAM_EVENT_CREATE`, `BAHAM_EVENT_UPDATE`, `BAHAM_EVENT_PREVIEW`, `BAHAM_EVENT_PUBLISH`, `BAHAM_EVENT_DUPLICATE`, `BAHAM_EVENT_SET_ACTIVE`, `BAHAM_EVENT_DELETE`, `BAHAM_EVENT_AREA_CREATE`, `BAHAM_EVENT_AREA_UPDATE`, `BAHAM_EVENT_AREA_DELETE`, `BAHAM_EVENT_AREA_HOST`, `BAHAM_EVENT_ADDRESS_SCHEDULE`, `BAHAM_EVENT_ADDRESS_PUBLISH`, `BAHAM_EVENT_IMAGE_UPLOAD`, `BAHAM_EVENT_IMAGE_COVER`, `BAHAM_EVENT_IMAGE_DELETE` | `02` |
| عملیات دورهمی، حضور و نظرسنجی | `BAHAM_EVENT_SET_SALES`, `BAHAM_EVENT_AREA_CLOSE`, `BAHAM_EVENT_OP_CHANGE_PREVIEW`, `BAHAM_EVENT_OP_CHANGE`, `BAHAM_EVENT_OP_CANCEL_PREVIEW`, `BAHAM_EVENT_OP_CANCEL`, `BAHAM_EVENT_OP_CANCEL_STATUS`, `BAHAM_EVENT_OP_RETRY_REFUND`, `BAHAM_ATTENDANCE_LIST`, `BAHAM_ATTENDANCE_SET`, `BAHAM_SURVEY_RESULTS` | `03` |
| چیدمان میزها | `BAHAM_GROUP_PARTICIPANTS`, `BAHAM_GROUP_SUGGEST`, `BAHAM_GROUP_APPLY`, `BAHAM_GROUP_LIST`, `BAHAM_GROUP_CREATE`, `BAHAM_GROUP_UPDATE`, `BAHAM_GROUP_DELETE`, `BAHAM_GROUP_ASSIGN`, `BAHAM_GROUP_UNASSIGN`, `BAHAM_GROUP_APPROVE` | `04` |
| میزبان‌ها و افراد حاضر | `BAHAM_HOST_LIST`, `BAHAM_HOST_GET`, `BAHAM_HOST_CREATE`, `BAHAM_HOST_UPDATE`, `BAHAM_HOST_APPROVE`, `BAHAM_HOST_DEACTIVATE_PREVIEW`, `BAHAM_HOST_SET_ACTIVE`, `BAHAM_HOST_PERSON_LIST`, `BAHAM_HOST_PERSON_CREATE`, `BAHAM_HOST_PERSON_UPDATE` | `05` |
| رزروها | `BAHAM_BOOKING_LIST`, `BAHAM_BOOKING_GET`, `BAHAM_BOOKING_CANCEL_PREVIEW`, `BAHAM_BOOKING_CANCEL`, `BAHAM_BOOKING_REFUND`, `BAHAM_BOOKING_REPLACE` (+ دسترسی مالی `FINANCE` در خروجی مالی `bookings/get`) | `06` |
| کاربران و حریم خصوصی | `BAHAM_CUSTOMER_LIST`, `BAHAM_CUSTOMER_GET`, `BAHAM_CUSTOMER_CONTACT`, `BAHAM_CUSTOMER_ANSWERS`, `BAHAM_CUSTOMER_FILTER`, `BAHAM_CUSTOMER_PARTICIPATION`, `BAHAM_CUSTOMER_PROFILE_CORRECT`, `BAHAM_CUSTOMER_WALLET`, `BAHAM_CUSTOMER_BLACKLIST` | `07` |
| برداشت وجه و KYC | `BAHAM_WITHDRAWAL_LIST`, `BAHAM_WITHDRAWAL_GET`, `BAHAM_WITHDRAWAL_CARD_VIEW`, `BAHAM_WITHDRAWAL_CLAIM`, `BAHAM_WITHDRAWAL_REVIEW`, `BAHAM_WITHDRAWAL_CORRECTION`, `BAHAM_WITHDRAWAL_APPROVE`, `BAHAM_WITHDRAWAL_REJECT`, `BAHAM_WITHDRAWAL_START`, `BAHAM_WITHDRAWAL_PAY`, `BAHAM_WITHDRAWAL_RECONCILE`, `BAHAM_KYC_LIST`, `BAHAM_KYC_REVIEW`, `BAHAM_KYC_FILE_VIEW` | `08` |
| پرداخت‌ها و کد تخفیف | `BAHAM_PAYMENT_LIST`, `BAHAM_PAYMENT_INQUIRE`, `BAHAM_PAYMENT_RECONCILE`, `BAHAM_DISCOUNT_LIST`, `BAHAM_DISCOUNT_CREATE`, `BAHAM_DISCOUNT_UPDATE`, `BAHAM_DISCOUNT_DELETE` | `09` |
| پشتیبانی و تیکت‌ها | `BAHAM_TICKET_LIST`, `BAHAM_TICKET_GET`, `BAHAM_TICKET_START`, `BAHAM_TICKET_NOTE`, `BAHAM_TICKET_ASSIGN`, `BAHAM_TICKET_REPLY`, `BAHAM_TICKET_CLOSE`, `BAHAM_TICKET_FILE_VIEW`, `BAHAM_TICKET_CONFIDENTIAL` | `10` |
| تنظیمات و قوانین | `BAHAM_SETTING_LIST`, `BAHAM_SETTING_UPDATE`, `BAHAM_SETTING_SERVICE_RULES_GET`, `BAHAM_SETTING_SERVICE_RULES_SET`, `BAHAM_SETTING_RULE_LIST`, `BAHAM_SETTING_RULE_SET`, `BAHAM_SETTING_RULE_PUBLISH`, `BAHAM_WITHDRAWAL_TERMS_GET`, `BAHAM_WITHDRAWAL_TERMS_SET` | `11` |
| پیام‌ها، اعلان‌ها و یادآورها | `BAHAM_NOTIFICATION_SEND`, `BAHAM_NOTIFICATION_REMINDER_SEND`, `BAHAM_NOTIFICATION_LIST`, `BAHAM_NOTIFICATION_MESSAGES`, `BAHAM_NOTIFICATION_RETRY`, `BAHAM_NOTIFICATION_REMINDER_STATUS` | `12` |
| استان/شهر، دسته و پرسش‌ها | `BAHAM_GEO_PROVINCE_LIST/CREATE/UPDATE/DELETE`, `BAHAM_GEO_CITY_LIST/CREATE/UPDATE/DELETE`, `BAHAM_CATEGORY_LIST/CREATE/UPDATE`, `BAHAM_QUESTION_LIST/CREATE/UPDATE/SET_ACTIVE/REORDER/DELETE` | `13` |
| راهبران، نقش‌ها، نشست و ممیزی | `BAHAM_USER_LIST/GET/CREATE/UPDATE/DELETE/UNLOCK/RESET_PASSWORD`, `BAHAM_ROLE_LIST/GET/CREATE/UPDATE/DELETE`, `BAHAM_ROLE_ACCESS_LIST`, `BAHAM_ROLE_ACCESS_SET`, `BAHAM_AUDIT_BUSINESS_LIST`, `BAHAM_AUDIT_SYSTEM_LIST`, `BAHAM_AUDIT_GET`, `BAHAM_AUDIT_VERIFY`, `BAHAM_AUDIT_HISTORY`, `BAHAM_SESSION_LIST`, `BAHAM_SESSION_TERMINATE`, `BAHAM_SESSION_TERMINATE_ALL` | `14` |

### قوانین سراسری پوشاندن داده در کنسول
- `cellphone` در **همهٔ فهرست‌ها** برای همه پوشیده است (`0912****567`)؛ در جزئیات یک مورد فقط با `BAHAM_CUSTOMER_CONTACT` کامل می‌آید.
- بدون `BAHAM_CUSTOMER_CONTACT` جستجو با شماره فقط با شمارهٔ کامل کار می‌کند؛ کد ملی برای همه فقط با ۱۰ رقم کامل جستجو می‌شود.
- `answers` و `traits` فقط با هر دو دسترسی `BAHAM_CUSTOMER_GET` و `BAHAM_CUSTOMER_ANSWERS` می‌آیند (نبود کلید `answers` را با «بدون پاسخ» اشتباه نگیرید!).
- شماره کارت/شبا در برداشت فقط با `BAHAM_WITHDRAWAL_CARD_VIEW` باز نمایش داده می‌شود.
- تیکت محرمانه بدون `BAHAM_TICKET_CONFIDENTIAL` اصلاً در فهرست/شمارنده/پرونده نمی‌آید و دسترسی مستقیم به آن `404` می‌دهد.

---

## ۴. جدول جامع مغایرت‌های Figma (`926:20029`) ↔ `api-console.md`

| # | حوزه | وضعیت در Figma | وضعیت در Backend API | تصمیم الزامی پیاده‌سازی | تسک |
|---|---|---|---|---|---|
| ۱ | کپچا و بازیابی رمز ورود | اسکرین `1005:1248` «بازیابی دسترسی» دارد ولی کپچا ندارد | `auth/captcha` دارد و `captchaId`/`captchaCode` در `login` می‌پذیرد؛ هیچ API برای بازیابی خودکار رمز ندارد | افزودن تصویر امنیتی کپچا به فرم ورود؛ تبدیل «فراموشی رمز» به راهنمای تماس با مدیر کل (`users/reset-password`) | `01` |
| ۲ | واحد پولی | ستون‌ها «مبلغ (تومان)» نشان می‌دهند | همهٔ مبالغ API عدد صحیح به **ریال** هستند | نمایش تومان با `CurrencyAPI` در UI و ارسال دقیق عدد صحیح **ریال** در تمام فرم‌ها و فیلدهای مالی (`amount`, `price`, `sideCostAmount`, `expectedRefund`, `value`, `maxDiscount`) | `00`..`14` |
| ۳ | تب «کیف پول‌ها» (`1005:1338`) | جدولی از همهٔ کیف پول‌ها زیر منوی مالی دارد | هیچ endpoint لیست سراسری کیف پول وجود ندارد؛ فقط `customers/wallet` با `customerId` الزامی هست | پیاده‌سازی تب «استعلام کیف پول عضو» (جستجوی عضو با `customers/list` + نمایش مانده و گردش `customers/wallet`) | `09`, `07` |
| ۴ | چیدمان میزها (`groups/*`) | اسکرین اختصاصی در `926:20029` ندارد | ۱۳ endpoint کامل با وضعیت‌های `DRAFT/APPROVED/EDITING/WAITING/REVIEW`، پیشنهاد هوشمند، `smokeConflict` و `approve-preview` | ساخت صفحه/تب کامل «چیدمان میزها» با همان کامپوننت‌های دسکتاپ `1004:1973` | `04` |
| ۵ | گزارش‌های درآمد و شناخت اعضا | فقط «امروز» و «گزارش عملکرد» طراحی شده | `reports/revenue`، `insight/preferences`، `insight/participation` و `reports/performance` (با `funnel` و `matured`) موجودند | ساخت تب‌های گزارش درآمد، شناخت اعضا و قیف عملکرد در صفحه گزارش‌ها با چارت‌های موجود (`LineChart`/`BarChart`/`DonutChart`) | `01` |
| ۶ | مدیریت کاتالوگ (جغرافیا، دسته، پرسش، تخفیف، تنظیمات عددی، قوانین سامانه) | در تنظیمات فقط ۴ تب (`قوانین لغو`، `متن استرداد`، `پیام‌ها`، `دسترسی‌ها`) دیده می‌شود | ۳۳+ endpoint برای `geo/*`، `categories/*`، `questions/*`، `discounts/*`، `settings/*` و `settings/rules/*` وجود دارد | افزودن بخش‌های «پایه و کاتالوگ» (تسک `13`)، «کدهای تخفیف» (تسک `09`) و «تنظیمات و قوانین سامانه» (تسک `11`) با الگوی دسکتاپ `1004:1973` | `09`, `11`, `13` |
| ۷ | ارسال دستی اعلان و پیامک | بخش `۱۷` بیشتر مانیتورینگ و یادآورها را نشان می‌دهد | ۴ endpoint برای دو فرم مستقل `app/preview|send` و `sms/preview|send` با `confirmToken` و `requestId` + `notifications/groups` (`AUTO`/`MANUAL`) | ساخت دو فرم مستقل «ارسال اعلان» و «ارسال پیامک» با پیش‌نمایش و تأیید جداگانه کنار مانیتورینگ پیام‌ها | `12` |
| ۸ | صف مستقل KYC (`kyc/list`, `kyc/review`) | بررسی مدرک فقط داخل پروندهٔ استرداد دیده می‌شود | صف مستقل سطح ۳/۴ با قانون ۴۰۹ برای مدرک برداشت در انتظار بررسی | افزودن تب/صفحه «مدارک احراز هویت» کنار صف برداشت‌ها با نمایش باینری `kyc-files/get` | `08` |
| ۹ | افراد حاضر میزبان و پیش‌نمایش غیرفعال‌سازی | در `۰۶` فقط میزبان نشان داده شده | `hosts/persons/*` و `hosts/deactivation-preview` (`blocking`/`drafts`) وجود دارد | افزودن تب «افراد حاضر» و دیالوگ پیش‌نمایش وابستگی پیش از غیرفعال‌سازی میزبان | `05` |
| ۱۰ | نشست‌های کل سیستم و راستی‌آزمایی لاگ | در `۱۸` لیست نشست‌های `ADMIN/CUSTOMER/HOST` و `audit/verify` دیده نمی‌شود | `sessions/list|terminate|terminate-all` و `audit/verify`, `audit/history`, `audit/system-logs` وجود دارد | افزودن تب «نشست‌های فعال»، دکمه «راستی‌آزمایی» در جزئیات لاگ و تاریخچه موجودیت در تسک `14` | `14` |
| ۱۱ | پیش‌نمایش تداخل و تکثیر/تصاویر/نشانی ایونت | در ویزارد `۰۴` فقط ۴ مرحله کلی است | `events/duplicate`، `uploads/event-image/{eventId}`، `images/set-cover|delete`، `areas/schedule-address|publish-address` و `missing` در `events/preview` | پوشش کامل گالری تصاویر، زمان‌بندی/انتشار نشانی هر محدوده، چک‌لیست `missing` و تکثیر ایونت در تسک `02` | `02` |
| ۱۲ | عودت دستی و جایگزینی رزرو | در `۰۷` فقط لغو رزرو دیده می‌شود | `bookings/refund` (با `requestId`) و `bookings/replace` (`FREE`/`WALLET`) وجود دارند | افزودن اکشن‌های مجوزدار «عودت دستی» و «جایگزینی رزرو لغوشده» در جزئیات رزرو | `06` |
| ۱۳ | اصلاح پروفایل مشتری | در `۰۸`–`۰۹` فقط تعلیق/رفع تعلیق دیده می‌شود | `customers/correct-profile` (بسته پس از KYC سطح ۲) + فیلترهای `optionIds`/`questionnaire`/`participation` | افزودن دکمه «اصلاح مشخصات» (غیرفعال پس از سطح ۲) و فیلترهای پیشرفته مجوزدار در تسک `07` | `07` |
| ۱۴ | سکشن `۲۱ / راهنمای تست پروتوتایپ` (`1017:14357`) | صفحه راهنمای تعاملی برای تست پروتوتایپ Figma است | صفحه محصولی نیست | پیاده‌سازی نمی‌شود (صرفاً راهنمای طراح در Figma است) | — |
