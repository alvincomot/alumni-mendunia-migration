# Skema MariaDB lokal

Skema aplikasi baru dibuat oleh migration Laravel di `backend/database/migrations/`. Dokumen ini merangkum hubungan, bukan pengganti definisi constraint pada migration. Tidak ada migration yang diterapkan pada database hosted.

| Tabel | Fungsi dan kunci |
| --- | --- |
| `schools` | UUID sekolah, NPSN 8 karakter unik, nama, Sudin tersimpan pada kolom `city`, status aktif. |
| `users` | Identitas login Laravel dengan UUID yang dapat dipertahankan dari sumber, email unik dan password hash Laravel. |
| `profiles` | Peran, penugasan sekolah, status aktif, gate perubahan password; FK ke users/schools; satu petugas aktif per sekolah. |
| `school_auth_accounts`, `school_auth_tokens` | Lifecycle aktivasi/recovery Sekolah, cooldown terpisah, reservasi, dan hash token sekali pakai. |
| `alumni`, `placements`, `status_histories` | Identitas alumni, penempatan saat ini/riwayat, transisi status atomik; FK sekolah dan UUID historis. |
| `active_students`, `active_student_histories` | Murid sekolah, persetujuan wali, status pelatihan/penempatan, riwayat perubahan. |
| `audit_logs` | Jejak perubahan server untuk sekolah, profil, alumni, penempatan, murid. |
| `app_pageviews_daily` | Agregat harian untuk rute yang diizinkan, tanpa menyimpan IP/token/URL bebas. |
| `sessions`, `cache`, `password_reset_tokens` | Sesi Sanctum stateful, limiter/cache bersama, token recovery Dinas. |

Migration `2026_11_26_070400_allow_student_pageviews.php` memperluas constraint `app_pageviews_daily_path_check` agar rute tambah/detail murid dapat dihitung tanpa menerima URL sembarang. Rollback migration tersebut menolak jika ada baris pada rute baru, supaya riwayat pageview tidak terhapus diam-diam. Migration ini telah dijalankan hanya pada MariaDB development dan test lokal.

Perbandingan dengan PostgreSQL sumber ada di `../LEGACY_DATABASE_SCHEMA.md`. Pemetaan dan validasi ekspor berada di `../migration-scripts/README.md`. Struktur hosted yang sebenarnya tetap harus dibandingkan setelah dump/restore tersedia.
