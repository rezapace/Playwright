import type { TestSuiteCollection } from '../test_suite/test-suite.type';
import { tsReksadana, tsSearch } from '../test_suite';

export const tscRegresi: TestSuiteCollection = {
  id: 'TSC_Regresi',
  name: 'TSC_Regresi',
  suites: [tsReksadana, tsSearch],
};
