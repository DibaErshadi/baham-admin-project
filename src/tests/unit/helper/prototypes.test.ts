import { describe, expect, it } from 'vitest';

import {
	arabicCharProtoType,
	geoMonths,
	geoWeekDays,
	jalaliMonths,
	jalaliWeekDays,
	persianDigitProtoType,
} from '@/helper/prototypes';

describe('prototypes lookup tables', () => {
	it('maps all ten Persian digits', () => {
		expect(Object.keys(persianDigitProtoType)).toHaveLength(10);
		expect(Object.values(persianDigitProtoType).sort()).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
	});

	it('maps the Arabic letter and digit forms', () => {
		expect(arabicCharProtoType['ك']).toBe('ک');
		expect(arabicCharProtoType['ي']).toBe('ی');
		expect(arabicCharProtoType['٥']).toBe('5');
	});

	it('carries twelve months and seven week days per calendar', () => {
		expect(Object.keys(jalaliMonths)).toHaveLength(12);
		expect(Object.keys(geoMonths)).toHaveLength(12);
		expect(Object.keys(jalaliWeekDays)).toHaveLength(7);
		expect(Object.keys(geoWeekDays)).toHaveLength(7);
	});

	it('indexes week days by `Date.getDay() + 1`', () => {
		expect(jalaliWeekDays[7]).toBe('شنبه');
		expect(geoWeekDays[7]).toBe('Saturday');
		expect(geoWeekDays[1]).toBe('Sunday');
	});
});
