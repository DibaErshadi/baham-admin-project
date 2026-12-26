import { DateAPI } from '@/helper';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type DateTimeFormat = 'full' | 'date' | 'time' | 'full-without-second' | 'relative';

export type DateTimeProps = {
	boxProps?: React.ComponentProps<'time'>;
	//
	value?: number | string | Date | null;
	format?: DateTimeFormat;
	relativeTo?: number | Date;
	dir?: 'ltr' | 'rtl';
	fallback?: string;
};

// ─── Helpers ────────────────────────────────────────────────────────────────

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	['year', 60 * 60 * 24 * 365],
	['month', 60 * 60 * 24 * 30],
	['day', 60 * 60 * 24],
	['hour', 60 * 60],
	['minute', 60],
	['second', 1],
];

const toDate = (value: number | string | Date): Date | null => {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	if (typeof value === 'number') return new Date(value < 1e12 ? value * 1000 : value);
	const numericValue = Number(value);
	if (value.trim() && Number.isFinite(numericValue)) {
		return new Date(numericValue < 1e12 ? numericValue * 1000 : numericValue);
	}
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const stripSeconds = (value: string): string => value.replace(/(([۰-۹\d]{1,2}):([۰-۹\d]{1,2})):([۰-۹\d]{1,2})/, '$1');

const relativeText = (date: Date, relativeTo: number): string => {
	const rtf = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });
	const deltaSec = Math.round((date.getTime() - relativeTo) / 1000);
	const absSec = Math.abs(deltaSec);

	for (const [unit, secondsInUnit] of RELATIVE_UNITS) {
		if (absSec >= secondsInUnit || unit === 'second') return rtf.format(Math.round(deltaSec / secondsInUnit), unit);
	}

	return rtf.format(0, 'second');
};

type Jalali = ReturnType<typeof DateAPI.gregorianToJalaali>;

const resolveText = (date: Date, jalali: Jalali, format: DateTimeFormat, relativeTo: number): string => {
	switch (format) {
		case 'relative':
			return relativeText(date, relativeTo);
		case 'date':
			return jalali?.standardDate || '';
		case 'time':
			return jalali?.standardTime || '';
		case 'full-without-second':
			return stripSeconds(jalali?.standardFullDate || '');
		case 'full':
		default:
			return jalali?.standardFullDate || '';
	}
};

// ─── Component ──────────────────────────────────────────────────────────────

export const DateTime: React.FC<DateTimeProps> = ({
	boxProps,
	//
	value,
	format = 'full-without-second',
	relativeTo,
	dir = 'ltr',
	fallback = '-',
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const date = value === null || value === undefined || value === '' ? null : toDate(value);
	const jalali = date ? DateAPI.gregorianToJalaali(date) : null;

	const relativeTimestamp = relativeTo instanceof Date ? relativeTo.getTime() : (relativeTo ?? Date.now());
	const text = !date || !jalali ? fallback : resolveText(date, jalali, format, relativeTimestamp);

	const isFallback = text === fallback;
	const isRelative = format === 'relative';

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<time
			{...boxProps}
			dateTime={date ? date.toISOString() : undefined}
			dir={isRelative ? undefined : dir}
			className={cn(!isRelative && 'tabular-nums', isFallback && 'text-text-tertiary', boxProps?.className)}
		>
			{text}
		</time>
	);
};
