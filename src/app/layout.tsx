import type { Metadata, Viewport } from 'next';

import { iranSans } from '@/assets/fonts/local-fonts';
import { siteConfig } from '@/lib/site-config';

import { LayoutProvider } from './layout-provider';

export const metadata: Metadata = {
	title: {
		default: siteConfig.name,
		template: siteConfig.titleTemplate,
	},
	description: siteConfig.description,
	applicationName: siteConfig.name,
	generator: 'Next.js',
	keywords: siteConfig.keywords,
	referrer: 'strict-origin-when-cross-origin',
	appleWebApp: {
		capable: true,
		statusBarStyle: 'black-translucent',
		title: siteConfig.shortName,
	},
	manifest: '/manifest.webmanifest',
	icons: {
		icon: [
			{ url: '/favicon.ico', sizes: 'any' },
			{ url: '/icons/192.png', sizes: '192x192', type: 'image/png' },
			{ url: '/icons/512.png', sizes: '512x512', type: 'image/png' },
		],
		apple: [{ url: '/icons/192.png', sizes: '192x192', type: 'image/png' }],
	},
};

export const viewport: Viewport = {
	themeColor: [
		{ media: '(prefers-color-scheme: light)', color: siteConfig.themeColor.light },
		{ media: '(prefers-color-scheme: dark)', color: siteConfig.themeColor.dark },
	],
	width: 'device-width',
	initialScale: 1,
	viewportFit: 'cover',
};

type RootLayoutProps = {
	children: React.ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
	return (
		<html lang={siteConfig.lang} dir={siteConfig.dir} suppressHydrationWarning className={iranSans.variable}>
			<body className={iranSans.className}>
				<LayoutProvider>{children}</LayoutProvider>
			</body>
		</html>
	);
}
