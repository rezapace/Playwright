# Playwright Cermati — template otomasi + bukti uji (PDF, XLSX, video)

Template E2E Playwright untuk Cermati: input dari workbook Excel, pola `spec → detail → keyword (POM)`, output PDF, XLSX, screenshot, dan video H.264.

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
├── docs/evidence/            contoh output satu run: PDF, XLSX, MP4, PNG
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

## Contoh output yang ikut di-commit (`docs/evidence/`)

Satu run nyata (2026-12-01, ketiga TC `PASS`) — `Report/` gitignored, jadi contohnya disalin ke sini:

| ID | Video | PDF | XLSX |
| --- | --- | --- | --- |
| RD01 | [`.mp4`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.mp4) | [`.pdf`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.pdf) | [`.xlsx`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.xlsx) |
| RD02 | [`.mp4`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.mp4) | [`.pdf`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.pdf) | [`.xlsx`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.xlsx) |
| SR01 | [`.mp4`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.mp4) | [`.pdf`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.pdf) | [`.xlsx`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.xlsx) |

| Landing Reksa Dana (RD01) | Halaman perbandingan (RD02) | Hasil pencarian (SR01) |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD01/03-landing-reksa-dana.png" alt="Landing Reksa Dana"> | <img width="270" src="docs/evidence/RD02/08-halaman-perbandingan.png" alt="Halaman perbandingan"> | <img width="270" src="docs/evidence/SR01/03-hasil-pencarian.png" alt="Hasil pencarian"> |

Isi PDF: rangkuman run, langkah `expected`/`actual` per TC, input workbook, lalu grid screenshot. Isi XLSX: sheet **Run**, **Test Results**, **Steps**, **Evidence**. Screenshot lengkap per tahap ada di `docs/evidence/<ID>/`.
