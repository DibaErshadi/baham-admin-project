import { describe, expect, it } from 'vitest';

import { ApiError, resolveErrorMessage } from '@/services/adapters/api-error';

describe('ApiError', () => {
	it('carries status/code/payload and an optional message', () => {
		const error = new ApiError({ status: 422, code: 'ERR_X', message: 'نامعتبر', payload: { field: 'name' } });
		expect(error).toBeInstanceOf(Error);
		expect(error.name).toBe('ApiError');
		expect(error.status).toBe(422);
		expect(error.code).toBe('ERR_X');
		expect(error.message).toBe('نامعتبر');
		expect(error.payload).toEqual({ field: 'name' });
	});

	it('defaults to an empty message when none is given', () => {
		expect(new ApiError({ status: 500 }).message).toBe('');
	});
});

describe('resolveErrorMessage', () => {
	it('prefers the server-provided message above all maps', () => {
		const error = new ApiError({ status: 404, message: 'پیام سرور' });
		expect(resolveErrorMessage(error)).toBe('پیام سرور');
	});

	it('falls back to the status map when there is no server message', () => {
		const error = new ApiError({ status: 403 });
		expect(resolveErrorMessage(error)).toBe('دسترسی مجاز نیست.');
	});

	it('falls back to the code map when status is unmapped', () => {
		const error = new ApiError({ status: 0, code: 'ERR_NETWORK' });
		expect(resolveErrorMessage(error)).toBe('خطای شبکه — اتصال خود را بررسی کنید.');
	});

	it('falls back to the generic "other" message for an unknown ApiError', () => {
		const error = new ApiError({ status: 0 });
		expect(resolveErrorMessage(error)).toBe('خطایی رخ داد. لطفاً بعداً تلاش کنید.');
	});

	it('returns the generic message for a non-ApiError value', () => {
		expect(resolveErrorMessage(new Error('boom'))).toBe('خطایی رخ داد. لطفاً بعداً تلاش کنید.');
		expect(resolveErrorMessage('just a string')).toBe('خطایی رخ داد. لطفاً بعداً تلاش کنید.');
	});
});
