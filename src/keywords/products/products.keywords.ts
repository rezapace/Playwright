import type { Locator, Page } from '@playwright/test';
import { WebHelper } from '../../../utils/Helpers/web.helper';
import { literalText } from '../../../utils/locator-text';

export class ProductsKeywords {
  readonly lblHeading: Locator;

  readonly productLinks: Locator;
  readonly mutualFundLinks: Locator;

  constructor(readonly page: Page) {
    this.productLinks = page.locator("xpath=//a[@data-button-name='product']");
    this.mutualFundLinks = page.locator("xpath=//a[@id='investment-mutual-fund']");
    this.lblHeading = page.locator("xpath=//h1[normalize-space(.)='Daftar Produk Cermati']");
  }

  productLabel(label: string): Locator {
    const item = Array.from(label, character => `\\${character.codePointAt(0)!.toString(16)} `).join('');
    return this.productLinks.and(this.page.locator(`[data-item="${item}"]`)).first();
  }

  mutualFundLabel(label: string): Locator {
    return this.mutualFundLinks.filter({ hasText: new RegExp(literalText(label).replace(/ +/g, '\\s+')) }).first();
  }

  async expectInvestmentContext(menu: string) {
    await WebHelper.verifyVisible(this.lblHeading, 'Katalog: judul tidak terlihat', 20000);
    for (const label of menu.split(' & ')) {
      await WebHelper.verifyVisible(this.productLabel(label), `Katalog: opsi ${label} tidak terlihat`, 20000);
    }
  }

  async openReksadana(target: string) {
    await this.mutualFundLabel(target).click();
  }
}
