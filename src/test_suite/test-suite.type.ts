// Metadata Test Suite bergaya Katalon. Ini BUKAN runner: file suite tidak pernah
// mengimpor file spec, karena Playwright akan mendaftarkan test yang sama dua kali.
// Yang mengeksekusi test tetap `npm test` plus filter `--grep`.
export interface TestSuite {
  id: string;
  name: string;
  members: readonly string[];
}

export interface TestSuiteCollection {
  id: string;
  name: string;
  suites: readonly TestSuite[];
}
