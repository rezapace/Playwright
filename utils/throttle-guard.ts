import type { Page } from '@playwright/test';

/**
 * Cermati membalas halaman "429 Too Many Requests" saat permintaan terlalu sering.
 * Tanpa pemeriksaan ini, kegagalan tampak seperti "menu tidak terlihat" dan
 * menyesatkan diagnosis ke arah locator.
 */
export async function assertNotThrottled(page: Page): Promise<void> {
  const status = await page.evaluate(() => ({
    title: document.title.trim(),
    body: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 120),
  }));
  if (status.title === '429' || /429 Too Many Requests/i.test(status.body)) {
    throw new Error(`Cermati membatasi permintaan (429 Too Many Requests) pada ${page.url()}. Tunggu beberapa menit lalu jalankan ulang; ini bukan kegagalan locator.`);
  }
}
