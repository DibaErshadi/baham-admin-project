import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const alias = {
	'@': fileURLToPath(new URL('./src', import.meta.url)),
	'@root': fileURLToPath(new URL('.', import.meta.url)),
};

// Unit tests default to Node. DOM-dependent hook tests opt in with
// `@vitest-environment jsdom`; tests mirror source under `src/tests/`.
export default defineConfig({
	resolve: { alias },
	test: {
		globals: true,
		// Preserve the pre-v5 mock-history behavior; suites reset mocks explicitly.
		clearMocks: false,
		environment: 'node',
		setupFiles: ['./src/tests/setup/global.ts'],
		include: ['src/tests/unit/**/*.{test,spec}.{ts,tsx}'],
	},
});
