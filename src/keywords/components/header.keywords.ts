import { expect, type Locator, type Page } from '@playwright/test';

export class HeaderKeywords {
  readonly btnSearch: Locator;
  readonly txtSearch: Locator;
  readonly btnProducts: Locator;

  constructor(page: Page) {
    this.btnSearch = page.locator("xpath=//button[@aria-label='Buka Pencarian']");
    this.txtSearch = page.locator("xpath=//input[@name='term']");
    this.btnProducts = page.locator("xpath=//header//*[contains(@class, 'TopNavMenu')]//*[normalize-space(.)='Produk'][not(*)]");
  }

  async clickSearch() {
    await this.btnSearch.click();
  }

  async fillSearch(term: string) {
    await this.txtSearch.fill(term);
  }

  async submitSearch() {
    await this.txtSearch.press('Enter');
  }

  async openProducts() {
    await this.btnProducts.click();
  }

  async search(term: string, capture: (stage: string) => Promise<void>) {
    await this.clickSearch();
    await expect(this.txtSearch, 'Pencarian: formulir tidak terlihat').toBeVisible();
    
    await this.fillSearch(term);
    await expect(this.txtSearch, 'Pencarian: input belum terisi').toHaveValue(term);
    
    await capture('Search form completed');
    await this.submitSearch();
  }
}
