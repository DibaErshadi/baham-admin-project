'use client';

import { motion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type SimplePaginationProps = {
	boxProps?: React.ComponentProps<'div'>;

	onChange?: (index: number) => void;
	onChangeSize?: (size: number) => void;
	pageSize?: number;
	pageIndex?: number;
	itemIndex?: number;
	total?: number;
};

const PAGE_SIZES = [10, 20, 50, 100];
const PAGE_BUTTON_SIZE = 2;

export const SimplePagination: React.FC<SimplePaginationProps> = ({
	// box Control
	boxProps,
	//
	onChange,
	onChangeSize,
	pageSize = 10,
	pageIndex = 0,
	itemIndex = 0,
	total = 0,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const pageCount = Math.ceil(total / pageSize);
	const currentPage = Math.max(1, pageIndex || Math.floor((itemIndex + pageSize - 1) / pageSize));

	const prevPageCount = Math.max(0, Math.min(currentPage - 1, PAGE_BUTTON_SIZE));
	const nextPageCount = Math.max(0, Math.min(PAGE_BUTTON_SIZE, pageCount - currentPage));

	const showStartJump = currentPage > 1 + PAGE_BUTTON_SIZE;
	const showEndJump = currentPage < pageCount - PAGE_BUTTON_SIZE;

	const CN = {
		el: 'flex min-h-12 flex-wrap items-center justify-center gap-0.5 bg-transparent text-xs',
		button:
			'flex items-center justify-center py-0.5 px-1 min-w-9 min-h-9 rounded-lg hover:bg-surface-tertiary cursor-pointer border-transparent bg-transparent text-text-secondary transition-colors',
		currentButton: 'bg-primary text-on-primary font-semibold hover:bg-primary-hover',
	};

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const changeHandler = (index: number) => {
		if (onChange) onChange(index);
	};

	if (!total || total < 1) return null;

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			{/* Wraps instead of overflowing: on a narrow screen the size picker and the page rail stack
			    rather than pushing the page into horizontal scroll. */}
			<div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1'>
				<div className='flex flex-wrap items-center gap-2 text-text-tertiary'>
					<span>سطر در صفحه</span>
					<span className='flex items-center gap-1'>
						{PAGE_SIZES.map((item, i) => {
							return (
								<div key={i} className='flex items-center gap-1'>
									{i !== 0 && <span className=''>/</span>}{' '}
									<motion.button
										type='button'
										aria-label={`نمایش ${item} سطر در صفحه`}
										aria-pressed={pageSize === item}
										whileHover={motionPresets.hoverGrow}
										whileTap={motionPresets.tap}
										transition={motionPresets.SPRING_STIFF}
										className={cn(
											'flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-md p-1 transition-colors',
											'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
											pageSize === item && 'text-primary font-semibold',
										)}
										onClick={() => onChangeSize?.(item)}
									>
										{item}
									</motion.button>
								</div>
							);
						})}
					</span>
				</div>

				{pageCount > 1 && (
					<div className={CN.el}>
						{showStartJump && (
							<>
								<motion.button
									type='button'
									whileHover={motionPresets.hoverGrow}
									whileTap={motionPresets.tap}
									transition={motionPresets.SPRING_STIFF}
									className={cn(CN.button, currentPage > 1 + PAGE_BUTTON_SIZE ? '' : 'pointer-events-none opacity-60')}
									onClick={() => changeHandler(1)}
								>
									<span>اولین</span>
								</motion.button>

								<span aria-hidden='true' className={cn(CN.button, 'opacity-70')}>
									…
								</span>
							</>
						)}

						{new Array(prevPageCount).fill('').map((_item, i) => (
							<motion.button
								type='button'
								onClick={() =>
									changeHandler(
										pageIndex
											? i + currentPage - prevPageCount
											: (i + currentPage - prevPageCount) * pageSize - pageSize + 1,
									)
								}
								key={i}
								whileHover={motionPresets.hoverGrow}
								whileTap={motionPresets.tap}
								transition={motionPresets.SPRING_STIFF}
								className={CN.button}
							>
								{i + currentPage - prevPageCount}
							</motion.button>
						))}

						<motion.button
							type='button'
							key={`current-${currentPage}`}
							initial={{ scale: 0.85 }}
							animate={{ scale: 1 }}
							transition={motionPresets.SPRING_STIFF}
							className={cn(CN.button, CN.currentButton)}
						>
							{currentPage}
						</motion.button>
						{new Array(nextPageCount).fill('').map((_item, i) => (
							<motion.button
								type='button'
								onClick={() => changeHandler(pageIndex ? currentPage + i + 1 : pageSize * (currentPage + i) + 1)}
								key={i}
								whileHover={motionPresets.hoverGrow}
								whileTap={motionPresets.tap}
								transition={motionPresets.SPRING_STIFF}
								className={CN.button}
							>
								{currentPage + i + 1}
							</motion.button>
						))}

						{showEndJump && (
							<>
								<span aria-hidden='true' className={cn(CN.button, 'opacity-70')}>
									…
								</span>

								<motion.button
									type='button'
									whileHover={motionPresets.hoverGrow}
									whileTap={motionPresets.tap}
									transition={motionPresets.SPRING_STIFF}
									className={cn(
										CN.button,
										currentPage < pageCount - PAGE_BUTTON_SIZE ? '' : 'pointer-events-none opacity-60',
									)}
									onClick={() => changeHandler(pageIndex ? pageCount : pageCount * pageSize - pageSize + 1)}
								>
									<span>آخرین</span>
								</motion.button>
							</>
						)}
					</div>
				)}
			</div>
		</div>
	);
};
