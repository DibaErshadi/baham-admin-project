import type { ZodType } from 'zod';
import { z } from 'zod';

// ─── Helpers ────────────────────────────────────────────────────────────────

export const isValid = (schema: ZodType, value: unknown): boolean => !!schema.safeParse(value)?.success;

export const isValidOptional = (schema: ZodType, value: unknown): boolean => {
	if (value === '' || value === undefined || value === null) return true;
	return schema.safeParse(value).success;
};

// ─── Schema Definitions ─────────────────────────────────────────────────────

export const Schema = {
	token: z.string().min(30, 'نامعتبر است'),
	postalCode: z.string().length(10, 'باید ۱۰ رقم باشد').regex(/^\d+$/, 'فقط شامل عدد است'),
	phone: z.string().length(11, 'باید ۱۱ رقم باشد').regex(/^\d+$/, 'فقط شامل عدد است'),
	cellphone: z
		.string()
		.length(11, 'باید ۱۱ رقم باشد')
		.startsWith('09', 'باید با ۰۹ شروع شود')
		.regex(/^\d+$/, 'فقط شامل عدد است'),
	password: z.string().min(6, 'حداقل ۶ کاراکتر'),
	username: z.string().min(3, 'حداقل ۳ کاراکتر'),
	name: z.string().min(3, 'حداقل ۳ کاراکتر'),
	lastName: z.string().min(1, 'الزامی است'),
	description: z.string().min(3, 'حداقل ۳ کاراکتر'),
	address: z.string().min(5, 'حداقل ۵ کاراکتر'),
	otp: z.string().length(6, 'باید ۶ رقم باشد').regex(/^\d+$/, 'فقط شامل عدد است'),
	date: z.string().min(1, 'الزامی است'),
	image: z.string().min(1, 'الزامی است'),
	email: z.string().email('نامعتبر است'),
	nationalNumber: z
		.string()
		.length(10, 'باید ۱۰ رقم باشد')
		.regex(/^\d+$/, 'فقط شامل عدد است')
		.refine((value) => {
			if (/^(\d)\1{9}$/.test(value)) return false;
			if (Number.parseInt(value.slice(3, 9), 10) === 0) return false;
			const check = Number.parseInt(value.slice(9, 10), 10);
			let sum = 0;
			for (let i = 0; i < 9; i += 1) sum += Number.parseInt(value.slice(i, i + 1), 10) * (10 - i);
			const remainder = sum % 11;
			return (remainder < 2 && check === remainder) || (remainder >= 2 && check === 11 - remainder);
		}, 'نامعتبر است'),
	json: z.string().refine((value) => {
		try {
			JSON.parse(value);
			return true;
		} catch {
			return false;
		}
	}, 'فرمت نامعتبر است'),
} as const;

// ─── Types ──────────────────────────────────────────────────────────────────

export type SchemaKeys = keyof typeof Schema;
export type SchemaMap = typeof Schema;
