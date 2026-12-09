# Offsite backup — pemeriksaan Phase 0

Tanggal: 26 November 2026 (Asia/Jakarta)

## Hasil

**PENDING.** PowerShell `Get-Disk` hanya menemukan disk fisik nomor 0, NVMe berkapasitas 512.110.190.592 byte. `Get-Partition` memetakan C: dan D: ke disk nomor 0. `Get-PSDrive -PSProvider FileSystem` hanya menemukan C: dan D:. Tidak ada HDD/SSD eksternal atau media fisik kedua yang dapat diverifikasi saat pemeriksaan.

Snapshot terbaru di `D:\alvien\backups\alumni-mendunia-phase0-20261126-123756` dan snapshot lama di `D:\alvien\backups\alumni-mendunia-pre-migration-20261126-122536` tetap utuh. Keduanya berada pada disk yang sama dengan source. Tidak dilakukan penyalinan ke partisi C: karena itu tidak memberi perlindungan terhadap kegagalan disk fisik.

## Langkah ketika media eksternal tersedia

1. Hubungkan HDD/SSD eksternal yang berbeda dari disk 0. Verifikasi `DiskNumber` dan kapasitasnya lewat `Get-Disk` serta pemetaan huruf drive lewat `Get-Partition`; jangan memilih target berdasarkan huruf drive saja.
2. Aktifkan enkripsi media yang sesuai sebelum menyalin. Snapshot memuat file konfigurasi privat yang tidak boleh dipublikasikan.
3. Salin seluruh folder snapshot terbaru, termasuk file tersembunyi, `.git`, dan `_backup-metadata`, ke folder khusus pada media eksternal. Jangan menghapus atau menimpa kedua snapshot asli.
4. Jalankan `verify-backup.ps1 -BackupPath <folder-salinan>` dari workspace migrasi. Hasil yang diharapkan: 834 file terdaftar dan 834 file aktual, 0 kegagalan checksum, Git bundle exit 0, `git fsck` exit 0, dan HEAD `bbb4b4cd764f6fe77bb94c73af0a9bbc7388cd26`.
5. Catat tanggal, identitas media, lokasi privat, hash checksum manifest, dan hasil uji pemulihan dalam manifest salinan. Simpan media terpisah dari komputer utama.

Tidak ada data siswa, dump database, atau secret yang diunggah ke Git atau penyimpanan publik dalam pemeriksaan ini. Backup source di media kedua belum tersedia, sehingga persyaratan offsite sebelum cutover belum lulus.
