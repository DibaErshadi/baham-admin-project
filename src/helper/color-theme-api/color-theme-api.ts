import { LocalStorageAPI } from '../local-storage-api/local-storage-api';

export type ColorThemeMode = 'light' | 'dark';
export type ColorThemeToken = `--color-${string}` | '--shadow-color';
export type ColorThemeTokenMap = Partial<Record<ColorThemeToken, string>>;

export type ColorThemeDefinition = {
	version: 1;
	id: string;
	common: ColorThemeTokenMap;
	modes: Record<ColorThemeMode, ColorThemeTokenMap>;
};

const COLOR_THEME_STORAGE_KEY = 'color-theme';
const MODE_STORAGE_KEY = 'theme';
const TOKEN_NAME_PATTERN = /^(?:--color-[a-z0-9-]+|--shadow-color)$/i;
const TOKEN_REFERENCE_PATTERN = /^var\(--color-[a-z0-9-]+\)$/i;
const FALLBACK_COLOR_PATTERN =
	/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\([^;{}]+\)|[a-z]+)$/i;

const bootstrapScript = `(()=>{try{const root=document.documentElement;const mode=localStorage.getItem('${MODE_STORAGE_KEY}')==='dark'?'dark':'light';root.dataset.theme=mode;root.style.colorScheme=mode;const raw=localStorage.getItem('${COLOR_THEME_STORAGE_KEY}');if(raw){const data=JSON.parse(raw);if(data&&data.version===1&&typeof data.id==='string'&&data.common&&data.modes){const values=Object.assign({},data.common,data.modes[mode]||{});const namePattern=/^(?:--color-[a-z0-9-]+|--shadow-color)$/i;const refPattern=/^var\\(--color-[a-z0-9-]+\\)$/i;for(const name in values){const value=values[name];if(!namePattern.test(name)||typeof value!=='string')continue;const color=value.trim();if(!color||/[;{}]|url\\s*\\(/i.test(color))continue;if(!refPattern.test(color)&&typeof CSS!=='undefined'&&CSS.supports&&!CSS.supports('color',color))continue;root.style.setProperty(name,color)}}}if(typeof getComputedStyle==='function'){const token=mode==='dark'?'--color-surface-secondary':'--color-primary';const color=getComputedStyle(root).getPropertyValue(token).trim();if(color)document.querySelectorAll("meta[name='theme-color']").forEach((meta)=>{meta.content=color})}}catch{}})();`;

const listeners = new Set<() => void>();
let cachedTheme: ColorThemeDefinition | null | undefined;
let removeStorageListener: (() => void) | null = null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

const isColorValue = (value: string): boolean => {
	const color = value.trim();
	if (!color || /[;{}]|url\s*\(/i.test(color)) return false;
	if (TOKEN_REFERENCE_PATTERN.test(color)) return true;

	if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
		return CSS.supports('color', color);
	}

	return FALLBACK_COLOR_PATTERN.test(color);
};

const normalizeTokenMap = (value: unknown): ColorThemeTokenMap => {
	if (!isRecord(value)) return {};

	return Object.entries(value).reduce<ColorThemeTokenMap>((tokens, [name, tokenValue]) => {
		if (!TOKEN_NAME_PATTERN.test(name) || typeof tokenValue !== 'string' || !isColorValue(tokenValue)) return tokens;

		tokens[name as ColorThemeToken] = tokenValue.trim();
		return tokens;
	}, {});
};

const normalizeDefinition = (value: unknown): ColorThemeDefinition | null => {
	if (!isRecord(value) || value.version !== 1 || typeof value.id !== 'string' || !value.id.trim()) return null;
	if (!isRecord(value.modes)) return null;

	return {
		version: 1,
		id: value.id.trim(),
		common: normalizeTokenMap(value.common),
		modes: {
			light: normalizeTokenMap(value.modes.light),
			dark: normalizeTokenMap(value.modes.dark),
		},
	};
};

const getMode = (): ColorThemeMode => {
	if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') return 'dark';
	return LocalStorageAPI.getItem(MODE_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
};

const clearAppliedTokens = (): void => {
	if (typeof document === 'undefined') return;

	const style = document.documentElement.style;
	Array.from(style).forEach((name) => {
		if (TOKEN_NAME_PATTERN.test(name)) style.removeProperty(name);
	});
};

const emit = (): void => listeners.forEach((listener) => listener());

const storageChangeHandler = (event: StorageEvent): void => {
	if (event.key !== null && event.key !== COLOR_THEME_STORAGE_KEY) return;

	cachedTheme = ColorThemeAPI.read();
	ColorThemeAPI.apply(cachedTheme);
	emit();
};

export class ColorThemeAPI {
	static storageKey = COLOR_THEME_STORAGE_KEY;

	static getBootstrapScript = (): string => bootstrapScript;

	static read = (): ColorThemeDefinition | null => {
		const result = LocalStorageAPI.read<unknown>(COLOR_THEME_STORAGE_KEY);
		return result.status === 'ok' ? normalizeDefinition(result.value) : null;
	};

	static apply = (
		definition: unknown = ColorThemeAPI.read(),
		mode: ColorThemeMode = getMode(),
	): ColorThemeDefinition | null => {
		const theme = normalizeDefinition(definition);
		clearAppliedTokens();

		if (typeof document === 'undefined' || !theme) return theme;

		const style = document.documentElement.style;
		Object.entries({ ...theme.common, ...theme.modes[mode] }).forEach(([name, value]) => {
			if (value) style.setProperty(name, value);
		});

		return theme;
	};

	static set = (definition: unknown): boolean => {
		const theme = normalizeDefinition(definition);
		if (!theme) return false;

		const persisted = LocalStorageAPI.setItem(COLOR_THEME_STORAGE_KEY, theme, 'json');
		cachedTheme = theme;
		ColorThemeAPI.apply(theme);
		emit();
		return persisted;
	};

	static reset = (): void => {
		LocalStorageAPI.deleteItem(COLOR_THEME_STORAGE_KEY);
		cachedTheme = null;
		clearAppliedTokens();
		emit();
	};

	static getSnapshot = (): ColorThemeDefinition | null => {
		cachedTheme ??= ColorThemeAPI.read();
		return cachedTheme;
	};

	static getServerSnapshot = (): null => null;

	static subscribe = (listener: () => void): (() => void) => {
		listeners.add(listener);

		if (!removeStorageListener) {
			removeStorageListener = LocalStorageAPI.storageListener(storageChangeHandler).removeListener;
		}

		return () => {
			listeners.delete(listener);
			if (listeners.size > 0 || !removeStorageListener) return;

			removeStorageListener();
			removeStorageListener = null;
		};
	};
}
