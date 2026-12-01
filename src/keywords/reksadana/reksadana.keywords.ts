import { type Locator, type Page } from '@playwright/test';
import { assertNotThrottled } from '../../../utils/throttle-guard';
import { literalText } from '../../../utils/locator-text';
import { WebHelper } from '../../../utils/Helpers/web.helper';

export class ReksadanaKeywords {
  readonly lblHero: Locator;
  readonly linkMoneyMarketVisible: Locator;
  readonly imgHero: Locator;

  readonly moneyMarketLinks: Locator;

  constructor(readonly page: Page) {
    this.moneyMarketLinks = page.locator("xpath=//a[@href='/reksadana/pasar-uang']");
    this.linkMoneyMarketVisible = page.locator("xpath=(//a[@href='/reksadana/pasar-uang'][contains(normalize-space(.), 'Pasar Uang')])[1]");
    this.lblHero = page.locator("xpath=//h1[normalize-space(.)='Solusi Investasi Reksa Dana Mudah dan Tepercaya']");
    this.imgHero = page.locator("xpath=//img[@alt='mobile']");
  }

  moneyMarketCategory(category: string): Locator {
    return this.moneyMarketLinks.filter({ hasText: new RegExp(literalText(category).replace(/ +/g, '\\s+')) });
  }

  async expectReady() {
    await assertNotThrottled(this.page);
    await this.expectLandingContent();
  }

  async expectLandingContent() {
    await WebHelper.verifyVisible(this.lblHero, 'Reksa Dana: judul hero belum dimuat (kemungkinan masih skeleton)', 20000);
    await WebHelper.verifyImageLoaded(this.imgHero, 'Reksa Dana: ilustrasi hero belum siap', 20000);
    await WebHelper.verifyVisible(this.linkMoneyMarketVisible, 'Reksa Dana: kategori Pasar Uang tidak terlihat');
  }

  async clickMoneyMarket(category: string) {
    await this.moneyMarketCategory(category).click();
  }

  async openMoneyMarket(category: string) {
    await this.expectReady();
    await this.clickMoneyMarket(category);
  }
}
