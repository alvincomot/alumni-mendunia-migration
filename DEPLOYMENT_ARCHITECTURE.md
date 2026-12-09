# Arsitektur deployment target Rumahweb

Status: **desain untuk development; belum diuji pada akun hosting karena akun belum dibeli.** Tidak ada DNS, hosting, atau production yang diubah.

## Struktur file

```text
/home/username/
├── alumni-backend/                # aplikasi Laravel privat
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── storage/
│   ├── vendor/
│   ├── .env
│   └── artisan
└── public_html/                   # document root domain utama
    ├── index.html                 # hasil build Vite
    ├── assets/
    ├── .htaccess                  # fallback React Router
    └── api/                       # document root api.domain-utama.com
        ├── index.php              # satu-satunya entry PHP aplikasi
        └── .htaccess              # front-controller Apache/LiteSpeed
```

Folder `alumni-backend` harus berada di luar `public_html`. Jangan memindahkan `.env`, `vendor`, source, database dump, log, atau storage privat ke direktori publik. [Panduan Laravel](https://laravel.com/framework/docs/13.x/deployment) mengharuskan web server melayani entry `public/index.php`, dan [panduan Rumahweb untuk subdomain Laravel](https://www.rumahweb.com/journal/cara-upload-laravel-di-subdomain-melalui-cpanel/) menggambarkan pemisahan file Laravel privat di `/home` dari file publik di folder subdomain. Contoh kode bootstrap pada artikel Rumahweb berasal dari Laravel lama; gunakan format Laravel 13 di bawah.

Panduan [document root Rumahweb](https://www.rumahweb.com/journal/cara-mengganti-document-root-addon-dan-subdomain-di-cpanel/) menyatakan root subdomain hanya dapat berada di dalam `public_html`. Karena itu target `api.domain-utama.com` diarahkan ke `/home/username/public_html/api`, sementara Laravel tetap privat. Ini **rancangan**, bukan klaim bahwa konfigurasi akun sudah berhasil.

## Entry point Laravel 13

Salin logika dari `backend/public/index.php` versi Laravel yang terpasang, lalu sesuaikan path privat. Untuk struktur di atas, bentuknya:

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$backend = dirname(__DIR__, 2).'/alumni-backend';

if (file_exists($maintenance = $backend.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $backend.'/vendor/autoload.php';

/** @var Application $app */
$app = require_once $backend.'/bootstrap/app.php';
$app->usePublicPath(__DIR__);
$app->handleRequest(Request::capture());
```

`dirname(__DIR__, 2)` dari `public_html/api` menuju `/home/username`; path itu harus diuji pada host sebelum deployment. [Laravel 13 `public/index.php`](https://raw.githubusercontent.com/laravel/laravel/13.x/public/index.php) memakai `handleRequest()`, dan [`Application::usePublicPath()`](https://raw.githubusercontent.com/laravel/framework/13.x/src/Illuminate/Foundation/Application.php) tersedia untuk mengarahkan path publik yang berpindah. Hindari contoh `index.php` Laravel 4/5 atau `server.php` dari artikel lama.

`.htaccess` dalam `public_html/api` harus meneruskan URL nonfile ke `index.php`, menolak directory listing dan akses dotfile. `.htaccess` frontend hanya melakukan fallback URL React Router ke `index.html` untuk path yang bukan file/direktori nyata; jangan menelan URL `/api`. Akses `https://domain-utama.com/api/` perlu dibatasi atau diarahkan dengan aman agar host utama tidak menjadi pintu kedua API. Uji perilaku virtual host pada akun nyata.

## Sanctum SPA dan HTTP

Frontend statis pada `https://domain-utama.com` memanggil API pada `https://api.domain-utama.com`. Keduanya berbagi domain tingkat atas, syarat untuk [Sanctum SPA authentication](https://laravel.com/framework/docs/13.x/sanctum). Gunakan sesi cookie Laravel, bukan JWT atau API token dalam localStorage.

- `SANCTUM_STATEFUL_DOMAINS` berisi domain frontend dan API yang tepat, serta port yang tepat untuk development lokal. Jangan masukkan `https://` ke nilai domain.
- `SESSION_DOMAIN` memakai `.domain-utama.com` agar cookie berlaku untuk root dan subdomain; cookie sesi harus `Secure`, `HttpOnly`, dan `SameSite=Lax` setelah HTTPS aktif. Masa sesi mengikuti kebijakan auth yang diaudit dari aplikasi lama.
- CORS hanya mengizinkan origin frontend yang tepat, `supports_credentials=true`, dan path yang digunakan untuk `api/*`, `sanctum/csrf-cookie`, login, logout, serta pemulihan. Jangan gabungkan wildcard origin dengan credentials.
- Axios mengirim `withCredentials=true`, `withXSRFToken=true`, dan `Accept: application/json`.
- Sebelum login, browser mengambil `GET /sanctum/csrf-cookie` dari API. Login membuat sesi dan meregenerasi ID sesi; logout menginvalidasi sesi dan token CSRF. Respons 401/419 diperlakukan sebagai sesi berakhir atau CSRF tidak valid, bukan halaman login yang dianggap sukses.
- API harus mengecek role, status akun, dan scope sekolah di server untuk setiap operasi; CORS bukan mekanisme otorisasi.
- Verifikasi dan reset password memakai URL bertanda tangan/token yang dirancang untuk origin backend/frontend yang tepat. Jangan pernah menaruh secret atau hash pada URL halaman error atau log.

Detail urutan CSRF, stateful domains, dan konfigurasi Axios diambil dari [dokumentasi Sanctum](https://laravel.com/framework/docs/13.x/sanctum). Nilai contoh domain di atas adalah placeholder, bukan konfigurasi yang sudah diuji.

## Build dan operasi

1. Build React/Vite di lingkungan build, lalu unggah hanya `dist/` ke `public_html`. Runtime hosting tidak memerlukan Node.js yang terus hidup.
2. Pasang dependensi Composer dengan lockfile dan PHP yang memenuhi syarat, di folder backend privat. Simpan `.env` privat dengan `APP_ENV=production`, `APP_DEBUG=false`, URL API HTTPS, database lokal hosting, dan SMTP hosting setelah tersedia.
3. Pastikan hanya `storage/` dan `bootstrap/cache` yang dapat ditulis proses PHP. Jangan membuat `storage` privat dapat diunduh langsung.
4. Jalankan Laravel scheduler dari cPanel Cron dengan interval yang terbukti tersedia. Laravel mendokumentasikan `schedule:run` tiap menit; jika akun membatasi ke 15 menit, hanya tugas yang menoleransi interval tersebut boleh dijadwalkan. Cooldown login/aktivasi/recovery harus dihitung secara sinkron dari timestamp database, bukan menunggu cron. [Laravel scheduling](https://laravel.com/framework/docs/13.x/scheduling)
5. Jika perlu queue, gunakan database queue dengan eksekusi cron terbatas yang berhenti setelah antrean kosong. Jangan mengandalkan Supervisor/daemon di shared hosting sebelum terbukti tersedia. [Laravel queues](https://laravel.com/framework/docs/13.x/queues)
6. Lakukan backup, deploy staging, tes route, auth, CSRF, 403 lintas role/sekolah, email, dan restore sebelum DNS/cutover. Production deployment tetap memerlukan persetujuan.

## Pemeriksaan keamanan yang wajib pada staging

- Kedua host memakai HTTPS valid; HTTP mengarah ke HTTPS.
- Percobaan mengakses `/.env`, `/vendor/`, `/storage/`, `/database/`, `/bootstrap/`, dan file backup melalui domain utama maupun API menghasilkan penolakan, bukan isi file.
- Frontend deep link dimuat setelah refresh; API tidak tertangkap fallback SPA.
- Cookie `Secure`/`HttpOnly`/`SameSite` sesuai dan tidak bocor lintas domain yang tidak diinginkan.
- CSRF menolak POST tanpa token; sesi lintas subdomain berfungsi; login/logout dan 401/419 benar.
- Endpoint privat menolak user anonim, role tak berizin, dan sekolah lain tanpa bergantung pada UI.

**Gate:** pola ini dapat dipakai untuk mengembangkan aplikasi lokal. Path final, cPanel virtual host, PHP, DB, SMTP, dan cron harus dibuktikan pada akun Rumahweb sebelum deploy.
