// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ClipboardApi } from '@/helper/clipboard-api/clipboard-api';
import { DomElementAPI } from '@/helper/dom-element-api/dom-element-api';
import { FileAPI } from '@/helper/file-api/file-api';
import { GeoLocationAPI } from '@/helper/geo-location-api/geo-location-api';
import { HistoryAPI } from '@/helper/history-api/history-api';
import { MediaAPI } from '@/helper/media-api/media-api';
import { NavigatorAPI } from '@/helper/navigator-api/navigator-api';
import { NotificationAPI } from '@/helper/notification-api/notification-api';
import { ServiceWorker } from '@/helper/service-worker/service-worker';
import { ShareAPI } from '@/helper/share-api/share-api';
import { userAgentAPI } from '@/helper/user-agent-api/user-agent-api';

const stubNavigator = (patch: Record<string, unknown>) => {
	Object.entries(patch).forEach(([key, value]) => {
		Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
	});
};

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('ClipboardApi', () => {
	it('copies through the async clipboard', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		stubNavigator({ clipboard: { writeText, readText: vi.fn().mockResolvedValue('from clipboard') } });

		await expect(ClipboardApi.writeText('hi')).resolves.toBe(true);
		expect(writeText).toHaveBeenCalledWith('hi');
		await expect(ClipboardApi.readText()).resolves.toBe('from clipboard');
	});

	// Regression: the execCommand fallback ignored its result and always reported success.
	it('falls back to execCommand and reports its result', async () => {
		stubNavigator({ clipboard: undefined });
		const exec = vi.fn().mockReturnValue(false);
		Object.defineProperty(document, 'execCommand', { value: exec, configurable: true });

		await expect(ClipboardApi.writeText('hi')).resolves.toBe(false);
		expect(exec).toHaveBeenCalledWith('copy');
		expect(document.querySelectorAll('textarea')).toHaveLength(0);

		exec.mockReturnValue(true);
		await expect(ClipboardApi.writeText('hi')).resolves.toBe(true);
	});

	it('falls back when the async clipboard rejects', async () => {
		stubNavigator({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
		Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(true), configurable: true });

		await expect(ClipboardApi.writeText('hi')).resolves.toBe(true);
	});

	it('returns null when the clipboard cannot be read', async () => {
		stubNavigator({ clipboard: undefined });
		await expect(ClipboardApi.readText()).resolves.toBeNull();
	});
});

describe('ShareAPI', () => {
	it('shares when the API accepts the data', async () => {
		const share = vi.fn().mockResolvedValue(undefined);
		stubNavigator({ share, canShare: () => true });

		await expect(ShareAPI.share({ title: 'x' })).resolves.toBe(true);
		expect(ShareAPI.isSupported()).toBe(true);
	});

	// Regression: after resolving `false` the old code still called `navigator.share` and threw.
	it('reports false without throwing when sharing is unavailable', async () => {
		stubNavigator({ share: undefined, canShare: undefined });

		await expect(ShareAPI.share({ title: 'x' })).resolves.toBe(false);
		expect(ShareAPI.canShare({ title: 'x' })).toBe(false);
	});

	it('reports false for a dismissed or failed share', async () => {
		stubNavigator({ share: vi.fn().mockRejectedValue(new Error('AbortError')), canShare: () => true });

		await expect(ShareAPI.share({ title: 'x' })).resolves.toBe(false);
	});

	it('reports false without data', async () => {
		stubNavigator({ share: vi.fn(), canShare: () => true });

		await expect(ShareAPI.share()).resolves.toBe(false);
	});
});

describe('NotificationAPI', () => {
	const stubNotification = (permission: NotificationPermission, request?: () => Promise<NotificationPermission>) => {
		const ctor = vi.fn() as unknown as typeof Notification;
		Object.assign(ctor, { permission, requestPermission: request ?? vi.fn().mockResolvedValue(permission) });
		vi.stubGlobal('Notification', ctor);
		return ctor;
	};

	it('short-circuits when permission is already granted', async () => {
		const ctor = stubNotification('granted');

		await expect(NotificationAPI.requestPermission()).resolves.toBe('granted');
		await expect(NotificationAPI.notif('hi')).resolves.toBeTruthy();
		expect(ctor).toHaveBeenCalledWith('hi', undefined);
	});

	it('asks for permission and reports a denial', async () => {
		stubNotification('denied', vi.fn().mockResolvedValue('denied'));

		await expect(NotificationAPI.requestPermission()).resolves.toBe('denied');
		await expect(NotificationAPI.notif('hi')).resolves.toBeNull();
	});

	it('reports an error when the request itself fails', async () => {
		stubNotification('default', vi.fn().mockRejectedValue(new Error('boom')));

		await expect(NotificationAPI.requestPermission()).resolves.toBe('error');
	});

	// Regression: `typeof window === undefined` never matched, so this path was unreachable.
	it('reports unsupported when the API is missing', async () => {
		expect(NotificationAPI.isSupported()).toBe(false);
		await expect(NotificationAPI.requestPermission()).resolves.toBe('unsupported');
		await expect(NotificationAPI.notif('hi')).resolves.toBeNull();
	});
});

describe('GeoLocationAPI', () => {
	const position = { coords: { latitude: 1, longitude: 2 } } as GeolocationPosition;

	it('resolves the current position', async () => {
		stubNavigator({
			geolocation: {
				getCurrentPosition: (ok: (p: GeolocationPosition) => void) => ok(position),
				watchPosition: vi.fn(),
				clearWatch: vi.fn(),
			},
		});

		await expect(GeoLocationAPI.getCurrentPosition()).resolves.toBe(position);
	});

	it('rejects when geolocation is unavailable', async () => {
		stubNavigator({ geolocation: undefined });

		await expect(GeoLocationAPI.getCurrentPosition()).rejects.toContain('Not Support');
	});

	// Regression: a promise settles once, so only the first fix was ever delivered.
	it('watch delivers every update and stops cleanly', () => {
		const listener: { emit?: (p: GeolocationPosition) => void } = {};
		const clearWatch = vi.fn();

		stubNavigator({
			geolocation: {
				getCurrentPosition: vi.fn(),
				watchPosition: (ok: (p: GeolocationPosition) => void) => {
					listener.emit = ok;
					return 42;
				},
				clearWatch,
			},
		});

		const onPosition = vi.fn();
		const handle = GeoLocationAPI.watch(onPosition);

		listener.emit?.(position);
		listener.emit?.(position);
		expect(onPosition).toHaveBeenCalledTimes(2);
		expect(handle.supported).toBe(true);

		handle.stop();
		expect(clearWatch).toHaveBeenCalledWith(42);
	});

	it('watch reports unsupported through the error callback', () => {
		stubNavigator({ geolocation: undefined });
		const onError = vi.fn();

		const handle = GeoLocationAPI.watch(vi.fn(), onError);

		expect(handle.supported).toBe(false);
		expect(onError).toHaveBeenCalled();
	});

	it('the deprecated watchPosition resolves once and releases the watch', async () => {
		const clearWatch = vi.fn();
		stubNavigator({
			geolocation: {
				getCurrentPosition: vi.fn(),
				watchPosition: (ok: (p: GeolocationPosition) => void) => {
					setTimeout(() => ok(position), 0);
					return 7;
				},
				clearWatch,
			},
		});

		await expect(GeoLocationAPI.watchPosition()).resolves.toBe(position);
		expect(clearWatch).toHaveBeenCalledWith(7);
	});
});

describe('MediaAPI', () => {
	const track = () => ({ stop: vi.fn() });

	it('resolves a stream', async () => {
		const stream = { getTracks: () => [track()] } as unknown as MediaStream;
		stubNavigator({ mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });

		await expect(MediaAPI.getUserMedia()).resolves.toBe(stream);
	});

	it('rejects with an Error, not a string', async () => {
		stubNavigator({ mediaDevices: undefined });

		await expect(MediaAPI.getUserMedia()).rejects.toBeInstanceOf(Error);
		await expect(MediaAPI.getDisplayMedia()).rejects.toBeInstanceOf(Error);
	});

	// Regression: a MediaRecorder failure left the camera stream running with no handle to it.
	it('stops the stream when the recorder cannot be created', async () => {
		const stopped = track();
		const stream = { getTracks: () => [stopped] } as unknown as MediaStream;
		stubNavigator({ mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
		vi.stubGlobal(
			'MediaRecorder',
			class {
				constructor() {
					throw new Error('unsupported mimeType');
				}
			},
		);

		await expect(MediaAPI.recordMedia()).rejects.toThrow('unsupported mimeType');
		expect(stopped.stop).toHaveBeenCalled();
	});

	it('stopStream stops every track and tolerates nothing', () => {
		const a = track();
		const b = track();
		MediaAPI.stopStream({ getTracks: () => [a, b] } as unknown as MediaStream);

		expect(a.stop).toHaveBeenCalled();
		expect(b.stop).toHaveBeenCalled();
		expect(() => MediaAPI.stopStream(undefined)).not.toThrow();
	});
});

describe('HistoryAPI', () => {
	it('pushes and replaces state', () => {
		HistoryAPI.pushState({ step: 1 }, '/a');
		expect(HistoryAPI.getStateData()).toEqual({ step: 1 });

		HistoryAPI.replaceState({ step: 2 }, '/a');
		expect(HistoryAPI.getStateData()).toEqual({ step: 2 });
		expect(HistoryAPI.getLength()).toBeGreaterThan(0);
	});

	it('restores the previous scrollRestoration', () => {
		history.scrollRestoration = 'auto';
		HistoryAPI.pushState({}, '/b', 'manual');

		expect(history.scrollRestoration).toBe('auto');
	});

	it('back and forward never throw', () => {
		expect(() => HistoryAPI.back()).not.toThrow();
		expect(() => HistoryAPI.forward()).not.toThrow();
	});
});

describe('NavigatorAPI', () => {
	it('picks contacts when supported', async () => {
		const select = vi.fn().mockResolvedValue([{ name: ['A'] }]);
		stubNavigator({ contacts: { select } });

		expect(NavigatorAPI.canPickContacts()).toBe(true);
		await expect(NavigatorAPI.pickContacts()).resolves.toEqual([{ name: ['A'] }]);
		expect(select).toHaveBeenCalledWith(['name', 'tel', 'email'], { multiple: true });
	});

	it('returns null when the picker is missing or rejects', async () => {
		stubNavigator({ contacts: undefined });
		await expect(NavigatorAPI.pickContacts()).resolves.toBeNull();

		stubNavigator({ contacts: { select: vi.fn().mockRejectedValue(new Error('denied')) } });
		await expect(NavigatorAPI.pickContacts()).resolves.toBeNull();
	});

	it('tracks connectivity and unsubscribes', () => {
		const cb = vi.fn();
		const off = NavigatorAPI.onConnectionChange(cb);

		window.dispatchEvent(new Event('offline'));
		window.dispatchEvent(new Event('online'));
		expect(cb.mock.calls).toEqual([[false], [true]]);

		off();
		window.dispatchEvent(new Event('offline'));
		expect(cb).toHaveBeenCalledTimes(2);
	});

	it('vibrates only when supported', () => {
		stubNavigator({ vibrate: undefined });
		expect(NavigatorAPI.vibrate(10)).toBe(false);

		stubNavigator({ vibrate: vi.fn().mockReturnValue(true) });
		expect(NavigatorAPI.vibrate(10)).toBe(true);
	});
});

describe('userAgentAPI', () => {
	it('detects the platform', () => {
		stubNavigator({ platform: 'MacIntel', userAgent: 'Mozilla/5.0' });
		expect(userAgentAPI.getOS()).toBe('MacOS');

		stubNavigator({ platform: 'iPhone' });
		expect(userAgentAPI.getOS()).toBe('IOS');

		stubNavigator({ platform: 'Win32' });
		expect(userAgentAPI.getOS()).toBe('Windows');

		stubNavigator({ platform: 'unknown', userAgent: 'Linux; Android 14' });
		expect(userAgentAPI.getOS()).toBe('Android');

		stubNavigator({ platform: 'Linux x86_64', userAgent: 'Mozilla/5.0' });
		expect(userAgentAPI.getOS()).toBe('Linux');

		stubNavigator({ platform: 'Nintendo', userAgent: 'Mozilla/5.0' });
		expect(userAgentAPI.getOS()).toBeNull();
	});

	it('detects mobile user agents', () => {
		stubNavigator({ userAgent: 'iPhone; CPU iPhone OS' });
		expect(userAgentAPI.isMobile()).toBe(true);

		stubNavigator({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)' });
		expect(userAgentAPI.isMobile()).toBe(false);
	});

	it('reads the language and user agent', () => {
		stubNavigator({ language: 'fa-IR', userAgent: 'UA' });

		expect(userAgentAPI.getLanguage()).toBe('fa-IR');
		expect(userAgentAPI.getUserAgent()).toBe('UA');
	});
});

describe('FileAPI', () => {
	it('reads a file as text, data URL and base64', async () => {
		const file = new File(['hi'], 'a.txt', { type: 'text/plain' });

		await expect(FileAPI._readFile(file, 'text')).resolves.toBe('hi');
		await expect(FileAPI._readFile(file, 'dataURL')).resolves.toContain('base64,');
		await expect(FileAPI._readFile(file, 'base64')).resolves.toBe(btoa('hi'));
	});

	// Regression: an unknown mode (and a read error) left the promise pending forever.
	it('always settles', async () => {
		const file = new File(['hi'], 'a.txt');

		await expect(FileAPI._readFile(file, 'nope' as 'text')).resolves.toBe('');
		await expect(FileAPI._readFile(null as unknown as Blob)).resolves.toBe('');
	});

	it('trims and rebuilds a data URL without an extra slash', () => {
		expect(FileAPI._trimDataUlrToBase64('data:image/svg+xml;base64,QUJD')).toBe('QUJD');
		expect(FileAPI._trimBase64ToDataUrl('QUJD', 'text/plain')).toBe('data:text/plain;base64,QUJD');
	});

	// Regression: the object URL was revoked in the same tick, before the browser read it.
	it('keeps the object URL alive and hands back a revoke handle', () => {
		const created: string[] = [];
		const revoked: string[] = [];
		vi.stubGlobal('URL', {
			...URL,
			createObjectURL: (blob: Blob) => {
				const url = `blob:${created.length}${blob.size}`;
				created.push(url);
				return url;
			},
			revokeObjectURL: (url: string) => revoked.push(url),
		});

		const handle = FileAPI._downloadFile(new File(['x'], 'a.txt'), 'b.txt');

		expect(handle.url).toBe(created[0]);
		expect(revoked).toEqual([]);

		handle.revoke();
		expect(revoked).toEqual([handle.url]);
	});

	it('CreateFile wraps a real File', async () => {
		const created = new FileAPI.CreateFile(['hi'], 'a.txt', { type: 'text/plain' });

		expect(created.file.name).toBe('a.txt');
		await expect(created.readFile('text')).resolves.toBe('hi');
	});
});

describe('DomElementAPI', () => {
	it('creates an element and sets properties', () => {
		const api = new DomElementAPI('div');
		api.setProperties({
			id: 'box',
			className: 'a b',
			styles: { color: 'red' },
			attributes: { 'data-x': '1' },
		});

		expect(api.element.id).toBe('box');
		expect(api.element.className).toBe('a b');
		expect(api.element.style.color).toBe('red');
		expect(api.element.getAttribute('data-x')).toBe('1');
	});

	it('adds, toggles and removes class names', () => {
		const api = new DomElementAPI('span');

		api.addClassname('a b');
		api.toggleClassname('b c');
		api.removeClassname('a');

		expect(api.element.className).toBe('c');
	});

	it('mounts and unmounts', () => {
		const api = new DomElementAPI('p').mount();
		expect(document.body.contains(api.element)).toBe(true);

		api.unmount();
		expect(document.body.contains(api.element)).toBe(false);
	});

	it('wraps an existing element', () => {
		const element = document.createElement('a');
		expect(DomElementAPI.from(element).element).toBe(element);
	});
});

describe('ServiceWorker', () => {
	it('reports unsupported when the browser has no service worker', async () => {
		// `isSupported` uses `'serviceWorker' in navigator`, so the key has to be gone, not undefined.
		Reflect.deleteProperty(navigator, 'serviceWorker');

		expect(ServiceWorker.isSupported()).toBe(false);
		await expect(ServiceWorker.register()).resolves.toBeNull();
		await expect(ServiceWorker.get()).resolves.toBeUndefined();
		await expect(ServiceWorker.checkForUpdates()).resolves.toBeNull();
	});

	it('registers once and reports failures', async () => {
		const registration = { scope: '/', addEventListener: vi.fn(), update: vi.fn() };
		const register = vi.fn().mockResolvedValue(registration);
		stubNavigator({ serviceWorker: { register, getRegistration: vi.fn().mockResolvedValue(registration) } });

		const onSuccess = vi.fn();
		await expect(ServiceWorker.register('/sw.js', { scope: '/' }, { onSuccess })).resolves.toBe(registration);
		expect(onSuccess).toHaveBeenCalledWith(registration);

		// A second call must not register again.
		await ServiceWorker.register();
		expect(register).toHaveBeenCalledTimes(1);
	});
});
