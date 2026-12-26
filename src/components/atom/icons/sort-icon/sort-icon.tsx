import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';

import { cn } from '@/lib/utils';

export type SortIconProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'button'>;

	value?: string;
	ascName?: string;
	descName?: string;
	onChange?: ((value?: string) => void) | null;
	class_icon?: string;
};

export const SortIcon: React.FC<SortIconProps> = ({
	children,
	// box Control
	boxProps,

	value = '',
	ascName = '',
	descName = '',
	onChange = null,

	class_icon = 'ms-2',
}) => {
	const SortIcon =
		(value && value === ascName && ChevronUp) || (value && value === descName && ChevronDown) || ChevronsUpDown;

	const sortAction = () => {
		if (!onChange) return;
		if ((!value || (value !== ascName && value !== descName)) && ascName) onChange(ascName);
		else if (!value && descName) onChange(descName);
		else if (value === ascName && descName) onChange(descName);
		else if (value === ascName && !descName) onChange('');
		else if (value === descName) onChange('');
	};

	return (
		<button
			{...boxProps}
			type={boxProps?.type ?? 'button'}
			aria-label={boxProps?.['aria-label'] ?? 'تغییر مرتب‌سازی'}
			className={cn(
				'inline-flex min-h-9 items-center rounded-lg px-1.5 select-none transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
				boxProps?.className,
			)}
			onClick={sortAction}
		>
			<SortIcon aria-hidden='true' size={18} strokeWidth='1.5px' className={cn(class_icon)} />
			{children}
		</button>
	);
};
