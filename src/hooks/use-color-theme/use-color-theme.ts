'use client';

import { useSyncExternalStore } from 'react';

import type { ColorThemeDefinition } from '@/helper/color-theme-api/color-theme-api';
import { ColorThemeAPI } from '@/helper/color-theme-api/color-theme-api';

export type UseColorThemeReturn = {
	colorTheme: ColorThemeDefinition | null;
	setColorTheme: (definition: ColorThemeDefinition) => boolean;
	resetColorTheme: () => void;
};

const setColorTheme = (definition: ColorThemeDefinition): boolean => ColorThemeAPI.set(definition);
const resetColorTheme = (): void => ColorThemeAPI.reset();

function useColorTheme(): UseColorThemeReturn {
	const colorTheme = useSyncExternalStore(
		ColorThemeAPI.subscribe,
		ColorThemeAPI.getSnapshot,
		ColorThemeAPI.getServerSnapshot,
	);

	return { colorTheme, setColorTheme, resetColorTheme };
}

export { useColorTheme };
