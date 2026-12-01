import { getTestCaseData, runSettings } from '../../config/run';
import { test } from '../../fixtures/test';
import { createTestContext } from '../../utils/Helpers/test-context.helper';
import { tsReksadana } from '../test_suite';

const { RD01 } = runSettings().cases;

// Reksadana_P_001_Open_Landing
test.describe(tsReksadana.name, () => {
  if (RD01) {
    test(`[${RD01.id}] ${RD01.name}`, async ({ reksadanaDetail, page }, info) => {
      // Test data
      const dataRow = getTestCaseData(RD01.name);
      const ctx = createTestContext(page, info);

      // step1 Open Landing
      await reksadanaDetail.openLanding(dataRow, ctx);
      // step2 Verify landing
      await reksadanaDetail.verifyLanding(ctx);
    });
  }
});