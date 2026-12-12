import { configDefaults, defineConfig } from 'vitest/config';

// Unit tests only. The Playwright browser suite in e2e/ runs with `npm run test:e2e`.
export default defineConfig({ test: { exclude: [...configDefaults.exclude, 'e2e/**', '.before/**'] } });
