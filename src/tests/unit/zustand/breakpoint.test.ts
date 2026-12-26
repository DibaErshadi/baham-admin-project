// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as universal_breakpoint from '@/zustand/universal/breakpoint';

const mockMediaQueries = (activeQuery: string) => {
	Object.defineProperty(window, 'matchMedia', {
		configurable: true,
		writable: true,
		value: vi.fn((query: string) => ({
			matches: query === activeQuery,
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	});
};

describe('universal_breakpoint', () => {
	beforeEach(() => {
		universal_breakpoint.actions.destroy();
		universal_breakpoint.reset();
	});

	afterEach(() => {
		universal_breakpoint.actions.destroy();
		vi.restoreAllMocks();
	});

	it.each([
		['xs', '(max-width: 619px)', { isMobile: true, isTablet: false, isDesktop: false }],
		['sm', '(min-width: 620px) and (max-width: 767px)', { isMobile: true, isTablet: false, isDesktop: false }],
		['md', '(min-width: 768px) and (max-width: 1023px)', { isMobile: false, isTablet: true, isDesktop: false }],
		['lg', '(min-width: 1024px) and (max-width: 1279px)', { isMobile: false, isTablet: false, isDesktop: true }],
		['xl', '(min-width: 1280px) and (max-width: 1519px)', { isMobile: false, isTablet: false, isDesktop: true }],
		['2xl', '(min-width: 1520px)', { isMobile: false, isTablet: false, isDesktop: true }],
	] as const)('maps Tailwind %s media query accurately', (expected, query, flags) => {
		mockMediaQueries(query);

		universal_breakpoint.actions.initialize();

		expect(universal_breakpoint.getState()).toMatchObject({ breakpoint: expected, ...flags });
	});
});
