import type { Page } from '@playwright/test';
import type { TestContext } from '../../../utils/steps';
import { MoneyMarketFilterKeywords } from '../../keywords/reksadana/money-market-filter.keywords';
import type { MoneyMarketKeywords } from '../../keywords/reksadana/money-market.keywords';

// Detail opsional RD02: filter Syariah pada popup filter Pasar Uang.
// Popup tetap milik money-market-filter.keywords.ts; detail hanya mengurutkan aksi, readiness, dan capture.
export class SyariahFilterDetail {
  constructor(private readonly page: Page) {}

  async apply(market: MoneyMarketKeywords, ctx: TestContext) {
    const filter = new MoneyMarketFilterKeywords(this.page);

    // Step 1: Terapkan filter Syariah dan tunggu hasil produk siap.
    await ctx.step('Apply Syariah filter', 'Filter is selected and product results are available.', async observed => {
      await market.openFilter();
      await filter.selectSyariah(ctx.capture);
      await filter.apply();
      await market.expectReady(true);

      observed('Syariah is selected; Filter (1) indicator and product cards are visible.');
      await ctx.capture('Syariah filter results');
    });
  }
}
