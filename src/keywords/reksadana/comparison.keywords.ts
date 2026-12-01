import { expect, type Locator, type Page } from '@playwright/test';
import { assertPageSettled } from '../../../utils/page-ready';
import { exactText } from '../../../utils/locator-text';

const PERCENT = /^\s*[+-]?\d+[.,]\d+\s*%$/;

export class ComparisonKeywords {
  readonly lblReturn: Locator;
  readonly returnValues: Locator;
  readonly metricLabels: Locator;
  readonly productNames: Locator;

  constructor(readonly page: Page) {
    const returnLabel = "//*[contains(@class, 'compared-metric-section')]//*[contains(concat(' ', normalize-space(@class), ' '), ' no-margin ')][normalize-space(.)='Return 1 Tahun']";
    const returnSection = page.locator(`xpath=(${returnLabel}/parent::*[contains(@class, 'text-header-wrapper-tooltip')]/following-sibling::*[contains(@class, 'sub-section-container')])[1]`);
    this.returnValues = returnSection.locator("xpath=.//*[contains(@class, 'sub-section-container__box')]");
    this.productNames = page.locator("xpath=//*[contains(concat(' ', normalize-space(@class), ' '), ' compared-product-section ')]/*/p[contains(concat(' ', normalize-space(@class), ' '), ' text-support ')]");
    this.lblReturn = page.locator("xpath=(//*[contains(@class, 'no-margin')])[1]");
    this.metricLabels = page.locator("xpath=//*[contains(concat(' ', normalize-space(@class), ' '), ' sub-section-container ')]/preceding-sibling::*[contains(@class, 'text-header-wrapper-tooltip')]");
  }

  productName(name: string): Locator {
    return this.productNames.filter({ hasText: exactText(name) });
  }

  async verifyReturnLabel() {
    await expect(this.lblReturn, 'Perbandingan: metrik Return 1 Tahun tidak terlihat').toBeVisible({ timeout: 20000 });
  }

  async verifyProducts(names: readonly string[]) {
    for (const name of names) {
      await expect(this.productName(name), 'Perbandingan: produk terpilih tidak terlihat').toBeVisible();
    }
  }

  async verifyReturnValues() {
    for (const column of [1, 2]) {
      await expect(this.returnValues.nth(column - 1), `Perbandingan: nilai Return 1 Tahun kolom ${column} bukan persentase`).toHaveText(PERCENT);
    }
  }

  async verifyMetricLabels() {
    await expect(this.metricLabels.nth(1), 'Perbandingan: label metrik kurang dari dua').toBeVisible();
  }

  async expectReady(names: readonly string[]) {
    await this.verifyReturnLabel();
    await this.verifyProducts(names);
    await this.verifyReturnValues();
    await this.verifyMetricLabels();
    await assertPageSettled(this.page, 'Perbandingan');
  }
}
