import { test as base } from '@playwright/test';
import { ComparisonDetail } from '../src/test_case_detail/reksadana/comparison.detail';
import { MoneyMarketDetail } from '../src/test_case_detail/reksadana/money-market.detail';
import { SearchDetail } from '../src/test_case_detail/search/search.detail';
import { ReksadanaDetail } from '../src/test_case_detail/reksadana/reksadana.detail';
import { SyariahFilterDetail } from '../src/test_case_detail/reksadana/syariah-filter.detail';
export { expect } from '@playwright/test';
export const test = base.extend<{ searchDetail: SearchDetail; reksadanaDetail: ReksadanaDetail; moneyMarketDetail: MoneyMarketDetail; syariahFilterDetail: SyariahFilterDetail; comparisonDetail: ComparisonDetail }>({
  searchDetail: async ({ page }, use) => { await use(new SearchDetail(page)); },
  reksadanaDetail: async ({ page }, use) => { await use(new ReksadanaDetail(page)); },
  moneyMarketDetail: async ({ page }, use) => { await use(new MoneyMarketDetail(page)); },
  syariahFilterDetail: async ({ page }, use) => { await use(new SyariahFilterDetail(page)); },
  comparisonDetail: async ({ page }, use) => { await use(new ComparisonDetail(page)); },
});
