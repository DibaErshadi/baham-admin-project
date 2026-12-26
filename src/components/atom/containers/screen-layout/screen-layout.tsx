import type React from 'react';

import { cn } from '@/lib/utils';

type ScreenLayoutProps = {
	boxProps?: React.ComponentProps<'div'>;
	header?: React.ReactNode;
	footer?: React.ReactNode;
	children?: React.ReactNode;
};

export const ScreenLayout: React.FC<ScreenLayoutProps> = ({ boxProps, header, footer, children }) => {
	return (
		<div {...boxProps} className={cn('flex h-dvh min-h-0 flex-col overflow-hidden', boxProps?.className)}>
			{!!header && <div className='flex-none'>{header}</div>}
			{/* A flex scroller needs `min-h-0`; otherwise its content height can escape the viewport
			    and create a second document scrollbar beside the intended inner one. */}
			<div className='min-h-0 flex-1 overflow-auto overscroll-contain'>{children}</div>
			{!!footer && <div className='flex-none'>{footer}</div>}
		</div>
	);
};
