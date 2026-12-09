# Kemajuan migrasi Alumni Mendunia

Tanggal: 26 November 2026 (WIB). Workspace aktif: `D:\alvien\project\alumni-mendunia-migration`. Source lama `D:\alvien\project\alumni-mendunia\alumni-mendunia` tetap bersih dan dipakai hanya sebagai referensi. Source of truth adalah snapshot 834 file pada `D:\alvien\backups\alumni-mendunia-phase0-20261126-123756`, branch asal `feat/stitch-dashboard-redesign`, HEAD `bbb4b4cd764f6fe77bb94c73af0a9bbc7388cd26`.

## Fase aktif

**Fase 5–8: frontend, integrasi API, uji fitur lokal, dan pembandingan desain.** Fondasi fase 0–4 tersedia. Fase 7 untuk data nyata terhalang karena dump PostgreSQL dan identitas Auth hosted belum tersedia. Fase 9–10 hanya dapat disiapkan di dokumen sampai hosting dan data yang diperlukan tersedia.

## File dan modul

- `backend/`: aplikasi Laravel 13, migrasi MariaDB, model, layanan autentikasi/alumni/murid, controller API, middleware sesi, tes API dan invariant. PHP lokal 8.3.37, MariaDB Docker 10.11. Database development dan test terpisah. `composer.json` mengunci resolusi dependensi untuk PHP 8.3 dan `composer.lock` memakai Symfony 7.4.
- `frontend/`: aplikasi React, Vite, TypeScript, CSS/Tailwind, layanan Axios, routing, halaman login, dashboard, alumni, murid, sekolah, pengguna, laporan, monitoring, serta pengiriman pageview untuk navigasi terautentikasi.
- `migration-scripts/`: `export-readonly.sql`, validator JSON + tes, petunjuk impor lokal. `backend/app/Console/Commands/ImportLegacyExport.php` hanya boleh berjalan pada database development/test yang kosong dengan checksum yang cocok.
- `scripts/test-backend.mjs` dan `compose.yaml`: orkestrasi tes Laravel dalam kontainer lokal.
- Laporan audit sumber: `LEGACY_*`; laporan keselamatan/hosting: `OFFSITE_BACKUP_REPORT.md`, `DATABASE_BACKUP_AND_RESTORE_REPORT.md`, `STORAGE_AUDIT_REPORT.md`, `HOSTING_COMPATIBILITY.md`, `DEPLOYMENT_ARCHITECTURE.md`.
- Perubahan backend terakhir: `backend/app/Http/Controllers/SchoolController.php`, `backend/routes/api.php`, `backend/tests/Feature/MigrationAccessTest.php`, dan `backend/app/Http/Controllers/SystemMonitoringController.php` untuk status akun sekolah dan rute murid pada telemetry. `backend/database/migrations/2026_11_26_070400_allow_student_pageviews.php` memperbarui constraint pageview pada MariaDB development dan test lokal; lihat `docs/database-schema.md`.

## Bukti pengujian saat checkpoint

- Laravel: **37 tes, 253 assertion lulus** pada MariaDB test terisolasi, termasuk SQL injection dan isolasi telemetry detail. `pint --test`: **77 file lulus**. Validasi ekspor fiktif: **4 tes Node lulus**.
- Frontend: `npm run lint`, `npm run build`, dan `npm test` lulus; **10/10 tes** termasuk browser autentikasi empat akun fiktif dan penolakan CSRF tanpa header. Browser smoke **3/3** lulus. Alur browser tulis murid **1/1** lulus dengan akun Sekolah dan data fiktif lokal; unduhan CSV Admin juga diuji lewat browser.
- Backup source lokal: snapshot terbaru 834/834 hash valid, Git bundle/`fsck` valid. Backup media fisik berbeda **PENDING**.
- Database hosted: dump, identitas Auth, restore PostgreSQL, dan konversi data nyata **NOT TESTED**. Skema dan impor MariaDB lokal dengan data fiktif **TESTED**.
- Supabase Storage: tidak ditemukan pemakaian di source; jumlah bucket/objek hosted **NOT TESTED**.
- Rumahweb Medium: belum dibeli; PHP web/CLI, MariaDB, SSH, cron, SSL, SMTP, document root, dan batas resource **NOT VERIFIED**. Kompatibilitas PHP 8.3 sudah lulus di Docker lokal, belum pada hosting nyata.

## Hambatan dan gerbang berikutnya

1. Ekspor privat seluruh PostgreSQL dan identitas Auth dari hosted, restore terisolasi, audit bucket Storage, lalu uji konversi data nyata. Jangan memasukkan dump ke repository.
2. Salinan terenkripsi snapshot source dan dump pada media fisik terpisah, dengan hash dan latihan pemulihan.
3. Verifikasi kemampuan akun hosting nyata sebelum menyebut deployment siap, terutama PHP sesuai lockfile, penyajian hanya `public/index.php`, sesi/cookie lintas subdomain, SMTP, serta kapasitas DB.
4. Selesaikan browser E2E mutasi alumni/sekolah/pengguna dan email, visual comparison seluruh halaman pada viewport identik, serta pengujian keamanan manual yang belum tercakup.
5. Setelah seluruh gerbang di atas lulus, minta persetujuan eksplisit untuk setiap tindakan produksi. Tidak ada commit, push, deployment, DNS, atau perubahan Supabase dilakukan dalam pekerjaan ini.

Workspace migrasi saat ini merupakan direktori kerja terpisah dan belum diinisialisasi sebagai repository Git. Repository Next.js asli tetap pada branch `feat/stitch-dashboard-redesign` di HEAD `bbb4b4c` tanpa perubahan working tree. Pembuatan commit/push migrasi memerlukan keputusan repository tujuan dan persetujuan eksplisit.

Lihat `FEATURE_PARITY_MATRIX.md` untuk status fitur per modul dan `TEST_REPORT.md` untuk bukti tes rinci. Laporan Phase 0 `MIGRATION_READINESS_REPORT.md` adalah catatan saat development belum dimulai; halaman ini adalah status terbaru.
