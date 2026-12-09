# Database backup dan restore — pemeriksaan Phase 0

Tanggal: 26 November 2026 (Asia/Jakarta)

## Status

**BLOCKED — belum ada dump hosted atau uji restore.** Tidak ada koneksi ke database produksi dan tidak ada perubahan data. File `roles.sql`, `schema.sql`, dan `data.sql` belum dibuat; menyatakan sebaliknya akan menyesatkan.

## Bukti lingkungan lokal

- Snapshot legacy memuat 19 file SQL di `supabase/migrations/`. File tersebut menjelaskan riwayat skema dalam repository, bukan membuktikan keadaan database hosted saat ini.
- Migrasi mereferensikan `auth.users`, antara lain dari `public.profiles` dan `app_private.school_auth_accounts`. Identitas Auth harus masuk dalam rencana ekspor dan pemetaan UUID.
- Perintah `supabase`, `pg_dump`, `psql`, dan `pg_restore` tidak tersedia di PATH.
- Docker CLI dan Docker Desktop kini tersedia. Pemeriksaan ulang `docker version --format '{{.Server.Version}}'` menghasilkan server `29.6.2` (exit 0). Pemeriksaan awal `docker info` sempat gagal sebelum Docker Desktop aktif.
- Environment variable proses `SUPABASE_DB_URL` tidak tersedia. File environment lokal berisi URL Supabase publik, tetapi tidak berisi key database password, `SUPABASE_DB_URL`, atau service role. Nilai rahasia tidak dibaca ke laporan.
- Versi mayor PostgreSQL hosted, jumlah tabel/record hosted, isi `auth`/`storage`, provider identities, dan objek khusus pada managed schemas belum diverifikasi.

## Persiapan yang diperlukan

1. Siapkan `SUPABASE_DB_URL` di environment privat pada mesin yang aman; jangan menyimpan nilainya di source, Git, laporan, atau chat. Pastikan koneksi hanya ke proyek sumber yang benar.
2. Pasang Supabase CLI versi terverifikasi dan jalankan `supabase db dump --help` sebelum memilih flags. Dokumentasi CLI saat ini memakai `--remote` untuk koneksi remote; default dump tidak mencakup data/roles, dan managed schemas seperti `auth` serta `storage` dikecualikan dari skema standar. Lihat [referensi CLI resmi](https://supabase.com/docs/reference/cli/global-flags) dan [panduan backup/restore resmi](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).
3. Siapkan PostgreSQL client/container yang sesuai dengan versi server melalui Docker Desktop yang kini aktif. Buat dump `roles.sql`, `schema.sql`, dan `data.sql` secara terpisah di direktori privat di luar repository; verifikasi ukuran, hash, daftar skema, dan cakupan data.
4. Inventarisasi objek khusus pada `auth` dan `storage`. Ekspor data identitas yang diperlukan—UUID, email, status verifikasi, metadata, provider identities, dan hash password—ke backup privat melalui prosedur yang menjaga akses dan kerahasiaan. Jangan menampilkan hash di laporan dan jangan mengimpor ke Laravel sebelum kompatibilitas diverifikasi.
5. Restore dump pada PostgreSQL lokal terisolasi dengan versi mayor yang sesuai. Bandingkan jumlah record, UUID, referensi, status akun, timestamp, dan objek skema. Lakukan uji autentikasi dengan akun fiktif. Dump PostgreSQL tidak boleh dipulihkan langsung ke MariaDB.
6. Setelah restore PostgreSQL tervalidasi, rancang skrip konversi ke MariaDB dan uji pada MariaDB development. Produksi lama tetap tidak diubah.

## Gerbang

Backup database: **NOT TESTED**. Restore PostgreSQL: **NOT TESTED**. Ekspor identitas Auth: **NOT TESTED**. Konversi MariaDB: **NOT STARTED**. Pembangunan aplikasi baru yang tidak bergantung pada data hosted dapat berjalan, tetapi migrasi data dan cutover tidak boleh dinyatakan siap.
