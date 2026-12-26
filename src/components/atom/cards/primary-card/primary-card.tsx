import type { ReactNode } from 'react';

import { PackageOpen } from 'lucide-react';

import { ContentFailed, ContentLoader, EmptyState, PageLoader } from '@/components/atom';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryCardPadding = 'none' | 'sm' | 'md' | 'lg';

export type PrimaryCardProps = {
	children?: ReactNode;
	boxProps?: React.ComponentProps<'div'>;
	elProps?: React.ComponentProps<'div'>;
	//
	bgColor?: string;
	textColor?: string;
	//
	loading?: boolean;
	status?: 'init' | 'loading' | 'fail' | 'ok';
	loadingType?: 'pageLoader' | 'container' | (() => ReactNode) | null;
	onReload?: (() => void) | null;
	//
	notFound?: boolean;
	notFoundEl?: (() => ReactNode) | string | null;
	//
	padding?: PrimaryCardPadding;
	transparent?: boolean;
	shadow?: boolean;
	border?: boolean;
	rounded?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryCard: React.FC<PrimaryCardProps> = ({
	children,
	boxProps,
	elProps,
	//
	bgColor = 'bg-surface-primary',
	textColor = 'text-text-primary',
	//
	status,
	loading = false,
	loadingType = 'container',
	onReload = null,
	//
	notFound = false,
	notFoundEl = 'موردی یافت نشد',
	//
	padding = 'none',
	transparent = true,
	shadow = false,
	border = false,
	rounded = false,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const isLoading = loading || status === 'loading';
	const isFail = !loading && status === 'fail';
	const isNotFound = status === 'ok' && notFound && notFoundEl != null;

	const paddingMap: Record<PrimaryCardPadding, string> = {
		none: '',
		sm: 'p-3',
		md: 'p-4',
		lg: 'p-6',
	};

	const wrapperClassName = cn(
		'w-full',
		textColor,
		transparent ? 'bg-transparent' : bgColor,
		paddingMap[padding],
		isLoading && loadingType && 'pointer-events-none',
		shadow && 'shadow-sm',
		border && 'border border-divider/30',
		rounded && 'rounded-xl',
		elProps?.className,
	);

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderContent = () => {
		if (isNotFound) {
			if (typeof notFoundEl === 'function') return notFoundEl();
			return <EmptyState size='sm' icon={<PackageOpen size={22} />} title={notFoundEl} />;
		}
		if (isLoading && typeof loadingType === 'function') return loadingType();
		return children;
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<ContentLoader {...boxProps} className={cn(boxProps?.className)} loading={isLoading && loadingType === 'container'}>
			{isLoading && loadingType === 'pageLoader' && <PageLoader fullscreen={false} />}
			{isFail && <ContentFailed onReload={onReload} />}

			<div {...elProps} className={wrapperClassName}>
				{renderContent()}
			</div>
		</ContentLoader>
	);
};
