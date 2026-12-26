'use client';

import { useId, useRef, useState } from 'react';

import { FileText, Trash2, UploadCloud } from 'lucide-react';

import { PrimaryButton } from '@/components/atom';
import type { ConvertedFile } from '@/helper';
import { Convert } from '@/helper';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type UploadedFile = ConvertedFile;

export type UploadFileSize = 'sm' | 'md' | 'lg';
export type UploadFileVariant = 'dropzone' | 'inline';
export type UploadFileError = 'size' | 'type' | 'count';

export type PrimaryUploadFileProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	value?: UploadedFile[];
	onChange?: ((files: UploadedFile[]) => void) | null;
	//
	multiple?: boolean;
	maxFiles?: number;
	maxSize?: number;
	accept?: string;
	//
	size?: UploadFileSize;
	variant?: UploadFileVariant;
	//
	label?: string;
	hint?: string;
	//
	disabled?: boolean;
	readOnly?: boolean;
	//
	isValid?: boolean | null;
	validationMessage?: string | false;
	onError?: ((reason: UploadFileError, file: File | null) => void) | null;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

const sizeMap: Record<UploadFileSize, { zone: string; icon: number; title: string; thumb: string }> = {
	sm: { zone: 'gap-1.5 px-3 py-4', icon: 20, title: 'text-xs', thumb: 'size-8' },
	md: { zone: 'gap-2 px-4 py-6', icon: 26, title: 'text-sm', thumb: 'size-10' },
	lg: { zone: 'gap-3 px-6 py-9', icon: 32, title: 'text-base', thumb: 'size-12' },
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryUploadFile: React.FC<PrimaryUploadFileProps> = ({
	boxProps,
	//
	value = [],
	onChange = null,
	//
	multiple = false,
	maxFiles = 5,
	maxSize = 1000000,
	accept = '*',
	//
	size = 'md',
	variant = 'dropzone',
	//
	label = 'فایل را اینجا رها کنید',
	hint = 'یا برای انتخاب کلیک کنید',
	//
	disabled = false,
	readOnly = false,
	//
	isValid = null,
	validationMessage = false,
	onError = null,
}) => {
	// ─── State ────────────────────────────────────────────────────────────────

	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);
	const [isDragging, setIsDragging] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// ─── Computed ─────────────────────────────────────────────────────────────

	const dims = sizeMap[size];
	const isLocked = disabled || readOnly;
	const isDanger = isValid === false || !!error;

	const zoneStateClass =
		(isDanger && 'border-danger bg-danger/5') ||
		(isDragging && 'border-primary bg-primary/5') ||
		'border-divider/40 bg-surface-secondary hover:border-primary/40';

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const rejectHandler = (reason: UploadFileError, file: File | null, message: string) => {
		setError(message);
		onError?.(reason, file);
	};

	const acceptsType = (file: File) => {
		if (!accept || accept === '*') return true;

		return accept.split(',').some((rule) => {
			const pattern = rule.trim();
			if (!pattern) return false;
			if (pattern.endsWith('/*')) return file.type.startsWith(pattern.slice(0, -1));
			if (pattern.startsWith('.')) return file.name.toLowerCase().endsWith(pattern.toLowerCase());
			return file.type === pattern;
		});
	};

	const filesHandler = async (fileList: FileList | null) => {
		if (!onChange || isLocked || !fileList?.length) return;

		setError(null);
		const incoming = multiple ? Array.from(fileList) : Array.from(fileList).slice(0, 1);

		const rejectedType = incoming.find((file) => !acceptsType(file));
		if (rejectedType) return rejectHandler('type', rejectedType, 'فرمت فایل مجاز نیست');

		const rejectedSize = maxSize ? incoming.find((file) => file.size > maxSize) : undefined;
		if (rejectedSize) return rejectHandler('size', rejectedSize, 'حجم فایل بیش از حد مجاز است');

		const converted = await Convert.filesToBase64(incoming);
		const kept = multiple ? [...value, ...converted] : converted;

		if (multiple && maxFiles && kept.length > maxFiles) {
			return rejectHandler('count', null, `حداکثر ${Convert.enDigitToFa(maxFiles)} فایل مجاز است`);
		}

		onChange(kept);
	};

	const changeHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
		void filesHandler(event.target.files);
		// Re-picking the same file must still fire `change`.
		event.target.value = '';
	};

	const dropHandler = (event: React.DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		setIsDragging(false);
		void filesHandler(event.dataTransfer.files);
	};

	const dragOverHandler = (event: React.DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		if (!isLocked) setIsDragging(true);
	};

	const openPickerHandler = () => {
		if (isLocked) return;
		inputRef.current?.click();
	};

	const zoneKeyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		openPickerHandler();
	};

	const removeHandler = (index: number) => {
		if (!onChange || isLocked) return;
		setError(null);
		onChange(value.filter((_, i) => i !== index));
	};

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderPreview = () => {
		if (!value.length) return null;

		return (
			<ul className='mt-2 flex flex-col gap-2'>
				{value.map((file, i) => (
					<li
						key={`${file.name}-${i}`}
						className='flex items-center gap-3 rounded-lg border border-divider/30 bg-surface-primary p-2'
					>
						{file.type.startsWith('image/') ? (
							// The preview source is a local Data URL, never a remote asset → plain <img>.
							<img src={file.src} alt='' className={cn('shrink-0 rounded-lg object-cover', dims.thumb)} />
						) : (
							<span
								className={cn(
									'flex shrink-0 items-center justify-center rounded-lg bg-surface-tertiary text-text-tertiary',
									dims.thumb,
								)}
							>
								<FileText size={18} />
							</span>
						)}

						<div className='min-w-0 grow'>
							<div className='truncate text-sm text-text-primary'>{file.name}</div>
							<div className='text-xs text-text-tertiary'>
								{Convert.enDigitToFa(Convert.addThousandSeparator(Math.ceil(file.size / 1024)))} کیلوبایت
							</div>
						</div>

						{!isLocked && (
							<button
								type='button'
								onClick={() => removeHandler(i)}
								aria-label={`حذف ${file.name}`}
								className='shrink-0 cursor-pointer rounded-md p-1 text-text-tertiary transition-colors duration-200 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40'
							>
								<Trash2 size={17} />
							</button>
						)}
					</li>
				))}
			</ul>
		);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<input
				id={inputId}
				ref={inputRef}
				type='file'
				className='hidden'
				accept={accept}
				multiple={multiple}
				disabled={isLocked}
				onChange={changeHandler}
			/>

			{variant === 'dropzone' ? (
				<div
					role='button'
					tabIndex={isLocked ? -1 : 0}
					aria-disabled={isLocked || undefined}
					onClick={openPickerHandler}
					onKeyDown={zoneKeyDownHandler}
					onDragOver={dragOverHandler}
					onDragLeave={() => setIsDragging(false)}
					onDrop={dropHandler}
					className={cn(
						'flex flex-col items-center justify-center rounded-xl border-2 border-dashed text-center',
						'transition-[border-color,background-color] duration-200 ease-premium',
						dims.zone,
						zoneStateClass,
						isLocked ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
						'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45',
					)}
				>
					<UploadCloud size={dims.icon} className={cn(isDanger ? 'text-danger' : 'text-primary')} />
					<div className={cn('font-medium text-text-primary', dims.title)}>{label}</div>
					{hint && <div className='text-xs text-text-tertiary'>{hint}</div>}
				</div>
			) : (
				<div className='flex items-center gap-2'>
					<PrimaryButton
						variant='outline'
						size='sm'
						content={label}
						disabled={isLocked}
						startIcon={<UploadCloud size={16} />}
						onClick={openPickerHandler}
					/>
					{hint && !value.length && <span className='text-xs text-text-tertiary'>{hint}</span>}
				</div>
			)}

			{renderPreview()}

			{(error || (isDanger && validationMessage)) && (
				<div className='flex min-h-6 items-end pr-1 text-xs text-danger'>{error || validationMessage}</div>
			)}
		</div>
	);
};
