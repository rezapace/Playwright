import { test, expect } from '@playwright/test';
import { WebHelper } from '../utils/Helpers/web.helper';

test('capture waits for readiness and preserves failures', async () => {
  const events: string[] = [];
  const failure = new Error('not ready');
  await expect(WebHelper.captureReady('screen', async () => {
    events.push('ready');
    throw failure;
  }, async () => { events.push('capture'); })).rejects.toBe(failure);
  expect(events).toEqual(['ready']);
  await WebHelper.captureReady('screen', async () => { events.push('ready'); }, async stage => { events.push(stage); });
  expect(events).toEqual(['ready', 'ready', 'screen']);
  await expect(WebHelper.captureReady('screen', async () => {}, async () => { throw failure; })).rejects.toBe(failure);
});

test('image readiness requires a visible successfully loaded image', async ({ page }) => {
  await page.setContent('<img id="image" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aFkAAAAASUVORK5CYII=">');
  const image = page.locator('#image');
  await WebHelper.verifyImageLoaded(image, 'image not ready', 1000);
  await image.evaluate(element => { (element as HTMLImageElement).src = 'data:image/png;base64,invalid'; });
  await expect(WebHelper.verifyImageLoaded(image, 'image not ready', 150)).rejects.toThrow('image not ready');
  await image.evaluate(element => { (element as HTMLElement).style.display = 'none'; });
  await expect(WebHelper.verifyImageLoaded(image, 'image hidden', 150)).rejects.toThrow('image hidden');
});

test('full opacity checks both dialog and child', async ({ page }) => {
  await page.setContent('<div id="dialog" style="opacity:1"><div class="popup" style="opacity:0.5"></div></div>');
  const dialog = page.locator('#dialog');
  await expect(WebHelper.waitForFullOpacity(dialog, '.popup', 'opacity pending', 150)).rejects.toThrow('opacity pending');
  await page.locator('.popup').evaluate(element => { (element as HTMLElement).style.opacity = '1'; });
  await WebHelper.waitForFullOpacity(dialog, '.popup', 'opacity pending', 1000);
});

test('visibility keeps Playwright message and explicit timeout', async ({ page }) => {
  await page.setContent('<div hidden>hidden</div>');
  const locator = page.getByText('hidden');
  let error: unknown;
  try { await WebHelper.verifyVisible(locator, 'custom visibility message', 150); } catch (caught) { error = caught; }
  expect(String(error)).toContain('custom visibility message');
  expect(String(error)).toContain('150ms');
  await page.setContent('<div>visible</div>');
  await WebHelper.verifyVisible(page.getByText('visible'), 'visible');
});
