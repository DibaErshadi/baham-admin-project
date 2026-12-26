import { cookies } from 'next/headers';

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

import type { API } from '@/services';
import { envelope } from '@/services/adapters/envelope';
import { AUTH_INFO_PATH } from '@/services/api/auth/paths';

import { SESSION_COOKIE, serverConfig } from './config';

const SESSION_KEY = createHash('sha256').update(serverConfig.sessionSecret).digest();

/** Bump whenever the sealed cookie payload shape changes so old cookies fail closed. */
export const SESSION_VERSION = 2;

/** Headroom below browsers' ~4KB per-cookie limit for cookie name and attributes. */
export const MAX_SESSION_COOKIE_VALUE_BYTES = 3_500;

const MIN_SESSION_TTL_MS = 60_000;

export class SessionCookieTooLargeError extends Error {
	constructor(readonly sizeBytes: number) {
		super(`Sealed session exceeds the ${MAX_SESSION_COOKIE_VALUE_BYTES}-byte cookie value budget.`);
		this.name = 'SessionCookieTooLargeError';
	}
}

export type SessionProfile = API.Auth.Type.LoginDTO;

/** Allowlisted profile fields stored in the sealed cookie (never full DTO or permission lists). */
export type SessionIdentity = Pick<SessionProfile, 'userId' | 'username' | 'firstName' | 'lastName' | 'roleName'>;

export type Session = {
	token: string;
	expiresAt?: number;
	identity: SessionIdentity;
};

type StoredSession = Session & { version: typeof SESSION_VERSION };

const seal = (plaintext: string): string => {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', SESSION_KEY, iv);
	const compressed = deflateRawSync(Buffer.from(plaintext, 'utf8'));
	const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final()]);
	const tag = cipher.getAuthTag();
	return Buffer.concat([iv, tag, ciphertext]).toString('base64url');
};

const unseal = (sealed: string): string | null => {
	try {
		const buf = Buffer.from(sealed, 'base64url');
		const iv = buf.subarray(0, 12);
		const tag = buf.subarray(12, 28);
		const ciphertext = buf.subarray(28);
		const decipher = createDecipheriv('aes-256-gcm', SESSION_KEY, iv, { authTagLength: 16 });
		decipher.setAuthTag(tag);
		const compressed = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
		return inflateRawSync(compressed).toString('utf8');
	} catch {
		return null;
	}
};

export const parseSessionPayload = (json: string): Session | null => {
	try {
		const parsed: unknown = JSON.parse(json);
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

		const candidate = parsed as Record<string, unknown>;
		if (candidate.version !== SESSION_VERSION) return null;
		if (typeof candidate.token !== 'string' || !candidate.token) return null;
		if (!candidate.identity || typeof candidate.identity !== 'object' || Array.isArray(candidate.identity)) return null;

		const expiresAt = candidate.expiresAt;
		if (expiresAt !== undefined && (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt))) return null;

		return {
			token: candidate.token,
			identity: candidate.identity as SessionIdentity,
			...(expiresAt === undefined ? {} : { expiresAt }),
		};
	} catch {
		return null;
	}
};

export const readSession = async (): Promise<Session | null> => {
	const raw = (await cookies()).get(SESSION_COOKIE)?.value;
	if (!raw) return null;

	const json = unseal(raw);
	if (!json) return null;

	const parsed = parseSessionPayload(json);
	if (!parsed) return null;
	if (parsed.expiresAt && parsed.expiresAt <= Date.now()) return null;
	return parsed;
};

export const writeSession = async (session: Session): Promise<void> => {
	const remainingMs = session.expiresAt ? session.expiresAt - Date.now() : serverConfig.sessionTtlMs;
	const usableExpiry = remainingMs >= MIN_SESSION_TTL_MS;
	const stored: StoredSession = {
		...(usableExpiry ? session : { ...session, expiresAt: undefined }),
		version: SESSION_VERSION,
	};
	const maxAge = Math.floor((usableExpiry ? remainingMs : serverConfig.sessionTtlMs) / 1000);
	const sealed = seal(JSON.stringify(stored));
	const sealedBytes = Buffer.byteLength(sealed, 'utf8');
	if (sealedBytes > MAX_SESSION_COOKIE_VALUE_BYTES) throw new SessionCookieTooLargeError(sealedBytes);

	(await cookies()).set(SESSION_COOKIE, sealed, {
		httpOnly: true,
		secure: serverConfig.secureCookie,
		sameSite: 'lax',
		path: '/',
		maxAge,
	});
};

export const clearSession = async (): Promise<void> => {
	(await cookies()).delete(SESSION_COOKIE);
};

/** Rebuilds the browser-safe profile from cookie identity + optional live `AUTH_INFO_PATH`. */
export const resolveProfile = async (session: Session): Promise<SessionProfile> => {
	if (!AUTH_INFO_PATH) return session.identity as SessionProfile;

	try {
		const response = await fetch(`${serverConfig.backendApiUrl}/${AUTH_INFO_PATH}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', authorization: `Bearer ${session.token}` },
			body: '{}',
			cache: 'no-store',
			signal: AbortSignal.timeout(serverConfig.backendFetchTimeoutMs),
		});
		if (!response.ok) return session.identity as SessionProfile;

		const payload: unknown = await response.json().catch(() => null);
		if (!envelope.isSuccess(payload, response.status)) return session.identity as SessionProfile;

		const live = envelope.unwrap(payload);
		if (!live || typeof live !== 'object' || Array.isArray(live)) return session.identity as SessionProfile;
		return { ...(live as Record<string, unknown>), ...session.identity };
	} catch {
		return session.identity as SessionProfile;
	}
};
