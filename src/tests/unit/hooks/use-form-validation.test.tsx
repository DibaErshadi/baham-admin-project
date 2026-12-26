// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { useFormValidation } from '@/hooks';

describe('useFormValidation — precedence', () => {
	it('reports a schema message before running the matcher', () => {
		const matcher = vi.fn(() => 'matcher message');

		const { result } = renderHook(() =>
			useFormValidation({
				username: {
					value: 'ab',
					label: 'نام کاربری',
					schema: z.string().min(4, 'حداقل ۴ کاراکتر'),
					matcher,
					invalidMessage: 'fallback message',
				},
			}),
		);

		expect(result.current.fields.username.isValid).toBe(false);
		expect(result.current.fields.username.message).toBe('حداقل ۴ کاراکتر');
		expect(matcher).not.toHaveBeenCalled();
	});

	it('runs the matcher once the schema passes, and gives it every field value', () => {
		const { result } = renderHook(() =>
			useFormValidation({
				password: { value: 'abcd1234', label: 'گذرواژه', schema: z.string().min(4) },
				repeat: {
					value: 'abcd0000',
					label: 'تکرار گذرواژه',
					schema: z.string().min(4),
					matcher: (value, all) => (value === all.password ? null : 'گذرواژه‌ها یکسان نیستند'),
				},
			}),
		);

		expect(result.current.fields.password.isValid).toBe(true);
		expect(result.current.fields.repeat.isValid).toBe(false);
		expect(result.current.fields.repeat.message).toBe('گذرواژه‌ها یکسان نیستند');
	});

	it('falls back to invalidMessage when the matcher returns false', () => {
		const { result } = renderHook(() =>
			useFormValidation({
				code: { value: '12', label: 'کد', matcher: () => false, invalidMessage: 'کد نامعتبر است' },
			}),
		);

		expect(result.current.fields.code.message).toBe('کد نامعتبر است');
	});

	it('uses the default message when neither schema nor matcher authored one', () => {
		const { result } = renderHook(() => useFormValidation({ code: { value: '', label: 'کد', matcher: () => false } }));

		expect(result.current.fields.code.message).toBe('معتبر نمی باشد');
	});
});

describe('useFormValidation — optional fields and form roll-up', () => {
	it('treats an empty optional value as valid without consulting the schema', () => {
		const { result } = renderHook(() =>
			useFormValidation({
				note: { value: '   ', label: 'یادداشت', optional: true, schema: z.string().min(10) },
				tags: { value: [], label: 'برچسب‌ها', optional: true, schema: z.array(z.string()).min(1) },
			}),
		);

		expect(result.current.isValidForm).toBe(true);
		expect(result.current.fields.note.isOptional).toBe(true);
	});

	it('still validates an optional field once it has a value', () => {
		const { result } = renderHook(() =>
			useFormValidation({
				note: { value: 'short', label: 'یادداشت', optional: true, schema: z.string().min(10, 'خیلی کوتاه است') },
			}),
		);

		expect(result.current.fields.note.isValid).toBe(false);
		expect(result.current.fields.note.message).toBe('خیلی کوتاه است');
	});

	it('collects invalid keys in declaration order and surfaces the first message', () => {
		const { result } = renderHook(() =>
			useFormValidation({
				first: { value: '', label: 'اول', schema: z.string().min(1, 'اول لازم است') },
				second: { value: 'ok', label: 'دوم', schema: z.string().min(1) },
				third: { value: '', label: 'سوم', schema: z.string().min(1, 'سوم لازم است') },
			}),
		);

		expect(result.current.isValidForm).toBe(false);
		expect(result.current.invalidKeys).toEqual(['first', 'third']);
		expect(result.current.firstInvalidMessage).toBe('اول لازم است');
		expect(result.current.firstInvalidLabeledMessage).toBe('اول: اول لازم است');
	});

	it('honours a custom formatLabeled and receives the message source', () => {
		const { result } = renderHook(() =>
			useFormValidation(
				{ first: { value: '', label: 'اول', schema: z.string().min(1, 'لازم است') } },
				{ formatLabeled: (message, ctx) => `[${ctx.source}] ${ctx.label} → ${message}` },
			),
		);

		expect(result.current.fields.first.labeledMessage).toBe('[schema] اول → لازم است');
	});

	it('clears message and labeledMessage on a valid field', () => {
		const { result } = renderHook(() =>
			useFormValidation({ first: { value: 'ok', label: 'اول', schema: z.string().min(1, 'لازم است') } }),
		);

		expect(result.current.fields.first.message).toBe('');
		expect(result.current.fields.first.labeledMessage).toBe('');
	});
});

describe('useFormValidation — memoization', () => {
	it('returns the same result object while the values are unchanged, and a new one when one moves', () => {
		const schema = z.string().min(2, 'کوتاه است');
		const { result, rerender } = renderHook(
			({ name }: { name: string }) =>
				// Rebuilt inline on every render, exactly as every caller does it.
				useFormValidation({ name: { value: name, label: 'نام', schema } }),
			{ initialProps: { name: 'ali' } },
		);

		const first = result.current;
		rerender({ name: 'ali' });
		expect(result.current).toBe(first);

		rerender({ name: 'a' });
		expect(result.current).not.toBe(first);
		expect(result.current.fields.name.message).toBe('کوتاه است');
	});

	it('re-validates when a File value is replaced, which a serialized fingerprint would miss', () => {
		const schema = z.instanceof(File);
		const a = new File(['a'], 'a.png', { type: 'image/png' });
		const b = new File(['b'], 'b.png', { type: 'image/png' });

		const { result, rerender } = renderHook(
			({ file }: { file: unknown }) => useFormValidation({ file: { value: file, label: 'تصویر', schema } }),
			{ initialProps: { file: a as unknown } },
		);

		const first = result.current;
		rerender({ file: b as unknown });
		expect(result.current).not.toBe(first);
	});

	it('reports a field with neither schema nor matcher instead of throwing', () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

		const { result } = renderHook(() => useFormValidation({ orphan: { value: 'x', label: 'بی‌قاعده' } }));

		expect(result.current.fields.orphan.isValid).toBe(false);
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});
