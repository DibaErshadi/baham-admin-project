'use client';

import type { ReactNode } from 'react';

import { ShieldOff } from 'lucide-react';

import type { EmptyStateProps, EmptyStateSize } from '../empty-state/empty-state';
import { EmptyState } from '../empty-state/empty-state';

// ─── Types ──────────────────────────────────────────────────────────────────

export type NotAccessProps = {
	boxProps?: EmptyStateProps['boxProps'];
	//
	title?: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	size?: EmptyStateSize;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const NotAccess: React.FC<NotAccessProps> = ({
	boxProps,
	//
	title = 'دسترسی ندارید',
	description = 'برای مشاهده این بخش دسترسی لازم را ندارید. در صورت نیاز با مدیر سیستم تماس بگیرید.',
	action,
	size = 'lg',
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const iconSizeMap: Record<EmptyStateSize, number> = { sm: 20, md: 24, lg: 30 };

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<EmptyState
			boxProps={boxProps}
			icon={<ShieldOff size={iconSizeMap[size]} strokeWidth={1.5} />}
			title={title}
			description={description}
			action={action}
			size={size}
		/>
	);
};
