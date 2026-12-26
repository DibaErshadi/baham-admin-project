import { ArrowLeft, ArrowRight } from 'lucide-react';

import { cn } from '@/lib/utils';

export type PrimaryPaginationProps = {
	boxProps?: React.ComponentProps<'div'>;

	onChange?: null | ((index: number) => void);
	pageSize?: number;
	pageIndex?: number;
	itemIndex?: number;
	total?: number;
	elClass?: string;
	bgColor?: string;
	borderColor?: string;
	buttonClass?: string;
	buttonBgColor?: string;
	buttonTextColor?: string;
	currentButtonBgColor?: string;
	currentTextColor?: string;
	jumpButtonBgColor?: string;
	jumpButtonTextColor?: string;
};

export const PrimaryPagination: React.FC<PrimaryPaginationProps> = ({
	// box Control
	boxProps,
	//
	onChange = null,
	pageSize = 10,
	pageIndex = 0,
	itemIndex = 0,
	total = 0,

	elClass = '',
	bgColor = 'bg-transparent',
	borderColor = 'border-text-tertiary/20',

	buttonClass = 'p-1',

	buttonBgColor = 'bg-transparent',
	buttonTextColor = 'text-text-secondary',

	currentButtonBgColor = 'bg-surface-tertiary',
	currentTextColor = 'text-text-primary',

	jumpButtonBgColor = 'bg-transparent',
	jumpButtonTextColor = 'text-text-secondary',
}) => {
	//

	const pageCount = Math.ceil(total / pageSize);
	const currentPage = pageIndex || Math.floor((itemIndex + pageSize - 1) / pageSize);

	const pageButtonSize = 3;

	const prevPageCount = Math.max(0, Math.min(currentPage - 1, pageButtonSize));
	const nextPageCount = Math.max(0, Math.min(pageButtonSize, pageCount - currentPage));

	const dotNextPage = pageCount - currentPage > pageButtonSize;
	const dotPrevPage = currentPage - 1 > pageButtonSize;

	if (!total || total < 1 || pageCount <= 1) return null;
	if (!pageIndex && !itemIndex) return null;

	const changeHandler = (index: number) => {
		if (onChange) onChange(index);
	};

	const CN = {
		el: cn(
			elClass,
			borderColor,
			bgColor,
			'min-h-17.5 flex items-center justify-center gap-0.5 rounded border-t text-xs px-4',
		),
		button: cn(
			buttonClass,
			borderColor,
			'flex items-center justify-center py-1 px-2 min-w-10 min-h-10 rounded-full hover:font-bold hover:scale-[102%]',
		),
		currentButton: cn(currentButtonBgColor || buttonBgColor, currentTextColor || buttonTextColor),
		jumpButton: cn(
			jumpButtonBgColor || buttonBgColor,
			jumpButtonTextColor || buttonTextColor,
			'flex items-center justify-center gap-2 border border-text-tertiary/30 rounded-[16px]! px-3',
		),
		deactiveButton: cn(buttonBgColor, buttonTextColor),
	};

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div className={CN.el}>
				<>
					<button
						type='button'
						className={cn(CN.button, 'ms-auto', CN.jumpButton, currentPage > 1 ? '' : 'pointer-events-none opacity-60')}
						onClick={() => changeHandler(pageIndex ? currentPage - 1 : itemIndex - pageSize)}
					>
						<ArrowRight size={18} strokeWidth='2px' />
						<span>قبلی</span>
					</button>
					<button
						type='button'
						className={cn(CN.button, 'mx-2', currentPage > 1 ? '' : 'pointer-events-none opacity-60')}
						onClick={() => changeHandler(1)}
					>
						<span>اولین</span>
					</button>
				</>

				{dotPrevPage && (
					<span aria-hidden='true' className={cn(CN.button, 'mx-2')}>
						…
					</span>
				)}

				{new Array(prevPageCount).fill('').map((_item, i) => (
					<button
						type='button'
						onClick={() =>
							changeHandler(
								pageIndex
									? i + currentPage - prevPageCount
									: (i + currentPage - prevPageCount) * pageSize - pageSize + 1,
							)
						}
						key={i}
						className={cn(CN.button, CN.deactiveButton)}
					>
						{i + currentPage - prevPageCount}
					</button>
				))}

				<button type='button' aria-current='page' className={cn(CN.button, CN.currentButton)}>
					{currentPage}
				</button>
				{new Array(nextPageCount).fill('').map((_item, i) => (
					<button
						type='button'
						onClick={() => changeHandler(pageIndex ? currentPage + i + 1 : pageSize * (currentPage + i) + 1)}
						key={i}
						className={cn(CN.button, CN.deactiveButton)}
					>
						{currentPage + i + 1}
					</button>
				))}

				{dotNextPage && (
					<span aria-hidden='true' className={cn(CN.button, 'mx-2')}>
						…
					</span>
				)}

				<>
					<button
						type='button'
						className={cn(CN.button, 'mx-2', currentPage < pageCount ? '' : 'pointer-events-none opacity-60')}
						onClick={() => changeHandler(pageIndex ? pageCount : pageCount * pageSize - pageSize + 1)}
					>
						<span>آخرین</span>
					</button>
					<button
						type='button'
						className={cn(
							CN.button,
							CN.jumpButton,
							'me-auto',
							currentPage < pageCount ? '' : 'pointer-events-none opacity-60',
						)}
						onClick={() => changeHandler(pageIndex ? currentPage + 1 : itemIndex + pageSize)}
					>
						<span>بعدی</span>
						<ArrowLeft size={18} strokeWidth='2px' />
					</button>
				</>
			</div>
		</div>
	);
};
