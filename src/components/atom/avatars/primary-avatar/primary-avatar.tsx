'use client';

import { useEffect, useState } from 'react';

import { UserRound } from 'lucide-react';

import { cn } from '@/lib/utils';

export type PrimaryAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type PrimaryAvatarStatus = 'online' | 'offline' | 'busy' | 'away';

export type PrimaryAvatarProps = {
	boxProps?: React.ComponentProps<'span'>;
	imageProps?: Omit<React.ComponentProps<'img'>, 'alt' | 'height' | 'src' | 'width'>;
	src?: string | null;
	alt?: string;
	name?: string | null;
	fallback?: string;
	size?: PrimaryAvatarSize;
	status?: PrimaryAvatarStatus;
	statusLabel?: string;
};

const sizeMap: Record<PrimaryAvatarSize, { className: string; imageSize: number; status: string }> = {
	xs: { className: 'size-6 text-[10px]', imageSize: 24, status: 'size-2' },
	sm: { className: 'size-8 text-xs', imageSize: 32, status: 'size-2.5' },
	md: { className: 'size-10 text-sm', imageSize: 40, status: 'size-3' },
	lg: { className: 'size-12 text-base', imageSize: 48, status: 'size-3.5' },
	xl: { className: 'size-16 text-xl', imageSize: 64, status: 'size-4' },
};

const statusClassMap: Record<PrimaryAvatarStatus, string> = {
	online: 'bg-success-fill',
	offline: 'bg-divider',
	busy: 'bg-danger-fill',
	away: 'bg-warning-fill',
};

const statusLabelMap: Record<PrimaryAvatarStatus, string> = {
	online: 'آنلاین',
	offline: 'آفلاین',
	busy: 'مشغول',
	away: 'دور از دسترس',
};

const getInitials = (name?: string | null) =>
	name
		?.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part.at(0))
		.join('') || '';

export const PrimaryAvatar: React.FC<PrimaryAvatarProps> = ({
	boxProps,
	imageProps,
	src,
	alt,
	name,
	fallback,
	size = 'md',
	status,
	statusLabel,
}) => {
	const [imageFailed, setImageFailed] = useState(false);
	const config = sizeMap[size];
	const initials = fallback ?? getInitials(name);

	useEffect(() => setImageFailed(false), [src]);

	return (
		<span
			{...boxProps}
			className={cn(
				'relative inline-flex shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 font-semibold text-primary',
				config.className,
				boxProps?.className,
			)}
		>
			{src && !imageFailed ? (
				<img
					{...imageProps}
					alt={alt ?? name ?? ''}
					className={cn('size-full rounded-full object-cover', imageProps?.className)}
					height={config.imageSize}
					loading={imageProps?.loading ?? 'lazy'}
					src={src}
					width={config.imageSize}
					onError={(event) => {
						imageProps?.onError?.(event);
						setImageFailed(true);
					}}
				/>
			) : initials ? (
				<span aria-hidden='true'>{initials}</span>
			) : (
				<UserRound aria-hidden='true' className='size-1/2' strokeWidth={1.7} />
			)}

			{status && (
				<span
					aria-label={statusLabel ?? statusLabelMap[status]}
					className={cn(
						'absolute inset-e-0 bottom-0 rounded-full border-2 border-surface-primary',
						config.status,
						statusClassMap[status],
					)}
					role='status'
				/>
			)}
		</span>
	);
};
