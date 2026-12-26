export type CookieOptions = {
	name: string;
	value: string | number;
	maxAge?: number; // second
	expire?: number | string | Date | null;
	path?: string;
	domain?: string;
	secure?: boolean; // just in https protocol
	httpOnly?: boolean; // not access by frontend
	sameSite?: 'none' | 'lax' | 'strict';
};

/** Attributes a delete has to repeat: a cookie is only replaced when path and domain match. */
export type CookieScope = Pick<CookieOptions, 'path' | 'domain' | 'secure' | 'sameSite'>;

const isBrowser = (): boolean => typeof document !== 'undefined';

const toExpiryDate = (expire: number | string | Date | null | undefined): Date | null => {
	if (expire === null || expire === undefined || expire === '') return null;

	const date = expire instanceof Date ? expire : new Date(expire);
	return Number.isNaN(date.getTime()) ? null : date;
};

export class CookieAPI {
	/** `[]` during SSR — `document.cookie` does not exist there. */
	static getAllCookies = (): { name: string; value: string }[] => {
		if (!isBrowser()) return [];

		return (document.cookie || '')
			.split(';')
			.map((pair) => pair.trim())
			.filter(Boolean)
			.map((pair) => {
				// Split on the *first* `=` only: a base64 or sealed value legitimately contains more.
				const separator = pair.indexOf('=');
				const name = separator === -1 ? pair : pair.slice(0, separator);
				const value = separator === -1 ? '' : pair.slice(separator + 1);

				return { name: decodeURIComponent(name), value: decodeURIComponent(value) };
			});
	};

	/**
	 * Write a cookie. `httpOnly` is deliberately not read: a browser cannot set it via
	 * `document.cookie` — only a server `Set-Cookie` header can (the BFF does exactly that
	 * for the session).
	 * @throws {TypeError} when `expire` is given but not a valid date.
	 */
	static setItem = (options: CookieOptions): boolean => {
		const { name, value, maxAge, expire, path, domain, secure, sameSite } = options || {};

		if (!name) throw new TypeError('[CookieAPI.setItem] "name" is required');

		const expiryDate = toExpiryDate(expire);
		// The old guard was inverted: it logged an error exactly when the date was valid.
		if (expire !== null && expire !== undefined && expire !== '' && !expiryDate)
			throw new TypeError("[CookieAPI.setItem] 'expire' is not a valid date");

		if (!isBrowser()) return false;

		const sections = [
			`${encodeURIComponent(name)}=${encodeURIComponent(String(value ?? ''))}`,
			typeof maxAge === 'number' && Number.isFinite(maxAge) ? `Max-Age=${Math.trunc(maxAge)}` : '',
			expiryDate ? `Expires=${expiryDate.toUTCString()}` : '',
			path ? `Path=${path}` : '',
			domain ? `Domain=${domain}` : '',
			secure ? 'Secure' : '',
			sameSite ? `SameSite=${sameSite}` : '',
		].filter(Boolean);

		// biome-ignore lint/suspicious/noDocumentCookie: This browser-only API deliberately manages non-httpOnly cookies.
		document.cookie = `${sections.join('; ')};`;
		return true;
	};

	static getItem = (name: string = ''): { name: string; value: string } | null => {
		const cookies = this.getAllCookies();
		const findedItem = cookies.find((cookie) => cookie?.name === name);

		return findedItem ? findedItem : null;
	};

	static has = (name: string = ''): boolean => this.getItem(name) !== null;

	/**
	 * Expire a cookie. Pass the same `path`/`domain` it was written with — the browser keys
	 * cookies on those, so a mismatched delete silently leaves the cookie in place.
	 */
	static deleteItem = (name: string = '', scope: CookieScope = {}) => {
		this.setItem({ name, value: '', maxAge: 0, expire: new Date(0), ...scope });
	};
}
