# Alumni Mendunia — frontend migrasi

Frontend React, TypeScript, dan Vite untuk backend Laravel. Kode sumber Next.js lama tetap terpisah.

## Menjalankan lokal

1. Jalankan Laravel lokal pada `http://127.0.0.1:8000` dengan database pengujian yang terisolasi.
2. Salin `.env.example` ke `.env.local`. Biarkan `VITE_API_ORIGIN` kosong agar Vite meneruskan `/api` dan `/sanctum` ke Laravel.
3. Jalankan `npm install` dan `npm run dev`.

Login memakai sesi cookie Laravel Sanctum. Axios mengirim cookie dan header CSRF. Akun dan data fiktif untuk browser test berasal dari fixture lokal di backend, tidak disimpan di frontend.

## Build dan hosting

Untuk produksi, isi `VITE_API_ORIGIN=https://api.<domain-utama>` **sebelum** `npm run build`. Variabel Vite dibekukan dalam aset hasil build. Unggah isi `dist/` ke `public_html/`; file `public/.htaccess` hanya menangani fallback halaman React dan tidak meneruskan API. Subdomain API harus menunjuk ke `public_html/api`, dengan kode Laravel tetap di luar `public_html` sesuai `DEPLOYMENT_ARCHITECTURE.md` di direktori induk.

Konfigurasi Laravel untuk domain cookie, Sanctum stateful domains, CORS, HTTPS, dan CSRF lintas subdomain harus diverifikasi di hosting. Tidak ada kredensial dalam contoh konfigurasi.

## Cakupan saat ini

- Login Sekolah dan Dinas, pemulihan akun, aktivasi Sekolah, dan penebusan tautan email tersedia. Pengiriman email nyata belum diverifikasi.
- Dashboard, daftar/detail alumni dan murid, formulir petugas, Manajemen Sekolah/Pengguna, Laporan, dan Monitoring Sistem memanggil API Laravel nyata.
- UI membedakan loading, error, kosong, dan penolakan akses. Laravel tetap menjadi sumber keputusan otorisasi.
- Pencarian global mengarahkan ke daftar alumni dengan parameter `q`.

## Pemeriksaan

```bash
npm run lint
npm test
npm run build
npm run test:browser
node --test tests/authenticated-browser.test.mjs
```

Uji browser memerlukan Chrome/Edge, Vite, Laravel, serta fixture lokal fiktif. `LOCAL_TEST_PASSWORD` dibaca dari `.env` lokal direktori induk yang diabaikan Git; nilainya tidak dicetak oleh test. Uji publik tidak memerlukan akun. Tidak ada uji pengiriman email nyata atau data produksi.
