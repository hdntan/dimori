import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    root: __dirname,
    include: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      '@backend': path.resolve(__dirname, 'src'),
    },
  },
});
