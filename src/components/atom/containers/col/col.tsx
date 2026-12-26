import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

type Spans = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type ColProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;

	size?: Spans;
	smSize?: Spans;
	mdSize?: Spans;
	lgSize?: Spans;
};

// ─── Style Maps ─────────────────────────────────────────────────────────────

const colSpanMap: Record<Spans, string> = {
	1: 'col-span-1',
	2: 'col-span-2',
	3: 'col-span-3',
	4: 'col-span-4',
	5: 'col-span-5',
	6: 'col-span-6',
	7: 'col-span-7',
	8: 'col-span-8',
	9: 'col-span-9',
	10: 'col-span-10',
	11: 'col-span-11',
	12: 'col-span-12',
};

const smColSpanMap: Record<Spans, string> = {
	1: 'sm:col-span-1',
	2: 'sm:col-span-2',
	3: 'sm:col-span-3',
	4: 'sm:col-span-4',
	5: 'sm:col-span-5',
	6: 'sm:col-span-6',
	7: 'sm:col-span-7',
	8: 'sm:col-span-8',
	9: 'sm:col-span-9',
	10: 'sm:col-span-10',
	11: 'sm:col-span-11',
	12: 'sm:col-span-12',
};

const mdColSpanMap: Record<Spans, string> = {
	1: 'md:col-span-1',
	2: 'md:col-span-2',
	3: 'md:col-span-3',
	4: 'md:col-span-4',
	5: 'md:col-span-5',
	6: 'md:col-span-6',
	7: 'md:col-span-7',
	8: 'md:col-span-8',
	9: 'md:col-span-9',
	10: 'md:col-span-10',
	11: 'md:col-span-11',
	12: 'md:col-span-12',
};

const lgColSpanMap: Record<Spans, string> = {
	1: 'lg:col-span-1',
	2: 'lg:col-span-2',
	3: 'lg:col-span-3',
	4: 'lg:col-span-4',
	5: 'lg:col-span-5',
	6: 'lg:col-span-6',
	7: 'lg:col-span-7',
	8: 'lg:col-span-8',
	9: 'lg:col-span-9',
	10: 'lg:col-span-10',
	11: 'lg:col-span-11',
	12: 'lg:col-span-12',
};

// ─── Component ──────────────────────────────────────────────────────────────

export const Col: React.FC<ColProps> = ({
	children,
	boxProps,

	size = 12,
	smSize = undefined,
	mdSize = undefined,
	lgSize = undefined,
}) => {
	return (
		<div
			{...boxProps}
			className={cn(
				colSpanMap[size],
				smSize && smColSpanMap[smSize],
				mdSize && mdColSpanMap[mdSize],
				lgSize && lgColSpanMap[lgSize],
				boxProps?.className,
			)}
		>
			{children}
		</div>
	);
};
