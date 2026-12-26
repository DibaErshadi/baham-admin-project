import { describe, expect, it } from 'vitest';

import { DateAPI } from '@/helper/date-api/date-api';
import { gregorianToJalali, jalaliToGregorian } from '@/helper/date-api/jalali-calendar';

describe('jalali-calendar conversion', () => {
	it('converts known anchor dates', () => {
		expect(gregorianToJalali(2026, 3, 21)).toEqual({ jy: 1405, jm: 1, jd: 1 });
		expect(jalaliToGregorian(1405, 1, 1)).toEqual({ gy: 2026, gm: 3, gd: 21 });
	});

	it('round-trips every day of a sample year', () => {
		const start = new Date(2025, 0, 1);

		for (let offset = 0; offset < 400; offset++) {
			const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
			const { jy, jm, jd } = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
			const back = jalaliToGregorian(jy, jm, jd);

			expect(back).toEqual({ gy: date.getFullYear(), gm: date.getMonth() + 1, gd: date.getDate() });
		}
	});

	it('handles a Jalali leap year (Esfand 30)', () => {
		// 1403 is a leap year: 1403/12/30 exists and maps back exactly.
		const { gy, gm, gd } = jalaliToGregorian(1403, 12, 30);
		expect(gregorianToJalali(gy, gm, gd)).toEqual({ jy: 1403, jm: 12, jd: 30 });
	});
});

describe('DateAPI.toJalaliDate / gregorianToJalaali', () => {
	it('formats a zero-padded Jalali date', () => {
		expect(DateAPI.toJalaliDate(new Date(2026, 2, 21))).toBe('1405/01/01');
	});

	it('exposes the full parts, including Persian names', () => {
		const parts = DateAPI.gregorianToJalaali(new Date(2026, 2, 21, 13, 5, 9));

		expect(parts).toMatchObject({
			year: '1405',
			month: '01',
			day: '01',
			monthName: 'فروردین',
			standardDate: '1405/01/01',
			standardTime: '13:05:09',
			standardFullDate: '1405/01/01 - 13:05:09',
		});
	});

	it('returns null / empty for an unparseable input', () => {
		expect(DateAPI.gregorianToJalaali('not-a-date')).toBeNull();
		expect(DateAPI.toJalaliDate('not-a-date')).toBe('');
	});

	it('accepts a string, an epoch and a Date', () => {
		const date = new Date(2026, 2, 21);
		expect(DateAPI.toJalaliDate(date.getTime())).toBe('1405/01/01');
		expect(DateAPI.toJalaliDate(date.toISOString())).toBe(DateAPI.toJalaliDate(date));
	});
});

describe('DateAPI.fromJalali / parseJalali', () => {
	it('builds a local-midnight Date', () => {
		const date = DateAPI.fromJalali(1405, 1, 1);

		expect(date.getFullYear()).toBe(2026);
		expect(date.getMonth()).toBe(2);
		expect(date.getDate()).toBe(21);
		expect(date.getHours()).toBe(0);
	});

	it('rolls a day overflow into the next month', () => {
		// 1405 is not a leap year, so 12/31 rolls forward.
		expect(DateAPI.toJalaliDate(DateAPI.fromJalali(1405, 12, 31))).toBe('1406/01/02');
	});

	it('parses both separators and rejects garbage', () => {
		expect(DateAPI.parseJalali('1405/01/01')?.getFullYear()).toBe(2026);
		expect(DateAPI.parseJalali('1405-1-1')?.getFullYear()).toBe(2026);
		expect(DateAPI.parseJalali('nope')).toBeNull();
		expect(DateAPI.parseJalali('')).toBeNull();
	});
});

describe('DateAPI helpers', () => {
	it('jalaliWeekDay is 0 for Saturday', () => {
		// 2026-03-21 is a Saturday.
		expect(DateAPI.jalaliWeekDay(new Date(2026, 2, 21))).toBe(0);
		expect(DateAPI.jalaliWeekDay(new Date(2026, 2, 22))).toBe(1);
		expect(DateAPI.jalaliWeekDay('nope')).toBe(0);
	});

	it('endOfDayTimestamp covers the whole local day', () => {
		const end = new Date(DateAPI.endOfDayTimestamp(new Date(2026, 2, 21)));

		expect(end.getHours()).toBe(23);
		expect(end.getMinutes()).toBe(59);
		expect(end.getSeconds()).toBe(59);
		expect(end.getMilliseconds()).toBe(999);
		expect(DateAPI.endOfDayTimestamp('nope')).toBeNaN();
	});

	it('toLocalIsoDateTime never shifts to UTC', () => {
		expect(DateAPI.toLocalIsoDateTime(new Date(2026, 2, 21, 0, 0, 0))).toBe('2026-03-21T00:00:00');
		expect(DateAPI.toLocalIsoDateTime('nope')).toBe('');
	});
});
