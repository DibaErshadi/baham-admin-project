export const config = {
	timeout: 30000,
	// File bodies are orders of magnitude larger than a JSON call; the shared timeout would abort a
	// legitimate upload on a slow connection.
	uploadTimeout: 180000,
	// Same-origin BFF proxy (`src/app/api/bff/[...path]`) — it attaches the Bearer token
	// server-side from the httpOnly cookie. The real backend host lives in `BACKEND_API_URL`
	// (server-only), never in the client bundle.
	baseURL: '/api/bff',
	headers: {
		'Content-Type': 'application/json',
	},

	errorMessages: {
		// --- 4xx Client Errors ---
		400: 'درخواست نامعتبر است.',
		401: 'احراز هویت نامعتبر است',
		402: 'پرداخت مورد نیاز است.',
		403: 'دسترسی مجاز نیست.',
		404: 'منبع مورد نظر یافت نشد.',
		405: 'روش درخواست پشتیبانی نمی‌شود.',
		406: 'فرمت درخواست پذیرفته نیست.',
		408: 'درخواست شما زمان‌بر شد. دوباره تلاش کنید.',
		409: 'تراکنش در تعارض است.',
		410: 'منبع دیگر موجود نیست.',
		411: 'طول درخواست مشخص نشده است.',
		412: 'پیش‌شرط‌ها برآورده نشد.',
		413: 'محتوای درخواست بسیار بزرگ است.',
		414: 'نشانی درخواست بسیار طولانی است.',
		415: 'نوع رسانهٔ درخواست پشتیبانی نمی‌شود.',
		419: 'نشانی URL منقضی شده است.',
		422: 'دادهٔ موجود قابل پردازش نیست.',
		429: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً بعداً تلاش کنید.',

		// --- 5xx Server Errors ---
		500: 'خطای داخلی سرور. لطفاً بعداً تلاش کنید.',
		501: 'عملیات پشتیبانی نمی‌شود.',
		502: 'خطا در ارتباط با سرور واسطه.',
		503: 'سرویس در دسترس نیست. لطفاً بعداً تلاش کنید.',
		504: 'پاسخ از سرور دریافت نشد (Timeout).',
		505: 'نسخهٔ پروتکل پشتیبانی نمی‌شود.',
		507: 'فضای ذخیره‌سازی کافی نیست.',
		511: 'احراز هویت شبکه مورد نیاز است.',

		// --- Network / Fetch Errors ---
		ETIMEDOUT: 'درخواست لغو شد (زمان پاسخ طولانی بود).',
		ECONNABORTED: 'درخواست لغو شد (زمان پاسخ طولانی بود).',
		ERR_NETWORK: 'خطای شبکه — اتصال خود را بررسی کنید.',
		ERR_BAD_REQUEST: 'ارسال داده‌ها نامعتبر بود.',
		ERR_BAD_RESPONSE: 'پاسخ از سرور نامعتبر است.',
		ERR_CANCELED: 'درخواست توسط کاربر لغو شد.',

		// --- Fallback / Other ---
		other: 'خطایی رخ داد. لطفاً بعداً تلاش کنید.',
	},
};

/** Same-origin BFF URL for public backend files (`GET /api/v1/files/{fileId}`). */
export const publicFileUrl = (fileId: string): string => `${config.baseURL}/api/v1/files/${encodeURIComponent(fileId)}`;
