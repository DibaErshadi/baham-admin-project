'use client';

import { useLinkStatus } from 'next/link';
import { useEffect } from 'react';

import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import * as universal_navigation from '@/zustand/universal/navigation';

// ─── Types ──────────────────────────────────────────────────────────────────

export type LinkPendingProps = {
	boxProps?: React.ComponentProps<'span'>;
	spinner?: boolean;
	label?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

// Must be rendered *inside* the `<Link>` it reports on: `useLinkStatus` reads the pending state of
// its closest ancestor link, so a sibling placement silently never fires. Everything it draws is
// absolute against the nearest positioned ancestor — give the row `relative`, not the anchor, if the
// whole row should react — so appearing mid-navigation never reflows the row.
export const LinkPending: React.FC<LinkPendingProps> = ({
	boxProps,
	spinner = true,
	label = 'در حال باز کردن صفحه',
}) => {
	const { pending } = useLinkStatus();

	// Reporting the same signal the row draws keeps the global bar and the row on one source of
	// truth, and the cleanup clears a navigation that was cancelled rather than committed.
	useEffect(() => {
		if (!pending) return;

		universal_navigation.actions.start();
		return () => universal_navigation.actions.complete();
	}, [pending]);

	// ─── Render ───────────────────────────────────────────────────────────────

	if (!pending) return null;

	return (
		<>
			<span
				{...boxProps}
				aria-hidden='true'
				className={cn(
					'pointer-events-none absolute inset-0 flex items-center justify-end rounded-[inherit] bg-primary/10 pe-3',
					boxProps?.className,
				)}
			>
				{spinner && <Loader2 size={14} className='animate-spin text-primary' />}
			</span>
			<span role='status' className='sr-only'>
				{label}
			</span>
		</>
	);
};
