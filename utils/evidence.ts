import type { Page, TestInfo } from '@playwright/test';
export function capturePage(page: Page, info: TestInfo) {
  let i = 0;
  return async (stage: string) => {
    const number = String(++i).padStart(2, '0');
    const path = info.outputPath(`stage-${number}.png`);
    await page.screenshot({ path, timeout: 5000 });
    await info.attach(`${number} - ${stage}`, { path, contentType: 'image/png' });
  };
}
export type Capture = ReturnType<typeof capturePage>;
