import localFont from 'next/font/local';

/**
 * Default project font (`iransans`).
 * Other ready font families live beside this file (`iranyekan/`, `vazir/`, `crea/`, `lora/`) —
 * to switch fonts in a new project, point `src` below to the desired folder and weight files.
 */
export const iranSans = localFont({
	src: [
		{ path: './iransans/iransans-400.woff', weight: '400', style: 'normal' },
		{ path: './iransans/iransans-500.woff', weight: '500', style: 'normal' },
		{ path: './iransans/iransans-600.woff', weight: '600', style: 'normal' },
		{ path: './iransans/iransans-700.woff', weight: '700', style: 'normal' },
	],
	variable: '--font-iran-sans',
	display: 'swap',
});
