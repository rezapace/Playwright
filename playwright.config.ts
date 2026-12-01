import { defineConfig, devices } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { runSettings } from './config/run';
const { workers, headed } = runSettings();
export default defineConfig({ testDir: './src/test_case_scenario', outputDir: `test-results/${process.pid}-${randomUUID()}`, workers, fullyParallel: true, retries: 0,
  reporter: [['list'], ['./utils/artifacts.ts']], projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { headless: !headed, video: 'on', actionTimeout: 10000, trace: 'off', screenshot: 'only-on-failure' } });
