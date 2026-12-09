# Kompatibilitas hosting target

Tanggal pemeriksaan: 26 November 2026 (WIB)  
Status: **rancangan development; akun Rumahweb Medium belum dibeli, sehingga kompatibilitas aktual belum terverifikasi.**

## Persyaratan yang sudah didukung dokumentasi

| Komponen | Dasar teknis | Bukti akun yang masih diperlukan |
| --- | --- | --- |
| PHP | `composer.json` mengunci resolusi platform pada PHP 8.3; `composer.lock` sekarang memakai Symfony 7.4. Backend lokal dijalankan pada PHP 8.3.37 dan seluruh 37 tes/253 assertion lulus. Aplikasi MariaDB memerlukan driver PDO MySQL. [Laravel deployment](https://laravel.com/framework/docs/13.x/deployment) | Versi PHP untuk web **dan** CLI, daftar ekstensi, batas memori/eksekusi, dan hasil `composer check-platform-reqs --no-dev` pada akun nyata. |
| Database | Laravel 13 mendukung MariaDB 10.3+ secara teknis. [Laravel database](https://laravel.com/framework/docs/13.x/database) | Versi server, collation/charset `utf8mb4`, izin membuat index/foreign key/transaction, ukuran database dan jumlah koneksi. |
| Dukungan keamanan DB | MariaDB 10.3 sudah berakhir masa pemeliharaannya pada 2023; angka 10.3+ adalah batas kompatibilitas framework, bukan pilihan keamanan yang layak untuk deployment baru. [MariaDB Foundation](https://mariadb.org/about/) | Gunakan rilis yang masih dipelihara (preferensi 10.11 LTS atau lebih baru jika tersedia), atau evaluasi MySQL yang masih didukung. Versi sebenarnya belum diketahui. |
| SSH dan Composer | Panduan Rumahweb menyebut paket Medium mendukung SSH dan Composer. [Rumahweb Composer](https://www.rumahweb.com/journal/cara-install-composer-di-cpanel/) | Aktifkan dan uji akses SSH/Terminal, versi Composer, serta izin menjalankan perintah Laravel di akun nyata. |
| Document root | Panduan Rumahweb menyatakan document root subdomain dibatasi di `public_html` atau turunannya. [Rumahweb document root](https://www.rumahweb.com/journal/cara-mengganti-document-root-addon-dan-subdomain-di-cpanel/) | Uji subdomain API menunjuk hanya ke `public_html/api`, dengan aplikasi Laravel tetap di `/home/username/alumni-backend`. Pastikan tidak ada direktori privat yang bisa diakses lewat domain utama. |
| Cron | Rumahweb mendokumentasikan Cron Jobs pada paket hosting, sementara Laravel secara standar menjadwalkan `schedule:run` tiap menit. [Rumahweb Cron Jobs](https://www.rumahweb.com/journal/cron-job-adalah/), [Laravel scheduling](https://laravel.com/framework/docs/13.x/scheduling) | Uji frekuensi minimum dan batas proses akun. Jika hanya 15 menit, jangan gunakan scheduler untuk batas keamanan yang perlu akurat per detik; hitung cooldown dari timestamp database saat request. |
| Queue | Laravel mendukung database queue, tetapi worker permanen biasanya memakai process monitor; layanan demikian belum dibuktikan tersedia di shared hosting. [Laravel queues](https://laravel.com/framework/docs/13.x/queues) | Uji worker `--stop-when-empty` yang dibatasi waktu lewat cron, atau pilih pengiriman sinkron untuk operasi kecil yang memerlukan hasil langsung. Jangan bergantung pada daemon. |
| SMTP | Penggunaan SMTP Rumahweb diminta, tetapi ketersediaan, kuota, TLS, autentikasi sender, dan deliverability akun belum ada bukti | Verifikasi mailbox dan limit kontrak; uji pada akun nonproduksi tanpa mengirim email nyata dari lingkungan development. |
| Penyimpanan | Laravel `storage/` dan `bootstrap/cache` harus dapat ditulis oleh proses PHP. [Laravel deployment](https://laravel.com/framework/docs/13.x/deployment) | Kuota disk/inode, permission, backup/restore, pemisahan file privat dari root publik, dan dukungan `storage` lokal. |
| HTTPS dan domain | SPA dan API akan memakai domain utama dan subdomain API; Sanctum SPA membutuhkan satu top-level domain serta cookie sesi. [Laravel Sanctum](https://laravel.com/framework/docs/13.x/sanctum) | Sertifikat kedua host, redirect HTTPS, CORS origin tepat, cookie aman, dan hasil uji browser nyata. |

## Keputusan development saat akun belum tersedia

1. Gunakan PHP >= 8.3 dengan ekstensi yang diperlukan, dan MariaDB pada versi yang masih mendapat pemeliharaan. Resolusi dependensi telah diuji pada PHP 8.3 lokal, tetapi versi/ekstensi hosting nyata tetap wajib diperiksa. Jangan mengandalkan fitur MariaDB yang belum diketahui tersedia di hosting.
2. Bangun frontend sebagai aset statis Vite. Node.js hanya diperlukan pada build, bukan proses runtime hosting.
3. Gunakan penyimpanan file/session/cache/database lokal yang benar-benar didukung dan dapat dibatasi. Pilihan operasional final menunggu verifikasi beban dan akun.
4. Jangan mengimplementasikan alur yang membutuhkan daemon, Redis, atau layanan eksternal.
5. Jangan memindahkan data pengguna atau menjalankan migration produksi sampai hasil pemeriksaan akun dan backup terpenuhi.

## Pemeriksaan saat akun aktif

Di SSH akun hosting, kumpulkan **output versi dan fitur saja**, tanpa rahasia: `php -v`, `php -m`, `composer --version`, `composer check-platform-reqs`, dan versi MariaDB melalui panel/akses yang disediakan. Di cPanel periksa domain dan document root, SSL, Cron Jobs, batas resource, email, serta backup. Jalankan uji akses yang menunjukkan `.env`, `vendor`, `storage`, dan source PHP privat tidak dapat diunduh dari kedua host. Catat hasilnya dalam dokumen ini sebelum deployment.

## Gate

**Pengembangan lokal: boleh dilanjutkan. Deployment Rumahweb: belum boleh dinyatakan kompatibel.** Versi dan fitur paket yang tertera pada artikel publik tidak menggantikan pemeriksaan akun sebenarnya.
