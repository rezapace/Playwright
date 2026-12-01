import { getTestCaseData, runSettings } from '../../config/run';
import { test } from '../../fixtures/test';
import { createTestContext } from '../../utils/Helpers/test-context.helper';
import { tsReksadana } from '../test_suite';

const { RD02 } = runSettings().cases;

// Reksadana_P_002_Compare_Money_Market_Products
test.describe(tsReksadana.name, () => {
  if (RD02) {
    test(`[${RD02.id}] ${RD02.name}`, async ({ reksadanaDetail, moneyMarketDetail, syariahFilterDetail, comparisonDetail, page }, info) => {
      // Test data
      const dataRow = getTestCaseData(RD02.name);
      const ctx = createTestContext(page, info);

      // step1 Beranda -> katalog Produk -> landing Reksa Dana.
      const landing = await reksadanaDetail.openLanding(dataRow, ctx);
      // step2 Masuk ke kategori Pasar Uang dan tunggu kartu produk siap.
      const market = await moneyMarketDetail.openCategory(landing, dataRow.category, ctx);
      // step3 Terapkan filter Syariah sesuai kolom Syariah di Excel.
        if (dataRow.syariah) {await syariahFilterDetail.apply(market, ctx);}
      // step4 Pilih dua produk berbeda; nama produk dipakai untuk verifikasi akhir.
      const names = await moneyMarketDetail.selectTwoProducts(market, ctx, info);
      // step5 Buka halaman perbandingan dan pastikan kedua produk tampil.
      await comparisonDetail.compareSelectedProducts(market, names, ctx);
    });
  }
});
