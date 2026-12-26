import { describe, expect, it } from 'vitest';

import {
	gregorianToJalali,
	isJalaliLeapYear,
	jalaliMonthLength,
	jalaliToGregorian,
} from '@/helper/date-api/jalali-calendar';

describe('gregorianToJalali', () => {
	it('converts the anchor dates of the Iranian calendar', () => {
		expect(gregorianToJalali(2024, 3, 20)).toEqual({ jy: 1403, jm: 1, jd: 1 });
		expect(gregorianToJalali(2025, 3, 21)).toEqual({ jy: 1404, jm: 1, jd: 1 });
		expect(gregorianToJalali(1979, 2, 11)).toEqual({ jy: 1357, jm: 11, jd: 22 });
	});

	it('crosses the Gregorian new year without slipping a Jalali year', () => {
		expect(gregorianToJalali(2024, 12, 31)).toEqual({ jy: 1403, jm: 10, jd: 11 });
		expect(gregorianToJalali(2025, 1, 1)).toEqual({ jy: 1403, jm: 10, jd: 12 });
	});
});

describe('jalaliToGregorian', () => {
	it('is the exact inverse of gregorianToJalali', () => {
		expect(jalaliToGregorian(1403, 1, 1)).toEqual({ gy: 2024, gm: 3, gd: 20 });
		expect(jalaliToGregorian(1357, 11, 22)).toEqual({ gy: 1979, gm: 2, gd: 11 });
	});

	it('round-trips every first-of-month across a leap and a common year', () => {
		for (const jy of [1399, 1403]) {
			for (let jm = 1; jm <= 12; jm += 1) {
				const { gy, gm, gd } = jalaliToGregorian(jy, jm, 1);
				expect(gregorianToJalali(gy, gm, gd), `${jy}/${jm}/1`).toEqual({ jy, jm, jd: 1 });
			}
		}
	});

	it('round-trips the last day of Esfand in a leap year', () => {
		const { gy, gm, gd } = jalaliToGregorian(1403, 12, 30);
		expect(gregorianToJalali(gy, gm, gd)).toEqual({ jy: 1403, jm: 12, jd: 30 });
	});
});

describe('isJalaliLeapYear', () => {
	it('marks the 33-year-cycle leap years', () => {
		expect(isJalaliLeapYear(1403)).toBe(true);
		expect(isJalaliLeapYear(1399)).toBe(true);
		expect(isJalaliLeapYear(1404)).toBe(false);
		expect(isJalaliLeapYear(1400)).toBe(false);
	});

	it('agrees with the calendar itself — a leap year has 366 days', () => {
		for (const jy of [1399, 1400, 1403, 1404]) {
			const days = Array.from({ length: 12 }, (_, index) => jalaliMonthLength(jy, index + 1)).reduce(
				(a, b) => a + b,
				0,
			);
			expect(days, String(jy)).toBe(isJalaliLeapYear(jy) ? 366 : 365);
		}
	});
});

describe('jalaliMonthLength', () => {
	it('gives 31 days to the first six months and 30 to the next five', () => {
		for (let jm = 1; jm <= 6; jm += 1) expect(jalaliMonthLength(1403, jm), String(jm)).toBe(31);
		for (let jm = 7; jm <= 11; jm += 1) expect(jalaliMonthLength(1403, jm), String(jm)).toBe(30);
	});

	it('varies Esfand with the leap year', () => {
		expect(jalaliMonthLength(1403, 12)).toBe(30);
		expect(jalaliMonthLength(1404, 12)).toBe(29);
	});
});

describe('range guard', () => {
	it('throws rather than returning a silently wrong date outside the break table', () => {
		expect(() => jalaliToGregorian(-62, 1, 1)).toThrow(RangeError);
		expect(() => jalaliToGregorian(3178, 1, 1)).toThrow(RangeError);
	});
});
