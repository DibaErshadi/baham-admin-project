'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

import { Calendar } from 'lucide-react';

import type { PrimaryInputProps } from '@/components/atom';
import { PrimaryInput, PrimaryModal } from '@/components/atom';
import { DateAPI } from '@/helper';
import { cn } from '@/lib/utils';

// The month grid is only needed once the modal opens — keep it out of the initial chunk.
const PrimaryCalendar = dynamic(
	() => import('../primary-calendar/primary-calendar').then((module) => module.PrimaryCalendar),
	{ ssr: false, loading: () => <div className='min-h-100' /> },
);

export type PrimaryDatepickerProps = PrimaryInputProps & {
	value?: string;
	jalaaliInput?: boolean;
	geoCalendar?: boolean;
	pastDate?: boolean;
	futureDate?: boolean;
};

export const PrimaryDatepicker: React.FC<PrimaryDatepickerProps> = ({
	//
	boxProps,
	elProps,
	jalaaliInput,
	geoCalendar,
	pastDate,
	futureDate,

	value,
	onChange,

	...props
}) => {
	const [showCalendar, setShowCalendar] = useState(false);

	const isValidDate = !jalaaliInput ? Date.parse(value || '') : /^\d{4}[/-]{1}\d{2}[/-]{1}\d{2}/.test(value || '');

	const valueISO =
		jalaaliInput && !geoCalendar
			? isValidDate
				? DateAPI.parseJalali(value || '')?.toISOString() || ''
				: ''
			: isValidDate
				? new Date(value || '')?.toISOString() || ''
				: '';

	const displayValue = geoCalendar ? valueISO || '' : valueISO ? DateAPI.toJalaliDate(valueISO) : '';

	return (
		<>
			<PrimaryInput
				{...props}
				value={displayValue}
				boxProps={{
					...boxProps,
					className: cn('cursor-pointer', boxProps?.className),
					onClick: () => setShowCalendar(true),
				}}
				elProps={{ ...elProps, className: cn('pointer-events-none', elProps?.className) }}
				readOnly
				prefix={() => <Calendar size={18} className='text-text-tertiary' />}
			/>

			{showCalendar && (
				<PrimaryModal
					onClose={() => setShowCalendar(false)}
					size='sm'
					hideCloseIcon
					body={(onClose) => (
						<PrimaryCalendar
							boxProps={{ className: 'p-2' }}
							value={valueISO}
							pastDate={pastDate}
							futureDate={futureDate}
							onChange={(geo, jalaali) => {
								if (onChange) onChange(jalaaliInput ? jalaali : geo);
								onClose();
							}}
						/>
					)}
				/>
			)}
		</>
	);
};
