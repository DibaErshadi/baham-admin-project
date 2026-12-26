// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { ColorThemeDefinition } from '@/helper/color-theme-api/color-theme-api';
import { ColorThemeAPI } from '@/helper/color-theme-api/color-theme-api';
import { useColorTheme } from '@/hooks/use-color-theme/use-color-theme';

const theme: ColorThemeDefinition = {
	version: 1,
	id: 'hook-theme',
	common: { '--color-primary-40': '#123456' },
	modes: { light: {}, dark: {} },
};

describe('useColorTheme', () => {
	beforeEach(() => {
		localStorage.clear();
		ColorThemeAPI.reset();
	});

	it('tracks same-tab set and reset operations', () => {
		const { result } = renderHook(() => useColorTheme());
		expect(result.current.colorTheme).toBeNull();

		act(() => {
			result.current.setColorTheme(theme);
		});
		expect(result.current.colorTheme).toEqual(theme);

		act(() => {
			result.current.resetColorTheme();
		});
		expect(result.current.colorTheme).toBeNull();
	});
});
