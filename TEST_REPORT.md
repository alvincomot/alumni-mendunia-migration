# Laporan pengujian migrasi

Tanggal: 26 November 2026 (WIB). Semua data uji bersifat fiktif. Basis data MariaDB test `alumni_mendunia_test` terpisah dari development dan tidak terhubung ke Supabase hosted.

| Pemeriksaan | Hasil | Bukti dan batas |
| --- | --- | --- |
| Laravel feature/unit/database | PASS | `node scripts/test-backend.mjs`: 37 tes, 253 assertion lulus pada PHP 8.3.37 dan MariaDB 10.11 lokal. Termasuk peran, sekolah, alumni, penempatan, murid, email fake, dashboard, laporan, monitoring, impor fixture, dan payload pencarian berbahaya. |
| PHP style | PASS | `docker compose exec -T backend ./vendor/bin/pint --test`: 77 file lulus. |
| PHP 8.3 runtime | PASS lokal | Docker backend dibangun ulang dengan PHP 8.3.37 dan lockfile Symfony 7.4. Tes Laravel 37/253 serta browser Sekolah terautentikasi 2/2 lulus setelah perubahan runtime. Ini belum membuktikan ekstensi atau batas resource hosting Rumahweb. |
| Validator ekspor | PASS | `node --test migration-scripts/validate-export.test.mjs`: 4 tes fiktif lulus. |
| Frontend lint/typecheck/build | PASS | `npm run lint` bersih; `npm run build` lulus TypeScript dan Vite. Total hasil build sekitar 954 kB termasuk font/aset; entry JavaScript 350 kB sebelum gzip. |
| Frontend tests | PASS pada cakupan lokal | `npm test`: 10/10 lulus, termasuk browser dengan dua sekolah fiktif, Admin, Viewer, isolasi detail, penolakan menu, respons telemetry 204, dan CSRF negatif HTTP 419. |
| Browser smoke | PASS pada cakupan 3 tes | `npm run test:browser`: 3/3 lulus untuk login/recovery publik, pembersihan token URL, dan viewport login seluler. Kesetaraan seluruh viewport belum diuji. |
| Browser mutasi murid lokal | PASS pada cakupan 1 alur | `RUN_LOCAL_WRITE_E2E=1 node --test tests/local-student-workflow.mjs` dari `frontend/`: tambah, edit, selesaikan pelatihan, lihat riwayat, lalu hapus melalui sesi Sekolah yang sah. Semua catatan sementara yang tertinggal saat pengembangan tes telah dihapus via UI; pencarian nama uji pada MariaDB development menghasilkan 0. Perintah hanya boleh digunakan pada fixture fiktif localhost. |
| CSV melalui browser | PASS pada cakupan Admin lokal | Browser autentikasi Admin mengunduh CSV dari API dengan sesi sah. Lihat `frontend/tests/authenticated-browser.test.mjs`. |
| Email SMTP Rumahweb | NOT TESTED | Akun hosting dan SMTP belum tersedia. Mail fake/log lokal hanya menguji pembentukan tautan dan alur server. |
| Restore PostgreSQL sumber | NOT TESTED | Dump sumber belum tersedia. |
| Impor data hosted | NOT TESTED | Importer hanya diuji dengan fixture fiktif pada transaksi lokal. |
| Beban/performa target hosting | NOT TESTED | Tidak ada akun Rumahweb untuk benchmark. |

## Cakupan tes API yang telah berjalan

- Login NPSN dengan nol di depan, Dinas, sesi tidak valid, perubahan password awal, dan penolakan login salah.
- Batas baca/tulis peran Sekolah, Admin Dinas, Viewer Dinas; isolasi antar-sekolah pada alumni dan murid.
- Tanggal wajib saat keberangkatan, riwayat serta audit dalam transaksi; edit penempatan tidak mengubah status diam-diam.
- Status sekolah dan akun petugas diubah terpisah; akun tidak dapat diaktifkan jika sekolah nonaktif.
- Aktivasi/recovery Sekolah dengan cooldown terpisah; permintaan gagal tidak memakai cooldown; token sekali pakai.
- Undangan/pemulihan Dinas, validasi peran, larangan mengubah ikatan akun sekolah melalui edit profil.
- CSV dengan BOM dan pencegahan formula injection; pageview hanya untuk rute yang diizinkan.
- Pageview detail sekolah lain ditolak 404 dan tidak menambah agregat; navigasi frontend mengirim kunjungan terautentikasi.
- Browser dengan sesi Laravel sah mendapat HTTP 419 saat POST dikirim tanpa header CSRF.

Perintah `docker compose exec -T backend php artisan test` tanpa environment pengujian sengaja ditolak oleh guard tes karena akan memakai `alumni_mendunia_dev`. Gunakan `node scripts/test-backend.mjs`; wrapper ini memilih `APP_ENV=testing` dan `alumni_mendunia_test` secara eksplisit.

## Masih perlu sebelum penerimaan

Browser E2E untuk mutasi alumni/sekolah/pengguna, autentikasi ulang setelah undangan/aktivasi/recovery email, uji simultan multi-tab, visual diff seluruh halaman pada viewport identik, tes impor dari dump yang dipulihkan, pengukuran performa nyata, dan uji deployment di akun hosting. Tidak ada PASS yang diklaim untuk hal-hal ini.
