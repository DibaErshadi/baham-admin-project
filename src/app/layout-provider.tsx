'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider, useTheme } from 'next-themes';
import { Toaster } from 'sonner';

// Leaf imports keep the root client chunk minimal across static public and protected routes.
import { RouteProgress } from '@/components/atom/statuses/route-progress/route-progress';
import { ColorThemeAPI } from '@/helper/color-theme-api/color-theme-api';
import { ServiceWorker } from '@/helper/service-worker/service-worker';
import { useColorTheme } from '@/hooks/use-color-theme/use-color-theme';
import { getQueryClient } from '@/services/adapters/query-client';
import * as universal_account from '@/zustand/universal/account';
import * as universal_breakpoint from '@/zustand/universal/breakpoint';
import * as universal_platform from '@/zustand/universal/platform';
import * as universal_pwaInstall from '@/zustand/universal/pwa-install';

import '@/assets/styles/global.css';

const ThemeColorSync = () => {
	const { resolvedTheme } = useTheme();
	const { colorTheme } = useColorTheme();

	useLayoutEffect(() => {
		if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') return;

		ColorThemeAPI.apply(colorTheme ?? ColorThemeAPI.read(), resolvedTheme);
		const styles = getComputedStyle(document.documentElement);
		const token = resolvedTheme === 'dark' ? '--color-surface-secondary' : '--color-primary';
		const color = styles.getPropertyValue(token).trim();

		if (!color) return;
		document.querySelectorAll<HTMLMetaElement>("meta[name='theme-color']").forEach((meta) => {
			meta.content = color;
		});
	}, [colorTheme, resolvedTheme]);

	return null;
};

export const LayoutProvider = ({ children }: { children: React.ReactNode }) => {
	const queryClient = getQueryClient();
	const isBootstrapInserted = useRef(false);

	useServerInsertedHTML(() => {
		if (isBootstrapInserted.current) return null;
		isBootstrapInserted.current = true;

		return (
			<script id='color-theme-bootstrap' dangerouslySetInnerHTML={{ __html: ColorThemeAPI.getBootstrapScript() }} />
		);
	});

	useEffect(() => {
		universal_breakpoint.actions.initialize();
		universal_platform.actions.initialize();
		universal_pwaInstall.actions.initialize();

		// Protected and sign server layouts already seed `AccountSeed` in `useLayoutEffect` before
		// this effect runs; only fetch `session/me` when no layout seeded the initial session.
		if (universal_account.getState().userLoginInfo === undefined) {
			void universal_account.actions.checkAndSetUserLoginInfo();
		}

		if (process.env.NODE_ENV !== 'development') {
			ServiceWorker.register('/sw.js', { scope: '/' }, { log: true });
		}

		// The BFF already cleared the httpOnly cookie on upstream 401; clearing local state here
		// avoids redundant logout requests when multiple queries fail together, and `useAuthGuard`
		// redirects mounted protected templates cleanly.
		const handleTokenExpired = () => {
			if (universal_account.getState().userLoginInfo === null) return;
			universal_account.actions.clearSessionState();
		};

		document.addEventListener('token-expired', handleTokenExpired);

		return () => {
			document.removeEventListener('token-expired', handleTokenExpired);
			universal_breakpoint.actions.destroy();
			universal_pwaInstall.actions.destroy();
		};
	}, []);

	return (
		<QueryClientProvider client={queryClient}>
			<MotionConfig reducedMotion='user'>
				<ThemeProvider
					attribute='data-theme'
					storageKey='theme'
					defaultTheme='light'
					enableSystem={false}
					disableTransitionOnChange
				>
					<ThemeColorSync />
					{children}
				</ThemeProvider>
			</MotionConfig>

			<RouteProgress />

			<Toaster
				position='top-center'
				swipeDirections={['right', 'left']}
				duration={4000}
				dir='rtl'
				richColors
				expand
				closeButton
			/>

			{process.env.NODE_ENV === 'development' && (
				<ReactQueryDevtools initialIsOpen={false} buttonPosition='bottom-left' />
			)}
		</QueryClientProvider>
	);
};
