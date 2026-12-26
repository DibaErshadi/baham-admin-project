import { NextResponse } from 'next/server';

import { envelope } from '@/services/adapters/envelope';
import { AUTH_PATH } from '@/services/api/auth/paths';

import {
	createSessionProfile,
	extractToken,
	normalizeSessionExpiry,
	readOtpChallenge,
	toSessionIdentity,
} from './auth-profile';
import { serverConfig } from './config';
import { errorResponse, type JsonRecord, type ProxyResponseContext, parseRecord, proxyRequest } from './proxy';
import { checkRateLimit, clientIp } from './rate-limit';
import { clearSession, readSession, resolveProfile, SessionCookieTooLargeError, writeSession } from './session';

export { AUTH_PATH };

const createSession =
	(allowOtpChallenge = false) =>
	async ({ responseBody, upstreamResponse }: ProxyResponseContext): Promise<NextResponse | null> => {
		if (!upstreamResponse.ok) return null;

		const payload = parseRecord(responseBody);
		if (!envelope.isSuccess(payload, upstreamResponse.status)) return null;

		const data = envelope.unwrap(payload);
		if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

		const dto = data as JsonRecord;
		if (allowOtpChallenge) {
			const challenge = readOtpChallenge(dto);
			if (challenge) return NextResponse.json({ ...payload, data: challenge }, { status: upstreamResponse.status });
		}

		const token = extractToken(dto);
		if (!token) return errorResponse('tokenMissing');

		const profile = createSessionProfile(dto);
		const expiresAt = normalizeSessionExpiry(dto.expiresAt);
		try {
			await writeSession({ token, expiresAt, identity: toSessionIdentity(profile) });
		} catch (error) {
			if (error instanceof SessionCookieTooLargeError) return errorResponse('sessionTooLarge');
			throw error;
		}

		return NextResponse.json({ ...payload, data: profile }, { status: upstreamResponse.status });
	};

export const handleLogin = async (request: Request, path: string): Promise<NextResponse> => {
	const rate = checkRateLimit(
		`login:${clientIp(request, serverConfig.trustedProxyHops)}`,
		serverConfig.loginRateLimit,
		serverConfig.loginRateWindowMs,
	);
	if (!rate.ok) return errorResponse('rateLimited', { 'Retry-After': String(rate.retryAfter) });

	return proxyRequest(request, path, createSession(true));
};

export const handleOtpVerification = async (request: Request, path: string): Promise<NextResponse> => {
	const rate = checkRateLimit(
		`verify-otp:${clientIp(request, serverConfig.trustedProxyHops)}`,
		serverConfig.loginRateLimit,
		serverConfig.loginRateWindowMs,
	);
	if (!rate.ok) return errorResponse('rateLimited', { 'Retry-After': String(rate.retryAfter) });

	return proxyRequest(request, path, createSession());
};

export const handleLogout = async (request: Request, path: string): Promise<NextResponse> => {
	try {
		const session = await readSession();
		if (session?.token) await proxyRequest(request, path);
	} finally {
		await clearSession();
	}

	return NextResponse.json({ success: true, data: { loggedOut: true } });
};

export const handleSessionProfile = async (): Promise<NextResponse> => {
	const session = await readSession();
	if (!session) {
		await clearSession();
		return NextResponse.json({ success: true, data: null });
	}

	return NextResponse.json({ success: true, data: await resolveProfile(session) });
};
