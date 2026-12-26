/**
 * In-memory stand-in for the Next `cookies()` store.
 *
 * The BFF session helpers read and write the httpOnly cookie through `next/headers`, which has no
 * request scope outside a server render. `src/tests/setup/global.ts` mocks that module onto this
 * single jar, so a test can seed a cookie, then assert on both the stored value and the attributes
 * it was written with (`maxAge` is the one that decides whether a browser would keep it at all).
 */

export type CookieOptions = {
	maxAge?: number;
	httpOnly?: boolean;
	secure?: boolean;
	sameSite?: string;
	path?: string;
};

const values = new Map<string, string>();
const options = new Map<string, CookieOptions>();

export const cookieJar = {
	/** Raw stored values, keyed by cookie name. */
	values,
	/** Attributes captured from the last `set` of each cookie. */
	options,

	reset: (): void => {
		values.clear();
		options.clear();
	},

	/** Seed a value directly, bypassing `writeSession` (tampered/legacy-cookie cases). */
	seed: (name: string, value: string): void => void values.set(name, value),

	/** The object returned by the mocked `cookies()`; only the members the BFF actually uses. */
	store: {
		get: (name: string) => (values.has(name) ? { name, value: values.get(name)! } : undefined),
		set: (name: string, value: string, attrs: CookieOptions = {}) => {
			values.set(name, value);
			options.set(name, attrs);
		},
		delete: (name: string) => {
			values.delete(name);
			options.delete(name);
		},
	},
};
