import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: '.', testMatch: 'web-helper.spec.ts', reporter: 'list', use: { browserName: 'chromium' } });
