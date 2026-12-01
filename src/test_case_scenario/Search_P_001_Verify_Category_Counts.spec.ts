import { runSettings } from '../../config/run';
import { test } from '../../fixtures/test';
import { createTestContext } from '../../utils/Helpers/test-context.helper';
import { tsSearch } from '../test_suite';

const { cases: { SR01 }, searchCategories } = runSettings();

// Search_P_001_Verify_Category_Counts
test.describe(tsSearch.name, () => {
  if (SR01) {
    test(`[${SR01.id}] ${SR01.name}`, async ({ searchDetail, page }, info) => {
      // Test data
      const dataRow = SR01;
      const ctx = createTestContext(page, info);
      const searchTerm = dataRow.query!;

      // step1 Beranda -> isi form pencarian -> halaman hasil.
      const results = await searchDetail.searchFromHome(searchTerm, dataRow.url, searchCategories, ctx);
      // step2 Periksa jumlah hasil dan kategori.
      await searchDetail.verifyCounts(results, searchTerm, searchCategories, ctx, info);
    });
  }
});
