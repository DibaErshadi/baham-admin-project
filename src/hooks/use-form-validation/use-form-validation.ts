import { useMemo, useRef } from 'react';

import type { ZodType } from 'zod';

type MatcherResult = boolean | string | null | undefined;

type FieldDef = {
	value: unknown;
	schema?: ZodType;
	label: string;
	placeholder?: string;
	invalidMessage?: string;
	optional?: boolean;
	matcher?: (value: unknown, allValues: Record<string, unknown>) => MatcherResult;
};

type FieldsDef = Record<string, FieldDef>;

type MessageSource = 'schema' | 'matcher' | 'fallback';

type FieldResult = {
	label: string;
	placeholder: string | undefined;
	message: string;
	labeledMessage: string;
	isValid: boolean;
	isOptional: boolean;
};

type UseFormValidationReturn<T extends FieldsDef> = {
	fields: { [K in keyof T]: FieldResult };
	isValidForm: boolean;
	invalidKeys: (keyof T & string)[];
	firstInvalidMessage: string | null;
	firstInvalidLabeledMessage: string | null;
};

type UseFormValidationOptions = {
	allowSchemaDefaults?: boolean;
	formatLabeled?: (message: string, ctx: { key: string; label: string; source: MessageSource }) => string;
	defaultInvalidMessage?: string;
};

type IssueLike = { message: string };

const DEFAULT_SENTINEL = '\u0000__ZOD_DEFAULT__';

const silentError = () => DEFAULT_SENTINEL;

function isEmptyValue(value: unknown): boolean {
	if (value == null) return true;
	if (typeof value === 'string') return value.trim() === '';
	if (Array.isArray(value)) return value.length === 0;
	return false;
}

function pickAuthoredMessage(issues: IssueLike[]): string | null {
	for (const issue of issues) {
		if (issue.message && issue.message !== DEFAULT_SENTINEL) return issue.message;
	}
	return null;
}

/**
 * Validates a whole field map at once.
 *
 * The result is memoized on the field **values**, because callers rebuild `fieldsDef` as an inline
 * object on every render — without that, each render of the consumer re-ran `safeParse` for every
 * field and handed back a fresh `fields` object, which also broke memoization further down. Keying on
 * values is consistent with `matcher`'s signature, which declares `(value, allValues)` as its only
 * inputs: a matcher that closes over unrelated external state is outside that contract and would go
 * stale here.
 */
function useFormValidation<T extends FieldsDef>(
	fieldsDef: T,
	options: UseFormValidationOptions = {},
): UseFormValidationReturn<T> {
	const { allowSchemaDefaults = false } = options;
	const formatLabeled = options.formatLabeled ?? ((msg, ctx) => `${ctx.label ?? ''}: ${msg}`);
	const defaultInvalidMessage = options?.defaultInvalidMessage || 'معتبر نمی باشد';

	const keys = Object.keys(fieldsDef) as (keyof T & string)[];
	const keysKey = keys.join('|');
	const values = keys.map((key) => fieldsDef[key]?.value);

	// Values are compared by identity, one at a time, and a counter is bumped whenever one moves. The
	// counter is what the memo depends on, which keeps that dependency list a plain literal (the lint
	// rule requires one) while still comparing a `File` correctly — a serialized fingerprint would give
	// two different uploads the same shape and the field would never re-validate.
	const signature = useRef<{ keys: string; values: unknown[]; version: number }>({
		keys: keysKey,
		values,
		version: 0,
	});
	if (
		signature.current.keys !== keysKey ||
		signature.current.values.length !== values.length ||
		values.some((value, index) => value !== signature.current.values[index])
	) {
		signature.current = { keys: keysKey, values, version: signature.current.version + 1 };
	}
	const version = signature.current.version;

	return useMemo<UseFormValidationReturn<T>>(() => {
		const allValues: Record<string, unknown> = {};
		for (const key of keys) allValues[key] = fieldsDef[key]?.value;

		const fields = {} as { [K in keyof T]: FieldResult };
		const invalidKeys: (keyof T & string)[] = [];

		for (const key of keys) {
			const def = fieldsDef[key];
			if (!def) continue;

			const finish = (isValid: boolean, message: string, source: MessageSource) => {
				fields[key] = {
					label: def.label,
					placeholder: def.placeholder,
					isOptional: !!def.optional,
					isValid,
					message: isValid ? '' : message,
					labeledMessage: isValid ? '' : formatLabeled(message, { key, label: def.label, source }),
				};
				if (!isValid) invalidKeys.push(key);
			};

			if (def.optional && isEmptyValue(def.value)) {
				finish(true, '', 'fallback');
				continue;
			}

			if (!def.schema && !def.matcher) {
				// Reported, not thrown: this is an authoring mistake in the field map, and taking the whole
				// render down for it turns a one-line fix into a blank screen. The field stays invalid either way.
				if (process.env.NODE_ENV !== 'production') {
					console.error(`useFormValidation: field "${key}" needs a schema or matcher.`);
				}
				finish(false, def.invalidMessage || defaultInvalidMessage, 'fallback');
				continue;
			}

			let isValid = true;
			let message = def.invalidMessage || defaultInvalidMessage;
			let source: MessageSource = 'fallback';

			// ۱) schema
			if (def.schema) {
				const result = allowSchemaDefaults
					? def.schema.safeParse(def.value)
					: def.schema.safeParse(def.value, { error: silentError });

				if (!result.success) {
					isValid = false;
					const authored = allowSchemaDefaults
						? (result.error.issues[0]?.message ?? null)
						: pickAuthoredMessage(result.error.issues as IssueLike[]);

					if (authored != null) {
						message = authored; // پیام نوشته‌شده توسط ما
						source = 'schema';
					} else {
						message = def.invalidMessage || defaultInvalidMessage;
						source = 'fallback';
					}
				}
			}

			// ۲) matcher
			if (isValid && def.matcher) {
				const r = def.matcher(def.value, allValues);
				if (typeof r === 'string') {
					isValid = false;
					message = r;
					source = 'matcher';
				} else if (r === false) {
					isValid = false;
					message = def.invalidMessage || defaultInvalidMessage;
					source = 'fallback';
				}
				// null/undefined → Field Is Valid
			}

			finish(isValid, message, source);
		}

		const firstKey = invalidKeys[0];
		const first = firstKey != null ? fields[firstKey] : null;

		return {
			fields,
			isValidForm: invalidKeys.length === 0,
			invalidKeys,
			firstInvalidMessage: first ? first.message : null,
			firstInvalidLabeledMessage: first ? first.labeledMessage : null,
		};
	}, [version, allowSchemaDefaults, defaultInvalidMessage]);
}

export type {
	FieldDef,
	FieldResult,
	FieldsDef,
	MatcherResult,
	MessageSource,
	UseFormValidationOptions,
	UseFormValidationReturn,
};
export { useFormValidation };
