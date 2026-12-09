# Rencana rollback sebelum cutover

Status: rancangan, **belum dieksekusi**. Rencana ini tidak menggantikan backup/restore yang harus diuji terlebih dahulu.

1. Tepat sebelum cutover, bekukan penulisan pada aplikasi lama sesuai jendela perubahan yang disetujui. Ambil snapshot PostgreSQL, identitas Auth, dan Storage yang sudah diverifikasi; simpan checksum serta salinan offsite. Catat waktu dan titik balik DNS.
2. Impor ke MariaDB staging, bandingkan jumlah/UUID/relasi/status/timestamp dan uji fitur. Hanya setelah lulus, lakukan import produksi dengan persetujuan terpisah.
3. Simpan aplikasi Next.js/Supabase lama tetap tersedia selama periode observasi. Jangan hapus proyek, database, DNS record lama, atau backup.
4. Jika gagal sebelum aplikasi baru menerima penulisan, arahkan domain kembali ke aplikasi lama, batalkan deployment baru, dan verifikasi login serta baca data lama. Jangan menimpa backup.
5. Jika aplikasi baru telah menerima penulisan, hentikan penulisan baru, ekspor perubahan MariaDB dan audit log, lalu rekonsiliasi secara manual sebelum memilih rollback. Mengubah DNS saja dapat menghilangkan perubahan pengguna; keputusan perlu persetujuan pemilik data.
6. Uji langkah kembali, TTL DNS, akses sertifikat, dan kemampuan pemulihan di staging sebelum cutover. Catat penanggung jawab dan waktu uji pada rencana final.

Saat ini tidak ada dump hosted, hosting, atau latihan restore, sehingga rollback produksi belum siap.
