# Matriks kesetaraan fitur

Tanggal: 26 November 2026 (WIB). Sumber pembanding: snapshot `alumni-mendunia-phase0-20261126-123756`, terutama `LEGACY_FEATURE_INVENTORY.md` dan source Next.js. Status **TESTED** berarti perilaku lokal diuji dengan data fiktif, bukan kesetaraan produksi. Tidak ada fitur berstatus **VERIFIED** sampai data hasil impor nyata, pengujian browser lengkap, dan persetujuan penerimaan tersedia.

| Fitur | Status | Implementasi dan batas bukti |
| --- | --- | --- |
| Login Sekolah via NPSN, login Dinas, logout, sesi | TESTED | Laravel Sanctum cookie/CSRF, pemeriksaan profil dan ikatan sekolah; tes API serta browser login lokal terbatas. |
| Gate ganti kata sandi awal | TESTED | Sesi valid diarahkan ke perubahan kata sandi; tes API dengan akun fiktif. |
| Aktivasi Sekolah dan recovery terpisah | TESTED | Token sekali pakai, cooldown persisten per NPSN dan operasi, reservasi/cancel, email lokal; tes API. SMTP hosting dan email nyata belum diuji. |
| Undangan dan recovery Dinas | TESTED | Admin-only invitation, token sekali pakai dan recovery; tes API Mail fake. SMTP hosting belum diuji. |
| Dashboard lintas peran | TESTED | Agregat sekolah/alumni/murid, ringkasan API, tampilan lokal. Kesetaraan seluruh grafik belum dinilai. |
| Pendaftaran dan edit identitas alumni | TESTED | Scope sekolah, validasi, transaksi, audit; tes API. Browser mutasi belum selesai. |
| Penempatan awal/baru dan edit kondisi | TESTED | Status/riwayat/audit serta pemeriksaan versi, tes API. |
| Konfirmasi berangkat, batal, selesai kontrak | TESTED | Transaksi status + riwayat + audit; tanggal wajib sesuai aturan; tes API. |
| Murid aktif: daftar, tambah, detail, edit, selesai pelatihan, hapus | TESTED | Scope sekolah, riwayat, audit; tes API dan satu alur browser tulis lengkap pada fixture fiktif lokal. |
| Manajemen sekolah dan akun sekolah | TESTED | API admin untuk buat/edit/status sekolah dan toggle profil petugas; tes API. UI lokal tersedia, browser mutasi belum selesai. |
| Manajemen pengguna dan undangan Dinas | TESTED | API admin-only, tautan akun Sekolah tidak bisa dipindah lewat edit profil, tes API. UI lokal tersedia. |
| Laporan dan CSV Excel | TESTED | API paginasi, ringkasan, CSV UTF-8 BOM dan escape formula; tes API serta unduhan browser Admin lokal. |
| Monitoring pemakaian, audit, kesehatan | TESTED | Frontend mengirim pageview dari navigasi terautentikasi; API membatasi rute dan kepemilikan detail. Audit paginasi dan pemeriksaan basis data diuji. Email sengaja ditandai `not_monitored`. |
| Pencarian alumni global | TESTED | Form global mengarahkan ke pencarian alumni `q`; hasil disaring di API sesuai scope sekolah. |
| Navigasi dan responsive state seluruh layar | IN PROGRESS | Browser lokal menguji login, rute baca empat akun, isolasi sekolah, dan viewport login seluler. Semua alur tulis dan visual diff belum lulus. |
| Migrasi data PostgreSQL ke MariaDB | IN PROGRESS | Validator dan importer lulus dengan fixture fiktif. Dump, restore, dan data hosted belum tersedia. |
| Supabase Storage ke local storage | NOT APPLICABLE | Source tidak memakai upload/download; bucket dan objek hosted belum diverifikasi. Status final dapat berubah setelah audit hosted. |
| Pengujian performa k6 seluruh halaman | NOT STARTED | Suite k6 legacy tetap ada; rute dan sesi Laravel baru belum mempunyai benchmark setara. |
| Kesetaraan desain 1:1 | IN PROGRESS | Palet, shell, komponen utama, dan screenshot lokal ada; perbandingan baseline viewport sama belum lengkap. |
| Deploy Rumahweb dan cutover | NOT STARTED | Akun hosting belum tersedia; tidak ada perubahan produksi. |

Status yang dipakai: **NOT STARTED**, **IN PROGRESS**, **IMPLEMENTED**, **TESTED**, **VERIFIED**. `NOT APPLICABLE` hanya dipakai untuk kemampuan yang tidak ditemukan pada source, dengan pemeriksaan hosted tetap tertunda.
