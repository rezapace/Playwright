import type { Page, TestInfo } from '@playwright/test';
import type { TestContext } from '../../../utils/steps';
import { MoneyMarketKeywords } from '../../keywords/reksadana/money-market.keywords';
import type { ReksadanaKeywords } from '../../keywords/reksadana/reksadana.keywords';

export class MoneyMarketDetail {
  readonly market: MoneyMarketKeywords;

  constructor(page: Page) {
    this.market = new MoneyMarketKeywords(page);
  }

  async openCategory(landing: ReksadanaKeywords, category: string | null | undefined, ctx: TestContext) {
    if (!category || !category.trim()) {
      throw new Error('Kategori wajib diisi untuk membuka kategori Reksa Dana.');
    }

    // Step 1: Buka Pasar Uang dan tunggu produk siap.
    await ctx.step('Open Pasar Uang category', 'Pasar Uang page and product cards are ready.', async observed => {
      await landing.openMoneyMarket(category);
      await this.market.expectReady();
      observed('Pasar Uang filter button and product cards are visible.');
      await ctx.capture(category);
    });

    return this.market;
  }

  async selectTwoProducts(market: MoneyMarketKeywords, ctx: TestContext, info: TestInfo) {
    // Step 2: Pilih dua produk dan lampirkan hasilnya.
    return ctx.step('Select two different products', 'First two products are selected.', async observed => {
      const selected = await market.selectFirstTwo();
      observed(`Two different products selected: ${selected.join(' and ')}.`);
      await info.attach('selected-products', { body: JSON.stringify(selected), contentType: 'application/json' });
      await ctx.capture('Two products selected');
      return selected;
    });
  }
}
