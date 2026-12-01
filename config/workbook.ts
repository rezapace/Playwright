import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import ExcelJS from 'exceljs';

export interface CaseInput {
  id: string; name: string; url: string; menu: string | null; target: string | null;
  category: string | null; syariah: boolean | null; query: string | null;
}
export interface SearchCategory { label: string; tag: string }
export type CaseId = 'RD01' | 'RD02' | 'SR01';
export interface RunSettings {
  workers: number; headed: boolean;
  cases: Partial<Record<CaseId, CaseInput>>;
  searchCategories: SearchCategory[];
}

const columns = ['ID','Nama TC','URL','Menu','Target','Kategori','Syariah','Query'];
const widths = [10,56,30,30,18,18,12,14];
const defaultCategories: readonly (readonly [string, string])[] = [['Kartu Kredit','creditCard'],['Pinjaman','loan'],['Simpanan','saving'],['Artikel','article'],['Promo Kartu Kredit','promotion']];
const names: Record<CaseId, string> = { RD01: 'Reksadana_P_001_Open_Landing', RD02: 'Reksadana_P_002_Compare_Money_Market_Products', SR01: 'Search_P_001_Verify_Category_Counts' };
const caseIds = Object.keys(names) as CaseId[];
const url = 'https://www.cermati.com';
const menu = 'Emas Digital & Reksa Dana';

// Saat dimuat Playwright, modul ini berjalan sebagai CJS sehingga `__dirname` menunjuk config/.
// Saat dijalankan langsung oleh Node (ESM, `--template` atau mode baca JSON) `__dirname` tidak ada,
// dan entry point memang berada di direktori yang sama dengan file ini.
const configDir = typeof __dirname === 'string' ? __dirname : dirname(process.argv[1] ?? process.cwd());
const dataPath = process.env.TEST_WORKBOOK || join(configDir, '../data_files/test-input.xlsx');
const settingsPath = process.env.SETTINGS_WORKBOOK || join(configDir, 'settings.xlsx');

const isCaseId = (value: unknown): value is CaseId => typeof value === 'string' && Object.hasOwn(names, value);
const text = (value: ExcelJS.CellValue): string | null => (typeof value === 'string' ? value : null);

// Node menjalankan file .ts hanya sejak type stripping tersedia; tanpa itu kedua mode CLI di bawah
// gagal dengan pesan yang membingungkan, jadi versi diperiksa lebih dulu.
function assertTypeStripping(): void {
  const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
  if (major >= 23 || (major === 22 && minor >= 18)) return;
  throw Error(`Workbook dibaca dari TypeScript, jadi Node 22.18+ (type stripping) diperlukan; versi terpasang ${process.versions.node}.`);
}

export async function writeTemplates(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Test Cases');
  sheet.addRow(columns);
  for (const [id, name] of Object.entries(names)) {
    sheet.addRow([id,name,url,id.startsWith('RD') ? menu : '',id.startsWith('RD') ? 'Reksa Dana' : '',id === 'RD02' ? 'Pasar Uang' : '',id === 'RD02' ? true : null,id === 'SR01' ? 'BCA' : '']);
  }
  sheet.columns.forEach((col, i) => { col.width = widths[i]; });
  const categories = wb.addWorksheet('Search Categories');
  categories.addRows([['Label','Tag'], ...defaultCategories]);
  categories.columns.forEach(col => { col.width = 24; });
  const settingsWorkbook = new ExcelJS.Workbook();
  const settings = settingsWorkbook.addWorksheet('Settings');
  settings.addRows([['Setting','Value'],['workers',1],['headed',true]]);
  settings.columns.forEach(col => { col.width = 20; });
  const selection = settingsWorkbook.addWorksheet('Test Selection');
  selection.addRows([['Nama TC','Run'], ...caseIds.map(id => [names[id],true])]);
  selection.getColumn(1).width = 56;
  selection.getColumn(2).width = 20;
  for (const ws of [...wb.worksheets, ...settingsWorkbook.worksheets]) { ws.getRow(1).font = { bold: true }; ws.views = [{state:'frozen',ySplit:1}]; }
  mkdirSync(dirname(dataPath), {recursive:true});
  mkdirSync(dirname(settingsPath), {recursive:true});
  await wb.xlsx.writeFile(dataPath);
  await settingsWorkbook.xlsx.writeFile(settingsPath);
}

// Satu-satunya jalur validasi: workbook data + settings dibaca penuh, setiap aturan di bawah
// menolak input dengan pesan yang menyebut sheet dan baris. Tidak ada nilai default diam-diam.
export async function loadRunSettings(): Promise<RunSettings> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(dataPath);
  const settingsWorkbook = new ExcelJS.Workbook();
  await settingsWorkbook.xlsx.readFile(settingsPath);
  function sheet(name: string, headers: readonly string[], source: ExcelJS.Workbook = wb): ExcelJS.Worksheet {
    const ws = source.getWorksheet(name);
    if (!ws || headers.some((h,i) => ws.getRow(1).getCell(i+1).value !== h)) throw Error(`Header/sheet ${name} tidak valid`);
    return ws;
  }
  const searchCategories: SearchCategory[] = [], labels = new Set<string>(), tags = new Set<string>();
  const categorySheet = sheet('Search Categories',['Label','Tag']);
  for (let i = 2; i <= categorySheet.rowCount; i++) {
    const row = categorySheet.getRow(i);
    const label = row.getCell(1).value, tag = row.getCell(2).value;
    if (typeof label !== 'string' || !label.trim() || typeof tag !== 'string' || !tag.trim()) throw Error(`Search Categories baris ${i}: Label/Tag wajib teks tidak kosong`);
    const cleanLabel = label.trim(), cleanTag = tag.trim();
    if (labels.has(cleanLabel) || tags.has(cleanTag)) throw Error(`Search Categories baris ${i}: Label/Tag duplikat`);
    labels.add(cleanLabel); tags.add(cleanTag);
    searchCategories.push({label:cleanLabel, tag:cleanTag});
  }
  if (!searchCategories.length) throw Error('Search Categories: minimal satu kategori wajib ada');
  const settings = new Map<'workers' | 'headed', ExcelJS.CellValue>();
  sheet('Settings',['Setting','Value'],settingsWorkbook).eachRow((row,i) => {
    if (i === 1) return;
    const key = row.getCell(1).value;
    if ((key !== 'workers' && key !== 'headed') || settings.has(key)) throw Error(`Settings baris ${i}: key salah/duplikat`);
    settings.set(key,row.getCell(2).value);
  });
  const workers = settings.get('workers'), headed = settings.get('headed');
  if (typeof workers !== 'number' || !Number.isSafeInteger(workers) || workers < 1 || typeof headed !== 'boolean') throw Error('Settings: workers wajib bilangan positif dan headed wajib TRUE/FALSE');
  if (process.env.HEADLESS !== undefined && !['0','1'].includes(process.env.HEADLESS)) throw Error('HEADLESS harus 0 atau 1');
  const selection = new Map<string, boolean>();
  sheet('Test Selection',['Nama TC','Run'],settingsWorkbook).eachRow((row,i) => {
    if (i === 1) return;
    const name = row.getCell(1).value, run = row.getCell(2).value;
    if (typeof name !== 'string' || !name.trim() || selection.has(name)) throw Error(`Test Selection baris ${i}: Nama TC kosong/duplikat`);
    if (typeof run !== 'boolean') throw Error(`Test Selection baris ${i}: Run harus boolean TRUE/FALSE`);
    selection.set(name,run);
  });
  const cases: Partial<Record<CaseId, CaseInput>> = {}, seen = new Set<string>(), seenNames = new Set<string>();
  sheet('Test Cases',columns).eachRow((row,i) => {
    if (i === 1) return;
    const [id,name,rawURL,section,target,category,syariah,query] = columns.map((_,j) => row.getCell(j+1).value);
    function invalid(field: string): never { throw Error(`Test Cases baris ${i}: ${field} tidak valid`); }
    if (!isCaseId(id) || seen.has(id)) invalid('ID (tidak dikenal/duplikat)');
    seen.add(id);
    if (typeof name !== 'string' || !name.trim() || seenNames.has(name)) invalid('Nama TC (kosong/duplikat)');
    seenNames.add(name as string);
    if (!selection.has(name as string)) invalid('Nama TC tidak ada di Test Selection');
    if (!selection.get(name as string)) return;
    const chosenURL = process.env.BASE_URL ?? rawURL;
    let u: URL | undefined;
    try { if (typeof chosenURL === 'string') u = new URL(chosenURL); } catch { invalid('URL absolut HTTP(S)'); }
    if (!u || !['https:','http:'].includes(u.protocol) || u.username || u.password) invalid('URL absolut HTTP(S)');
    if (id.startsWith('RD') && (section !== menu || target !== 'Reksa Dana')) invalid('Menu/Target');
    if (id === 'RD02' && (category !== 'Pasar Uang' || typeof syariah !== 'boolean')) invalid('Kategori/Syariah');
    if (id === 'SR01' && (typeof query !== 'string' || !query.trim() || query.trim().length > 100)) invalid('Query');
    cases[id] = { id,name,url:u.href,menu:text(section),target:text(target),category:text(category),syariah:typeof syariah === 'boolean' ? syariah : null,query:typeof query === 'string' ? query.trim() : null };
  });
  for (const name of selection.keys()) if (!seenNames.has(name)) throw Error(`Test Selection: Nama TC ${name} tidak ada di Test Cases`);
  for (const id of caseIds) if (!seen.has(id)) throw Error(`Test Cases: ID ${id} tidak ada`);
  if (!Object.keys(cases).length) throw Error('Tidak ada TC aktif. Set Run=TRUE minimal pada satu baris Test Selection.');
  return { workers, headed: process.env.HEADLESS === undefined ? headed : process.env.HEADLESS === '0', cases, searchCategories };
}

// Playwright mendaftarkan test secara sinkron (guard `if (RDxx)` dan `runSettings()` di spec),
// sedangkan ExcelJS hanya punya API async. Karena itu pembacaan + validasi dijalankan sekali di
// proses Node terpisah yang mencetak JSON, lalu hasilnya di-cache per proses oleh `config/run.ts`.
// Dengan begitu `npx playwright test` berjalan tanpa wrapper dan tanpa variabel environment perantara.
export function readRunSettingsSync(): RunSettings {
  assertTypeStripping();
  const child = spawnSync(process.execPath, ['--no-warnings', join(configDir, 'workbook.ts')], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (child.error) throw child.error;
  if (child.status !== 0) throw Error(child.stderr.trim() || `Validasi workbook gagal (exit code ${child.status}).`);
  return JSON.parse(child.stdout) as RunSettings;
}

// Tanpa argumen: validasi lalu cetak JSON hasil validasi. `--template`: tulis ulang kedua workbook.
async function main(argv: readonly string[]): Promise<void> {
  assertTypeStripping();
  if (argv.includes('--template')) {
    await writeTemplates();
    console.log(`Template ditulis: ${dataPath}\nTemplate ditulis: ${settingsPath}`);
    return;
  }
  process.stdout.write(`${JSON.stringify(await loadRunSettings())}\n`);
}

if (basename(process.argv[1] ?? '') === 'workbook.ts') {
  void main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
