import { describe, expect, it, vi } from 'vitest';

import { FALLBACK_URL, UrlApi } from '@/helper/url-api/url-api';

describe('UrlApi construction', () => {
	// Regression: the field initializer read `location` directly, which is a ReferenceError
	// (not `undefined`) in Node — optional chaining does not save it.
	it('constructs without a browser location', () => {
		expect(typeof location).toBe('undefined');
		expect(new UrlApi().url.href).toBe(`${FALLBACK_URL}/`);
	});

	it('uses the given url', () => {
		expect(new UrlApi('https://site.dev/a?b=1').url.pathname).toBe('/a');
	});
});

describe('UrlApi.getProperties', () => {
	const api = new UrlApi('https://user:pw@site.dev:8080/a/b?x=1&y=hello%20world#frag');

	it('exposes the URL members', () => {
		const props = api.getProperties();

		expect(props).toMatchObject({
			hostname: 'site.dev',
			port: '8080',
			pathname: '/a/b',
			hash: '#frag',
			protocol: 'https:',
			username: 'user',
		});
	});

	// Regression: the manual `&`/`=` split returned still-encoded values.
	it('decodes query values', () => {
		expect(api.getProperties().query).toEqual({ x: '1', y: 'hello world' });
	});

	it('keeps a value that contains "="', () => {
		const props = new UrlApi('https://site.dev/?token=a%3Db').getProperties();
		expect(props.query.token).toBe('a=b');
	});

	it('splits the pathname into params', () => {
		expect(api.getProperties().params).toEqual(['a', 'b']);
		expect(new UrlApi('https://site.dev/').getProperties().params).toEqual([]);
	});

	it('falls back to the default port for the scheme', () => {
		expect(new UrlApi('https://site.dev/').getProperties().port).toBe('443');
		expect(new UrlApi('http://site.dev/').getProperties().port).toBe('80');
	});
});

describe('UrlApi.setProperties / removeProperties', () => {
	it('sets query parameters', () => {
		const api = new UrlApi('https://site.dev/?a=1');
		api.setProperties({ query: { a: '2', b: '3' } });

		expect(api.url.search).toBe('?a=2&b=3');
	});

	it('sets writable URL members', () => {
		const api = new UrlApi('https://site.dev/a');
		api.setProperties({ pathname: '/b', hash: '#h' });

		expect(api.url.pathname).toBe('/b');
		expect(api.url.hash).toBe('#h');
	});

	// Regression: any runtime key was written straight onto the URL object.
	it('ignores unknown and read-only keys', () => {
		const api = new UrlApi('https://site.dev/');
		api.setProperties({ origin: 'https://evil.dev', toString: 'x' } as never);

		expect(api.url.origin).toBe('https://site.dev');
		expect(typeof api.url.toString).toBe('function');
	});

	it('removes query parameters', () => {
		const api = new UrlApi('https://site.dev/?a=1&b=2');
		api.removeProperties({ query: ['a'] });

		expect(api.url.search).toBe('?b=2');
		expect(() => api.removeProperties({})).not.toThrow();
	});
});

describe('UrlApi statics', () => {
	it('getLastQueryValue picks the last of an array', () => {
		expect(UrlApi.getLastQueryValue(['a', 'b'])).toBe('b');
		expect(UrlApi.getLastQueryValue('a')).toBe('a');
		expect(UrlApi.getLastQueryValue(undefined)).toBe('');
		expect(UrlApi.getLastQueryValue([])).toBe('');
	});

	it('objToQuery encodes and skips nullish values', () => {
		expect(UrlApi.objToQuery({ a: 1, b: 'x y', c: null, d: undefined })).toBe('a=1&b=x%20y');
		expect(UrlApi.objToQuery({})).toBe('');
	});

	it('insertQuery appends only when there is a query', () => {
		expect(UrlApi.insertQuery('/p', { a: 1 })).toBe('/p?a=1');
		expect(UrlApi.insertQuery('/p', {})).toBe('/p');
	});

	it('pushQuery hands the handler the updated url', () => {
		const handler = vi.fn();
		UrlApi.pushQuery(handler, 'tab', 'two', true, 'https://site.dev/p?tab=one');

		const [url, as, options] = handler.mock.calls[0] as [URL, undefined, { scroll: boolean }];
		expect(url.searchParams.get('tab')).toBe('two');
		expect(as).toBeUndefined();
		expect(options).toEqual({ scroll: true });
	});

	it('pushQuery is a no-op without a handler', () => {
		expect(() => UrlApi.pushQuery(undefined as never, 'a', 'b')).not.toThrow();
	});
});
