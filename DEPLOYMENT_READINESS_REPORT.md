# Kesiapan deployment

Tanggal: 26 November 2026 (WIB). Keputusan saat ini: **belum siap deploy/cutover**. Development lokal berjalan, tetapi data sumber dan hosting nyata belum dapat diverifikasi.

| Gerbang | Status |
| --- | --- |
| Backup source lokal dan Git bundle | PASS: 834/834 checksum, bundle/`fsck` valid. |
| Backup source pada media fisik lain | PENDING: C: dan D: berada di disk 0. |
| Dump PostgreSQL hosted termasuk identitas Auth | NOT TESTED: tidak ada koneksi dan dump. |
| Restore PostgreSQL terisolasi | NOT TESTED. |
| Audit objek Supabase Storage | PARTIAL: source tidak memakai Storage; hosted belum diperiksa. |
| Migrasi MariaDB lokal dan importer fixture | PASS pada data fiktif. |
| Impor data nyata dan rekonsiliasi | NOT TESTED. |
| Fitur dan keamanan kritis | PARTIAL: tes API lokal lulus; browser E2E dan hosting belum lulus. |
| Kesetaraan visual | IN PROGRESS. |
| PHP/Composer/MariaDB/SSH/cron/SSL/SMTP Rumahweb | NOT VERIFIED: hosting belum dibeli. Backend dan lockfile kini lulus pengujian lokal pada PHP 8.3.37; kemampuan akun nyata tetap belum terbukti. |
| Struktur publik hanya entry Laravel | DESIGNED, belum diuji pada akun; lihat `DEPLOYMENT_ARCHITECTURE.md`. |

Tidak ada DNS, Supabase production, data hosted, Git push, atau deployment yang diubah. `ROLLBACK_PLAN.md` menjelaskan langkah pemulihan yang harus dipersiapkan sebelum cutover. Persetujuan eksplisit tetap diperlukan untuk operasi produksi.
