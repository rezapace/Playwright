import type { Page } from '@playwright/test';
import type { TestContext } from '../../../utils/steps';
import { ComparisonKeywords } from '../../keywords/reksadana/comparison.keywords';
import type { MoneyMarketKeywords } from '../../keywords/reksadana/money-market.keywords';

export class ComparisonDetail {
  readonly comparison: ComparisonKeywords;

  constructor(page: Page) {
    this.comparison = new ComparisonKeywords(page);
  }

  async compareSelectedProducts(market: MoneyMarketKeywords, names: readonly string[], ctx: TestContext) {
    // Step 1: Buka perbandingan dan pastikan kedua produk tampil.
    await ctx.step('Compare selected products', 'Comparison page displays both products.', async observed => {
      await market.submitComparison();
      await this.comparison.expectReady(names);
      await ctx.capture('Comparison page');
      observed(`Kedua produk terlihat: ${names.join(' and ')}.`);
    });

    return this.comparison;
  }
}
