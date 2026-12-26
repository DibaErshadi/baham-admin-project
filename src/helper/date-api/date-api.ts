import { jalaliMonths, jalaliWeekDays } from '../prototypes';
import { gregorianToJalali, jalaliToGregorian } from './jalali-calendar';

export type JalaliDate = {
	/** `YYYY/MM/DD - HH:mm:ss` */
	standardFullDate: string;
	/** `YYYY/MM/DD` */
	standardDate: string;
	/** `HH:mm:ss` */
	standardTime: string;
	year: string;
	month: string;
	day: string;
	monthName: string;
	dayName: string;
	hours: string;
	minutes: string;
	seconds: string;
	timeStamp: number;
};

const pad2 = (value: number): string => String(value).padStart(2, '0');

const toDate = (input: string | number | Date): Date | null => {
	const date = new Date(input);
	return Number.isNaN(date.getTime()) ? null : date;
};

export class DateAPI {
	/**
	 * Convert a Gregorian date (string / epoch / `Date`) to its Jalali parts, read in
	 * the runtime's local time zone. Returns `null` for an unparseable input.
	 */
	static gregorianToJalaali(input: string | number | Date): JalaliDate | null {
		const date = toDate(input);
		if (!date) return null;

		const { jy, jm, jd } = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());

		const year = String(jy);
		const month = pad2(jm);
		const day = pad2(jd);
		const hours = pad2(date.getHours());
		const minutes = pad2(date.getMinutes());
		const seconds = pad2(date.getSeconds());

		const standardDate = `${year}/${month}/${day}`;
		const standardTime = `${hours}:${minutes}:${seconds}`;

		return {
			standardFullDate: `${standardDate} - ${standardTime}`,
			standardDate,
			standardTime,
			year,
			month,
			day,
			monthName: jalaliMonths[jm] ?? '',
			dayName: jalaliWeekDays[date.getDay() + 1] ?? '',
			hours,
			minutes,
			seconds,
			timeStamp: date.getTime(),
		};
	}

	/** Local Gregorian date → zero-padded Jalali `YYYY/MM/DD` (ASCII digits). `''` when unparseable. */
	static toJalaliDate(input: string | number | Date): string {
		const date = toDate(input);
		if (!date) return '';

		const { jy, jm, jd } = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
		return `${jy}/${pad2(jm)}/${pad2(jd)}`;
	}

	/**
	 * Jalali calendar parts → local-midnight `Date`. Out-of-range days roll over the
	 * same way a calendar grid expects (`1405/12/31` → `1406/01/02`).
	 */
	static fromJalali(jy: number, jm: number, jd: number): Date {
		const { gy, gm, gd } = jalaliToGregorian(jy, jm, 1);
		return new Date(gy, gm - 1, gd + (jd - 1));
	}

	/** Parse a `YYYY/MM/DD` (or `-` separated) Jalali string to a local-midnight `Date`. */
	static parseJalali(value: string): Date | null {
		const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(value.trim());
		if (!match) return null;

		const [, year = '', month = '', day = ''] = match;
		const date = DateAPI.fromJalali(Number(year), Number(month), Number(day));
		return Number.isNaN(date.getTime()) ? null : date;
	}

	/** Jalali week-day index of a Gregorian date — `0` = شنبه … `6` = جمعه. */
	static jalaliWeekDay(input: string | number | Date): number {
		const date = toDate(input);
		return date ? (date.getDay() + 1) % 7 : 0;
	}

	/**
	 * End-of-day instant (23:59:59.999, local time) for a date input. A date range's
	 * "to" bound is normally the picker's local-midnight value (`fromJalali`), which
	 * excludes the rest of that day — this rolls it forward to cover the full day.
	 * Returns `NaN` for an unparseable input.
	 */
	static endOfDayTimestamp(input: string | number | Date): number {
		const date = toDate(input);
		if (!date) return NaN;

		return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).getTime();
	}

	/**
	 * Local wall-clock `YYYY-MM-DDTHH:mm:ss` — the shape backends expect for a naive
	 * date-time bound. Unlike `toISOString()` this never shifts the value to UTC, so
	 * a local midnight stays `T00:00:00`. `''` when unparseable.
	 */
	static toLocalIsoDateTime(input: string | number | Date): string {
		const date = toDate(input);
		if (!date) return '';

		const datePart = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
		const timePart = `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;

		return `${datePart}T${timePart}`;
	}
}
