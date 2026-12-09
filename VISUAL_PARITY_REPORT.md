# Pemeriksaan kesetaraan visual

Tanggal: 26 November 2026 (WIB). Target adalah desain Next.js pada snapshot sumber, tanpa redesign. Referensi berada di `DESIGN.md` dan `design-reference/` pada snapshot lama; aplikasi baru memakai layout sidebar/topbar, logo WebP, palet navy/teal, dan pola kartu/tabel/form yang serupa.

## Bukti yang tersedia

- Screenshot lokal frontend baru: `login-desktop-current.png` (1280x1024), `login-mobile-current.png` (390x844), `login-smoke.png`, `login-mobile-smoke.png`, `dashboard-smoke.png`.
- Browser smoke telah membuka login pada desktop dan mobile serta dashboard Sekolah lokal.
- Frontend mengandung layout responsif dan status loading/error/empty untuk halaman utama.
- Pembandingan visual manual login 1280x1024 dilakukan terhadap `design-reference/login/screen.png`. Bentuk dua panel, palet navy, dan hierarki judul sejalan; referensi lama menampilkan form email/kata sandi dalam state berbeda dari langkah NPSN aktif. Karena state dan proporsi panel referensi berbeda dari screenshot aplikasi terakhir, pasangan ini tidak layak untuk klaim pixel parity. Teks hero frontend telah diselaraskan dengan layar login Next.js terakhir.

## Status

**IN PROGRESS, belum lulus target 1:1.** Belum ada pasangan screenshot baseline Next.js dan React pada viewport, zoom, data, font, dan state yang sama. Tidak ada hasil pixel diff atau pemeriksaan manual semua route yang dapat membuktikan kesetaraan. Pencarian topbar sudah terhubung ke daftar alumni; beberapa halaman baru masih menyederhanakan detail visual legacy. Semua ketidaksesuaian harus diuji sebelum penerimaan.

## Prosedur penerimaan

1. Jalankan versi sumber dan versi migrasi dengan fixture fiktif yang identik.
2. Ambil screenshot desktop dan mobile untuk setiap route serta state kosong, loading, error, detail, edit, dan modal.
3. Bandingkan alignment, logo, tipografi, warna, spacing, border, responsive breakpoints, serta fokus keyboard. Catat setiap selisih dengan file sumber dan prioritas.
4. Perbaiki selisih yang memengaruhi penggunaan atau desain sebelum memberi status VERIFIED pada matriks fitur.
