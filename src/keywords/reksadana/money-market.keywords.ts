import { expect, type Locator, type Page } from '@playwright/test';
import { exactText } from '../../../utils/locator-text';

export class MoneyMarketKeywords {
  readonly lblHeading: Locator;
  readonly productCards: Locator;
  readonly cardNames: Locator;
  readonly lblNameFirstCard: Locator;
  readonly lblNameSecondCard: Locator;
  readonly lblReturnFirstCard: Locator;
  readonly lblAumFirstCard: Locator;
  readonly checkedCards: Locator;
  readonly btnFilter: Locator;
  readonly btnFilterApplied: Locator;
  readonly btnCompareMode: Locator;
  readonly btnCompareSubmit: Locator;

  readonly productNamesWithinCard: Locator;
  readonly checkboxSelector: string;
  readonly metricLabelSelector: string;
  readonly metricValueSelector: string;
  readonly loadingXPath: string;

  constructor(readonly page: Page) {
    const card = "//*[contains(@class, 'product-item-card')]";
    const productNameSelector = "xpath=.//*[contains(concat(' ', normalize-space(@class), ' '), ' product-name ')]";
    this.productNamesWithinCard = page.locator(productNameSelector);
    this.checkboxSelector = "xpath=.//input[@type='checkbox']";
    this.metricLabelSelector = "xpath=.//*[contains(concat(' ', normalize-space(@class), ' '), ' product-label ')]";
    this.metricValueSelector = 'xpath=./following-sibling::span[1]';
    this.loadingXPath = "//*[contains(@class, 'overlay-loading-container')] | //*[contains(@class, 'sk-spinner')] | //*[@aria-busy='true'] | //*[contains(@class, 'product-item-card')]//svg[title]";
    this.lblHeading = page.locator("xpath=//h1[normalize-space(.)='Reksa Dana Pasar Uang']");
    this.productCards = page.locator(`xpath=${card}`);
    this.cardNames = this.productCards.locator(productNameSelector);
    this.lblNameFirstCard = this.productCards.first().locator(productNameSelector);
    this.lblNameSecondCard = this.productCards.nth(1).locator(productNameSelector);
    this.lblReturnFirstCard = page.locator("xpath=(//*[contains(@class, 'product-return')])[1]//*[contains(@class, 'text-support')]");
    this.lblAumFirstCard = page.locator("xpath=(//*[contains(@class, 'product-aum')])[1]//*[contains(@class, 'text-support')]");
    this.checkedCards = page.locator(`xpath=${card}[contains(concat(' ', normalize-space(@class), ' '), ' selected ')]`);
    this.btnFilter = page.locator("xpath=//button[normalize-space(.)='Filter']");
    this.btnFilterApplied = page.locator("xpath=//button[starts-with(normalize-space(.), 'Filter')][contains(normalize-space(.), '(1)')]");
    this.btnCompareMode = page.locator("xpath=//button[contains(@class, 'btn-tertiary')][normalize-space(.)='Bandingkan']");
    this.btnCompareSubmit = page.locator("xpath=//button[contains(@class, 'btn-action')][normalize-space(.)='Bandingkan']");
  }

  cardByName(name: string): Locator {
    return this.productCards.filter({ has: this.productNamesWithinCard.filter({ hasText: exactText(name) }) });
  }

  checkboxOf(name: string): Locator {
    return this.cardByName(name).locator(this.checkboxSelector);
  }

  metricOf(name: string, label: string): Locator {
    return this.cardByName(name).locator(this.metricLabelSelector).filter({ hasText: exactText(label) }).locator(this.metricValueSelector);
  }

  async expectReady(filtered = false) {
    await this.verifyPageElements(filtered);
    await this.waitForProductsReady();
  }

  async verifyPageElements(filtered = false) {
    await expect(this.lblHeading, 'Pasar Uang: judul tidak terlihat').toBeVisible();
    await expect(filtered ? this.btnFilterApplied : this.btnFilter, 'Pasar Uang: tombol Filter tidak terlihat').toBeVisible();
    await expect(this.lblReturnFirstCard, 'Pasar Uang: label Return 1 Tahun kartu pertama tidak terlihat').toBeVisible();
    await expect(this.lblAumFirstCard, 'Pasar Uang: label AUM kartu pertama tidak terlihat').toBeVisible();
  }

  async waitForProductsReady() {
    await expect.poll(() => this.readSnapshot(), {
      timeout: 20000,
      message: 'Pasar Uang belum siap: loading, isi kartu atau logo belum lengkap',
    }).toEqual({ loading: 0, products: true, logo: true });
  }

  async readSnapshot() {
    return this.page.evaluate((loadingXPath: string) => {
      const hasProductFields = (card: Element) =>
        ['.product-name', '.product-return span', '.product-expense-ratio span', '.product-aum span']
          .every(selector => !!card.querySelector(selector)?.textContent?.trim());

      const snapshot = document.evaluate(loadingXPath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      let loading = 0;
      for (let index = 0; index < snapshot.snapshotLength; index++) {
        const element = snapshot.snapshotItem(index) as Element;
        const rect = element.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) continue;
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        loading++;
      }
      const cards = [...document.querySelectorAll('.product-item-card')];
      const logo = document.querySelector<HTMLImageElement>('img[alt="Cermati"]');
      return {
        loading,
        products: cards.length >= 2 && cards.every(hasProductFields),
        logo: !!logo && logo.complete && logo.naturalWidth > 0,
      };
    }, this.loadingXPath);
  }

  async openFilter() {
    await this.expectReady();
    await this.btnFilter.click();
  }

  async selectFirstTwo() {
    await this.btnCompareMode.click();
    const names = await this.readFirstTwoNames();

    for (const name of names) {
      await this.selectProduct(name);
    }

    await expect(this.checkedCards, 'Pasar Uang: jumlah kartu terpilih bukan dua').toHaveCount(2);
    return names;
  }

  async readFirstTwoNames() {
    await expect(this.lblNameSecondCard, 'Pasar Uang: kartu produk kedua tidak terlihat').toBeVisible();
    const names = [(await this.lblNameFirstCard.innerText()).trim(), (await this.lblNameSecondCard.innerText()).trim()];
    expect(names[0], 'Pasar Uang: nama produk pertama kosong').not.toBe('');
    expect(names[1], 'Pasar Uang: nama produk kedua kosong').not.toBe('');
    expect(names[0], 'Pasar Uang: dua kartu teratas memakai nama yang sama').not.toBe(names[1]);
    return names;
  }

  async selectProduct(name: string) {
    const card = this.cardByName(name);
    await expect(card, 'Pasar Uang: kartu produk tidak unik').toHaveCount(1);
    await card.click();
    await expect(this.checkboxOf(name), 'Pasar Uang: kartu produk belum terpilih').toBeChecked();
  }

  async submitComparison() {
    await expect(this.btnCompareSubmit).toBeEnabled();
    await this.btnCompareSubmit.click();
  }
}
