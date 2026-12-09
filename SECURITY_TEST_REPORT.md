# Laporan pemeriksaan keamanan lokal

Tanggal: 26 November 2026 (WIB). Status **parsial**: bukti di bawah berasal dari source baru dan MariaDB test fiktif, bukan audit penetrasi atau verifikasi hosting.

| Kontrol | Hasil lokal | Bukti / batas |
| --- | --- | --- |
| Otorisasi server | PASS pada tes API | `AuthenticatedAccess`, controller peran, tes akses Sekolah/Admin/Viewer. Sekolah membaca dan mengubah hanya data sendiri; Dinas tidak bisa mengubah alumni/murid. |
| Status akun dan sekolah | PASS pada tes API | Profil nonaktif menolak akses; sekolah nonaktif menolak reaktivasi akun; status sekolah dan akun terpisah. |
| Sesi browser | PASS pada tes API terbatas | Endpoint privat memakai `auth:sanctum` dan `RequireBrowserSession`; sesi hilang ditolak. Browser cookie lintas subdomain hosting belum diuji. |
| CSRF | PASS lokal | Browser login membuat cookie sesi Laravel nyata; POST terautentikasi tanpa header XSRF ditolak HTTP 419. Cookie lintas subdomain hosting belum diuji. |
| Pembatasan permintaan | IMPLEMENTED | Throttle IP via cache database; cooldown Sekolah di row MariaDB per NPSN/operasi dengan lock transaksi. Uji beban simultan multi-proses belum selesai. |
| Token email | PASS pada tes API terbatas | Token acak disimpan sebagai hash, satu kali pakai, kedaluwarsa; link memakai fragment URL dan frontend menghapusnya dari address bar. Uji email nyata belum ada. |
| SQL injection | PASS pada tes filter lokal | Payload `' OR 1=1 --` dan wildcard `%` tidak memperluas hasil alumni/murid/sekolah; query memakai parameter binding dan scope sekolah. Penetration test menyeluruh belum dilakukan. |
| CSV injection | PASS pada tes API | Nilai berawalan formula di-escape sebelum di-stream. |
| Audit dan riwayat | PASS pada tes API | Mutasi penting menulis audit/history dalam transaksi; rollback mencegah sebagian perubahan tersimpan. |
| Rahasia dan backup | PASS pada audit source terbatas | Tidak ada kredensial produksi di source baru; `.env` dan dump dikecualikan. Scan repository final dan tata letak hosting masih diperlukan. |
| TLS, cookie secure, CORS, document root | PENDING hosting | Nilai produksi disiapkan melalui environment; akun Rumahweb, sertifikat, dan uji browser kedua host belum ada. |
| Pengujian direct API terhadap peran | PASS pada tes API | Route privat memeriksa sesi dan server role; pengujian penyerang lintas jaringan belum dilakukan. |

Tidak ada klaim bahwa keamanan production sudah lulus. Sebelum cutover, ulangi tes terhadap salinan data fiktif di arsitektur hosting yang sama, periksa header/cookie secara nyata, dan tinjau akses file dari URL publik.
