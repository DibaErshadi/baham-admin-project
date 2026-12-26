import type { JsonRecord } from './proxy';
import type { SessionIdentity, SessionProfile } from './session';

/**
 * Backend auth payload contract — adapt ONLY this file + `src/services/api/auth/paths.ts`
 * when pointing this starter at a different backend auth shape.
 */
const EPOCH_MILLISECONDS_THRESHOLD = 1_000_000_000_000;

const valueAsString = (value: unknown): string | undefined => {
	if (typeof value === 'string') return value;
	if (typeof value === 'number') return String(value);
	return undefined;
};

/** Accepts backend epoch timestamps in either seconds or milliseconds. */
export const normalizeSessionExpiry = (value: unknown): number | undefined => {
	if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
	return value < EPOCH_MILLISECONDS_THRESHOLD ? value * 1000 : value;
};

/** Extracts the bearer token from a successful backend auth payload. */
export const extractToken = (data: JsonRecord): string | null =>
	typeof data.token === 'string' && data.token ? data.token : null;

/** Recognizes and sanitizes a second-factor challenge response (no cookie is written yet). */
export const readOtpChallenge = (data: JsonRecord): JsonRecord | null => {
	const challengeId = valueAsString(data.challengeId);
	if (!challengeId) return null;

	const cellphone = typeof data.cellphone === 'string' && data.cellphone ? data.cellphone : undefined;
	const expiresIn =
		typeof data.expiresIn === 'number' && Number.isFinite(data.expiresIn) && data.expiresIn > 0
			? data.expiresIn
			: undefined;

	return {
		challengeId,
		...(cellphone === undefined ? {} : { cellphone }),
		...(expiresIn === undefined ? {} : { expiresIn }),
	};
};

/** Strips the backend token and returns the browser-safe `SessionProfile`. */
export const createSessionProfile = (data: JsonRecord): SessionProfile => {
	const { token: _token, ...safeData } = data;
	return safeData as SessionProfile;
};

/** Explicit field-by-field allowlist of profile fields sealed into the httpOnly cookie. */
export const toSessionIdentity = ({
	userId,
	username,
	firstName,
	lastName,
	roleName,
}: SessionProfile): SessionIdentity => ({ userId, username, firstName, lastName, roleName });
