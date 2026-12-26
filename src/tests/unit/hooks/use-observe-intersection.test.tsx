// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useObserveIntersection } from '@/hooks';

describe('useObserveIntersection', () => {
	let constructed = 0;
	let disconnected = 0;

	beforeEach(() => {
		constructed = 0;
		disconnected = 0;

		class StubObserver {
			constructor() {
				constructed += 1;
			}
			observe() {}
			unobserve() {}
			disconnect() {
				disconnected += 1;
			}
			takeRecords() {
				return [];
			}
		}

		vi.stubGlobal('IntersectionObserver', StubObserver);
	});

	afterEach(() => vi.unstubAllGlobals());

	// The options object and its `threshold` array are written inline at the call site, so depending on
	// their identity tore the observer down and rebuilt it on every render of the consumer.
	it('builds one observer across renders despite an inline options object', () => {
		const ref = { current: document.createElement('div') };
		const { rerender } = renderHook(() => useObserveIntersection(ref, { threshold: [0, 0.5, 1] }));

		rerender();
		rerender();

		expect(constructed).toBe(1);
		expect(disconnected).toBe(0);
	});

	it('rebuilds when the threshold actually changes, and disconnects on unmount', () => {
		const ref = { current: document.createElement('div') };
		const { rerender, unmount } = renderHook(({ threshold }) => useObserveIntersection(ref, { threshold }), {
			initialProps: { threshold: 0.5 },
		});

		rerender({ threshold: 0.9 });
		expect(constructed).toBe(2);

		unmount();
		expect(disconnected).toBe(2);
	});
});
