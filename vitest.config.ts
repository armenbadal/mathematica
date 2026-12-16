import { defineConfig } from 'vitest/config';

// Vitest reads this file in preference to vite.config.ts. The app build keeps
// using vite.config.ts (base/build settings); this file only configures tests.
// The setup file works around Node 22+'s experimental `localStorage` getter
// shadowing jsdom's Storage (see tests/setup.ts).
export default defineConfig({
  test: {
    setupFiles: ['./tests/setup.ts'],
  },
});