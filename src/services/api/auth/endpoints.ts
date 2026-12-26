import { createResource, mutation, query } from '../../adapters/endpoint';
import { AUTH_PATH } from './paths';
import type { Type } from './type';

interface LoginRequest {
	username: string;
	password: string;
	captchaId?: string;
	captchaCode?: string;
}

interface VerifyOtpRequest {
	challengeId: string;
	code: string;
}

// Every auth call uses the single `/api/bff` route. That route recognizes the session-sensitive
// paths and delegates their special behavior to its server-only auth handlers — those come from the
// shared `AUTH_PATH` so the two sides of the boundary can never drift apart.
export const Endpoint = createResource('auth', {
	captcha: mutation<void, Type.CaptchaDTO>('api/v1/console/auth/captcha'),
	login: mutation<LoginRequest, Type.LoginResultDTO>(AUTH_PATH.login),
	verifyOtp: mutation<VerifyOtpRequest, Type.LoginDTO>(AUTH_PATH.verifyOtp),
	logout: mutation<void, Type.LogoutDTO>(AUTH_PATH.logout),
	me: query<void, Type.LoginDTO | null>(AUTH_PATH.me, 'get'),
});

// No client endpoint for `AUTH_INFO_PATH`: `_lib/session.ts` reads it server-side on session hydration.
