/**
 * Central project identity — edit this single file when copying the starter to a new project.
 * Consumed by root metadata, PWA manifest, and template headers/branding.
 */
export const siteConfig = {
	name: 'هم‌نشین',
	shortName: 'هم‌نشین',
	titleTemplate: 'هم‌نشین | %s',
	description: 'سامانهٔ دورهمی افراد هم‌تیپ',
	keywords: ['هم‌نشین', 'با هم', 'دورهمی'] as string[],
	/** Mirrors light `--color-primary` and dark `--color-surface-secondary` in `assets/styles/theme/`. */
	themeColor: {
		light: '#1769d2',
		dark: '#08111f',
	},
	backgroundColor: '#ffffff',
	lang: 'fa',
	dir: 'rtl' as const,
} as const;
