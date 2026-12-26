// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useMediaQuery } from '@/hooks';

// jsdom has no layout engine, so `matchMedia` is stubbed with a list whose `matches` this test drives.
const stubMatchMedia = (matches: boolean) => {
	const listeners = new Set<() => void>();
	const list = {
		matches,
		addEventListener: (_: string, listener: () => void) => void listeners.add(listener),
		removeEventListener: (_: string, listener: () => void) => void listeners.delete(listener),
	};

	vi.stubGlobal(
		'matchMedia',
		vi.fn(() => list),
	);

	return {
		emit: (next: boolean) => {
			list.matches = next;
			listeners.forEach((listener) => listener());
		},
		listenerCount: () => listeners.size,
	};
};

describe('useMediaQuery', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('reports the current match and follows changes', () => {
		const media = stubMatchMedia(false);
		const { result, unmount } = renderHook(() => useMediaQuery('(min-width: 1000px)'));

		expect(result.current).toBe(false);

		act(() => media.emit(true));
		expect(result.current).toBe(true);

		unmount();
		expect(media.listenerCount()).toBe(0);
	});

	it('answers false when the environment has no matchMedia', () => {
		vi.stubGlobal('matchMedia', undefined);

		const { result } = renderHook(() => useMediaQuery('(min-width: 1100px)'));

		expect(result.current).toBe(false);
	});
});
