import { describe, expect, it } from 'vitest';

import { isValid, isValidOptional, Schema } from '@/lib/zod-validate';

describe('isValid', () => {
	it('returns true for a value matching the schema', () => {
		expect(isValid(Schema.email, 'user@example.com')).toBe(true);
	});

	it('returns false for a value violating the schema', () => {
		expect(isValid(Schema.email, 'not-an-email')).toBe(false);
	});
});

describe('isValidOptional', () => {
	it('treats empty / null / undefined as valid (optional)', () => {
		expect(isValidOptional(Schema.cellphone, '')).toBe(true);
		expect(isValidOptional(Schema.cellphone, null)).toBe(true);
		expect(isValidOptional(Schema.cellphone, undefined)).toBe(true);
	});

	it('still validates a provided value', () => {
		expect(isValidOptional(Schema.cellphone, '09123456789')).toBe(true);
		expect(isValidOptional(Schema.cellphone, '0912')).toBe(false);
	});
});

describe('Schema rules', () => {
	it('cellphone must be 11 digits starting with 09', () => {
		expect(isValid(Schema.cellphone, '09123456789')).toBe(true);
		expect(isValid(Schema.cellphone, '12345678901')).toBe(false); // wrong prefix
		expect(isValid(Schema.cellphone, '0912345678')).toBe(false); // too short
	});

	it('otp must be exactly 6 digits', () => {
		expect(isValid(Schema.otp, '123456')).toBe(true);
		expect(isValid(Schema.otp, '12345')).toBe(false);
		expect(isValid(Schema.otp, 'abcdef')).toBe(false);
	});

	it('json accepts only parseable JSON strings', () => {
		expect(isValid(Schema.json, '{"a":1}')).toBe(true);
		expect(isValid(Schema.json, 'not json')).toBe(false);
	});

	it('postalCode must be exactly 10 digits', () => {
		expect(isValid(Schema.postalCode, '1234567890')).toBe(true);
		expect(isValid(Schema.postalCode, '123456789')).toBe(false);
		expect(isValid(Schema.postalCode, 'abcdefghij')).toBe(false);
	});

	it('nationalNumber enforces the Iranian check-digit algorithm and rejects repeated digits', () => {
		expect(isValid(Schema.nationalNumber, '1234567891')).toBe(true); // valid check digit
		expect(isValid(Schema.nationalNumber, '1234567890')).toBe(false); // wrong check digit
		expect(isValid(Schema.nationalNumber, '0000000000')).toBe(false); // all zeros
		expect(isValid(Schema.nationalNumber, '1111111111')).toBe(false); // repeated digits
		expect(isValid(Schema.nationalNumber, '2222222222')).toBe(false); // repeated digits
	});

	it('token requires at least 30 characters', () => {
		expect(isValid(Schema.token, 'a'.repeat(30))).toBe(true);
		expect(isValid(Schema.token, 'a'.repeat(29))).toBe(false);
	});

	// Length only — the starter deliberately ships a permissive baseline, because password policy is
	// the backend's contract to state. Tighten `Schema.password` per project, not here.
	it('password requires at least 6 characters', () => {
		expect(isValid(Schema.password, 'abcdef')).toBe(true);
		expect(isValid(Schema.password, 'abcde')).toBe(false);
	});
});
