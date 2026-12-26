'use client';

import { useState } from 'react';

import { Info, Maximize, Minimize, X } from 'lucide-react';

import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { cn } from '@/lib/utils';

export type PureModalProps = {
	children?: React.ReactNode;
	backdropBgColor?: string;
	boxProps?: React.ComponentProps<'div'>;
	boxSize?: string;
	boxBgColor?: string;
	closeIconClass?: string;
	closeIconPosition?: string;
	closeIconTextColor?: string;
	fullscreenIconClass?: string;
	fullscreenIconPosition?: string;
	fullscreenIconTextColor?: string;
	enterAnimation?: string;
	leaveAnimation?: string;
	onClose?: (() => void) | null;
	onCloseDisabled?: boolean;
	render?: (onClose: () => void) => React.ReactNode;
	backdropDisable?: boolean;
	hideCloseIcon?: boolean;
	disableOverflowY?: boolean;
	fullscreenEnable?: boolean;
	sideModal?: boolean;
	title?: string;
};

const LEAVE_ANIMATION_MS = 500;

export const PureModal: React.FC<PureModalProps> = ({
	children,

	backdropBgColor = 'bg-divider/60',
	sideModal,

	boxProps,
	boxSize = sideModal
		? 'mr-auto max-h-screen h-screen min-w-[80vw] max-w-[100vw] lg:min-w-[60vw] xl:min-w-[40vw]'
		: 'max-h-[90vh] min-h-12.5 max-w-[95vw] min-w-[90vw] sm:min-w-[75vw] md:min-w-[60vw] lg:min-w-[40vw]',
	boxBgColor = 'gradient-bg-surface-secondary',

	closeIconClass = '',
	closeIconPosition = 'left-4 top-4',
	closeIconTextColor = '',
	fullscreenIconClass = '',
	fullscreenIconPosition = 'left-11 top-4',
	fullscreenIconTextColor = '',

	enterAnimation = sideModal ? 'animate-modal-enter-left' : 'animate-modal-enter',
	leaveAnimation = sideModal ? 'animate-modal-leave-left' : 'animate-modal-leave',

	onClose = null,
	onCloseDisabled = false,
	render = undefined,
	backdropDisable = false,
	hideCloseIcon = false,
	disableOverflowY = false,
	fullscreenEnable = false,
	title,
}) => {
	const [fullscreen, setFullscreen] = useState(false);

	// Same split as PrimaryModal: the hook owns the page lock, Tab trap and focus restore, while the
	// backdrop press stays local — it is a click on the modal's own scrim, not outside the surface.
	const { surfaceRef, surfaceProps } = useOverlay<HTMLDivElement>({
		open: true,
		onClose: () => closeHandler(),
		closeOnOutside: false,
		closeOnEscape: !backdropDisable && !onCloseDisabled,
		lockScroll: true,
		trapFocus: true,
	});

	const closeHandler = () => {
		if (!onClose || onCloseDisabled) return;

		// The leave animation runs on the backdrop, which is this surface's parent.
		if (leaveAnimation) surfaceRef.current?.parentElement?.classList.add(leaveAnimation);

		setTimeout(() => onClose(), LEAVE_ANIMATION_MS);
	};

	const backdropCloseHandler = (e: React.MouseEvent<HTMLDivElement>) => {
		if (backdropDisable || e.target !== e.currentTarget) return;
		closeHandler();
	};

	const fullscreenHandler = () => setFullscreen((prev) => !prev);

	const iconClassName = 'absolute z-300 text-base! opacity-50 cursor-pointer hover:opacity-100 select-none';
	const FullscreenIcon = fullscreen ? Minimize : Maximize;

	return (
		<div
			className={cn(
				backdropBgColor,
				enterAnimation,
				'fixed z-300 top-0 bottom-0 right-0 left-0 flex flex-col items-center justify-center overflow-hidden backdrop-blur-md',
			)}
			onClick={backdropCloseHandler}
		>
			<div
				{...boxProps}
				{...surfaceProps}
				ref={surfaceRef}
				role='dialog'
				aria-modal='true'
				tabIndex={-1}
				className={cn(
					fullscreen ? 'w-screen h-screen top-0 left-0' : boxSize,
					boxBgColor,
					disableOverflowY ? '' : 'overflow-y-auto',
					fullscreen ? 'fixed' : 'relative',
					'rounded-2xl app-scrollbar outline-none',
					boxProps?.className,
				)}
			>
				{!hideCloseIcon && onClose && (
					<button
						type='button'
						onClick={closeHandler}
						aria-label='بستن'
						className={cn(closeIconClass, closeIconPosition, closeIconTextColor, iconClassName)}
					>
						<X size={22} strokeWidth='2px' />
					</button>
				)}

				{fullscreenEnable && (
					<button
						type='button'
						onClick={fullscreenHandler}
						aria-label={fullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
						className={cn(fullscreenIconClass, fullscreenIconPosition, fullscreenIconTextColor, iconClassName)}
					>
						<FullscreenIcon size={22} strokeWidth='2px' />
					</button>
				)}

				{title && (
					<div className='flex items-center p-4 gap-2 text-text-tertiary border-b border-divider/30 font-medium gradient-bg-surface-secondary'>
						<Info size={14} strokeWidth='3px' aria-hidden='true' />
						<span>{title}</span>
					</div>
				)}
				{children}
				{render?.(closeHandler)}
			</div>
		</div>
	);
};
