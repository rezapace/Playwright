import { readRunSettingsSync, type CaseInput, type RunSettings } from './workbook';

export type { CaseId, CaseInput, RunSettings, SearchCategory } from './workbook';

// Workbook divalidasi sekali per proses, lalu dipakai ulang oleh config, spec, dan reporter.
// Tidak ada lagi wrapper atau variabel environment perantara: `npx playwright test` cukup.
let cached: RunSettings | undefined;

export function runSettings(): RunSettings {
  cached ??= readRunSettingsSync();
  return cached;
}

// Data TC aktif dikunci lewat nama TC, bukan lewat ID yang ditulis ulang di spec.
// Helper hanya membaca `cases` hasil validasi, tidak membaca workbook lagi dan tidak mengubah cache.
export function getTestCaseData(name: string): CaseInput {
  const cases = Object.values(runSettings().cases).filter((testCase): testCase is CaseInput => Boolean(testCase));
  const matched = cases.filter(testCase => testCase.name === name);
  const available = cases.map(testCase => `${testCase.id}=${testCase.name}`).join(', ') || '(tidak ada TC aktif)';
  if (!matched.length) throw new Error(`Test case "${name}" tidak ditemukan atau tidak aktif. TC aktif: ${available}.`);
  if (matched.length > 1) throw new Error(`Test case "${name}" dipakai lebih dari satu TC aktif (${matched.map(testCase => testCase.id).join(', ')}); nama TC harus unik untuk getTestCaseData.`);
  return matched[0]!;
}
