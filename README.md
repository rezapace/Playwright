# Playwright Boilerplate

Boilerplate pengujian end-to-end berbasis Playwright untuk situs Cermati. Data uji dibaca dari workbook Excel, kode dipisah berlapis (spec → detail → keyword), dan setiap run menghasilkan bukti siap serah: PDF, XLSX, screenshot, dan video H.264.

- **Data dari Excel** — `config/settings.xlsx` mengatur jumlah worker, mode headed, dan TC mana yang aktif; `data_files/test-input.xlsx` menyimpan URL, menu, target, kategori, syariah, dan query per TC.
- **Kode berlapis** — `spec` satu file per test case, `detail` mengurutkan tahap layar, `keyword` menyimpan locator (POM). Locator tidak pernah ditulis di spec.
- **Bukti otomatis** — tiap langkah dicatat `expected` vs `actual` beserta screenshot, lalu reporter menulis PDF (langkah + grid screenshot), XLSX (Run, Test Results, Steps, Evidence), dan video H.264 ke `Report/`.

## Quick start

Prasyarat: Node 22.18+, Chromium (`playwright install`), dan `ffmpeg` dengan encoder `libx264` di `PATH`.

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm test -- --list   # cek ID/nama yang akan dijalankan, tanpa membuka browser
npm test             # Chromium tampil sesuai Settings; simpan video, screenshot, PDF, XLSX
```

## Variabel dan override

```sh
TEST_WORKBOOK=/path/input-lain.xlsx SETTINGS_WORKBOOK=/path/settings-lain.xlsx npm test
HEADLESS=1 npm test                    # CI: override headed workbook
npm test -- --workers=2                # override workers sementara
npm test -- --grep TS_Reksadana        # hanya grup suite (tetap menghormati Run=TRUE)
npm test -- src/test_case_scenario/Search_P_001_Verify_Category_Counts.spec.ts --project=chromium
npm run template                       # regenerate kedua workbook (MENIMPA path default/env)
```

## Struktur kode

```text
Playwright-template/
├── config/                   settings.xlsx (workers, headed, Test Selection) + test-input
│                             workbook.ts (baca + validasi), run.ts (runSettings, getTestCaseData)
├── data_files/               test-input.xlsx — TC RD01/RD02/SR01 dan kategori pencarian SR01
├── src/
│   ├── test_case_scenario/   spec per TC, satu file per TC (inilah yang didengar Playwright)
│   ├── test_case_detail/     urutan tahap layar per alur + ctx.step/ctx.capture, per fitur
│   ├── keywords/             POM per screen/popup: components/, home/, products/, reksadana/, search/
│   ├── test_suite/           metadata suite (TS_Reksadana, TS_Search) — bukan runner
│   └── test_suite_colection/ metadata collection (TSC_Regresi = TS_Reksadana + TS_Search)
├── fixtures/test.ts          fixture detail per page (reksadana, moneyMarket, syariahFilter, comparison, search)
├── utils/                    artifacts.ts (reporter PDF/XLSX/video), steps.ts, evidence.ts, Helpers/, dll.
├── docs/evidence/            sample output satu run: PDF, XLSX, MP4, PNG
├── playwright.config.ts      testDir ./src/test_case_scenario, video 'on', reporter list + artifacts
├── Report/                   output run (gitignored, dibuat ulang tiap run)
└── test-results/             output sementara Playwright (gitignored)
```

## Alur satu run (dari Excel sampai PDF)

```mermaid
graph TD
    A[data_files/test-input.xlsx] --> C
    B[config/settings.xlsx] --> C
    C[config/workbook.ts<br/>baca + validasi] --> D[config/run.ts<br/>runSettings / getTestCaseData]
    D --> E[spec per TC<br/>src/test_case_scenario]
    E --> F[detail alur<br/>src/test_case_detail]
    F --> G[keywords / POM<br/>src/keywords]
    G --> H[Playwright Chromium]
    H --> I[bukti mentah<br/>step-NN.png, stage-NN.png, video.webm]
    H --> J[ctx.step / ctx.capture<br/>utils/steps.ts, utils/evidence.ts]
    J --> I
    I --> K[reporter<br/>utils/artifacts.ts]
    K --> L[Report/tanggal/cycle-jam/STATUS_TC/<br/>PDF + XLSX + MP4]
```

## Test case dan langkahnya

| ID | Spec | Suite | Langkah |
| --- | --- | --- | --- |
| RD01 | `Reksadana_P_001_Open_Landing.spec.ts` | `TS_Reksadana` | 4 |
| RD02 | `Reksadana_P_002_Compare_Money_Market_Products.spec.ts` | `TS_Reksadana` | 7 |
| SR01 | `Search_P_001_Verify_Category_Counts.spec.ts` | `TS_Search` | 3 |

### RD01 — `Reksadana_P_001_Open_Landing`

Beranda → katalog Produk → landing Reksa Dana.

| # | Langkah | Detail | Expected Result |
| --- | --- | --- | --- |
| 1 | Open home page | `ReksadanaDetail.openLanding` | Home page and navigation are ready. |
| 2 | Open Products catalog | `ReksadanaDetail.openLanding` | The catalog displays the requested investment context. |
| 3 | Open Reksa Dana | `ReksadanaDetail.openLanding` | Reksa Dana landing page is ready. |
| 4 | Verify Reksa Dana screen | `ReksadanaDetail.verifyLanding` | Landing content and Pasar Uang category are visible. |

### RD02 — `Reksadana_P_002_Compare_Money_Market_Products`

Landing → Pasar Uang → filter Syariah → pilih dua produk → perbandingan.

| # | Langkah | Detail | Expected Result |
| --- | --- | --- | --- |
| 1 | Open home page | `ReksadanaDetail.openLanding` | Home page and navigation are ready. |
| 2 | Open Products catalog | `ReksadanaDetail.openLanding` | The catalog displays the requested investment context. |
| 3 | Open Reksa Dana | `ReksadanaDetail.openLanding` | Reksa Dana landing page is ready. |
| 4 | Open Pasar Uang category | `MoneyMarketDetail.openCategory` | Pasar Uang page and product cards are ready. |
| 5 | Apply Syariah filter | `SyariahFilterDetail.apply` (hanya jika `Syariah=TRUE`) | Filter is selected and product results are available. |
| 6 | Select two different products | `MoneyMarketDetail.selectTwoProducts` | First two products are selected. |
| 7 | Compare selected products | `ComparisonDetail.compareSelectedProducts` | Comparison page displays both products. |

### SR01 — `Search_P_001_Verify_Category_Counts`

Beranda → form pencarian → hasil; jumlah per kategori harus sama dengan total.

| # | Langkah | Detail | Expected Result |
| --- | --- | --- | --- |
| 1 | Open home page | `SearchDetail.searchFromHome` | Home page and navigation are ready. |
| 2 | Search and open results | `SearchDetail.searchFromHome` | The search form accepts the query and results are ready. |
| 3 | Check search result counts | `SearchDetail.verifyCounts` | Search term and categories match; category counts sum to a positive total. |

## SAMPLE OUTPUT

Satu run nyata (2026-12-01, ketiga TC `PASS`). `Report/` gitignored, jadi contohnya disalin ke `docs/evidence/`:

| ID | Video | PDF | XLSX |
| --- | --- | --- | --- |
| RD01 | [`.mp4`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.mp4) | [`.pdf`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.pdf) | [`.xlsx`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.xlsx) |
| RD02 | [`.mp4`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.mp4) | [`.pdf`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.pdf) | [`.xlsx`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.xlsx) |
| SR01 | [`.mp4`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.mp4) | [`.pdf`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.pdf) | [`.xlsx`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.xlsx) |

Halaman sampul PDF (status run, durasi, workers, mode headed):

<img width="420" src="docs/evidence/pratinjau-pdf-halaman-1.png" alt="Halaman sampul PDF laporan run">

### RD01 — `Reksadana_P_001_Open_Landing`

| Step 1 — beranda | Step 2 — katalog Produk | Step 3 — landing Reksa Dana |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD01/01-beranda.png" alt="RD01 step 1 beranda"> | <img width="270" src="docs/evidence/RD01/02-katalog-produk.png" alt="RD01 step 2 katalog produk"> | <img width="270" src="docs/evidence/RD01/03-landing-reksa-dana.png" alt="RD01 step 3 landing Reksa Dana"> |

### RD02 — `Reksadana_P_002_Compare_Money_Market_Products`

| Step 1 — beranda | Step 2 — katalog Produk | Step 3 — landing Reksa Dana |
| --- | --- | --- |
| <img width="260" src="docs/evidence/RD02/01-beranda.png" alt="RD02 step 1 beranda"> | <img width="260" src="docs/evidence/RD02/02-katalog-produk.png" alt="RD02 step 2 katalog produk"> | <img width="260" src="docs/evidence/RD02/03-landing-reksa-dana.png" alt="RD02 step 3 landing Reksa Dana"> |

| Step 4 — kategori Pasar Uang | Step 5 — filter Syariah dipilih | Step 6 — hasil filter Syariah |
| --- | --- | --- |
| <img width="260" src="docs/evidence/RD02/04-kategori-pasar-uang.png" alt="RD02 step 4 kategori Pasar Uang"> | <img width="260" src="docs/evidence/RD02/05-filter-syariah-dipilih.png" alt="RD02 step 5 filter Syariah dipilih"> | <img width="260" src="docs/evidence/RD02/06-hasil-filter-syariah.png" alt="RD02 step 6 hasil filter Syariah"> |

| Step 6 — dua produk dipilih | Step 7 — halaman perbandingan | |
| --- | --- | --- |
| <img width="260" src="docs/evidence/RD02/07-dua-produk-dipilih.png" alt="RD02 dua produk dipilih"> | <img width="260" src="docs/evidence/RD02/08-halaman-perbandingan.png" alt="RD02 halaman perbandingan"> | |

### SR01 — `Search_P_001_Verify_Category_Counts`

| Step 1 — beranda | Step 2 — form pencarian | Step 2 — hasil pencarian |
| --- | --- | --- |
| <img width="270" src="docs/evidence/SR01/01-beranda.png" alt="SR01 step 1 beranda"> | <img width="270" src="docs/evidence/SR01/02-form-pencarian.png" alt="SR01 step 2 form pencarian"> | <img width="270" src="docs/evidence/SR01/03-hasil-pencarian.png" alt="SR01 step 2 hasil pencarian"> |

Isi PDF: rangkuman run, langkah `expected`/`actual` per TC, input workbook, lalu grid screenshot. Isi XLSX: sheet **Run**, **Test Results**, **Steps**, **Evidence**. Screenshot lengkap per tahap ada di `docs/evidence/<ID>/`.
