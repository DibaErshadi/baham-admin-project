export namespace Type {
	// ---------------* Logged-in-user shape (what `userLoginInfo` holds) *--------------- //
	// Matches Baham console `verify-otp` / `account/info` without `token` (sealed in httpOnly cookie).
	export interface LoginDTO {
		[key: string]: any;

		userId: string;
		username: string;
		firstName: string;
		lastName: string | null;
		roleName: string;
		/** Backend permission codes for the signed-in admin; source of truth for `useAccess`. */
		accesses?: string[];
		allCities?: boolean;
		cityIds?: string[];
		allEvents?: boolean;
		eventIds?: string[];
		/** Absolute epoch-ms session expiry, when supplied by the backend. */
		expiresAt?: number;
	}

	/** Token-free challenge returned by step-1 login (`POST /api/v1/console/auth/login`). */
	export interface LoginOtpDTO {
		[key: string]: any;

		challengeId: string;
		cellphone?: string;
		expiresIn?: number;
	}

	export interface CaptchaDTO {
		[key: string]: any;

		captchaId: string;
		image: string;
	}

	export type LoginResultDTO = LoginDTO | LoginOtpDTO;

	export interface LogoutDTO {
		loggedOut: boolean;
	}
}
