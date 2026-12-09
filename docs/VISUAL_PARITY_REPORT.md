# Visual Parity Report — Shared Shell dan Detail Alumni

Tanggal: 27 November 2026

## Reference dan metode

- Reference utama: komponen dan CSS Next.js pada branch `feat/stitch-dashboard-redesign`, commit `bbb4b4c`.
- Implementasi: React + Vite pada `frontend`.
- Data: record dan session dari Laravel API lokal yang sama; tidak ada dummy data untuk screenshot parity.
- Browser: Chrome lokal melalui Playwright Core, device scale factor 1, reduced motion.
- Viewport: 320×780, 390×844, 768×900, 1280×960, 1440×1000.
- Fixture reference mengimpor page Detail Alumni, sidebar, icon, global CSS, Tailwind config, font, dan asset source secara read-only. Boundary Next server/auth dimock hanya agar komponen asli dapat dirender memakai data Laravel yang sama.
- Target dirender dari server Vite lokal. Comparison memakai ambang jumlah delta RGB lebih dari 72 per piksel.

## Hasil terukur

| Lebar | Tinggi comparison | Piksel berubah | Total piksel | Rasio berubah |
|---:|---:|---:|---:|---:|
| 320 | 1813 | 20.344 | 580.160 | 3,507% |
| 390 | 1696 | 20.212 | 661.440 | 3,056% |
| 768 | 1328 | 20.343 | 1.019.904 | 1,995% |
| 1280 | 1120 | 11.714 | 1.433.600 | 0,817% |
| 1440 | 1100 | 14.302 | 1.584.000 | 0,903% |

Rasio di atas adalah metrik raster, bukan skor UX atau klaim pixel-perfect. Perbedaan anti-aliasing font, boundary React/Next, serta selisih subpixel ikut dihitung.

## Temuan dan koreksi yang dilakukan

| Severity | Perbedaan terverifikasi | Koreksi |
|---|---|---|
| High | Target awal memakai shell sidebar gelap dan tokens redesign sebelumnya. | Shell, warna, logo, navigation state, spacing, font, dan ukuran dipetakan kembali dari source. |
| High | Detail target awal tidak menggunakan grouping placement source secara lengkap. | Menggunakan `placements`, `current_placement`, dan `status_histories` API aktual; grouping source dipulihkan. |
| High | Action list source berisiko hilang karena list API tidak memberikan placement ID. | Adapter frontend mengambil detail saat aksi dibuka; backend/kontrak list tidak diubah. |
| Medium | Header mobile target 60 px, source 64 px; seluruh konten bergeser 4 px. | Header mobile dikembalikan ke 64 px. |
| Medium | Search mobile target tidak memiliki spacer trigger source. | Trigger menu dibuat fixed dan spacer 44 px ditambahkan. |
| Medium | Tombol status detail target melebar penuh karena struktur wrapper berbeda. | Wrapper action source dipulihkan sehingga tombol destructive tetap content-width. |
| Low | Catatan history target memakai panel abu/border yang tidak ada di source. | Style dikembalikan menjadi teks plain sesuai source. |
| Low | Font fixture reference sempat fallback serif. | Inter dan Plus Jakarta Sans source dimuat secara eksplisit pada fixture. |

## Artefak bukti

Semua file berada di `docs/visual-regression`:

- `original-detail-{320,390,768,1280,1440}.png`
- `react-detail-{320,390,768,1280,1440}.png`
- `side-by-side-detail-{320,390,768,1280,1440}.png`
- `overlay-detail-{320,390,768,1280,1440}.png`
- `diff-detail-{320,390,768,1280,1440}.png`
- `detail-parity-results.json`

## Kesimpulan terbatas

Shared shell dan loaded state Detail Alumni mendekati source pada seluruh viewport yang diuji, dengan selisih raster tersisa tercatat di atas. Belum ada dasar untuk menyatakan halaman lain memiliki parity; statusnya tetap `SOURCE AUDITED` pada replication matrix.

## Risiko dan batas bukti

- Source branch production tidak dapat dikonfirmasi dari metadata repository.
- Reference dijalankan dalam harness Vite karena source Next memerlukan Supabase/session environment terpisah. Page/component/CSS reference tetap berasal langsung dari source, tetapi boundary runtime bukan deployment Next penuh.
- Screenshot utama menguji satu record aktual dengan status `aktif_bekerja`. State placement lain divalidasi lewat tests/flow, bukan comparison raster lengkap pada iterasi ini.
