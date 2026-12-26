import { config } from './config';

/** Normalized transport error thrown by `httpClient`. */
export class ApiError extends Error {
	status: number;
	code?: string | number;
	payload?: unknown;

	constructor(params: { status: number; code?: string | number; message?: string; payload?: unknown }) {
		super(params.message || '');
		this.name = 'ApiError';
		this.status = params.status;
		this.code = params.code;
		this.payload = params.payload;
	}
}

/** Resolve a user-facing Persian message: server message → status map → code map → fallback. */
export const resolveErrorMessage = (error: unknown): string => {
	const messages = config.errorMessages as Record<string | number, string | undefined>;
	const fallback = 'خطایی رخ داد. لطفاً بعداً تلاش کنید.';

	if (error instanceof ApiError) {
		return (
			error.message ||
			messages[error.status] ||
			(error.code != null ? messages[error.code] : undefined) ||
			messages.other ||
			fallback
		);
	}

	return messages.other || fallback;
};
