# امنیت، BFF و session

این سند مرز امنیتی token، session cookie، auth routeها و proxy را توضیح می‌دهد. هنگام اتصال backend، تغییر auth یا deployment آن را بخوانید.

## ۱. اصل معماری

```text
browser --same-origin /api/bff--> Node BFF --Bearer token--> backend
                ^
         sealed httpOnly cookie
```

token و backend host وارد JavaScript کلاینت نمی‌شوند. account store فقط profile امن و بدون token را نگه می‌دارد.

## ۲. محتوای session

payload مهرشده شامل token، expiry اختیاری و identity allowlist است. identity به‌صورت field-by-field ساخته می‌شود؛ profile کامل یا rest spread وارد cookie نمی‌شود.

cookie با AES-GCM seal، version و بودجهٔ اندازه محافظت می‌شود. payload نامعتبر، منقضی، ناسازگار با version یا بیش از بودجه پذیرفته نمی‌شود. expiry بسیار نزدیک کنار گذاشته می‌شود تا default TTL استفاده شود.

profile متغیر می‌تواند server-side از مسیر اختیاری profile تازه شود؛ failure این خواندن session معتبر را به anonymous تبدیل نمی‌کند.

## ۳. سه گیت auth

۱. proxy برای مسیر غیرعمومی فقط وجود cookie را پیش‌فیلتر می‌کند.

۲. server layout با باز کردن session، redirect و seed کردن profile گیت معتبر را اجرا می‌کند.

۳. `useAuthGuard` در template fallback UX برای session پایان‌یافته در صفحهٔ باز است.

proxy قادر به تشخیص اعتبار cookie نیست و نباید جای layout تصمیم بگیرد.

## ۴. auth endpointهای SAMPLE

فقط login، verify OTP، logout و session profile داخلی وجود دارند. registration و password reset حدس زده نشده‌اند.

افزودن flow session-sensitive نیازمند سه تغییر هماهنگ است:

۱. مسیر مشترک auth.

۲. endpoint client.

۳. handler در map مسیرهای ویژهٔ BFF.

guard زمان boot pairing را بررسی می‌کند. جا افتادن handler نباید باعث fallthrough و برگشت token backend به client شود.

OTP challenge قبل از پاسخ sanitize می‌شود و فقط flag و شناسهٔ challenge را عبور می‌دهد. cookie تا verification موفق ساخته نمی‌شود.

## ۵. proxy boundary

- مقصد از env سمت سرور ثابت است؛ ورودی کاربر host را تعیین نمی‌کند.
- request و response headerها با allowlist عبور می‌کنند.
- cookie backend و header `set-cookie` upstream به browser forward نمی‌شوند.
- همهٔ پاسخ‌های BFF cache policy خصوصی و no-store می‌گیرند.
- JSON و upload timeout جدا دارند؛ timeout و network failure کدهای BFF متمایز تولید می‌کنند.
- responseهای خطای خود BFF یک envelope canonical و code پایدار دارند؛ detail داخلی افشا نمی‌شود.

## ۶. rate limit و client IP

login و OTP bucket جدا دارند. client IP از انتهای trusted proxy chain خوانده می‌شود؛ مقدار hop باید مطابق deployment واقعی باشد. شمارندهٔ موجود در حافظهٔ process است و معماری برنامه آن را به‌عنوان distributed limiter معرفی نمی‌کند.

## ۷. اتصال مستقیم به بک‌اند (بدون dev mock)

ماژول `dev-mock` و حالت ورود آزمایشی حذف شده‌اند؛ تمام درخواست‌های ورود، OTP، خروج و بازسازی پروفایل از طریق BFF به `BACKEND_API_URL` ارسال می‌شوند و احراز هویت صرفاً توسط بک‌اند و نشست مهروموم‌شده انجام می‌گیرد.

## ۸. cache و service worker

navigation، RSC و API دادهٔ session-bound هستند و در service worker cache نمی‌شوند. session clear، Query cache و runtime cacheهای مرتبط را پاک می‌کند. جزئیات در [pwa.md](./pwa.md) است.

## ۹. وضعیت header و HTTPS

headerهای baseline برای content sniffing، framing، referrer، permissions، opener/resource policy و DNS prefetch فعال‌اند. CSP و HSTS در baseline فعال معرفی نمی‌شوند؛ آن‌ها به host و source allowlist واقعی HTTPS نیاز دارند.

cookie secure نیز باید فقط همراه migration تأییدشدهٔ HTTPS تغییر کند. حالت HTTP فعلی را با claim امنیتی HTTPS اشتباه نگیرید.

## ۱۰. چک‌لیست تغییر backend

- envelope پاسخ در یک adapter هماهنگ شده است.
- pathهای auth و map ویژه paired هستند.
- token extraction و OTP detection با wire واقعی سازگارند.
- identity allowlist فقط فیلد ضروری دارد.
- profile DTO به client token نمی‌دهد.
- backend env server-only است.
- تست‌های auth path، profile، session، proxy، cache و mock به‌روز مانده‌اند.

## ۱۱. اشتباهات رایج

- token در localStorage، Zustand یا response کلاینت.
- backend URL با `NEXT_PUBLIC_*`.
- blocklist کردن profile به‌جای allowlist identity.
- auth endpoint بدون special handler.
- trust کردن سمت چپ forwarding header.
- cache کردن navigation/API یا عبور upstream set-cookie.
- معرفی CSP/HSTS یا distributed rate limit به‌عنوان قابلیت فعال.

## بعد از این چه بخوانم؟

[deployment.md](./deployment.md) تنظیم production و [testing.md](./testing.md) قراردادهای امنیتی را پوشش می‌دهند.

منابع واقعی: [BFF route](../src/app/api/bff/%5B...path%5D/route.ts)، [session](../src/app/api/_lib/session.ts) و [auth profile](../src/app/api/_lib/auth-profile.ts).
