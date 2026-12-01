import type { TestSuite } from './test-suite.type';
import { tsReksadana } from './TS_Reksadana/TS_Reksadana.suite';
import { tsSearch } from './TS_Search/TS_Search.suite';

export type { TestSuite, TestSuiteCollection } from './test-suite.type';
export { tsReksadana } from './TS_Reksadana/TS_Reksadana.suite';
export { tsSearch } from './TS_Search/TS_Search.suite';

// Satu sumber kebenaran nama suite: spec memakai `.name` dari sini, bukan string literal.
export const testSuites: readonly TestSuite[] = [tsReksadana, tsSearch];

export function suiteByName(name: string): TestSuite {
  const suite = testSuites.find(candidate => candidate.name === name || candidate.id === name);
  if (!suite) {
    const available = testSuites.map(candidate => candidate.name).join(', ') || '(tidak ada suite)';
    throw new Error(`Test suite "${name}" tidak ditemukan. Suite tersedia: ${available}.`);
  }
  return suite;
}

// Audit manual opsional, TIDAK dipanggil otomatis oleh spec atau runner.
// Bandingkan `members` dengan kolom Nama TC di workbook sebelum mengklaim suite sinkron.
// Pemakaian: assertSuiteMembers(['Reksadana_P_001_Open_Landing', ...]);        // semua suite
//            assertSuiteMembers(cases, [tsSearch]);                            // satu suite saja
export function assertSuiteMembers(cases: readonly string[], suites: readonly TestSuite[] = testSuites): void {
  const declared = suites.flatMap(suite => suite.members.map(member => ({ suite: suite.name, member })));
  const expected = new Set(declared.map(entry => entry.member));
  const actual = new Set(cases);
  const missing = [...expected].filter(member => !actual.has(member));
  const unexpected = [...actual].filter(member => !expected.has(member));
  if (!missing.length && !unexpected.length) return;
  const parts = [
    missing.length ? `anggota suite tanpa TC: ${missing.join(', ')}` : '',
    unexpected.length ? `TC tanpa suite: ${unexpected.join(', ')}` : '',
  ].filter(Boolean);
  throw new Error(`Test suite tidak sinkron dengan daftar TC. ${parts.join('; ')}. Suite: ${declared.map(entry => `${entry.suite}/${entry.member}`).join(', ')}.`);
}
