# Supabase Storage — audit awal Phase 0

Tanggal: 26 November 2026 (Asia/Jakarta)

## Hasil

**Pemakaian Storage oleh aplikasi: tidak ditemukan pada source snapshot. Isi Storage hosted: belum dapat diverifikasi.** Karena jumlah bucket dan objek hosted belum diketahui, status final `STORAGE NOT USED` belum dapat diberikan.

Audit statis dilakukan terhadap `app/`, `components/`, `lib/`, `supabase/`, dan `public/` pada snapshot `alumni-mendunia-phase0-20261126-123756`. Pencarian `supabase.storage`, `storage.from`, `storage/v1`, `getPublicUrl`, signed URL, `.upload(`, `.download(`, input file, `multipart/form-data`, dan `FileReader` tidak menghasilkan implementasi upload/download. Pencarian `storage.objects`, `storage.buckets`, atau pembuatan bucket di 19 migrasi SQL juga tidak menghasilkan temuan. Pencarian URL Supabase Storage di source dan `docs/` tidak menghasilkan temuan. Fungsi `getCountryStorageNames` di `lib/countries.ts` berkaitan dengan nama negara yang disimpan dalam database, bukan Supabase Storage.

Pemeriksaan tersebut mendukung keterangan pemilik proyek bahwa aplikasi saat ini mendata teks tanpa unggahan foto/dokumen. Ini adalah bukti pada level source, bukan bukti bahwa proyek Supabase hosted memiliki nol bucket/objek. Tidak tersedia `SUPABASE_DB_URL` atau service role key dalam konfigurasi lokal yang diperiksa, sehingga daftar bucket dan jumlah objek hosted tidak dapat diambil secara tepercaya. Tidak ada operasi terhadap Storage hosted.

## Pemeriksaan final yang masih diperlukan

1. Gunakan akses admin read-only yang sah pada proyek hosted untuk mendata setiap bucket, visibilitas, jumlah objek, total byte, dan metadata yang relevan. Jangan menampilkan secret.
2. Cari referensi URL Storage dalam data hosted jika ada kolom teks/JSON yang mungkin memuat tautan lama.
3. Jika seluruh bucket kosong atau tidak ada, catat bukti dan tetapkan `STORAGE NOT USED`; tidak perlu membuat sistem impor file baru.
4. Jika ada objek, ekspor ke direktori privat di luar repository, pertahankan path/metadata, hitung SHA-256 per objek, dan uji restore sebelum merancang Laravel Local Storage.

Tidak ada perubahan produksi, unduhan objek, atau fitur upload baru pada audit ini.
