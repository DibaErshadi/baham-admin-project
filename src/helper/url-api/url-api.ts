type URLPrimitiveType = {
	host: string;
	pathname: string;
	hostname: string;
	port: string;
	href: string;
	search: string;
	hash: string;
	origin: string;
	username: string;
	password: string;
	protocol: string;
};

type Query = { [key: string]: string };
type Params = string[];

/** `origin` is read-only on `URL`; writing it silently does nothing, so it is not accepted. */
const WRITABLE_KEYS = [
	'host',
	'pathname',
	'hostname',
	'port',
	'href',
	'search',
	'hash',
	'username',
	'password',
	'protocol',
] as const;

type WritableKey = (typeof WRITABLE_KEYS)[number];

const isWritableKey = (key: string): key is WritableKey => (WRITABLE_KEYS as readonly string[]).includes(key);

/** Placeholder base used when there is no `location` — i.e. during SSR. */
export const FALLBACK_URL = 'https://example.com';

/** `location.href` in a browser, the placeholder otherwise. Never throws on the server. */
const currentHref = (): string => (typeof location === 'undefined' ? FALLBACK_URL : location.href);

export class UrlApi {
	url: URL;

	constructor(url?: string) {
		this.url = new URL(url || currentHref());
	}

	getProperties = () => {
		const { host, pathname, hostname, port, href, search, hash, origin, username, password, protocol, searchParams } =
			this.url;

		// Built from `searchParams` so values arrive percent-decoded; a manual `&`/`=` split
		// returned raw, still-encoded values and broke on any `=` inside a value.
		const query: Query = {};
		searchParams.forEach((value, key) => {
			query[key] = value;
		});

		const params = pathname.split('/').reduce((result: Params, current) => {
			if (current) result.push(current);
			return result;
		}, []);

		return {
			host,
			pathname,
			hostname,
			port: port || (protocol === 'http:' && '80') || (protocol === 'https:' && '443') || '',
			href,
			search,
			hash,
			origin,
			username,
			password,
			protocol,
			query,
			params,
			searchParams,
		};
	};

	/** Write URL members and/or query parameters. Unknown or read-only keys are ignored. */
	setProperties = (property: Partial<URLPrimitiveType> & { query?: Query } = {}) => {
		Object.entries(property).forEach(([propertyKey, propertyValue]) => {
			if (propertyKey === 'query') {
				Object.entries((propertyValue as Query) || {}).forEach(([queryKey, queryValue]) => {
					this.url.searchParams.set(queryKey, queryValue);
				});
				return;
			}

			if (!isWritableKey(propertyKey)) return;
			this.url[propertyKey] = String(propertyValue ?? '');
		});
	};

	removeProperties = (property: { query?: string[] }) => {
		(property?.query || []).forEach((queryKey) => {
			this.url.searchParams.delete(queryKey);
		});
	};

	toString = () => this.url.toString();

	static getLastQueryValue = (queryValues: string | string[] | undefined) => {
		return Array.isArray(queryValues) ? queryValues[queryValues.length - 1] || '' : queryValues || '';
	};

	static pushQuery = (
		handler: (url: URL, as: URL | undefined, options: Record<string, unknown>) => unknown,
		queryName: string,
		queryValue: string,
		scroll?: boolean,
		location?: string,
	) => {
		if (!handler) return;

		const Url = new UrlApi(location || currentHref());
		Url.setProperties({ query: { [queryName]: queryValue } });
		handler(Url.url, undefined, { scroll: scroll || false });
	};

	static objToQuery = (obj: Record<string, unknown>): string =>
		Object.entries(obj)
			.filter(([, v]) => v !== null && v !== undefined)
			.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
			.join('&');

	static insertQuery = (url: string, query: Record<string, unknown>): string => {
		const q = this.objToQuery(query);
		return q ? `${url}?${q}` : url;
	};
}
