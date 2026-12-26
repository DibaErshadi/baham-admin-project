import { describe, expect, it, vi } from 'vitest';

import { ConsoleAPI } from '@/helper/console-api/console-api';
import { Observer } from '@/helper/observer/observer';

describe('Observer', () => {
	it('notifies every subscriber with the payload', () => {
		const observer = new Observer<number>();
		const a = vi.fn();
		const b = vi.fn();

		observer.subscribe(a);
		observer.subscribe(b);
		observer.notify(7);

		expect(a).toHaveBeenCalledWith(7);
		expect(b).toHaveBeenCalledWith(7);
	});

	// Regression: `unsubscribe` dropped the result of `filter`, so nothing was ever removed.
	it('unsubscribes by reference', () => {
		const observer = new Observer();
		const cb = vi.fn();

		observer.subscribe(cb);
		observer.unsubscribe(cb);
		observer.notify();

		expect(cb).not.toHaveBeenCalled();
		expect(observer.size).toBe(0);
	});

	it('returns an unsubscribe handle from subscribe', () => {
		const observer = new Observer();
		const cb = vi.fn();

		const off = observer.subscribe(cb);
		off();
		observer.notify();

		expect(cb).not.toHaveBeenCalled();
	});

	it('tolerates unsubscribing inside a listener', () => {
		const observer = new Observer();
		const second = vi.fn();
		const first = vi.fn(() => observer.unsubscribe(second));

		observer.subscribe(first);
		observer.subscribe(second);
		observer.notify();

		expect(second).toHaveBeenCalledTimes(1);

		observer.notify();
		expect(second).toHaveBeenCalledTimes(1);
	});

	it('ignores an unknown unsubscribe and clears', () => {
		const observer = new Observer();
		observer.subscribe(vi.fn());

		expect(() => observer.unsubscribe(vi.fn())).not.toThrow();
		expect(observer.size).toBe(1);

		observer.clear();
		expect(observer.size).toBe(0);
	});

	it('getInstance returns one shared singleton', () => {
		expect(Observer.getInstance()).toBe(Observer.getInstance());
	});
});

describe('ConsoleAPI.styledLog', () => {
	it('converts camelCase config to css and skips empty values', () => {
		const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

		ConsoleAPI.styledLog('hello', { backgroundColor: 'red', color: '', borderRadius: '4px' });

		expect(spy).toHaveBeenCalledWith('%chello', 'background-color:red; border-radius:4px; ');
		spy.mockRestore();
	});

	it('logs with no config at all', () => {
		const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

		ConsoleAPI.styledLog(42);

		expect(spy).toHaveBeenCalledWith('%c42', '');
		spy.mockRestore();
	});
});
