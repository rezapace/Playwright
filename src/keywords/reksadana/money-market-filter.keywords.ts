import { expect, type Locator, type Page } from '@playwright/test';
import { WebHelper } from '../../../utils/Helpers/web.helper';

export class MoneyMarketFilterKeywords {
  readonly lblSyariah: Locator;
  readonly chkSyariah: Locator;
  readonly dialogFilter: Locator;
  readonly btnApply: Locator;

  constructor(page: Page) {
    this.dialogFilter = page.locator("xpath=//*[contains(concat(' ', normalize-space(@class), ' '), ' react-product-list-filter ')]");
    this.lblSyariah = this.dialogFilter.locator("xpath=.//label[normalize-space(.)='Syariah']");
    this.chkSyariah = this.dialogFilter.locator("xpath=.//input[@name='isShariaFilterActive']");
    this.btnApply = this.dialogFilter.locator("xpath=.//button[normalize-space(.)='Terapkan']");
  }

  async clickSyariah() {
    await this.lblSyariah.click();
  }

  async clickApply() {
    await this.btnApply.click();
  }

  async selectSyariah(capture: (stage: string) => Promise<void>) {
    await WebHelper.verifyVisible(this.dialogFilter, 'Filter: popup tidak terlihat');
    await WebHelper.verifyVisible(this.lblSyariah, 'Filter: opsi Syariah tidak terlihat');
    await this.clickSyariah();
    await expect(this.chkSyariah).toBeChecked();
    await WebHelper.waitForFullOpacity(this.dialogFilter, '.react-popup-container', 'Filter: animasi modal belum selesai');
    await capture('Syariah filter selected');
  }

  async apply() {
    await this.clickApply();
    await expect(this.dialogFilter, 'Filter: modal belum tertutup').toBeHidden({ timeout: 10000 });
  }
}
