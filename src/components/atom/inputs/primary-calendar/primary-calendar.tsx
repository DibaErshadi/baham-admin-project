'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

import { PrimarySelect } from '@/components/atom';
import { DateAPI, prototypes } from '@/helper';
import { cn } from '@/lib/utils';

export type PrimaryCalendarProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	value?: string | null;
	nowDate?: string | null;
	onChange?: null | ((iso: string, jalaali: string) => void);
	markDays?: string[];

	pastDate?: boolean;
	futureDate?: boolean;
};

export const PrimaryCalendar: React.FC<PrimaryCalendarProps> = ({
	boxProps,
	//
	nowDate = '',
	value = '',
	onChange = null,
	markDays = [],

	pastDate,
	futureDate,
}) => {
	const valueISO = value && Date.parse(value) ? new Date(value).toISOString() : '';
	const valueJalaali = valueISO ? DateAPI.toJalaliDate(valueISO) : '';

	const todayISO = new Date(nowDate && Date.parse(nowDate) ? nowDate : Date.now()).toISOString();
	const todayJalaali = DateAPI.toJalaliDate(todayISO);

	const findFirstDayDate = () => {
		const pickedDate = new Date(
			(Date.parse(value || '') && value) || (Date.parse(nowDate || '') && nowDate) || Date.now(),
		);
		const jalaaliPickDate = DateAPI.toJalaliDate(pickedDate);

		const [year, month] = [jalaaliPickDate.slice(0, 4), jalaaliPickDate.slice(5, 7)];

		return { year: +year, month: +month };
	};

	const [yearMonth, setYearMonth] = useState(() => findFirstDayDate());

	const changeSectionTime = (status: 'nextMonth' | 'nextYear' | 'prevMonth' | 'prevYear') => {
		let monthUpdate = yearMonth.month;
		let yearUpdate = yearMonth.year;

		if (status === 'nextMonth') {
			if (yearMonth.month >= 12) {
				monthUpdate = 1;
				yearUpdate = yearMonth.year + 1;
			} else {
				monthUpdate = yearMonth.month + 1;
				yearUpdate = yearMonth.year;
			}
		}

		if (status === 'nextYear') {
			monthUpdate = yearMonth.month;
			yearUpdate = yearMonth.year + 1;
		}

		if (status === 'prevMonth') {
			if (yearMonth.month <= 1) {
				monthUpdate = 12;
				yearUpdate = yearMonth.year - 1;
			} else {
				monthUpdate = yearMonth.month - 1;
				yearUpdate = yearMonth.year;
			}
		}

		if (status === 'prevYear') {
			monthUpdate = yearMonth.month;
			yearUpdate = yearMonth.year - 1;
		}

		setYearMonth((PS) => ({ ...PS, year: yearUpdate, month: monthUpdate }));
	};

	const changeHandler = (geoDate: string) => {
		const ts = Date.parse(geoDate);
		const result = ts ? new Date(ts).toISOString() : '';
		const jalaaliResult = ts ? DateAPI.toJalaliDate(result) : '';

		if (onChange) onChange(result, jalaaliResult);
	};

	const markDaysObj = useMemo(() => {
		return markDays.reduce<Record<string, string>>((result, current) => {
			const date = current && Date.parse(current) ? new Date(current) : null;
			if (!date) return result;

			// Mark days are matched on their calendar day, so read the UTC parts as a plain local day.
			const jalaali = DateAPI.toJalaliDate(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

			result[jalaali] = jalaali;

			return result;
		}, {});
	}, [markDays]);

	const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

	type DayCell = {
		day: number;
		iso: string;
		jalaali: string;
		weekDayNo: number;
		disabled: boolean;
	};

	// Built outside the JSX so the grid can be rendered as real rows: `role='grid'` needs `role='row'`
	// wrappers, which the previous flat `display:contents` layout had nowhere to put.
	const weeks = useMemo<(DayCell | null)[][]>(() => {
		const cells: (DayCell | null)[] = [];

		for (let i = 0; i < 31; i += 1) {
			const geo = DateAPI.fromJalali(yearMonth.year, yearMonth.month, i + 1);
			const jalaali = DateAPI.toJalaliDate(geo);
			const month = +jalaali.slice(5, 7);
			const day = +jalaali.slice(8, 10);
			if (month !== yearMonth.month) break;

			const iso = geo.toISOString();
			const weekDayNo = DateAPI.jalaliWeekDay(geo) + 1;
			// Leading blanks so the first day lands under its weekday column.
			if (i === 0) for (let gap = 0; gap < weekDayNo - 1; gap += 1) cells.push(null);

			const isToday = todayJalaali === jalaali;
			cells.push({
				day,
				iso,
				jalaali,
				weekDayNo,
				disabled: futureDate && iso && !isToday ? Date.parse(iso) < Date.parse(todayISO) : false,
			});
		}

		while (cells.length % 7 !== 0) cells.push(null);

		return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
	}, [yearMonth.year, yearMonth.month, todayJalaali, todayISO, futureDate]);

	const days = useMemo(() => weeks.flat().filter((c): c is DayCell => c !== null), [weeks]);

	// Roving focus: one day in the grid is tabbable, and the arrows move it.
	const dayRefs = useRef<Record<number, HTMLButtonElement | null>>({});
	const [focusedDay, setFocusedDay] = useState<number | null>(null);
	const shouldFocusRef = useRef(false);

	const selectedDay = days.find((d) => d.jalaali === valueJalaali)?.day;
	const todayDay = days.find((d) => d.jalaali === todayJalaali)?.day;
	const tabbableDay = focusedDay ?? selectedDay ?? todayDay ?? days[0]?.day ?? null;

	// Focus only after a key moved it, so opening the calendar does not steal focus into the grid.
	useEffect(() => {
		if (!shouldFocusRef.current || focusedDay === null) return;
		shouldFocusRef.current = false;
		dayRefs.current[focusedDay]?.focus();
	}, [focusedDay, yearMonth.year, yearMonth.month]);

	const moveFocus = (delta: number) => {
		if (tabbableDay === null) return;
		const target = tabbableDay + delta;
		const exists = days.some((d) => d.day === target);
		shouldFocusRef.current = true;

		// Stepping off either end walks into the neighbouring month rather than stopping dead.
		if (!exists) {
			changeSectionTime(delta > 0 ? 'nextMonth' : 'prevMonth');
			setFocusedDay(null);
			return;
		}
		setFocusedDay(target);
	};

	const gridKeyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
		// Physical arrows, logical direction: the page is RTL, so Left is the next day.
		const dayStep =
			(event.key === 'ArrowLeft' && 1) ||
			(event.key === 'ArrowRight' && -1) ||
			(event.key === 'ArrowDown' && 7) ||
			(event.key === 'ArrowUp' && -7) ||
			0;

		if (dayStep) {
			event.preventDefault();
			moveFocus(dayStep);
			return;
		}

		if (event.key === 'PageDown' || event.key === 'PageUp') {
			event.preventDefault();
			const forward = event.key === 'PageDown';
			// Shift jumps a year — the only way to reach `changeSectionTime`'s year steps from the UI.
			changeSectionTime(event.shiftKey ? (forward ? 'nextYear' : 'prevYear') : forward ? 'nextMonth' : 'prevMonth');
			setFocusedDay(null);
			return;
		}

		if (event.key === 'Home' || event.key === 'End') {
			event.preventDefault();
			shouldFocusRef.current = true;
			setFocusedDay(event.key === 'Home' ? (days[0]?.day ?? null) : (days[days.length - 1]?.day ?? null));
		}
	};

	const selectYearList =
		(pastDate && new Array<number>(151).fill(+(todayJalaali || '1403').slice(0, 4) - 150)) ||
		(futureDate && new Array<number>(11).fill(+(todayJalaali || '1403').slice(0, 4))) ||
		new Array<number>(21).fill(+(todayJalaali || '1403').slice(0, 4) - 10);

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div className='max-w-100 min-h-100 mx-auto p-2 select-none'>
				{/* Year Select */}
				<div className='flex items-center justify-between pt-2.5 gap-2'>
					<PrimarySelect
						boxProps={{ className: 'min-h-7.5 py-2 px-3' }}
						options={selectYearList.map((item, i) => ({ value: item + i, name: item + i }))}
						value={yearMonth.year}
						openOnFocus={false}
						onChange={(item) => setYearMonth((PS) => ({ ...PS, year: item?.value || yearMonth.year }))}
					/>
					<button
						type='button'
						onClick={() => changeHandler(todayISO)}
						className='text-xs font-medium flex items-center gap-1 text-text-secondary cursor-pointer brightness-125 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45'
					>
						<span>برو به امروز</span>
						<CalendarDays size={14} strokeWidth={2} aria-hidden='true' />
					</button>
				</div>
				{/* Month Select */}
				<div className='flex items-center justify-between pt-5 gap-2'>
					<button
						type='button'
						aria-label='ماه قبل'
						onClick={() => changeSectionTime('prevMonth')}
						className='rounded-md text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45'
					>
						<ChevronRight size={30} strokeWidth='2px' aria-hidden='true' />
					</button>
					<span aria-live='polite'>{prototypes.jalaliMonths[yearMonth.month] || ''} ماه</span>
					<button
						type='button'
						aria-label='ماه بعد'
						onClick={() => changeSectionTime('nextMonth')}
						className='rounded-md text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45'
					>
						<ChevronLeft size={30} strokeWidth='2px' aria-hidden='true' />
					</button>
				</div>
				{/* Header */}
				<div className='grid grid-cols-7 gap-1 text-xs pt-5 pb-5' aria-hidden='true'>
					{WEEKDAYS.map((name, i) => (
						<span key={name} className='col-span-1 flex items-center justify-center'>
							<span
								className={cn(
									'h-8.75 w-8.75 text-center rounded-full flex items-center justify-center',
									i === 6 ? 'text-danger/80' : 'text-text-tertiary',
								)}
							>
								{name}
							</span>
						</span>
					))}
				</div>
				{/* Body */}
				<div className='min-h-62.5'>
					<div
						role='grid'
						aria-label='تقویم'
						onKeyDown={gridKeyDownHandler}
						className='grid grid-cols-7 gap-1 text-xs py-2 border-t border-divider/30'
					>
						{weeks.map((week, w) => (
							<div key={w} role='row' className='contents'>
								{week.map((cell, c) => {
									if (!cell)
										return (
											<span key={c} role='gridcell' className='col-span-1 flex items-center justify-center'>
												<span className='w-8.75 h-8.75 flex items-center justify-center text-center rounded-full opacity-20'>
													-
												</span>
											</span>
										);

									const isActive = cell.jalaali === valueJalaali;
									const isToday = cell.jalaali === todayJalaali;
									const isMark = !!markDaysObj?.[cell.jalaali];

									// The selected fill needs its own ink token; inheriting the Friday red left the day
									// unreadable.
									const stateClass =
										(isActive && 'bg-primary text-on-primary font-bold shadow-xs border border-primary') ||
										(isToday && 'border border-primary text-primary font-medium hover:bg-surface-tertiary') ||
										cn(
											'border border-transparent hover:bg-surface-tertiary',
											cell.weekDayNo === 7 ? 'text-danger/80' : 'text-text-primary',
										);

									return (
										<span
											key={c}
											role='gridcell'
											aria-selected={isActive}
											className='col-span-1 flex items-center justify-center'
										>
											<button
												type='button'
												ref={(el) => {
													dayRefs.current[cell.day] = el;
												}}
												disabled={cell.disabled}
												aria-current={isToday ? 'date' : undefined}
												aria-label={cell.jalaali}
												tabIndex={cell.day === tabbableDay ? 0 : -1}
												onClick={() => changeHandler(cell.iso)}
												onFocus={() => setFocusedDay(cell.day)}
												className={cn(
													cell.disabled && 'pointer-events-none opacity-40',
													'relative w-8.75 h-8.75 flex items-center justify-center text-center rounded-full cursor-pointer',
													'transition-colors duration-200 ease-premium',
													'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45',
													stateClass,
												)}
											>
												{cell.day}

												{isMark && (
													<span
														aria-hidden='true'
														className={cn(
															'absolute h-2 w-2 rounded-full top-0 inset-s-0 animate-pulse',
															isActive ? 'bg-on-primary' : 'bg-success-fill',
														)}
													/>
												)}
											</button>
										</span>
									);
								})}
							</div>
						))}
					</div>

					{value && (
						<div className='flex items-center justify-end pt-2'>
							<button
								type='button'
								onClick={() => changeHandler('')}
								className='cursor-pointer text-danger text-xs rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40'
							>
								پاک کردن
							</button>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};
