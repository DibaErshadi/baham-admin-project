// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as universal_pwaInstall from '@/zustand/universal/pwa-install';

describe('universal_pwaInstall', () => {
	beforeEach(() => {
		universal_pwaInstall.actions.destroy();
		universal_pwaInstall.reset();
	});

	afterEach(() => {
		universal_pwaInstall.actions.destroy();
		vi.restoreAllMocks();
	});

	it('keeps initState strictly plain JSON without DOM event objects', () => {
		expect(() => JSON.stringify(universal_pwaInstall.initState)).not.toThrow();
		expect(universal_pwaInstall.initState).toEqual({
			status: 'idle',
			canInstall: false,
			isInstalled: false,
		});
	});

	it('tracks availability and accepted install via module-scoped prompt handle', async () => {
		const prompt = vi.fn(async () => undefined);
		const event = {
			prompt,
			userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
		} as unknown as universal_pwaInstall.BeforeInstallPromptEvent;

		universal_pwaInstall.actions.setPromptEvent(event);
		expect(universal_pwaInstall.getState()).toMatchObject({ status: 'available', canInstall: true });

		await universal_pwaInstall.actions.install();
		expect(prompt).toHaveBeenCalledTimes(1);
		expect(universal_pwaInstall.getState()).toMatchObject({
			status: 'installed',
			isInstalled: true,
			canInstall: false,
		});
	});

	it('dismisses the prompt cleanly', () => {
		const event = {
			prompt: vi.fn(),
			userChoice: Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' }),
		} as unknown as universal_pwaInstall.BeforeInstallPromptEvent;

		universal_pwaInstall.actions.setPromptEvent(event);
		universal_pwaInstall.actions.dismiss();

		expect(universal_pwaInstall.getState()).toMatchObject({ status: 'dismissed', canInstall: false });
	});
});
