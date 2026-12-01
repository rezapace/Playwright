# Playwright Cermati — template otomasi web + bukti uji (PDF, XLSX, video)

Template otomasi end-to-end untuk situs Cermati dengan pola berlapis: **workbook Excel sebagai input → spec per test case → detail alur → keyword (POM)**. Setiap run menghasilkan satu folder bukti berisi **PDF**, **XLSX**, **screenshot**, dan **video H.264**.

- Input diatur tanpa menyentuh kode: `config/settings.xlsx` (worker, headed, TC mana yang jalan) dan `data_files/test-input.xlsx` (URL, menu, target, kategori, query).
- Bukti dibuat per TC: ringkasan run, langkah `expected` vs `actual`, screenshot tiap langkah dan tiap tahap layar, serta video rekaman browser.
- Test case yang tersedia: `RD01`, `RD02`, `SR01` — lihat [Test case dan langkahnya](#test-case-dan-langkahnya).
- Hasil run nyata (PDF, XLSX, video, screenshot) ikut di-commit di [`docs/evidence/`](docs/evidence) supaya bisa dilihat langsung dari GitHub.

## Prasyarat dan quick start

Node 22.18+, Chromium dari `playwright install`, dan `ffmpeg` dengan encoder `libx264` di `PATH` (macOS: `brew install ffmpeg`, Ubuntu: `sudo apt install ffmpeg`). Verifikasi dengan `ffmpeg -version` dan `ffmpeg -encoders`.

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm test -- --list   # cek ID/nama yang akan dijalankan, tanpa membuka browser
npm test             # Chromium tampil sesuai Settings; simpan video, screenshot, PDF, XLSX
```

Tidak ada build step. `@playwright/test` sendiri hanya mensyaratkan Node 20, tetapi `config/workbook.ts` dibaca sebagai TypeScript oleh Node (`type stripping`), jadi 22.18+ diperlukan untuk run maupun `npm run template`.

Contoh keluaran `npm test -- --list` (membaca workbook, tidak membuat `Report/`):

```text
Listing tests:
  [chromium] › Reksadana_P_001_Open_Landing.spec.ts:11:5 › TS_Reksadana › [RD01] Reksadana_P_001_Open_Landing
  [chromium] › Reksadana_P_002_Compare_Money_Market_Products.spec.ts:11:5 › TS_Reksadana › [RD02] Reksadana_P_002_Compare_Money_Market_Products
  [chromium] › Search_P_001_Verify_Category_Counts.spec.ts:11:5 › TS_Search › [SR01] Search_P_001_Verify_Category_Counts
Total: 3 tests in 3 files
```

## Struktur kode

```text
Playwright-template/
├── package.json                  skrip `test` (→ `playwright test`), `typecheck`, `template`
├── playwright.config.ts          testDir ./src/test_case_scenario, projects: [chromium],
│                                 reporter [list, ./utils/artifacts.ts], video 'on',
│                                 outputDir test-results/<pid>-<uuid>
├── tsconfig.json                 strict, noEmit
├── config/
│   ├── workbook.ts               baca + validasi kedua workbook; CLI `--template` dan mode JSON
│   ├── run.ts                    `runSettings()` (cache per proses) + `getTestCaseData(name)`
│   └── settings.xlsx             sheet Settings (workers, headed) + Test Selection (Run TRUE/FALSE)
├── data_files/
│   └── test-input.xlsx           sheet Test Cases (matriks TC) + Search Categories (label/tag SR01)
├── src/
│   ├── test_case_scenario/       SATU file spec per TC, tanpa subfolder — file terdaftar sebagai test
│   │   ├── Reksadana_P_001_Open_Landing.spec.ts                (RD01)
│   │   ├── Reksadana_P_002_Compare_Money_Market_Products.spec.ts (RD02)
│   │   └── Search_P_001_Verify_Category_Counts.spec.ts          (SR01)
│   ├── test_case_detail/         detail alur lintas halaman, suffix `.detail.ts`, per folder fitur
│   │   ├── reksadana/reksadana.detail.ts          ReksadanaDetail
│   │   ├── reksadana/money-market.detail.ts       MoneyMarketDetail
│   │   ├── reksadana/syariah-filter.detail.ts     SyariahFilterDetail (opsional RD02)
│   │   ├── reksadana/comparison.detail.ts         ComparisonDetail
│   │   └── search/search.detail.ts                SearchDetail
│   ├── keywords/                 keyword/POM, suffix `.keywords.ts`, satu class per screen/popup
│   │   ├── components/header.keywords.ts          HeaderKeywords (dipakai ulang semua screen)
│   │   ├── home/home.keywords.ts                  HomeKeywords
│   │   ├── products/products.keywords.ts          ProductsKeywords
│   │   ├── reksadana/reksadana.keywords.ts        ReksadanaKeywords
│   │   ├── reksadana/money-market.keywords.ts     MoneyMarketKeywords
│   │   ├── reksadana/money-market-filter.keywords.ts MoneyMarketFilterKeywords (popup filter)
│   │   ├── reksadana/comparison.keywords.ts       ComparisonKeywords
│   │   └── search/search-results.keywords.ts      SearchResultsKeywords
│   ├── test_suite/               metadata suite (BUKAN runner): test-suite.type.ts, index.ts,
│   │   └── TS_Reksadana/, TS_Search/             satu `<nama>.suite.ts` per suite
│   └── test_suite_colection/     metadata collection (ejaan folder apa adanya)
│       └── TSC_Regresi.colection.ts              TSC_Regresi = TS_Reksadana + TS_Search
├── fixtures/test.ts              fixture `reksadanaDetail`, `moneyMarketDetail`,
│                                 `syariahFilterDetail`, `comparisonDetail`, `searchDetail`
├── utils/
│   ├── artifacts.ts              reporter PDF + XLSX + folder evidence + konversi video H.264
│   ├── artifacts.validation.cjs  self-check reporter (urutan/penamaan gagal-konversi), non-runtime
│   ├── steps.ts                  recorder langkah (`ctx.step`) + tipe `TestContext`
│   ├── evidence.ts               capture screenshot per tahap layar (`ctx.capture`)
│   ├── parse-count.ts            parsing angka ribuan ("1.234" → 1234), tolak format lain
│   ├── xpath.ts                  `xpathLiteral()` untuk nama produk/label dari workbook
│   ├── locator-text.ts           `literalText()` / `exactText()` untuk locator berbasis teks
│   ├── page-ready.ts             `assertPageSettled()`: overlay/loading/skeleton + logo termuat
│   ├── throttle-guard.ts         `assertNotThrottled()`: deteksi halaman "429 Too Many Requests"
│   └── Helpers/
│       ├── web.helper.ts         WebHelper.verifyVisible / verifyImageLoaded / captureReady
│       └── test-context.helper.ts `createTestContext(page, info)` → `{ capture, step }`
├── tests/                        self-check unit, config terpisah (testMatch web-helper.spec.ts)
│   ├── playwright.config.ts      testDir '.', reporter list
│   └── web-helper.spec.ts        bukti `captureReady` menjaga urutan readiness/capture
├── docs/evidence/                CONTOH output satu run (di-commit): PDF, XLSX, MP4, PNG
├── Report/                       OUTPUT run (gitignored, dibuat ulang tiap run)
└── test-results/                 output sementara Playwright per proses (gitignored)
```

Yang di-commit sebagai sumber: semua `.ts`/`.cjs` di atas plus kedua workbook di `config/` dan `data_files/`, serta contoh bukti di `docs/evidence/`. `Report/`, `test-results/`, dan `node_modules/` tidak ikut.

### Alur satu run (dari Excel sampai PDF)

```text
data_files/test-input.xlsx ─┐
config/settings.xlsx ───────┴─→ config/workbook.ts (validasi) → config/run.ts
                                     │  runSettings(): workers, headed, cases aktif, searchCategories
                                     │  getTestCaseData("Nama TC"): CaseInput untuk satu TC
                                     ▼
                     src/test_case_scenario/*.spec.ts   (satu test per TC, describe = nama suite)
                                     │  ctx = createTestContext(page, info)  → { capture, step }
                                     ▼
                     src/test_case_detail/*.detail.ts   (urutan tahap + readiness + ctx.step per tahap)
                                     ▼
                     src/keywords/**/*.keywords.ts      (locator + aksi atomic per screen/popup)
                                     ▼
                     Playwright (Chromium) → screenshot step-N.png / stage-NN.png + video.webm
                                     ▼
                     utils/artifacts.ts (reporter onEnd) → Report/<tanggal>/<cycle>-<jam>/<STATUS>_<TC>/
```

Tanggung jawab tiap lapisan:

| Lapisan | Boleh | Tidak boleh |
| --- | --- | --- |
| `spec` | lookup data (`getTestCaseData`), buat `ctx`, panggil detail berurutan, `test.describe(suite.name)` | menulis locator, `page.*` langsung, menyimpan data test di file lain |
| `detail` | urutan aksi, readiness, `ctx.step`, `ctx.capture`, attachment JSON | menduplikasi locator, sleep tetap, assertion URL sebagai bukti transisi |
| `keywords` | locator, method atomic privat + method publik berbasis urutan, `expectReady()` | membaca workbook, memanggil `ctx.step`/`ctx.capture` sendiri (kecuali menerima callback capture) |
| `utils` | helper lintas fitur (parsing, xpath, readiness, capture, recorder, reporter) | pengetahuan bisnis per fitur |
| `config` | baca/validasi workbook, cache hasil, ekspor `CaseInput` | aksi browser |
| `fixtures` | menyuntik instance detail per `page` | assertion |

Konvensi nama: spec = **Nama TC** persis (`Reksadana_P_002_Compare_Money_Market_Products.spec.ts`), judul test = `[<ID>] <Nama TC>`, keyword berakhiran `.keywords.ts`, detail berakhiran `.detail.ts`, satu TC = satu file spec. Folder `src/test_suite_colection/` sengaja memakai ejaan apa adanya (satu `l`); jangan "memperbaiki" nama folder tanpa memperbarui dokumentasi dan import.

## Konfigurasi tanpa mengubah kode

### `config/settings.xlsx`

- Sheet **Test Selection**: header **Nama TC**, **Run**. Isi `Run` dengan nilai logis Excel `TRUE`/`FALSE` (bukan teks). Untuk satu TC, aktifkan satu baris saja.
- Sheet **Settings**: `workers` bilangan bulat positif (default `1`), `headed` nilai logis (default `TRUE` → `headless: false`).

Nama TC harus unik dan cocok persis satu-ke-satu dengan sheet **Test Cases** di `data_files/test-input.xlsx`, termasuk TC nonaktif; jika nama disunting, ubah di kedua sheet. Workbook tidak valid atau tanpa TC aktif berhenti sebelum browser dibuka.

### `data_files/test-input.xlsx`

Sheet **Test Cases** — nilai saat ini:

| ID | Nama TC | URL | Menu | Target | Kategori | Syariah | Query |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RD01 | `Reksadana_P_001_Open_Landing` | `https://www.cermati.com` | Emas Digital & Reksa Dana | Reksa Dana | | | |
| RD02 | `Reksadana_P_002_Compare_Money_Market_Products` | `https://www.cermati.com` | Emas Digital & Reksa Dana | Reksa Dana | Pasar Uang | `TRUE` | |
| SR01 | `Search_P_001_Verify_Category_Counts` | `https://www.cermati.com` | | | | | `BCA` |

Sheet **Search Categories** (urutan baris = urutan pemeriksaan SR01; label & tag unik, tidak kosong): `Kartu Kredit`/`creditCard`, `Pinjaman`/`loan`, `Simpanan`/`saving`, `Artikel`/`article`, `Promo Kartu Kredit`/`promotion`.

`Emas Digital & Reksa Dana` adalah konteks investasi: test membuka menu **Produk**, memeriksa kedua pilihan katalog, lalu membuka **Reksa Dana** (bukan Emas Digital). Menu, Target, dan Kategori mendukung rute di atas; nilai lain ditolak, bukan diabaikan. Kolom yang tidak relevan boleh kosong. `BASE_URL` menjadi override URL untuk semua baris aktif.

### Variabel dan override sementara

```sh
TEST_WORKBOOK=/path/input-lain.xlsx SETTINGS_WORKBOOK=/path/settings-lain.xlsx npm test
HEADLESS=1 npm test                    # CI: override headed workbook
npm test -- --workers=2                # override workers sementara
npm test -- --grep TS_Reksadana        # hanya grup suite (tetap menghormati Run=TRUE)
npm test -- src/test_case_scenario/Search_P_001_Verify_Category_Counts.spec.ts --project=chromium
npm run template                       # regenerate kedua workbook (MENIMPA path default/env)
```

`npm test` hanya meneruskan ke `playwright test`, jadi `npx playwright test` juga sah: workbook dibaca dan divalidasi `config/run.ts` saat spec dimuat, sekali per proses, lalu di-cache. `npm run template` (setara `node config/workbook.ts --template`) membuat ulang workbook dan **menimpa** path default atau path environment yang ditentukan — backup dulu. Workbook lama dapat dimigrasikan dengan menyalin sheet Test Cases ke `data_files/test-input.xlsx` dan Settings ke `config/settings.xlsx`; file lama tidak dibaca secara default.

## Test case dan langkahnya

Tiga spec, tiga alur. Nomor `Order` di laporan adalah urutan **recorder** dalam satu test (bukan nomor sub-langkah di kode), sehingga beberapa method detail dapat menyumbang beberapa langkah.

Ringkasan:

| ID | Nama (spec) | Suite (`--grep`) | Jumlah langkah laporan | Tahap layar yang dipotret |
| --- | --- | --- | --- | --- |
| RD01 | `Reksadana_P_001_Open_Landing` | `TS_Reksadana` | 4 | Beranda, katalog Produk, landing Reksa Dana |
| RD02 | `Reksadana_P_002_Compare_Money_Market_Products` | `TS_Reksadana` | 7 (6 jika `Syariah=FALSE`) | Beranda, katalog Produk, landing, Pasar Uang, popup+hasil Syariah, dua produk terpilih, halaman perbandingan |
| SR01 | `Search_P_001_Verify_Category_Counts` | `TS_Search` | 3 | Beranda, form pencarian terisi, hasil pencarian |

### RD01 — `Reksadana_P_001_Open_Landing` (`TS_Reksadana`)

Spec memanggil dua detail: `ReksadanaDetail.openLanding(dataRow, ctx)` lalu `ReksadanaDetail.verifyLanding(ctx)`.

| Order | Langkah (Description) | Expected Result | Actual Result (contoh run) | Screenshot tahap |
| --- | --- | --- | --- | --- |
| 1 | Open home page | Home page and navigation are ready. | Home page component checks passed. | `Home page` |
| 2 | Open Products catalog | The catalog displays the requested investment context. | Catalog navigation and investment option checks passed. | `Products catalog - Emas Digital & Reksa Dana` |
| 3 | Open Reksa Dana | Reksa Dana landing page is ready. | Reksa Dana landing page checks passed. | `Reksa Dana` |
| 4 | Verify Reksa Dana screen | Landing content and Pasar Uang category are visible. | Reksa Dana landing content and Pasar Uang category are visible. | — (memakai screenshot langkah) |

Langkah 1–3 berasal dari `openLanding` (navigasi), langkah 4 dari `verifyLanding` (validasi landing sebagai langkah laporan terpisah, tanpa navigasi ulang).

### RD02 — `Reksadana_P_002_Compare_Money_Market_Products` (`TS_Reksadana`)

Spec memanggil detail berurutan seperti `callTestCase`, satu tahap per method:

| Order | Method detail | Langkah (Description) | Expected Result | Actual Result (contoh run Syariah=TRUE) | Screenshot tahap |
| --- | --- | --- | --- | --- | --- |
| 1 | `ReksadanaDetail.openLanding` | Open home page | Home page and navigation are ready. | Home page component checks passed. | `Home page` |
| 2 | `ReksadanaDetail.openLanding` | Open Products catalog | The catalog displays the requested investment context. | Catalog navigation and investment option checks passed. | `Products catalog - Emas Digital & Reksa Dana` |
| 3 | `ReksadanaDetail.openLanding` | Open Reksa Dana | Reksa Dana landing page is ready. | Reksa Dana landing page checks passed. | `Reksa Dana` |
| 4 | `MoneyMarketDetail.openCategory` | Open Pasar Uang category | Pasar Uang page and product cards are ready. | Pasar Uang filter button and product cards are visible. | `Pasar Uang` |
| 5 | `SyariahFilterDetail.apply` (opsional) | Apply Syariah filter | Filter is selected and product results are available. | Syariah is selected; Filter (1) indicator and product cards are visible. | `Syariah filter selected`, `Syariah filter results` |
| 6 | `MoneyMarketDetail.selectTwoProducts` | Select two different products | First two products are selected. | Two different products selected: (nama produk 1) and (nama produk 2). | `Two products selected` |
| 7 | `ComparisonDetail.compareSelectedProducts` | Compare selected products | Comparison page displays both products. | Kedua produk terlihat: (nama produk 1) and (nama produk 2). | `Comparison page` |

- Langkah 5 hanya ada bila kolom **Syariah** `TRUE`; dengan `FALSE` alur langsung ke langkah 6 (total 6 langkah).
- `selectTwoProducts` juga melampirkan attachment JSON `selected-products` berisi dua nama produk; nama itu dipakai ulang sebagai assertion di langkah 7 (`ComparisonDetail`), jadi bukti seleksi dan bukti perbandingan saling terkait.
- Nama produk bersifat dinamis (diambil dari DOM run tersebut) — contoh nyata pada run terlampir: `Insight Money Syariah` dan `Bahana Likuid Syariah Kelas G`.

### SR01 — `Search_P_001_Verify_Category_Counts` (`TS_Search`)

| Order | Method detail | Langkah (Description) | Expected Result | Actual Result (contoh run, query `BCA`) | Screenshot tahap |
| --- | --- | --- | --- | --- | --- |
| 1 | `SearchDetail.searchFromHome` | Open home page | Home page and navigation are ready. | Home page component checks passed. | `Home page` |
| 2 | `SearchDetail.searchFromHome` | Search and open results | The search form accepts the query and results are ready. | Search form completed and submitted. → Search summary and category badges are visible. | `Search form completed`, `Search results` |
| 3 | `SearchDetail.verifyCounts` | Check search result counts | Search term and categories match; category counts sum to a positive total. | Total 57; category sum 57; breakdown: Kartu Kredit: 0, Pinjaman: 7, Simpanan: 0, Artikel: 25, Promo Kartu Kredit: 25. Search term matches. | — (memakai screenshot langkah) |

Assertion langkah 3: query hasil = query workbook, label kategori = urutan sheet **Search Categories**, total > 0, dan jumlah per kategori = total. Attachment JSON `search-counts` menyimpan `{term, total, counts, sum}` mentah untuk audit. Angka pada kolom Actual adalah contoh run; nilai sebenarnya mengikuti data situs saat run.

### Cara langkah dicatat

- Setiap `ctx.step(deskripsi, expected, callback)` mencatat langkah saat **benar-benar dipanggil**, termasuk yang gagal. Langkah setelah kegagalan tidak ditampilkan.
- Satu langkah dapat memuat beberapa aksi (mis. buka popup → pilih filter → apply → tunggu hasil), sehingga kegagalan tidak berarti seluruh aksinya gagal; `Actual` memuat pengamatan yang sudah tercapai dan error lengkap ada di hasil TC.
- Screenshot langkah hanya dibuat untuk langkah berstatus `passed` (best-effort, bisa tidak tersedia bila halaman sudah tertutup). Screenshot tahap (`ctx.capture`) dibuat setelah readiness lulus.
- Readiness dicek sebelum aksi dan sebelum capture: menu/pencarian beranda, pilihan investasi di katalog, hero + kategori Pasar Uang di landing, kartu + tombol filter di Pasar Uang, ringkasan + badge kategori di hasil pencarian, nama produk + persentase + grafik + logo header serta tidak ada overlay/spinner/skeleton di halaman perbandingan. `utils/page-ready.ts` memeriksa loading/logo secara umum; `utils/throttle-guard.ts` mengubah halaman 429 menjadi error yang jelas, bukan "locator tidak terlihat".
- Tidak ada fixed sleep atau `networkidle`; `expect` Playwright menunggu secara eksplisit.

## Output run: video, PDF, XLSX

Semua bukti berada di satu folder per TC. Contoh nyata (run `2026-12-01`, cycle `2-14-04-23`; `Report/` gitignored sehingga ini hanya ada di mesin yang menjalankan):

```text
Report/2026-12-01/2-14-04-23/
├── PASS_Reksadana_P_001_Open_Landing/
│   ├── PASS_20261201_140423_Reksadana_P_001_Open_Landing.pdf          4 halaman: sampul + langkah + 2 halaman screenshot (±1,0 MB)
│   ├── PASS_20261201_140423_Reksadana_P_001_Open_Landing.xlsx         4 sheet (Run, Test Results, Steps, Evidence)
│   ├── PASS_20261201_140423_Reksadana_P_001_Open_Landing_Compress.mp4 H.264, ±5,7 detik
│   ├── attempt-1-12-video.webm                                        video asli Playwright (dipertahankan)
│   └── evidence/attempt-1/                                            semua screenshot (nama berisi hash)
├── PASS_Reksadana_P_002_Compare_Money_Market_Products/
│   ├── ..._Compress.mp4                                               H.264, ±8,4 detik
│   ├── ..._Reksadana_P_002_Compare_Money_Market_Products.pdf           6 halaman: sampul + langkah/INPUT/ACTUAL + 3 halaman screenshot (±1,3 MB)
│   ├── ...xlsx
│   ├── attempt-1-24-video.webm
│   └── evidence/attempt-1/  15 PNG: 01–08 tahap layar + Step 1–7 (+ screenshot tambahan)
└── PASS_Search_P_001_Verify_Category_Counts/
    ├── ..._Compress.mp4                                               H.264, ±3,1 detik
    ├── ..._Search_P_001_Verify_Category_Counts.pdf                     3 halaman: sampul + 3 langkah + 1 halaman screenshot
    ├── ...xlsx
    └── attempt-1-11-video.webm
```

Pola nama: `Report/<YYYY-MM-DD>/<cycle>-<HH-MM-SS>/<PASS|FAIL>_<nama TC>/<STATUS>_<YYYYMMDD>_<HHMMSS>_<nama TC>.<pdf|xlsx>` plus `<...>_Compress.mp4`.

### Contoh output yang ikut di-commit (`docs/evidence/`)

`Report/` di-`.gitignore`, jadi agar hasil run bisa langsung dibuka dari GitHub, **satu run nyata** disalin ke `docs/evidence/`: run `2026-12-01`, cycle `2-14-04-23`, ketiga TC `PASS`.

| ID | Video H.264 | PDF | XLSX | Durasi video | PDF |
| --- | --- | --- | --- | --- | --- |
| RD01 | [`.mp4`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.mp4) | [`.pdf`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.pdf) | [`.xlsx`](docs/evidence/RD01/Reksadana_P_001_Open_Landing.xlsx) | 5,7 s | 4 halaman |
| RD02 | [`.mp4`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.mp4) | [`.pdf`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.pdf) | [`.xlsx`](docs/evidence/RD02/Reksadana_P_002_Compare_Money_Market_Products.xlsx) | 8,4 s | 6 halaman |
| SR01 | [`.mp4`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.mp4) | [`.pdf`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.pdf) | [`.xlsx`](docs/evidence/SR01/Search_P_001_Verify_Category_Counts.xlsx) | 3,1 s | 3 halaman |

> GitHub tidak memutar `.mp4`/`.pdf` langsung di README — klik tautannya untuk mengunduh atau memutar (GitHub tetap menyediakan tombol *Download*). Untuk pemutar inline, seret file video ke komentar issue/PR: GitHub menyimpannya sebagai `user-attachments` dan markdown hasilnya bisa ditanam di sini.

Halaman sampul PDF (status run, durasi, workers, mode headed):

<img width="420" src="docs/evidence/pratinjau-pdf-halaman-1.png" alt="Halaman sampul PDF laporan run SR01">

Screenshot tahap layar yang direkam `ctx.capture`:

**RD01 — Beranda → katalog Produk → landing Reksa Dana**

| 1. Beranda | 2. Katalog Produk | 3. Landing Reksa Dana |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD01/01-beranda.png" alt="RD01 langkah 1 - beranda"> | <img width="270" src="docs/evidence/RD01/02-katalog-produk.png" alt="RD01 langkah 2 - katalog produk"> | <img width="270" src="docs/evidence/RD01/03-landing-reksa-dana.png" alt="RD01 langkah 3 - landing Reksa Dana"> |

**RD02 — Pasar Uang, filter Syariah, pilih dua produk, perbandingan**

| 1. Beranda | 2. Katalog Produk | 3. Landing Reksa Dana |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD02/01-beranda.png" alt="RD02 langkah 1 - beranda"> | <img width="270" src="docs/evidence/RD02/02-katalog-produk.png" alt="RD02 langkah 2 - katalog produk"> | <img width="270" src="docs/evidence/RD02/03-landing-reksa-dana.png" alt="RD02 langkah 3 - landing Reksa Dana"> |

| 4. Kategori Pasar Uang | 5. Filter Syariah dipilih | 6. Hasil filter Syariah |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD02/04-kategori-pasar-uang.png" alt="RD02 langkah 4 - kategori Pasar Uang"> | <img width="270" src="docs/evidence/RD02/05-filter-syariah-dipilih.png" alt="RD02 langkah 5 - filter Syariah dipilih"> | <img width="270" src="docs/evidence/RD02/06-hasil-filter-syariah.png" alt="RD02 langkah 6 - hasil filter Syariah"> |

| 7. Dua produk dipilih | 8. Halaman perbandingan | |
| --- | --- | --- |
| <img width="270" src="docs/evidence/RD02/07-dua-produk-dipilih.png" alt="RD02 langkah 7 - dua produk dipilih"> | <img width="270" src="docs/evidence/RD02/08-halaman-perbandingan.png" alt="RD02 langkah 8 - halaman perbandingan"> | |

**SR01 — Beranda → form pencarian → hasil**

| 1. Beranda | 2. Form pencarian | 3. Hasil pencarian |
| --- | --- | --- |
| <img width="270" src="docs/evidence/SR01/01-beranda.png" alt="SR01 langkah 1 - beranda"> | <img width="270" src="docs/evidence/SR01/02-form-pencarian.png" alt="SR01 langkah 2 - form pencarian"> | <img width="270" src="docs/evidence/SR01/03-hasil-pencarian.png" alt="SR01 langkah 3 - hasil pencarian"> |

Folder `docs/evidence/` hanya berisi **contoh** (±5 MB) supaya reviewer bisa melihat bentuk bukti tanpa menjalankan test; run baru tetap menulis ke `Report/` sesuai aturan di bawah. Jangan menambah seluruh isi `Report/` ke repo — pilih satu run representatif lalu ganti isi folder ini. Timestamp = waktu mulai run lokal; `cycle` direservasi atomik (`Report/<tanggal>/.cycle-<n>`), jadi dua proses paralel tidak saling menimpa. Nama yang bentrok setelah sanitasi mendapat suffix angka (`_2`).

### Video (`.mp4`)

- `video: 'on'` di `playwright.config.ts` merekam setiap test tanpa helper tambahan; hasil asli Playwright adalah `attempt-<n>-<idx>-video.webm` di root folder TC.
- Reporter mengonversinya ke H.264/AAC (`-c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart`) menjadi `<...>_Compress.mp4`, diputar di QuickTime/VLC/Chrome maupun ditempel ke tiket.
- Video tambahan (retry/attempt lain) diberi suffix attempt dan nomor sebelum `_Compress`.
- Jika konversi gagal (ffmpeg tidak ada / tanpa `libx264`), run dilaporkan gagal, `*_Compress.mp4` dihapus, dan **WebM asli tetap tersedia**.

Membuka hasil:

```sh
open "Report/2026-12-01/2-14-04-23/PASS_Search_P_001_Verify_Category_Counts/"*_Compress.mp4   # macOS
xdg-open ".../*_Compress.mp4"                                                                # Linux
ffplay ..._Compress.mp4                                                                      # lintas OS
ffprobe -v error -show_entries format=duration -of csv=p=0 ..._Compress.mp4                   # durasi
```

### PDF

Struktur per attempt (satu attempt = satu rangkaian halaman):

1. **Halaman sampul**: `Cermati Playwright Test Report`, status run, durasi (ms), `Workers`, `Headed (setting)`.
2. **Halaman hasil per TC**: `[ID] Nama TC`, baris `chromium | Attempt n | status | durasi ms`, lalu:
   - **Executed Steps** — `n. <deskripsi> — <status>` dengan `Expected Result`, `Actual Result`, dan path bukti screenshot;
   - **INPUT** — kolom workbook yang dipakai (URL, Menu, Target, Category, Syariah, Query);
   - **ACTUAL RESULT** — JSON semua attachment (`search-counts`, `selected-products`);
   - **VIDEO** — nama file `_Compress.mp4` (atau `Not available`);
   - **SCREENSHOT** — jumlah screenshot;
   - **ERROR** — pesan Playwright bila gagal.
3. **Halaman screenshot**: grid 2 kolom × 3 baris (6 gambar/halaman), tiap sel berisi judul tahap/langkah + path relatif + gambar.
4. Footer tiap halaman: judul laporan + `halaman / total`.

Isi yang panjang (banyak langkah + JSON ACTUAL) mengalir ke halaman lanjutan, jadi jumlah halaman mengikuti isi: contoh run `2-14-04-23` menghasilkan **4 halaman** (RD01), **6 halaman** (RD02, 7 langkah), dan **3 halaman** (SR01, 3 langkah).

`PASS` hanya jika percobaan terakhir `passed`; status lain (failed, timed out, interrupted) menjadi `FAIL`. Semua retry tetap dalam satu folder TC; nama file memakai prefix satu status (`PASS_`/`FAIL_`).

```sh
open "Report/2026-12-01/2-14-04-23/PASS_Reksadana_P_002_Compare_Money_Market_Products/"*.pdf
```

### XLSX

Nama dasar sama dengan PDF, empat sheet:

| Sheet | Isi |
| --- | --- |
| **Run** | Status run, Duration (ms), Workers, Headed (setting) |
| **Test Results** | Per attempt: ID, Test Case, input workbook, Project, Attempt, Status, Duration, `Actual (JSON)`, kolom Video, daftar Screenshot, Error |
| **Steps** | Per langkah: Order, Description, Expected Result, Actual Result, Status, hyperlink screenshot langkah |
| **Evidence** | Per artefak: Attempt, Stage (nama capture/`Step n`/`video`), Type (`image/png`, `video/mp4`), path relatif berhyperlink |

Path di laporan **relatif ke folder TC**, jadi pindahkan/salin seluruh folder TC (jangan hanya file XLSX) agar hyperlink tetap hidup. Header dibekukan dan auto-filter aktif. Contoh nyata sheet **Steps** untuk SR01 (run `3-14-57-34`):

| Order | Description | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- |
| 1 | Open home page | Home page and navigation are ready. | Home page component checks passed. | passed |
| 2 | Search and open results | The search form accepts the query and results are ready. | Search summary and category badges are visible. | passed |
| 3 | Check search result counts | Search term and categories match; category counts sum to a positive total. | Total 57; category sum 57; breakdown: Kartu Kredit: 0, Pinjaman: 7, Simpanan: 0, Artikel: 25, Promo Kartu Kredit: 25. Search term matches. | passed |

```sh
open "Report/2026-12-01/2-14-04-23/PASS_Search_P_001_Verify_Category_Counts/"*.xlsx
```

### Aturan bukti yang perlu diingat

- Laporan HTML dan trace tidak dibuat (`trace: 'off'`); `screenshot: 'only-on-failure'` hanya untuk kegagalan Playwright, sedangkan bukti sukses tetap datang dari `ctx.step`/`ctx.capture`.
- Reporter tidak menghapus `test-results/`; setiap proses memakai subdirektori unik `test-results/<pid>-<uuid>/`. Jangan membersihkan output saat proses lain berjalan.
- Reporter pusat mengumpulkan attachment setelah worker selesai; worker tidak menulis PDF/XLSX bersama.
- Laporan tidak melakukan redaksi otomatis: URL, query, pesan error, video, dan screenshot dapat memuat data sensitif. Tinjau seluruh folder sebelum dibagikan.
- Butuh bukti untuk orang lain? Karena `Report/` di `.gitignore`, arsipkan folder TC keluar repo, lampirkan ke tiket, atau jadikan contoh di `docs/evidence/` (ganti isi folder itu dengan run terbaru yang representatif).
- `npm test -- --list` tidak membuat `Report/` (reporter keluar lebih awal saat `--list`).

## Test suite dan collection (metadata, bukan runner)

`src/test_suite/` dan `src/test_suite_colection/` menyimpan definisi bergaya Katalon sebagai **metadata**: nama suite dan daftar anggotanya. Keduanya **bukan** runner dan tidak mendaftarkan test — Playwright tidak bisa memanggil `test()` dari file TC lain, dan mengimpor spec dari spec membuat test terdaftar dua kali. Eksekusi tetap lewat `npm test` + `--grep`.

| File | Isi |
| --- | --- |
| `src/test_suite/test-suite.type.ts` | interface `TestSuite` (`id`, `name`, `members`) dan `TestSuiteCollection` (`id`, `name`, `suites`) |
| `src/test_suite/TS_Reksadana/TS_Reksadana.suite.ts` | `tsReksadana` — `TS_Reksadana`, anggota RD01 dan RD02 |
| `src/test_suite/TS_Search/TS_Search.suite.ts` | `tsSearch` — `TS_Search`, anggota SR01 |
| `src/test_suite/index.ts` | ekspor `tsReksadana`, `tsSearch`, `testSuites`, `suiteByName(name)`, audit opsional `assertSuiteMembers(cases, suites?)` |
| `src/test_suite_colection/TSC_Regresi.colection.ts` | `tscRegresi` — collection `TSC_Regresi` berisi `[tsReksadana, tsSearch]` |

`members` berisi **Nama TC** (kolom `Nama TC` di workbook), bukan ID. Tiga spec memakai `test.describe(tsReksadana.name, ...)` / `test.describe(tsSearch.name, ...)`, jadi nama suite hanya didefinisikan sekali.

`assertSuiteMembers(cases)` **tidak** dipanggil otomatis oleh spec, fixture, atau runner, sehingga tidak bisa menggagalkan run tanpa diminta. Ia pembanding manual saat menambah TC/suite: berikan daftar nama TC aktual dan fungsi melempar satu pesan berisi anggota suite tanpa TC maupun TC yang belum masuk suite.

```ts
import { assertSuiteMembers, suiteByName } from './src/test_suite';

assertSuiteMembers(['Reksadana_P_001_Open_Landing', 'Reksadana_P_002_Compare_Money_Market_Products', 'Search_P_001_Verify_Category_Counts']);
assertSuiteMembers(['Search_P_001_Verify_Category_Counts'], [suiteByName('TS_Search')]);
```

## Arsitektur dan validasi kesiapan layar

POM memisahkan screen Pasar Uang, popup filter, dan screen perbandingan; header dipakai ulang. Aksi DOM dibungkus method atomic privat, dengan method publik untuk urutan aksi dan pemeriksaan. XPath dipakai pada penanda screen/popup, locator lain memakai CSS/role/teks sesuai elemen. Transisi tidak memakai assertion URL: flow/test memeriksa komponen tujuan setelah aksi; URL workbook hanya target navigasi awal, URL diagnostik bukan assertion.

Landing Reksa Dana menunggu ilustrasi hero terlihat dan benar-benar termuat (`naturalWidth > 0`) dengan timeout + pesan diagnostik. Halaman perbandingan diperiksa sebelum screenshot tahap maupun screenshot akhir recorder: nama kedua produk, nilai persentase, grafik terlihat, logo header termuat, dan tidak ada overlay/spinner/skeleton terlihat — timeout menggagalkan langkah, bukan menghasilkan bukti sukses. Readiness membuktikan komponen yang diperlukan terlihat, bukan seluruh konten eksternal selesai dimuat.

### Data TC lewat nama

`getTestCaseData(name)` di `config/run.ts` mengembalikan `CaseInput` untuk satu TC aktif berdasarkan kolom **Nama TC**, sehingga spec tidak menulis ulang ID. Helper hanya membaca cache `cases` hasil validasi workbook (tanpa env perantara) dan tidak memicu pembacaan Excel baru. Nama yang tidak ada, tidak aktif, atau dipakai lebih dari satu baris aktif langsung menggagalkan test dengan pesan berisi daftar TC aktif.

```ts
import { getTestCaseData } from '../../config/run';

const dataRow = getTestCaseData(RD02.name);        // bertipe CaseInput; kolom opsional tetap mungkin null
const landing = await reksadanaDetail.openLanding(dataRow, ctx);
```

Detail memvalidasi Menu/Target sebelum langkah dimulai; workbook sudah memvalidasi kolom tersebut untuk RD aktif. File detail memakai objek Keywords dan komentar `// Step N: ...` untuk tiap `ctx.step`, dengan aksi ditulis berurutan langsung di callback. Locator tidak diduplikasi ke detail.

## Menambah test case / keyword / suite

1. `data_files/test-input.xlsx` → tambah baris di **Test Cases** (ID, Nama TC, URL, Menu/Target/Kategori/Syariah/Query sesuai alur).
2. `config/settings.xlsx` → tambah baris di **Test Selection** dengan nama yang sama persis, `Run=TRUE` bila ingin dijalankan.
3. `src/keywords/<fitur>/<screen>.keywords.ts` → locator + method atomic + `expectReady()` bila layar baru.
4. `src/test_case_detail/<fitur>/<alur>.detail.ts` → satu method per tahap, memakai `ctx.step(...)` dan `ctx.capture(...)`.
5. `fixtures/test.ts` → daftarkan detail baru sebagai fixture (jika class-nya baru).
6. `src/test_case_scenario/<Nama TC>.spec.ts` → `test.describe(<suite>.name, ...)`, `getTestCaseData(<TC>.name)`, `createTestContext`, panggil detail berurutan.
7. `src/test_suite/<suite>/<suite>.suite.ts` → tambahkan nama TC ke `members` (dan collection bila perlu), lalu cek manual dengan `assertSuiteMembers`.
8. `npm run typecheck && npm test -- --list` untuk memastikan TC terdaftar, baru `npm test` untuk menghasilkan PDF/XLSX/video.

Reporter sendiri punya self-check deterministik (POSIX, sekali jalan, menulis ke direktori sementara): `node utils/artifacts.validation.cjs` — memverifikasi penamaan PASS/FAIL, suffix nama bentrok, cycle paralel, kegagalan konversi video (WebM dipertahankan), dan hyperlink XLSX. Script ini bukan bagian dari runtime `npm test`. Self-check unit untuk helper browser ada di `tests/` dengan config terpisah: `npx playwright test --config=tests/playwright.config.ts`.

## Troubleshooting

| Gejala | Penyebab / tindakan |
| --- | --- |
| `Failed to write PDF/XLSX report ... video conversion failed` | `ffmpeg` tidak ada atau tanpa `libx264`. Pasang ffmpeg lalu pastikan encoder `libx264` tersedia pada output `ffmpeg -encoders`; WebM tetap ada di folder TC. |
| Berhenti sebelum browser terbuka | Workbook tidak valid / tanpa TC aktif / nama tidak cocok antar sheet. Baca pesan validator; nama harus sama persis. |
| `Test case "...": Nama TC ...` berisi daftar TC aktif | `getTestCaseData` tidak menemukan nama, baris nonaktif, atau nama duplikat. |
| Gagal dengan pesan `429 Too Many Requests` | Rate limit Cermati; tunggu beberapa menit lalu ulangi — bukan masalah locator. |
| Excel gagal simpan / workbook terbaca versi lama | Tutup workbook di Excel sebelum run (file terkunci saat dibuka), atau pakai salinan lewat `TEST_WORKBOOK`/`SETTINGS_WORKBOOK`. |
| `Report/` tidak bertambah | Reporter keluar saat `--list`, atau run gagal sebelum `onEnd`. Cek `test-results/<pid>-<uuid>/` untuk artefak mentah. |
| Screenshot langkah tidak ada | Langkah gagal (screenshot hanya untuk `passed`) atau halaman sudah tertutup; gunakan screenshot Playwright di `test-results/` dan video. |
