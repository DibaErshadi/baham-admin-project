// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useIsMounted } from '@/hooks';

describe('useIsMounted', () => {
	it('answers true once rendered on the client', () => {
		const { result } = renderHook(() => useIsMounted());

		expect(result.current).toBe(true);
	});
});
