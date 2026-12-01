import { expect, type Page } from '@playwright/test';

export async function assertPageSettled(page: Page, context: string): Promise<void> {
  await expect.poll(() => page.evaluate(() => {
    const visible = (element: Element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0;
    };
    const loading = [...document.querySelectorAll('.loading-overlay, .loading-container, .overlay-loading-container, .sk-spinner, [aria-busy="true"], [class*="skeleton"]')].filter(visible).length;
    const logo = document.querySelector('img[alt="Cermati"]') as HTMLImageElement | null;
    return { loading, logo: !!logo && visible(logo) && logo.complete && logo.naturalWidth > 0 };
  }), { timeout: 20000, message: `${context} belum siap: loading atau logo belum lengkap` }).toEqual({ loading: 0, logo: true });
}
