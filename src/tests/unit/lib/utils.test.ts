import { describe, expect, it } from 'vitest';

import { cn } from '@/lib/utils';

describe('cn', () => {
	it('joins class names', () => {
		expect(cn('a', 'b')).toBe('a b');
	});

	it('drops falsy values and respects conditional objects/arrays', () => {
		expect(cn('a', false && 'b', null, undefined, ['c', 0 && 'd'])).toBe('a c');
		expect(cn('a', { b: true, c: false })).toBe('a b');
	});

	it('merges conflicting tailwind utilities, last one wins', () => {
		expect(cn('px-2', 'px-4')).toBe('px-4');
		expect(cn('text-surface-primary', 'text-surface-secondary')).toBe('text-surface-secondary');
	});
});
