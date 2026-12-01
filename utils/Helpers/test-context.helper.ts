import type { Page, TestInfo } from '@playwright/test';
import { capturePage } from '../evidence';
import { recorder, type TestContext } from '../steps';

export function createTestContext(page: Page, info: TestInfo): TestContext {
  return { capture: capturePage(page, info), step: recorder(page, info) };
}
