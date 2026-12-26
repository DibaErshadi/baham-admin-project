# فارسی، RTL، ارقام و تقویم جلالی

این سند قراردادهای زبان و جهت، font، دادهٔ متنی و تاریخ را پوشش می‌دهد. هنگام ساخت UI فارسی یا نمایش دادهٔ LTR آن را بخوانید.

## ۱. تنظیم ریشه

root document دارای `lang='fa'` و `dir='rtl'` است. font پیش‌فرض Iran Sans با `next/font/local` و display swap بارگذاری می‌شود. component نباید این تنظیم‌ها را دوباره تعریف کند.

fontهای محلی دیگر در assets موجودند، اما افزودن font به UI نیازمند ثبت صریح و دلیل محصولی است.

## ۲. layout منطقی

از utilityهای منطقی و flex/grid استفاده کنید و موقعیت را بر اساس «شروع/پایان» طراحی کنید. برای icon یا ترتیب visual، RTL را در هر component با transform حدسی اصلاح نکنید.

دادهٔ ذاتاً LTR مانند کد، شناسه، URL یا شمارهٔ فنی را در یک container کوتاه با direction مناسب نمایش دهید تا bidi جملهٔ فارسی را نشکند.

```tsx
<span dir='ltr' className='font-mono text-sm text-text-secondary'>PRD-1042</span>
```

## ۳. یکسان‌سازی متن و رقم

```ts
import { Convert } from '@/helper';

const phone = Convert.faDigitToEn('۰۹۱۲۱۲۳۴۵۶۷');
const name = Convert.arabicCharToFa('علي');
const amount = Convert.addThousandSeparator('1250000');
```

قبل از ارسال داده‌ای که backend رقم انگلیسی می‌خواهد، مقدار را normalize کنید. متن اصلی wire contract را خودسرانه ترجمه یا rename نکنید.

## ۴. تقویم جلالی

`DateAPI` تبدیل جلالی/میلادی را با محاسبهٔ داخلی و بدون date dependency انجام می‌دهد.

```ts
import { DateAPI } from '@/helper';

const label = DateAPI.toJalaliDate(new Date());
const value = DateAPI.parseJalali('1405/05/28');
const end = DateAPI.endOfDayTimestamp(value ?? new Date());
```

`PrimaryCalendar`، datepickerها و `DateTime` لایهٔ UI همین قراردادند. جدول ماه و روز در prototypes یک خانه دارد و نباید کپی شود.

## ۵. نگارش Markdown و UI

- اصطلاحات فنی جاافتاده مانند component، endpoint، query و mutation انگلیسی می‌مانند.
- مسیر، command و identifier در backtick نوشته می‌شود.
- جمله‌های دارای چند identifier کوتاه نگه داشته می‌شوند.
- جدول عریض و code مخلوط با فارسی تولید نکنید.
- پیام خطا باید واضح و قابل فهم باشد و فقط با رنگ منتقل نشود.

## ۶. accessibility فارسی

line-heightهای theme برای glyphهای فارسی تنظیم شده‌اند. zoom مرورگر فعال می‌ماند. label، focus و keyboard behavior مستقل از جهت باید درست باشند.

## ۷. اشتباهات رایج

- `dir='rtl'` تکراری روی همهٔ componentها.
- چسباندن مسیر و identifierهای متعدد داخل جملهٔ بلند فارسی.
- استفاده از رقم فارسی برای payload عددی backend بدون normalize.
- نصب date package موازی یا استفاده از `toLocaleDateString` برای parse جلالی.
- کپی جدول ماه و روز.
- hardcode کردن line-height کنار type scale.

## بعد از این چه بخوانم؟

[helpers.md](./helpers.md) APIهای تبدیل و [styles.md](./styles.md) typography را کامل می‌کنند.

منابع واقعی: [root layout](../src/app/layout.tsx)، [font محلی](../src/assets/fonts/local-fonts.ts) و [تقویم جلالی](../src/helper/date-api/jalali-calendar.ts).
