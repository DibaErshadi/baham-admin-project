import { describe, expect, it } from 'vitest';

import {
	createSessionProfile,
	extractToken,
	normalizeSessionExpiry,
	readOtpChallenge,
	toSessionIdentity,
} from '@/app/api/_lib/auth-profile';
import { makeLoginInfo } from '@/tests/helpers/factories';

describe('createSessionProfile', () => {
	// The whole point of the BFF: whatever else the upstream body carries, the credential is not
	// part of what reaches client JS.
	it('removes the backend token from a login profile', () => {
		expect(
			createSessionProfile({
				token: 'secret',
				userId: 'u-1',
				username: 'admin',
				firstName: 'علی',
				lastName: null,
				roleName: 'مدیر کل',
			}),
		).toEqual({
			userId: 'u-1',
			username: 'admin',
			firstName: 'علی',
			lastName: null,
			roleName: 'مدیر کل',
		});
	});

	it('passes an already token-free payload through untouched', () => {
		expect(createSessionProfile({ userId: 'u-7', username: 'ali' })).toEqual({ userId: 'u-7', username: 'ali' });
	});
});

describe('extractToken', () => {
	it('reads a non-empty token', () => {
		expect(extractToken({ token: 'abc' })).toBe('abc');
	});

	it.each([[{}], [{ token: '' }], [{ token: 123 }]])('answers null for %j', (data) => {
		expect(extractToken(data)).toBeNull();
	});
});

describe('readOtpChallenge', () => {
	// The challenge response is sanitized rather than forwarded: a backend that repeats profile
	// fields (or a token) beside `challengeId` must not leak them to client JS mid-flow.
	it('keeps only the sanitized challenge fields', () => {
		expect(
			readOtpChallenge({
				challengeId: 'c-1',
				cellphone: '0912***0000',
				expiresIn: 120,
				token: 'secret',
				accesses: ['BAHAM_EVENT_LIST'],
			}),
		).toEqual({
			challengeId: 'c-1',
			cellphone: '0912***0000',
			expiresIn: 120,
		});
	});

	it('omits invalid optional challenge fields', () => {
		expect(readOtpChallenge({ challengeId: 'c-2', cellphone: '', expiresIn: -5 })).toEqual({
			challengeId: 'c-2',
		});
	});

	it('is not a challenge for an ordinary login payload without challengeId', () => {
		expect(readOtpChallenge({ token: 'abc', userId: 'u-1' })).toBeNull();
	});
});

describe('toSessionIdentity', () => {
	// This is the guard that keeps the cookie flat. A blocklist ("everything but the token") lets a
	// growing backend field — a permission list is the usual one — reach the sealed value until the
	// browser silently drops an oversized Set-Cookie. An allowlist makes a new DTO field a no-op.
	// If this test is ever relaxed, that failure mode comes back.
	it('keeps only the allowlisted identity fields', () => {
		const identity = toSessionIdentity(
			makeLoginInfo({
				accesses: ['BAHAM_EVENT_LIST'],
				cityIds: ['c-1'],
				eventIds: ['e-1'],
				somethingTheBackendAddedLater: 'x',
			}),
		);

		expect(Object.keys(identity).sort()).toEqual(['firstName', 'lastName', 'roleName', 'userId', 'username']);
	});
});

describe('normalizeSessionExpiry', () => {
	it('converts Unix seconds to milliseconds', () => {
		expect(normalizeSessionExpiry(1_800_000_000)).toBe(1_800_000_000_000);
	});

	it('keeps millisecond timestamps unchanged', () => {
		expect(normalizeSessionExpiry(1_800_000_000_000)).toBe(1_800_000_000_000);
	});

	it.each([[undefined], [0], [-1], ['1800000000']])('ignores %j', (value) => {
		expect(normalizeSessionExpiry(value)).toBeUndefined();
	});
});
