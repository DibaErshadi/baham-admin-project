// @vitest-environment jsdom

import vm from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ColorThemeDefinition } from '@/helper/color-theme-api/color-theme-api';
import { ColorThemeAPI } from '@/helper/color-theme-api/color-theme-api';

const firstTheme: ColorThemeDefinition = {
	version: 1,
	id: 'first',
	common: {
		'--color-primary-40': '#123456',
		'--color-secondary-40': '#abcdef',
	},
	modes: {
		light: { '--color-primary': 'var(--color-primary-40)' },
		dark: { '--color-primary': '#fedcba' },
	},
};

const secondTheme: ColorThemeDefinition = {
	version: 1,
	id: 'second',
	common: { '--color-tertiary-40': '#654321' },
	modes: { light: {}, dark: {} },
};

describe('ColorThemeAPI', () => {
	beforeEach(() => {
		localStorage.clear();
		document.documentElement.removeAttribute('style');
		document.documentElement.dataset.theme = 'light';
		ColorThemeAPI.reset();
	});

	it('persists and applies common plus the active mode', () => {
		expect(ColorThemeAPI.set(firstTheme)).toBe(true);
		expect(ColorThemeAPI.read()).toEqual(firstTheme);
		expect(document.documentElement.style.getPropertyValue('--color-primary-40')).toBe('#123456');
		expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('var(--color-primary-40)');
	});

	it('applies the dark map independently from the light map', () => {
		document.documentElement.dataset.theme = 'dark';
		ColorThemeAPI.set(firstTheme);

		expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#fedcba');
	});

	it('clears stale inline tokens before applying a partial replacement', () => {
		ColorThemeAPI.set(firstTheme);
		ColorThemeAPI.set(secondTheme);

		expect(document.documentElement.style.getPropertyValue('--color-primary-40')).toBe('');
		expect(document.documentElement.style.getPropertyValue('--color-secondary-40')).toBe('');
		expect(document.documentElement.style.getPropertyValue('--color-tertiary-40')).toBe('#654321');
	});

	it('filters unsafe names and values while retaining valid partial overrides', () => {
		ColorThemeAPI.set({
			version: 1,
			id: 'filtered',
			common: {
				'--color-primary-40': '#123456',
				'--color-dangerous': 'url(https://example.test/a)',
				'--spacing-hijack': '#ffffff',
			},
			modes: { light: {}, dark: {} },
		});

		expect(ColorThemeAPI.read()?.common).toEqual({ '--color-primary-40': '#123456' });
		expect(document.documentElement.style.getPropertyValue('--color-dangerous')).toBe('');
		expect(document.documentElement.style.getPropertyValue('--spacing-hijack')).toBe('');
	});

	it('rejects malformed definitions and resets to stylesheet values', () => {
		ColorThemeAPI.set(firstTheme);
		expect(ColorThemeAPI.set({ version: 2 })).toBe(false);

		ColorThemeAPI.reset();
		expect(ColorThemeAPI.read()).toBeNull();
		expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('');
	});

	it('re-applies a cross-tab storage update and notifies subscribers', () => {
		const listener = vi.fn();
		const unsubscribe = ColorThemeAPI.subscribe(listener);
		localStorage.setItem(ColorThemeAPI.storageKey, JSON.stringify(secondTheme));

		window.dispatchEvent(new StorageEvent('storage', { key: ColorThemeAPI.storageKey }));

		expect(document.documentElement.style.getPropertyValue('--color-tertiary-40')).toBe('#654321');
		expect(listener).toHaveBeenCalledTimes(1);
		unsubscribe();
	});

	it('bootstraps persisted colors synchronously before React owns the page', () => {
		localStorage.setItem(ColorThemeAPI.storageKey, JSON.stringify(firstTheme));
		localStorage.setItem('theme', 'dark');

		vm.runInNewContext(ColorThemeAPI.getBootstrapScript(), {
			document,
			localStorage,
			CSS: { supports: () => true },
		});

		expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#fedcba');
		expect(document.documentElement.style.getPropertyValue('--color-primary-40')).toBe('#123456');
		expect(document.documentElement.dataset.theme).toBe('dark');
		expect(document.documentElement.style.colorScheme).toBe('dark');
	});

	it('bootstraps the stored mode even when no custom palette exists', () => {
		localStorage.setItem('theme', 'dark');

		vm.runInNewContext(ColorThemeAPI.getBootstrapScript(), {
			document,
			localStorage,
		});

		expect(document.documentElement.dataset.theme).toBe('dark');
		expect(document.documentElement.style.colorScheme).toBe('dark');
	});
});
