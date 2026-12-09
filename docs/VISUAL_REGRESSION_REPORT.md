# Visual Regression Report

Tanggal: 27 November 2026  
Scope: shared dashboard shell dan Detail Alumni.

## Checks yang dijalankan

| Check | Hasil | Bukti |
|---|---|---|
| TypeScript + production build | PASS | `npm run build` |
| Target render 320 px | PASS | Tidak ada runtime error; tidak ada horizontal overflow |
| Target render 390 px | PASS | Tidak ada runtime error; tidak ada horizontal overflow |
| Target render 768 px | PASS | Tidak ada runtime error; tidak ada horizontal overflow |
| Target render 1280 px | PASS | Tidak ada runtime error; tidak ada horizontal overflow |
| Target render 1440 px | PASS | Tidak ada runtime error; tidak ada horizontal overflow |
| Source-vs-target comparison | PASS dalam scope | Original, target, side-by-side, overlay, diff berhasil dibuat pada lima viewport |
| Data provenance | PASS | Screenshot mengambil record dan user dari Laravel API lokal |
| Detail interaction | PASS | Identity editor dan placement editor dapat dibuka/ditutup; validasi tanggal status action diuji tanpa mutasi data |

## State matrix

| View | Loading | Loaded | Empty | Error | Permission | Interaction |
|---|---|---|---|---|---|---|
| Shared shell | fallback tersedia | diperiksa 5 lebar | N/A | logout error tersedia | role nav diperiksa dari code/API | menu/search/logout existing |
| Detail Alumni | skeleton tersedia | visual tested 5 lebar | state tersedia | retry tersedia | 403/404 state tersedia | edit/status validation diuji di browser |
| Placement history | N/A | actual record diperiksa | empty copy tersedia | mengikuti detail error | mengikuti detail permission | grouping actual API diperiksa |

Loaded state memiliki bukti screenshot penuh. Loading/empty/error/permission diperiksa melalui implementasi dan test suite; belum semuanya memiliki screenshot source-vs-target tersendiri, sehingga halaman secara keseluruhan tidak diklaim fully pixel-perfect.

## Responsive findings

- 320 dan 390: tidak ada horizontal scroll; shell memakai mobile drawer; card menjadi satu kolom; actions tidak terpotong.
- 768: sidebar masih drawer sesuai breakpoint source; identitas menjadi 3 kolom dan placement 2 kolom.
- 1280/1440: sidebar 288 px terlihat; placement menjadi 3 kolom pada 1280; area main scroll terpisah.
- Long content pada nama, field, note, dan labels memakai wrap/overflow behavior yang tidak memotong informasi penting.

## Accessibility checks dalam scope

- Landmark header/nav/main dan heading hierarchy dipertahankan.
- Skip link dan focus-visible ring tersedia.
- Icon dekoratif disembunyikan atau label tombol menyediakan nama aksesibel.
- Controls utama memiliki tinggi minimum 44 px.
- Dialog tetap memakai Radix focus trap/return focus.
- Status tidak hanya dibedakan oleh warna; teks status selalu ditampilkan.
- Automated contrast/target scan RYUX belum dapat dinyatakan sampai CLI lokal berhasil dijalankan; hasil manual/browser tidak menggantikan scan tersebut.

## Artefak dan perintah reproduksi

Target screenshots:

```powershell
cd D:\alvien\project\alumni-mendunia-migration\frontend
node --test tests/alumni-detail-visual.mjs
```

Reference dan comparison:

```powershell
cd D:\alvien\project\alumni-mendunia-migration\frontend
node tests/original-detail-reference.mjs
```

Output: `D:\alvien\project\alumni-mendunia-migration\docs\visual-regression`.

## Remaining problems

1. Branch/commit production reference belum terverifikasi.
2. Page lain belum memiliki screenshot regression dan tetap berstatus `SOURCE AUDITED`.
3. State non-loaded Detail Alumni belum memiliki comparison raster per state.
4. RYUX scan 320/390/1280 harus dicatat sebagai NOT VERIFIED bila CLI lokal tidak tersedia setelah pemeriksaan final.
