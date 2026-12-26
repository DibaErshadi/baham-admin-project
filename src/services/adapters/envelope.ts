/**
 * The response envelope contract — the one place that knows the *shape* your backend wraps its
 * payload in.
 *
 * Dependency-free by design. Both sides of the BFF boundary import it: the client transport
 * (`http-client.ts`) and the server-only route handlers (`app/api/_lib/*`). If it ever imported
 * either side, pinning the contract would drag that side's module graph across the boundary.
 *
 * **To adapt this starter to a different backend, change only this file.** Two ready presets ship
 * below; point `envelope` at the one that matches, or write a third.
 */

export type EnvelopeContract = {
	/** `true` when the body is a wrapper around a payload rather than the payload itself. */
	isEnveloped: (body: unknown) => boolean;
	/** Business-level success. A transport-level 2xx with a failure flag inside must answer `false`. */
	isSuccess: (body: unknown, status: number) => boolean;
	/** The payload. A non-enveloped body is returned untouched so a bare resource is never dropped. */
	unwrap: (body: unknown) => unknown;
	/** Server-supplied human message, preferred over the local status-keyed table. */
	message: (body: unknown) => string | undefined;
	/** Server-supplied machine code, surfaced as `ApiError.code`. */
	code: (body: unknown) => string | number | undefined;
};

const asRecord = (body: unknown): Record<string, unknown> | null =>
	body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;

const text = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

const identifier = (value: unknown): string | number | undefined =>
	typeof value === 'string' || typeof value === 'number' ? value : undefined;

// ─── Preset: { success, data, message, code } ────────────────────────────────

export const successEnvelope: EnvelopeContract = {
	isEnveloped: (body) => {
		const record = asRecord(body);
		return !!record && ('data' in record || 'success' in record);
	},
	isSuccess: (body, status) => {
		const record = asRecord(body);
		if (record?.success === false) return false;
		return status >= 200 && status < 300;
	},
	unwrap: (body) => {
		const record = asRecord(body);
		return record && ('data' in record || 'success' in record) ? record.data : body;
	},
	message: (body) => text(asRecord(body)?.message),
	code: (body) => identifier(asRecord(body)?.code),
};

// ─── Preset: { resultCode, resultMessage, data } ─────────────────────────────
// Legacy shape where `resultCode === 1` means success and a negative code carries the failure.

export const resultCodeEnvelope: EnvelopeContract = {
	isEnveloped: (body) => {
		const record = asRecord(body);
		return !!record && ('data' in record || 'resultCode' in record);
	},
	isSuccess: (body, status) => {
		const record = asRecord(body);
		if (record && 'resultCode' in record) return record.resultCode === 1;
		return status >= 200 && status < 300;
	},
	unwrap: (body) => {
		const record = asRecord(body);
		return record && ('data' in record || 'resultCode' in record) ? record.data : body;
	},
	message: (body) => text(asRecord(body)?.resultMessage),
	code: (body) => identifier(asRecord(body)?.resultCode),
};

// ─── Active contract ────────────────────────────────────────────────────────

export const envelope: EnvelopeContract = successEnvelope;
