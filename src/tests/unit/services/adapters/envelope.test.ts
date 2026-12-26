import { describe, expect, it } from 'vitest';

import { envelope, resultCodeEnvelope, successEnvelope } from '@/services/adapters/envelope';

/**
 * The envelope is the one seam a project rewires when its backend answers a different shape, and
 * both sides of the BFF boundary read it. These tests pin the behavior each preset promises so a
 * swap is a one-file change with a visible contract rather than a guess.
 */
describe('successEnvelope — { success, data, message, code }', () => {
	it('unwraps the payload out of the envelope', () => {
		expect(successEnvelope.unwrap({ success: true, data: { id: 1 } })).toEqual({ id: 1 });
	});

	// A backend that answers the resource directly must not have its whole body dropped.
	it('passes a non-enveloped body through untouched', () => {
		expect(successEnvelope.unwrap({ id: 1 })).toEqual({ id: 1 });
		expect(successEnvelope.isEnveloped({ id: 1 })).toBe(false);
	});

	it('treats an explicit success:false as a failure even on a 200', () => {
		expect(successEnvelope.isSuccess({ success: false, message: 'nope' }, 200)).toBe(false);
	});

	it('treats a 2xx without a failure flag as success', () => {
		expect(successEnvelope.isSuccess({ data: null }, 200)).toBe(true);
		expect(successEnvelope.isSuccess(null, 204)).toBe(true);
	});

	it('reads the server message and code when present', () => {
		expect(successEnvelope.message({ message: 'boom' })).toBe('boom');
		expect(successEnvelope.code({ code: 'E_BOOM' })).toBe('E_BOOM');
		expect(successEnvelope.message({})).toBeUndefined();
		expect(successEnvelope.code({})).toBeUndefined();
	});
});

describe('resultCodeEnvelope — { resultCode, resultMessage, data }', () => {
	it('treats resultCode 1 as the only success', () => {
		expect(resultCodeEnvelope.isSuccess({ resultCode: 1, data: {} }, 200)).toBe(true);
		expect(resultCodeEnvelope.isSuccess({ resultCode: -3, resultMessage: 'expired' }, 200)).toBe(false);
	});

	it('unwraps data and reads the legacy message/code keys', () => {
		expect(resultCodeEnvelope.unwrap({ resultCode: 1, data: { id: 2 } })).toEqual({ id: 2 });
		expect(resultCodeEnvelope.message({ resultMessage: 'خطا' })).toBe('خطا');
		expect(resultCodeEnvelope.code({ resultCode: -3 })).toBe(-3);
	});
});

describe('active contract', () => {
	it('defaults to the { success, data } preset', () => {
		expect(envelope).toBe(successEnvelope);
	});
});
