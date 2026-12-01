import { expect, type Locator } from '@playwright/test';
import type { Capture } from '../evidence';

export class WebHelper {
  static async verifyVisible(locator: Locator, message: string, timeout?: number): Promise<void> {
    if (timeout === undefined) {
      await expect(locator, message).toBeVisible();
    } else {
      await expect(locator, message).toBeVisible({ timeout });
    }
  }

  static async verifyImageLoaded(locator: Locator, message: string, timeout = 20000): Promise<void> {
    await WebHelper.verifyVisible(locator, message, timeout);
    await expect.poll(
      () => locator.evaluate(element => element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0),
      { timeout, message },
    ).toBe(true);
  }

  static async waitForFullOpacity(locator: Locator, childSelector: string, message: string, timeout = 10000): Promise<void> {
    await expect.poll(
      () => locator.evaluate((element, selector) =>
        [element, ...element.querySelectorAll(selector)].every(node => getComputedStyle(node).opacity === '1'), childSelector),
      { timeout, message },
    ).toBe(true);
  }

  static async captureReady(stage: string, readiness: () => Promise<void>, capture: Capture): Promise<void> {
    await readiness();
    await capture(stage);
  }
}
