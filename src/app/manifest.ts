import type { MetadataRoute } from 'next';

import { siteConfig } from '@/lib/site-config';

const manifest = (): MetadataRoute.Manifest => ({
	name: siteConfig.name,
	short_name: siteConfig.shortName,
	description: siteConfig.description,
	start_url: '/',
	scope: '/',
	display: 'standalone',
	background_color: siteConfig.backgroundColor,
	theme_color: siteConfig.themeColor.light,
	lang: siteConfig.lang,
	dir: siteConfig.dir,
	icons: [
		{ src: '/icons/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
		{ src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
		{ src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
	],
});

export default manifest;
