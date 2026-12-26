'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type LineChartTone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'secondary';

export type LineChartPoint = {
	id: string;
	/** Axis caption — only a thinned subset is printed, but every point keeps one for its tooltip. */
	label: string;
	value: number;
};

export type LineChartProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	points: LineChartPoint[];
	tone?: LineChartTone;
	/** Plot height in px; the width always fills the container. In `fill` mode it is the floor instead. */
	height?: number;
	/**
	 * Stretch the plot to the container's remaining height rather than pinning it to `height`. Use it
	 * when the chart shares a grid row with a taller card — a fixed plot would leave the dead space
	 * below it inside its own card. The caller still owns the growth (`flex-1` on `boxProps`).
	 */
	fill?: boolean;
	/** Sentence read in place of the plot by assistive tech. */
	ariaLabel: string;
	activeId?: string | null;
	onActiveChange?: (id: string | null) => void;
	valueFormatter?: (value: number) => string;
	/** Upper bound on printed axis captions; the series is thinned evenly to fit. */
	maxAxisLabels?: number;
};

// ─── Geometry ───────────────────────────────────────────────────────────────

// The plot is drawn in a normalized box and stretched by CSS (`preserveAspectRatio='none'`), so the
// series never has to know its pixel width. Strokes opt out of that stretch with `non-scaling-stroke`.
const VIEW_W = 1000;
const VIEW_H = 300;
const GRID_LINES = 4;

const niceCeiling = (value: number): number => {
	if (value <= 0) return 1;
	const magnitude = 10 ** Math.floor(Math.log10(value));
	const normalized = value / magnitude;
	const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;

	return step * magnitude;
};

// `Intl` compact notation spells the unit out in Persian («۲ میلیون»), which is three times the width
// of the axis gutter. The K/M suffix is the charting convention the design uses and stays two glyphs.
const compactNumber = (value: number): string => {
	const digits = (input: number): string => input.toLocaleString('fa-IR', { maximumFractionDigits: 1 });

	if (Math.abs(value) >= 1_000_000) return `${digits(value / 1_000_000)}M`;
	if (Math.abs(value) >= 1_000) return `${digits(value / 1_000)}K`;

	return digits(value);
};

// ─── Component ──────────────────────────────────────────────────────────────

export const LineChart: React.FC<LineChartProps> = ({
	boxProps,
	//
	points,
	tone = 'primary',
	height = 240,
	fill = false,
	ariaLabel,
	activeId = null,
	onActiveChange,
	valueFormatter,
	maxAxisLabels = 8,
}) => {
	const reduceMotion = useReducedMotion();

	// ─── Computed ─────────────────────────────────────────────────────────────

	const strokeToneMap: Record<LineChartTone, string> = {
		primary: 'stroke-primary',
		info: 'stroke-info',
		success: 'stroke-success',
		warning: 'stroke-warning',
		danger: 'stroke-danger',
		secondary: 'stroke-secondary',
	};

	const fillToneMap: Record<LineChartTone, string> = {
		primary: 'text-primary',
		info: 'text-info',
		success: 'text-success',
		warning: 'text-warning',
		danger: 'text-danger',
		secondary: 'text-secondary',
	};

	const dotToneMap: Record<LineChartTone, string> = {
		primary: 'bg-primary',
		info: 'bg-info-fill',
		success: 'bg-success-fill',
		warning: 'bg-warning-fill',
		danger: 'bg-danger-fill',
		secondary: 'bg-secondary',
	};

	const formatValue = valueFormatter ?? ((value: number) => value.toLocaleString('fa-IR'));
	const max = niceCeiling(Math.max(...points.map((point) => Math.max(point.value, 0)), 0));

	// A single sample has no run to draw, so it is pinned to the middle of the plot instead of the
	// leading edge where a lone dot reads as a truncated series.
	const xOf = (index: number): number => (points.length < 2 ? VIEW_W / 2 : (index / (points.length - 1)) * VIEW_W);
	const yOf = (value: number): number => VIEW_H - (Math.max(value, 0) / max) * VIEW_H;

	const coordinates = points.map((point, index) => ({ x: xOf(index), y: yOf(point.value) }));
	const linePath = coordinates.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join(' ');
	const areaPath = coordinates.length
		? `${linePath} L${coordinates[coordinates.length - 1]?.x ?? 0} ${VIEW_H} L${coordinates[0]?.x ?? 0} ${VIEW_H} Z`
		: '';

	const gridValues = Array.from({ length: GRID_LINES + 1 }, (_, index) => (max / GRID_LINES) * index).reverse();
	// Only every nth caption is printed. The kept ones are positioned at their own x rather than laid out
	// in one column per sample: a 30-point series gives each column ~25px, which truncates every label.
	const labelStride = Math.max(1, Math.ceil(points.length / maxAxisLabels));
	// Every other kept caption is dropped again below `@sm`: a phone gives the plot ~220px, where eight
	// captions collide. The thinning is a container query rather than a measured width because the plot
	// deliberately never learns its own pixel size (`preserveAspectRatio='none'` does the scaling).
	const axisLabels = points
		.map((point, index) => ({ point, index }))
		.filter((entry) => entry.index % labelStride === 0)
		.map((entry, order) => ({ ...entry, dense: order % 2 === 1 }));

	const activeIndex = points.findIndex((point) => point.id === activeId);
	const activePoint = activeIndex >= 0 ? points[activeIndex] : null;

	// The gradient id has to be unique per instance or a second chart on the page inherits the first
	// one's stops; the tone is part of the series identity, so it keys the id alongside the point count.
	const gradientId = `line-chart-${tone}-${points.length}`;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const activateHandler = (id: string | null) => {
		if (!onActiveChange) return;
		onActiveChange(id);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	if (!points.length) return null;

	return (
		// Time reads left-to-right in every locale's charting convention, so the plot opts out of the
		// document's RTL flow rather than reversing the series.
		<div
			{...boxProps}
			dir='ltr'
			className={cn('@container w-full', fill && 'flex h-full flex-col', boxProps?.className)}
		>
			{/* In `fill` mode the row owns the height (`flex-1` against a `min-h` floor) and both children
			    stretch into it; otherwise each keeps the fixed pixel box. */}
			<div className={cn('flex gap-2', fill && 'min-h-0 flex-1')} style={fill ? { minHeight: height } : undefined}>
				<div
					aria-hidden='true'
					className={cn(
						'flex w-14 shrink-0 flex-col justify-between text-end text-[10px] leading-none tabular-nums text-text-tertiary',
						fill && 'h-full',
					)}
					style={fill ? undefined : { height }}
				>
					{gridValues.map((value) => (
						<span key={value}>{compactNumber(value)}</span>
					))}
				</div>

				<div
					className={cn('relative min-w-0 flex-1', fill && 'h-full')}
					onMouseLeave={() => activateHandler(null)}
					style={fill ? undefined : { height }}
				>
					<svg
						viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
						preserveAspectRatio='none'
						role='img'
						aria-label={ariaLabel}
						className={cn('size-full overflow-visible', fillToneMap[tone])}
					>
						<defs>
							<linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
								<stop offset='0%' stopColor='currentColor' stopOpacity='0.28' />
								<stop offset='100%' stopColor='currentColor' stopOpacity='0' />
							</linearGradient>
						</defs>

						{gridValues.map((value) => (
							<line
								key={value}
								x1='0'
								x2={VIEW_W}
								y1={yOf(value)}
								y2={yOf(value)}
								vectorEffect='non-scaling-stroke'
								className='stroke-divider/20'
								strokeWidth={1}
								strokeDasharray='4 6'
							/>
						))}

						<motion.path
							d={areaPath}
							fill={`url(#${gradientId})`}
							initial={reduceMotion ? false : { opacity: 0 }}
							animate={{ opacity: 1 }}
							transition={motionPresets.transition(motionPresets.DURATION.slow)}
						/>

						<motion.path
							d={linePath}
							fill='none'
							strokeWidth={2}
							strokeLinecap='round'
							strokeLinejoin='round'
							vectorEffect='non-scaling-stroke'
							className={strokeToneMap[tone]}
							initial={reduceMotion ? false : { pathLength: 0 }}
							animate={{ pathLength: 1 }}
							transition={motionPresets.transition(motionPresets.DURATION.slower)}
						/>
					</svg>

					{activePoint && (
						<span
							aria-hidden='true'
							style={{
								left: `${(xOf(activeIndex) / VIEW_W) * 100}%`,
								top: `${(yOf(activePoint.value) / VIEW_H) * 100}%`,
							}}
							className={cn(
								'pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface-primary',
								dotToneMap[tone],
							)}
						/>
					)}

					{/* Hit targets are laid over the plot rather than drawn into it: an equal-width column per
					    sample keeps the pointer target usable on the dense end of a 30-day series. */}
					<div className='absolute inset-0 flex'>
						{points.map((point) => (
							<button
								key={point.id}
								type='button'
								aria-label={`${point.label}: ${formatValue(point.value)}`}
								className='h-full min-w-0 flex-1 cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'
								onMouseEnter={() => activateHandler(point.id)}
								onFocus={() => activateHandler(point.id)}
								onBlur={() => activateHandler(null)}
							/>
						))}
					</div>

					{activePoint && (
						<div
							dir='rtl'
							style={{ left: `${(xOf(activeIndex) / VIEW_W) * 100}%` }}
							className='pointer-events-none absolute top-1 -translate-x-1/2 rounded-lg border border-divider/30 bg-surface-primary px-2 py-1 text-center shadow-md'
						>
							<div className='text-[10px] leading-4 whitespace-nowrap text-text-tertiary'>{activePoint.label}</div>
							<div className='text-xs font-bold tabular-nums whitespace-nowrap text-text-primary'>
								{formatValue(activePoint.value)}
							</div>
						</div>
					)}
				</div>
			</div>

			<div aria-hidden='true' className='mt-2 flex gap-2'>
				<span className='w-14 shrink-0' />
				<div className='relative h-4 min-w-0 flex-1'>
					{axisLabels.map((entry) => (
						<span
							key={entry.point.id}
							style={{ left: `${(xOf(entry.index) / VIEW_W) * 100}%` }}
							className={cn(
								'absolute -translate-x-1/2 text-[10px] leading-4 whitespace-nowrap text-text-tertiary',
								entry.dense && 'hidden @sm:inline',
							)}
						>
							{entry.point.label}
						</span>
					))}
				</div>
			</div>
		</div>
	);
};
