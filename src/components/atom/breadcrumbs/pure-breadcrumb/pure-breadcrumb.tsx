import { cn } from '@/lib/utils';

/**
 * A row of arbitrary records: the name and click keys are configurable, so the shape cannot be fixed
 * here. `PrimaryBreadcrumb.BreadcrumbPath` is the typed shape for the styled variant.
 */
export type PureBreadcrumbPath = Record<string, unknown>;

export type PureBreadcrumbProps = {
	//
	boxProps?: React.ComponentProps<'div'>;
	nameProperty?: string;
	onClickProperty?: string;
	seperator?: string;
	paths: PureBreadcrumbPath[];

	pathProps?: React.ComponentProps<'span'>;
	nameProps?: React.ComponentProps<'span'>;
	seperatorProps?: React.ComponentProps<'span'>;
};

export const PureBreadcrumb: React.FC<PureBreadcrumbProps> = ({
	// box Control
	boxProps,
	pathProps,
	nameProps,
	seperatorProps,
	//
	nameProperty = 'name',
	onClickProperty = 'onClick',
	seperator = '/',
	paths = [],
}) => {
	return (
		<div {...boxProps}>
			{paths.map((item, i) => {
				const candidate = item[onClickProperty];
				const clickHandler = typeof candidate === 'function' ? (candidate as React.MouseEventHandler) : undefined;

				return (
					<span
						{...pathProps}
						key={i}
						className={cn(clickHandler && 'cursor-pointer', pathProps?.className)}
						onClick={clickHandler}
					>
						<span key={`br-name-${i}`} {...nameProps}>
							{(item[nameProperty] as React.ReactNode) ?? ''}
						</span>
						{i + 1 < paths.length && (
							<span key={`br-seperator-${i}`} {...seperatorProps}>
								{seperator}
							</span>
						)}
					</span>
				);
			})}
		</div>
	);
};
