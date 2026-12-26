'use client';

import type { Cell, ColumnDef, Header, OnChangeFn, Row, RowData, SortingState } from '@tanstack/react-table';
import {
	constructSortFn,
	createSortedRowModel,
	metaHelper,
	rowSortingFeature,
	sortFn_datetime,
	tableFeatures,
	useTable,
} from '@tanstack/react-table';
import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';

import type { SimplePaginationProps } from '@/components/atom';
import { PrimaryTable } from '@/components/atom';
import { cn } from '@/lib/utils';

import type { ActionListItem, ActionsListProps } from '../../lists/actions-list/actions-list';
import { ActionsList } from '../../lists/actions-list/actions-list';

// ─── Types ──────────────────────────────────────────────────────────────────

export type DataTableAlign = 'start' | 'center' | 'end';

/** Presentation hints carried on `columnDef.meta`; the table turns them into token classes. */
export type DataTableColumnMeta = {
	align?: DataTableAlign;
	dir?: 'ltr' | 'rtl';
	className?: string;
	headerClassName?: string;
	width?: string;
	/** Keeps clicks inside the cell from reaching `onRowClick` — for cells that own controls. */
	stopRowClick?: boolean;
};

// ─── Table features ─────────────────────────────────────────────────────────

// Persian collation, so «آ»…«ی» order the way a reader expects and «۱۰» follows «۹». Registered
// under the names the auto-resolver probes (`text`/`alphanumeric`), so plain columns get it for free.
const sortFn_persian = constructSortFn({
	resolveDataValue: (dataValue: unknown) => (dataValue === null || dataValue === undefined ? '' : String(dataValue)),
	sort: (dataValueA: string, dataValueB: string) =>
		dataValueA.localeCompare(dataValueB, 'fa', { numeric: true, sensitivity: 'base' }),
});

export const dataTableFeatures = tableFeatures({
	rowSortingFeature,
	sortedRowModel: createSortedRowModel(),
	sortFns: { text: sortFn_persian, alphanumeric: sortFn_persian, datetime: sortFn_datetime },
	columnMeta: metaHelper<DataTableColumnMeta>(),
});

export type DataTableFeatures = typeof dataTableFeatures;
export type DataTableColumnDef<T extends RowData> = ColumnDef<DataTableFeatures, T>;

export type DataTableProps<T extends RowData> = {
	boxProps?: React.ComponentProps<'div'>;
	tableProps?: React.ComponentProps<'table'>;
	//
	header?: React.ReactNode;
	columns: DataTableColumnDef<T>[];
	data?: T[];
	loading?: boolean;
	refreshing?: boolean;
	failedContent?: React.ReactNode;
	getRowId?: (item: T, index: number) => string;
	onRowClick?: (item: T, index: number) => void;
	rowProps?: (item: T, index: number) => React.ComponentProps<'tr'>;

	showIndex?: boolean;
	indexHeader?: React.ReactNode;
	indexOffset?: number;
	actions?: (item: T, index: number) => ActionListItem[];
	actionsHeader?: React.ReactNode;
	actionsProps?: ActionsListProps;

	// Omit all three to let the table own sorting (client-side, current page only).
	sorting?: SortingState;
	onSortingChange?: OnChangeFn<SortingState>;
	manualSorting?: boolean;

	emptyContent?: React.ReactNode;
	emptyIcon?: React.ReactNode;
	paginationProps?: SimplePaginationProps;
	footer?: React.ReactNode;
};

// ─── Helpers ────────────────────────────────────────────────────────────────

// A fresh fallback array each render would invalidate every data-dependent row model.
const EMPTY_DATA: never[] = [];

const alignMap: Record<DataTableAlign, string> = {
	start: 'text-start',
	center: 'text-center',
	end: 'text-end',
};

// ─── Component ──────────────────────────────────────────────────────────────

export const DataTable = <T extends RowData>({
	boxProps,
	tableProps,
	//
	header,
	columns,
	data = EMPTY_DATA,
	loading = false,
	refreshing = false,
	failedContent,
	getRowId,
	onRowClick,
	rowProps,
	showIndex = true,
	indexHeader = 'ردیف',
	indexOffset = 0,
	actions,
	actionsHeader = '',
	actionsProps,
	sorting,
	onSortingChange,
	manualSorting,
	emptyContent = 'موردی برای نمایش وجود ندارد',
	emptyIcon,
	paginationProps,
	footer,
}: DataTableProps<T>) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	// Only the caller's data columns reach the table. The row-number and action columns are chrome:
	// they carry no sortable value, and folding them in would rebuild the column model every render,
	// since `actions` closes over the caller's handlers and is a new function each time.
	//
	// Options are merged over the feature defaults with a shallow spread, so a key present with an
	// `undefined` value erases its default — `onSortingChange: undefined` silently disables sorting.
	// Every optional passthrough is therefore spread in only when the caller supplied it.
	const table = useTable<DataTableFeatures, T>({
		features: dataTableFeatures,
		columns,
		data,
		...(getRowId ? { getRowId } : {}),
		...(manualSorting === undefined ? {} : { manualSorting }),
		...(sorting ? { state: { sorting } } : {}),
		...(onSortingChange ? { onSortingChange } : {}),
	});

	const headerGroup = table.getHeaderGroups().at(-1);
	const rows = table.getRowModel().rows;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const rowKeyDownHandler = (e: React.KeyboardEvent<HTMLTableRowElement>, item: T, index: number) => {
		if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
		e.preventDefault();
		onRowClick?.(item, index);
	};

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderHeaderCell = (headerCell: Header<DataTableFeatures, T>): React.ReactNode => {
		if (headerCell.isPlaceholder) return null;

		const meta = headerCell.column.columnDef.meta;
		const content = <table.FlexRender header={headerCell} />;

		if (!headerCell.column.getCanSort())
			return meta?.headerClassName ? <span className={meta.headerClassName}>{content}</span> : <span>{content}</span>;

		const dir = headerCell.column.getIsSorted();
		const Icon = dir === false ? ChevronsUpDown : dir === 'asc' ? ChevronUp : ChevronDown;

		return (
			<button
				type='button'
				onClick={headerCell.column.getToggleSortingHandler()}
				title='مرتب‌سازی در این صفحه'
				aria-label={
					dir ? (dir === 'asc' ? 'مرتب‌سازی صعودی در این صفحه' : 'مرتب‌سازی نزولی در این صفحه') : 'مرتب‌سازی در این صفحه'
				}
				className={cn(
					'group/sort -mx-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-md px-1.5 py-0.5',
					'cursor-pointer select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
					dir ? 'bg-primary/8 text-primary' : 'hover:bg-primary/5 hover:text-text-secondary',
					meta?.headerClassName,
				)}
			>
				{content}
				<Icon
					size={14}
					strokeWidth={2}
					className={cn('shrink-0 transition-opacity', dir ? 'opacity-100' : 'opacity-40 group-hover/sort:opacity-80')}
				/>
			</button>
		);
	};

	const renderCell = (cell: Cell<DataTableFeatures, T>, clickable: boolean): React.ReactNode => {
		const meta = cell.column.columnDef.meta;

		return (
			<td
				key={cell.id}
				onClick={clickable && meta?.stopRowClick ? (e) => e.stopPropagation() : undefined}
				className={cn(
					'text-sm text-text-secondary',
					meta?.dir === 'ltr' && 'dir-ltr text-right',
					meta?.dir === 'rtl' && 'dir-rtl',
					meta?.align && alignMap[meta.align],
					meta?.width,
					meta?.className,
				)}
			>
				<table.FlexRender cell={cell} />
			</td>
		);
	};

	const renderRow = (row: Row<DataTableFeatures, T>): React.ReactNode => {
		const index = row.getDisplayIndex();
		const extra = rowProps?.(row.original, index);
		const clickable = !!onRowClick;

		return (
			<tr
				{...extra}
				role={clickable ? 'button' : extra?.role}
				tabIndex={clickable ? 0 : extra?.tabIndex}
				onClick={clickable ? () => onRowClick(row.original, index) : extra?.onClick}
				onKeyDown={clickable ? (e) => rowKeyDownHandler(e, row.original, index) : extra?.onKeyDown}
				className={cn(
					'*:px-4 *:py-3.5 *:align-middle',
					clickable && 'cursor-pointer outline-none transition-colors focus-visible:bg-primary/5',
					extra?.className,
				)}
			>
				{showIndex && <td className='w-12 text-sm tabular-nums text-text-tertiary'>{indexOffset + index + 1}</td>}

				{row.getAllCells().map((cell) => renderCell(cell, clickable))}

				{actions && (
					<td className='w-px whitespace-nowrap' onClick={clickable ? (e) => e.stopPropagation() : undefined}>
						<ActionsList
							{...actionsProps}
							list={actions(row.original, index)}
							boxProps={{ ...actionsProps?.boxProps, className: cn('flex-nowrap', actionsProps?.boxProps?.className) }}
						/>
					</td>
				)}
			</tr>
		);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	const headerData: React.ReactNode[] = [
		...(showIndex ? [indexHeader] : []),
		...(headerGroup?.headers.map(renderHeaderCell) ?? []),
		...(actions ? [actionsHeader] : []),
	];

	return (
		<PrimaryTable<Row<DataTableFeatures, T>>
			boxProps={boxProps}
			tableProps={tableProps}
			header={header}
			loading={loading}
			refreshing={refreshing}
			failedContent={failedContent}
			headerData={headerData}
			bodyData={rows}
			rowKeyExtractor={(row) => row.id}
			bodyRender={renderRow}
			emptyContent={emptyContent}
			emptyIcon={emptyIcon}
			paginationProps={paginationProps}
			footer={footer}
		/>
	);
};
