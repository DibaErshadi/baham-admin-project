import { describe, expect, it } from 'vitest';

import * as helper from '@/helper';

/**
 * The barrel is imported by client components that also render on the server. Nothing in it may
 * touch a browser global at import time, and the browser wrappers must answer instead of throwing
 * when they are called with no DOM around.
 */
describe('helper barrel in a Node runtime', () => {
	it('imports without a window or document', () => {
		expect(typeof window).toBe('undefined');
		expect(typeof document).toBe('undefined');
		expect(Object.keys(helper).length).toBeGreaterThan(0);
	});

	it('still exports every module', () => {
		[
			'ArrayAPI',
			'CacheAPI',
			'ClipboardApi',
			'ColorThemeAPI',
			'ConsoleAPI',
			'Convert',
			'CookieAPI',
			'DateAPI',
			'DomElementAPI',
			'FileAPI',
			'GeoLocationAPI',
			'HistoryAPI',
			'IndexedDB',
			'LocalStorageAPI',
			'MathAPI',
			'MediaAPI',
			'NavigatorAPI',
			'NotificationAPI',
			'ObjectAPI',
			'Observer',
			'ServiceWorker',
			'SessionStorageAPI',
			'ShareAPI',
			'StringAPI',
			'UrlApi',
			'userAgentAPI',
			'Stack',
			'Queue',
			'LinkedList',
			'HashTable',
			'Graph',
			'Tree',
			'AVLTree',
			'prototypes',
		].forEach((name) => expect(helper).toHaveProperty(name));
	});

	it('reports every browser wrapper as unsupported', () => {
		expect(helper.CacheAPI.isSupported()).toBe(false);
		expect(helper.ClipboardApi.isSupported()).toBe(false);
		expect(helper.FileAPI.isSupported()).toBe(false);
		expect(helper.GeoLocationAPI.isSupported()).toBe(false);
		expect(helper.HistoryAPI.isSupported()).toBe(false);
		expect(helper.IndexedDB.isSupported()).toBe(false);
		expect(helper.LocalStorageAPI.isSupported()).toBe(false);
		expect(helper.MediaAPI.isSupported()).toBe(false);
		expect(helper.NotificationAPI.isSupported()).toBe(false);
		expect(helper.SessionStorageAPI.isSupported()).toBe(false);
		expect(helper.ShareAPI.isSupported()).toBe(false);
		expect(helper.ServiceWorker.isSupported()).toBe(false);
		expect(helper.userAgentAPI.isSupported()).toBe(false);
		expect(helper.NavigatorAPI.canPickContacts()).toBe(false);
	});

	// Regression: several of these read a browser global directly and threw a ReferenceError.
	it('answers instead of throwing when called on the server', async () => {
		expect(helper.CookieAPI.getAllCookies()).toEqual([]);
		expect(helper.CookieAPI.getItem('a')).toBeNull();
		expect(helper.CookieAPI.setItem({ name: 'a', value: '1' })).toBe(false);

		expect(helper.LocalStorageAPI.getItem('a')).toBeNull();
		expect(helper.LocalStorageAPI.setItem('a', '1')).toBe(false);
		expect(helper.SessionStorageAPI.getAll()).toEqual({});

		expect(helper.userAgentAPI.getOS()).toBeNull();
		expect(helper.userAgentAPI.isMobile()).toBe(false);
		expect(helper.userAgentAPI.isStandalone()).toBe(false);

		expect(helper.HistoryAPI.getStateData()).toBeNull();
		expect(helper.HistoryAPI.getLength()).toBe(0);
		expect(() => helper.HistoryAPI.pushState({ a: 1 }, '/x')).not.toThrow();
		expect(() => helper.HistoryAPI.back()).not.toThrow();

		expect(helper.NavigatorAPI.isOnline()).toBe(true);
		expect(helper.NavigatorAPI.vibrate(10)).toBe(false);
		expect(helper.NavigatorAPI.onConnectionChange(() => {})).toBeTypeOf('function');

		expect(helper.ShareAPI.canShare({ title: 'x' })).toBe(false);
		await expect(helper.ShareAPI.share({ title: 'x' })).resolves.toBe(false);
		await expect(helper.ClipboardApi.writeText('x')).resolves.toBe(false);
		await expect(helper.ClipboardApi.readText()).resolves.toBeNull();
		await expect(helper.NotificationAPI.requestPermission()).resolves.toBe('unsupported');
		await expect(helper.NotificationAPI.notif('x')).resolves.toBeNull();
		await expect(helper.NavigatorAPI.pickContacts()).resolves.toBeNull();
		await expect(helper.ServiceWorker.register()).resolves.toBeNull();
		await expect(helper.ServiceWorker.unregisterAll()).resolves.toBe(false);

		await expect(helper.GeoLocationAPI.getCurrentPosition()).rejects.toBeTruthy();
		const watch = helper.GeoLocationAPI.watch(() => {});
		expect(watch.supported).toBe(false);
		expect(() => watch.stop()).not.toThrow();

		await expect(helper.MediaAPI.getUserMedia()).rejects.toThrow('Not Support');
		expect(() => helper.MediaAPI.stopStream(null)).not.toThrow();
	});

	it('throws a clear error for the DOM-only wrapper', () => {
		expect(() => new helper.DomElementAPI('div')).toThrow(/browser-only/);
	});
});
