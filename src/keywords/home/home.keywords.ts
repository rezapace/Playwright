import { type Locator, type Page } from '@playwright/test';
import { WebHelper } from '../../../utils/Helpers/web.helper';
import { assertNotThrottled } from '../../../utils/throttle-guard';
import { HeaderKeywords } from '../components/header.keywords';

export class HomeKeywords {
  readonly header: HeaderKeywords;
  readonly btnProducts: Locator;
  readonly btnSearch: Locator;

  constructor(readonly page: Page) {
    this.header = new HeaderKeywords(page);
    this.btnProducts = page.locator("xpath=//header//*[contains(@class, 'TopNavMenu')]//*[normalize-space(.)='Produk'][not(*)]");
    this.btnSearch = page.locator("xpath=//header//button[@aria-label='Buka Pencarian']");
  }

  async expectReady() {
    await assertNotThrottled(this.page);
    await WebHelper.verifyVisible(this.btnProducts, 'Beranda: menu Produk tidak terlihat', 20000);
    await WebHelper.verifyVisible(this.btnSearch, 'Beranda: tombol pencarian tidak terlihat', 20000);
  }
}
