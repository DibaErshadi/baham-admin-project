'use client';

import { useState } from 'react';

import { PrimaryDatepicker } from '@/components/atom';
import { DateAPI } from '@/helper';
import { cn } from '@/lib/utils';

export type DateRangeValue = { start: string; end: string };

export type DateRangePickerProps = {
	boxProps?: React.ComponentProps<'div'>;
	value: DateRangeValue;
	onChange: (value: DateRangeValue) => void;
	startLabel?: string;
	endLabel?: string;
	errorMessage?: string;
	jalaaliInput?: boolean;
	geoCalendar?: boolean;
	pastDate?: boolean;
	futureDate?: boolean;
};

const timestamp = (value: string, jalaaliInput: boolean) => {
	if (!value) return null;
	const date = jalaaliInput ? DateAPI.parseJalali(value) : new Date(value);
	const result = date?.getTime();
	return result !== undefined && Number.isFinite(result) ? result : null;
};

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
	boxProps,
	value,
	onChange,
	startLabel = 'از تاریخ',
	endLabel = 'تا تاریخ',
	errorMessage = 'تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.',
	jalaaliInput = true,
	geoCalendar = false,
	pastDate,
	futureDate,
}) => {
	const [endError, setEndError] = useState(false);

	const isBeforeStart = (end: string, start = value.start) => {
		const startTime = timestamp(start, jalaaliInput);
		const endTime = timestamp(end, jalaaliInput);
		return startTime !== null && endTime !== null && endTime < startTime;
	};

	return (
		<div {...boxProps} className={cn('grid gap-3 sm:grid-cols-2', boxProps?.className)}>
			<PrimaryDatepicker
				futureDate={futureDate}
				geoCalendar={geoCalendar}
				jalaaliInput={jalaaliInput}
				label={startLabel}
				pastDate={pastDate}
				value={value.start}
				onChange={(start) => {
					const end = value.end && isBeforeStart(value.end, start) ? '' : value.end;
					setEndError(false);
					onChange({ start, end });
				}}
			/>
			<PrimaryDatepicker
				futureDate={futureDate}
				geoCalendar={geoCalendar}
				isValid={endError ? false : null}
				jalaaliInput={jalaaliInput}
				label={endLabel}
				pastDate={pastDate}
				validationMessage={endError ? errorMessage : undefined}
				value={value.end}
				onChange={(end) => {
					const invalid = isBeforeStart(end);
					setEndError(invalid);
					if (!invalid) onChange({ ...value, end });
				}}
			/>
			{endError && (
				<p className='text-xs text-danger sm:col-start-2' role='alert'>
					{errorMessage}
				</p>
			)}
		</div>
	);
};
