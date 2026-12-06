# Laporan RYUX — Targeted UI Refinement Alumni Mendunia

Tanggal: 27 November 2026  
Mode: Build → QA  
Ukuran perubahan: **polish terarah**  
Scope: panel `Ringkasan murid aktif`, halaman Tambah Alumni, halaman Tambah Murid Aktif, dan cleanup CTA dashboard.

## Outcome

- Panel murid aktif berubah dari ruled grid 3×2 yang menyerupai tabel menjadi summary grid 2 kolom × 3 baris yang lebih mudah dipindai, tetap memakai enam nilai dari `/api/dashboard`.
- Kedua form registrasi memakai container terpusat 880 px, card utama dengan surface/elevation yang sama, stepper semantik bersama, grouping field yang lebih teratur, dan footer action stabil.
- CTA `Tambah murid aktif` di header dashboard dihapus. Route, menu `Data Murid Aktif`, dan fitur registrasinya tetap ada.
- Seluruh endpoint, payload, validasi, permission, route, dan alur submit dipertahankan.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan | Bobot |
|---:|---|---|---|---|---|
| 1 ✓ | Dashboard, header action | `Tambah alumni` dan `Tambah murid aktif` tampil berdampingan | Hanya `Tambah alumni` menjadi CTA header | Satu focal action mengurangi kompetisi visual; akses murid aktif tetap melalui modul/route | Tinggi |
| 2 ✓ | Dashboard, ringkasan murid | Garis vertikal/horizontal penuh membuat panel terbaca seperti spreadsheet | Grid 2×3 tanpa border sel, hanya divider baris halus dan angka 26 px tabular | Label dan angka lebih harmonis serta tetap padat untuk kerja administrasi | Tinggi |
| 3 ✓ | Tambah Alumni/Murid, desktop | Card sampai 980 px dan menempel ke sisi kiri canvas; ruang kanan tidak seimbang | Lebar maksimum 880 px dan `margin-inline: auto` | Visual weight seimbang dan panjang field lebih nyaman | Tinggi |
| 4 ✓ | Tambah Alumni/Murid, stepper | Dua tab datar dengan angka inline dan state aktif hanya berupa garis | `FormStepper` bersama dengan `ol/li`, indikator angka, label langkah, current/completed state | Progress lebih jelas tanpa menjadikan stepper dekorasi dominan | Sedang |
| 5 ✓ | Kedua form, action area | Tombol berada setelah satu divider dan terasa ditempelkan | Footer surface halus, padding stabil, primary/secondary tetap jelas; mobile menumpuk penuh | Aksi terbaca sebagai penutup form dan tetap terjangkau pada 320 px | Sedang |
| 6 ✓ | Tambah Murid, perpindahan langkah | Scroll mobile dapat tertinggal setelah lanjut/kembali | Card dibawa ke awal viewport dan fokus dipindah ke judul langkah baru | Menjaga orientasi keyboard dan mobile tanpa mengubah flow | Sedang |

## Yang dipertahankan

- Sidebar/topbar putih, navy primary, teal accent, tipografi Plus Jakarta Sans + Inter, radius 8/12, dan surface putih.
- Seluruh field dan urutannya, termasuk field kondisional penempatan.
- Data statistik API, auth, permission, validation schema, payload, endpoint, dan redirect sukses.
- Loading, error, permission, form-error, pending, dan saved-notice yang sudah ada.
- Source Next.js dan backend Laravel tidak disentuh.

## File yang diubah

- `frontend/src/components/dashboard.tsx` — komponen baru `SummaryStatGrid`.
- `frontend/src/components/ui.tsx` — komponen bersama baru `FormStepper`.
- `frontend/src/pages/dashboard.tsx` — cleanup CTA dan penggunaan summary grid.
- `frontend/src/pages/alumni-form.tsx` — stepper bersama dan fokus langkah 2.
- `frontend/src/pages/student-form.tsx` — stepper bersama dan fokus saat pindah langkah.
- `frontend/src/index.css` — layout form terpusat, card/footer/stepper, summary grid, dan responsive treatment.
- `frontend/tests/targeted-refinement-visual.mjs` — visual/accessibility QA lima viewport dan dua langkah form murid.
- `docs/targeted-refinement/README.md` — indeks screenshot before/after.

## Verifikasi

- `npm run lint` — PASS.
- `npm run build` — PASS.
- `npm test` — PASS, 11/11.
- `npm run test:browser` — PASS, 3/3.
- `targeted-refinement-visual.mjs` — PASS pada 320, 390, 768, 1280, 1440; 0 horizontal overflow, 0 console/page error, 0 teks <12 px, 0 target <24 px, dan 0 field tanpa label pada screen scope.
- Error-focus diperiksa: submit kosong memfokuskan field nama pertama pada kedua form.
- `complete-design-qa.mjs` — target Tambah Alumni/Tambah Murid pada 320 lolos, tetapi full-suite berhenti pada temuan lama di luar scope: tiga `<small>` monitoring-health ter-render 11,6667 px.
- `ryux scan` — tidak dapat dijalankan karena CLI skill dan paket project tidak tersedia secara lokal.

## Screenshot

Indeks lengkap: `docs/targeted-refinement/README.md`. Artefak berisi before/after dashboard, panel summary, Tambah Alumni, Tambah Murid langkah 1, serta Tambah Murid langkah 2 pada seluruh viewport target.

## Issue tersisa

1. Full frontend QA masih memiliki teks `<small>` 11,6667 px pada `monitoring-health` di 320 px. Tidak diubah karena berada di luar scope refinement ini.
2. Mandatory RYUX URL scan belum tersedia; visual QA manual/Playwright lulus, tetapi gate RYUX tetap `NOT VERIFIED` secara ketat.
3. Belum diuji dengan pengguna petugas sekolah; hasil ini memverifikasi implementasi dan visual behavior, bukan efektivitas usability di lapangan.

## Detail

### Delivery Gate

PRODUCT        PASS · role, route, API, data, permission, dan validation source dipertahankan; tidak ada business rule baru · evidence Strong · rationale 1 line, annotations none · modules read product, ux, forms, interaction, edge-cases, content, ui, design-system, frontend, accessibility, responsive, unslop; required not read none  
UX             PASS · dua form tetap dua langkah dengan exit, progress, field grouping, focus error, dan recovery yang sama · pricing: no pricing  
CONTENT        PASS · label yang ada dipertahankan; hanya metadata progress “Langkah n dari 2” ditambahkan · open rules on screen none  
UI             PASS · point of view: Modern Institutional Workspace | task UI, signature: white institutional shell + navy action + teal progress cue · directions shown skipped: polish terarah mengikuti DESIGN.md, draw seed none, surface kept · concept sections 3/3, devices 5, focal subjects 1/section, carrier task content, made assets 0/planned 0, content art none  
DESIGN SYSTEM  PASS · reuse token dan class yang ada; 2 komponen semantik baru menggantikan pola lokal berulang · icon strokes 1, icon colours 2 (0 unbound), uneven sets 0, missing variants 0 · library instances N/A, new local 2 (marked 2), redrawn 0  
ACCESSIBILITY  PASS · scope render memiliki label programmatik, current-step semantics, fokus perpindahan/error, target minimum, text floor, dan tanpa meaning-by-color saja; bukan audit WCAG penuh  
RESPONSIVE     PASS · Playwright 320/390/768/1280/1440, langkah 1 dan 2; 0 overflow/collision yang terdeteksi  
EDGE CASES     PASS · loading/error/permission dipertahankan; invalid, partial step, pending, success redirect, dan conditional fields tersedia · matriks di bawah  
CODE QUALITY   PASS · lint, TypeScript/Vite build, 11 tests, 3 browser smoke tests, dan targeted visual test lulus  
VISUAL QA      NOT VERIFIED · render before/after diperiksa pada 5 lebar dan state utama; mandatory `ryux scan <url>` tidak tersedia karena tidak ada CLI/paket lokal  
UNSLOP         PASS · 1 action accent, 1 teal progress cue, 1 cool neutral family, 2 radius roles, 1 icon family, 0 gradient/glass/blob/fake metric, dan tidak ada card baru tanpa fungsi grouping  
FINAL          NOT VERIFIED

---

# Addendum RYUX — Stabilitas Layout Validasi Form

Tanggal: 2 Desember 2026  
Mode: Build → QA  
Ukuran perubahan: **bug fix terarah**  
Scope: pola field multi-kolom dan state validasi pada detail alumni, form murid aktif, sekolah, dan pengguna.

## Outcome

- Pesan error kini tumbuh ke bawah tanpa menggeser input pada kolom lain.
- Checkbox `Sudah ada penempatan` tetap sejajar dengan baris kontrol pada 768 px ke atas.
- Perbaikan memakai pola `.field` bersama sehingga form dua dan tiga kolom mendapat perilaku yang sama tanpa mengubah markup, copy, validasi, payload, API, atau business rule.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan | Bobot |
|---:|---|---|---|---|---|
| 1 ✓ | Semua `.field` di grid | Field tanpa error diregangkan setinggi field yang memiliki error; grid internal menyebarkan ruang ekstra dan kontrol turun | Field mengunci isi di awal dan tidak ikut meregang | Menjaga label serta kontrol sejajar saat satu kolom memiliki hint/error | Tinggi |
| 2 ✓ | Penempatan Awal desktop/tablet | Checkbox memakai `align-self: end`, sehingga turun ke dasar baris yang membesar | Checkbox memakai posisi awal dengan offset sebesar tinggi label + gap | Menjaga ketiga kontrol utama pada satu garis tanpa mengubah desain | Tinggi |
| 3 ✓ | QA regresi | Test hanya memeriksa lebar container dan visibility | Test memicu error negara lalu mengukur top controls pada 768/1280 serta overlap pada seluruh viewport | Membuktikan bug tidak kembali pada state yang dilaporkan | Sedang |

## Verifikasi

- `npm run build` — PASS.
- `npm run lint` — PASS.
- `node tests/detail-placement-container.mjs` — PASS pada 320, 390, 768, dan 1280 px; error tidak overlap dan kontrol sejajar pada layout tiga kolom.
- QA Playwright terkontrol untuk form Sekolah dan Pengguna — PASS; semua control top terukur sama pada 1280 px (`384px`).
- `SKIP_MATRIX=1 node tests/complete-design-qa.mjs` — PASS untuk interaction/state checks.
- Full `complete-design-qa.mjs` masih berhenti pada isu lama di luar scope: tiga teks Monitoring Health berukuran 11,2 px pada 320 px.
- Full `npm test` memiliki 4 kegagalan lingkungan/data lokal yang tidak terkait perubahan ini: rate limit login, timeout login, dan expectation dashboard lama `Total sekolah`. Test form terarah tetap lulus.
- `ryux scan` tidak dijalankan karena CLI skill dan paket project tidak tersedia secara lokal.

## Detail

PRODUCT        PASS · API, permission, validation, payload, dan business rule tidak berubah · evidence Strong: source CSS/React dan render error aktual · rationale 1 line, annotations none · modules read product, ux, forms, interaction, accessibility, edge-cases, content, ui, unslop; required not read none  
UX             PASS · error tetap dekat field dan input tetap tersimpan; hanya kestabilan layout yang berubah · pricing: no pricing  
CONTENT        N/A · tidak ada copy yang ditambah atau diubah · open rules on screen none  
UI             PASS · hierarchy dan desain Modern Institutional Workspace dipertahankan; koreksi hanya pada alignment state error · directions skipped: bug fix dalam arah approved  
DESIGN SYSTEM  PASS · `.field` bersama diperbaiki; tidak ada komponen, token, atau pola duplikat baru  
ACCESSIBILITY  PASS · hubungan label/error dan `aria-invalid` tetap; error tidak bertabrakan dengan kontrol  
RESPONSIVE     PASS · state error dirender pada 320/390/768/1280; 0 overflow horizontal pada test terarah  
EDGE CASES     PASS · view × state: initial neutral dipertahankan; invalid field diperiksa; pending/success/API failure tidak diubah  
CODE QUALITY   PASS · lint dan production build lulus; test alignment terarah lulus  
VISUAL QA      NOT VERIFIED · Playwright render/error-state inspection lulus, tetapi mandatory `ryux scan <url>` tidak tersedia  
UNSLOP         PASS · tidak ada elemen visual, warna, radius, icon, animasi, atau data baru  
FINAL          NOT VERIFIED

### View × state matrix

| View/action | Loading/pending | Empty/partial | Error/recovery | Permission | Success/loaded |
|---|---|---|---|---|---|
| Dashboard | skeleton yang ada | empty lists yang ada | retry state yang ada | role-aware actions | 6 API metrics + summary murid aktual |
| Tambah Alumni langkah 1 | submit disabled + spinner | field netral pada load | inline error + fokus field pertama | permission state | lanjut ke langkah 2 |
| Tambah Alumni langkah 2 | submit disabled + spinner | field kondisional tetap | identity tersimpan + error placement | permission state | redirect detail |
| Tambah Murid langkah 1 | action tetap operable | field netral pada load | inline error + fokus field pertama | permission state | lanjut ke langkah 2 |
| Tambah Murid langkah 2 | submit disabled + spinner | placement `belum` menyembunyikan field terkait | inline/server error + input retained | permission state | redirect detail |

### Keputusan

- **Grid 2 kolom × 3 baris** dipilih karena panel desktop hanya sekitar 492 px dan label panjang membutuhkan kolom lebih lebar; alternatif 3×2 mempertahankan masalah awal. Trade-off: panel menjadi lebih tinggi.
- **Lebar 880 px** dipilih dari canvas efektif 992–1152 px agar card terpusat dan masih memberi ruang dua field 1:1; alternatif 980 px terlalu dekat ke tepi. Trade-off: field tunggal lebih pendek.
- **Stepper bersama yang tenang** dipilih karena dua form memakai alur dua langkah yang sama; alternatif stepper dekoratif/berilustrasi tidak sesuai task UI berulang. Trade-off: identitas visual tetap disampaikan oleh token, bukan ornament.
- **Footer surface** dipakai untuk mengikat tombol ke card; alternatif sticky footer tidak diperlukan karena aksi masih terlihat pada alur normal. Trade-off: card bertambah sedikit tinggi.

Belum diuji dengan pengguna. Tes termurah berikutnya: 5 petugas sekolah mencoba menambah alumni dan murid pada laptop serta ponsel; ukur completion, salah langkah, dan apakah mereka dapat menyebut langkah aktif tanpa bantuan.

---

# Addendum RYUX — Penghapusan Logo pada Halaman Login

Tanggal: 1 Desember 2026  
Mode: Build → QA  
Ukuran perubahan: **small UI change**  
Scope: `/auth/login` saja.

## Outcome

- Lockup logo SMK Bisa Hebat + “Alumni Mendunia” dihapus dari panel konteks desktop dan kartu login mobile.
- Logo pada sidebar dashboard serta halaman aktivasi, pemulihan, dan pembaruan kata sandi tetap dipertahankan.
- Alur login sekolah/Dinas, state, API, permission, dan copy form tidak berubah.
- `DESIGN.md` dan `SCREEN_SPECIFICATIONS.md` diselaraskan dengan keputusan pemilik produk ini.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan | Bobot |
|---:|---|---|---|---|---|
| 1 ✓ | Login desktop dan mobile | Lockup logo tampil di panel desktop dan di atas form mobile | Halaman login tidak merender lockup logo pada semua viewport | Memenuhi permintaan eksplisit tanpa mengubah elemen autentikasi atau identitas di halaman lain | Tinggi |

## File yang diubah

- `frontend/src/App.tsx` — menghapus dua lockup khusus halaman login.
- `frontend/src/index.css` — menghapus selector dan aturan logo login yang tidak lagi digunakan.
- `DESIGN.md` — mencatat keputusan logo-free untuk halaman login.
- `SCREEN_SPECIFICATIONS.md` — menyelaraskan hierarchy dan responsive requirement login.

## Verifikasi

- `npm run lint` — PASS.
- `npm run build` — PASS.
- `npm test` — PASS, 11/11; suite backend/browser selesai dalam 187 detik.
- `npm run test:browser` — PASS, 3/3 setelah perubahan final.
- Playwright `visual-capture.mjs` — PASS; render login 390 px dan 1280 px diperiksa, logo tidak tampil, form tetap utuh, dan tidak terlihat overflow atau collision.
- `ryux scan` — tidak dapat dijalankan karena CLI skill dan paket project tidak tersedia secara lokal.

## Detail

### Delivery Gate

PRODUCT        N/A · tidak ada business rule, data, permission, route, atau API yang diubah · evidence Strong · rationale 1 line, annotations none · modules read ui, unslop; required not read none  
UX             PASS · hierarchy dan seluruh aksi login tetap tersedia setelah penghapusan logo · pricing: no pricing  
CONTENT        N/A · tidak ada interface copy yang ditambah atau diubah  
UI             PASS · point of view: Modern Institutional Workspace | task UI, signature: contextual navy split + focused white form · directions shown skipped: small change mengikuti permintaan eksplisit dan arah existing (RX-UI-26), draw seed none, surface kept · concept sections 1/1, devices 2, focal subjects 1/section, carrier task content, made assets 0/planned 0, content art none  
DESIGN SYSTEM  PASS · selector login yang menjadi orphan dihapus; tidak ada komponen atau token baru · icon strokes 0, icon colours 0, uneven sets 0, missing variants 0 · library instances N/A, new local 0, redrawn 0  
ACCESSIBILITY  PASS · heading, label, focus, keyboard behavior, dan accessible names login tidak berubah  
RESPONSIVE     PASS · Playwright 390/1280 dan browser smoke mobile; logo tidak tampil dan form tetap terbaca  
EDGE CASES     N/A · loading, error, recovery, permission, dan submit tidak disentuh · view × state matrix: semua state existing dipertahankan  
CODE QUALITY   PASS · lint, TypeScript/Vite build, 11 tests, dan 3 browser smoke tests lulus  
VISUAL QA      NOT VERIFIED · Playwright render 390/1280 diperiksa; mandatory `ryux scan <url>` tidak tersedia karena tidak ada CLI/paket lokal  
UNSLOP         PASS · login memakai 1 action hue, 1 cool-neutral family, 2 radius roles, 1 display size, 3 text sizes, 0 icon set pada form, 0 emoji, 0 invented logo, dan 0 gradient tanpa alasan  
FINAL          NOT VERIFIED

---

# Addendum RYUX — Replikasi Visual Login

Tanggal: 1 Desember 2026  
Mode: Build → QA  
Scope: hero desktop dan selector Sekolah / Dinas pada `/auth/login`.

## Outcome

- Panel kiri mengikuti screenshot rujukan dengan komposisi 50/50 dan judul bertumpuk “ALUMNI / SMK / MENDUNIA”.
- Supporting copy menjadi “Pendataan alumni SMK yang bekerja di luar negeri.” dan footer institusi mengikuti rujukan.
- Card login memakai lebar 448 px pada desktop, tetap responsif sampai 320 px.
- Selector Sekolah / Dinas memakai track `#EEF2F6`, segmen aktif putih, label aktif gelap dan 700, serta label nonaktif muted dan 500.
- Logic login, endpoint, payload, permission, loading, error, aktivasi, dan pemulihan tidak berubah.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan | Bobot |
|---:|---|---|---|---|---|
| 1 ✓ | Hero login desktop | Heading kecil dan atribut `id` berisi class yang tidak berlaku | Heading 3 baris, 72–100 px, 800, tracking rapat; `aria-labelledby` kembali menunjuk ID valid | Menyamakan focal hierarchy dengan rujukan dan memperbaiki hubungan semantik | Tinggi |
| 2 ✓ | Selector akun | Track memakai surface generik dengan border; kedua label sama-sama 700 | Track biru-abu tanpa border, selected putih, active 700 dan inactive 500 | Menyamakan warna/state rujukan serta membuat pilihan aktif terbaca selain dari warna | Tinggi |
| 3 ✓ | Card dan copy | Card maksimum 440 px; deskripsi sekolah lebih pendek | Card 448 px dan copy dua baris seperti rujukan | Menyamakan proporsi dan ritme form tanpa mengubah flow | Sedang |
| 4 ✓ | Responsive | Hero lama tidak memiliki skala display baru | Hero hanya tampil ≥1024 px; form diuji 320/390/768/1280/1865 tanpa horizontal overflow | Mencegah heading besar dipaksakan ke layar sempit | Tinggi |

## Perubahan design source

- `DESIGN.md`: login desktop logo-free generik → login desktop dengan statement tipografis bertumpuk dan kontrak warna selector.
- `SCREEN_SPECIFICATIONS.md`: hierarchy dimulai langsung dari task title → hierarchy desktop dimulai dari contextual statement; mobile tetap menyembunyikan hero.

## Verifikasi

- `npm run lint` — PASS.
- `npm run build` — PASS.
- `npm test` — PASS, 11/11; suite selesai dalam 211 detik.
- `npm run test:browser` — PASS, 3/3.
- Playwright render — 320, 390, 768, 1280, dan viewport rujukan 1865×1148; horizontal overflow 0 pada seluruh ukuran.
- State Sekolah dan Dinas dirender; selected segment berpindah dengan background putih dan track tetap `rgb(238, 242, 246)`.
- `ryux scan` — tidak tersedia karena CLI skill dan paket project tidak terpasang secara lokal.

## Detail

### Delivery Gate

PRODUCT        PASS · auth contract, role, route, API, dan permission tidak berubah · evidence Strong · rationale 1 line, annotations none · modules read ui, design-system, frontend, qa, accessibility, responsive, content, unslop; required not read none  
UX             PASS · task order, progressive school lookup, Dinas sign-in, recovery, dan activation path tetap tersedia · pricing: no pricing  
CONTENT        PASS · hero dan helper copy berasal dari screenshot eksplisit pengguna; tidak ada rule atau claim baru · open rules on screen none  
UI             PASS · point of view: Modern Institutional Workspace | task UI, signature: stacked institutional statement + focused white login card · directions shown skipped: pengguna memberi screenshot yang harus direplikasi (RX-UI-26), draw seed none, surface replaced per explicit reference · concept sections 1/1, devices 5, focal subjects 1/section, carrier typography, made assets 0/planned 0, content art none  
DESIGN SYSTEM  PASS · token warna auth ditambahkan dan selector existing diperbarui tanpa komponen duplikat · icon strokes 1, icon colours 1 (0 unbound), uneven sets 0, missing variants 0 · library instances N/A, new local 0, redrawn 0  
ACCESSIBILITY  PASS · fieldset/legend, native buttons, `aria-pressed`, focus-visible, label field, dan 44 px target dipertahankan; state aktif juga dibedakan dengan weight dan surface  
RESPONSIVE     PASS · Playwright 320/390/768/1280/1865; 0 horizontal overflow, hero disederhanakan dengan disembunyikan di bawah 1024 px  
EDGE CASES     PASS · School/Dinas, invalid lookup, recovery, activation, pending, dan error state tetap ditangani oleh flow existing · view × state matrix: School initial/resolve/error, Dinas initial/error, pending, recovery preserved  
CODE QUALITY   PASS · lint, TypeScript/Vite build, 11 tests, dan 3 browser smoke tests lulus  
VISUAL QA      NOT VERIFIED · screenshot reference dibandingkan dengan Playwright pada viewport 1865×1148 serta 320/390/768/1280; mandatory `ryux scan <url>` tidak tersedia  
UNSLOP         PASS · 1 brand/action hue, 1 cool-neutral family, radius 8/12, 1 display size, 2 font families, 0 gradient/glass/blob/fake metric, 0 invented logo, dan 0 animasi baru  
FINAL          NOT VERIFIED

---

# Addendum RYUX — Paritas Dashboard dan Kartu Penempatan Alumni

Tanggal: 1 Desember 2026  
Mode: Analyze → Build → QA  
Ukuran perubahan: **polish terarah**  
Scope: `/dashboard` dan state tanpa penempatan pada `/dashboard/alumni/:id`.

## Outcome

- Dashboard React mengikuti komposisi source Next.js lama: toolbar ringkas, enam status 3×2, distribusi negara, pasangan panel berbasis role, lalu aktivitas selebar halaman.
- Petugas sekolah melihat `Berdasarkan Angkatan` berdampingan dengan `Ringkasan Murid Aktif`; role Dinas melihat `Top SMK Pengirim` sebagai pasangan angkatan.
- Panel ranking/ringkasan memakai tinggi desktop 304 px dan aktivitas 400 px dengan scroll internal; di bawah 1024 px panel mengalir alami.
- Editor `Penempatan Awal` tidak lagi dibatasi 672 px. Pada ≥768 px, negara, status awal, dan konfirmasi penempatan memakai ritme tiga kolom yang sama dengan fakta penempatan terisi.
- API, payload, transition status, permission, dan data aktual tidak diubah. Source Next.js lama dibaca saja dan tidak dimodifikasi.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan | Bobot |
|---:|---|---|---|---|---|
| 1 ✓ | Detail alumni, state belum ada penempatan | Form berhenti pada 672 px dan meninggalkan ruang kosong besar | Editor memenuhi lebar kartu; tiga kontrol utama sejajar pada desktop | Mengembalikan keseimbangan container tanpa memalsukan data penempatan | Tinggi |
| 2 ✓ | Dashboard, struktur evidence | Angkatan + Top SMK lalu Aktivitas + Ringkasan Murid | Angkatan dipasangkan dengan evidence sesuai role; Aktivitas menjadi panel penuh | Menyamakan urutan baca dengan aplikasi produksi lama | Tinggi |
| 3 ✓ | Dashboard, hierarchy | Judul/context besar mendahului aksi dan metrik | `h1` tetap semantik tetapi visual dimulai dari action row seperti referensi | Mengurangi ruang vertikal tanpa menghilangkan struktur aksesibel | Sedang |
| 4 ✓ | Dashboard, density | Kartu metrik 190 px dan memiliki supporting copy tambahan | Kartu 154 px dengan angka, label, icon, dan tag status saja | Enam peer metric lebih cepat dipindai dan sesuai kepadatan referensi | Sedang |
| 5 ✓ | Aktivitas mobile | Nama panjang dan timestamp berebut satu baris; timestamp 11 px | Timestamp 12 px dan turun ke baris sendiri pada ≤560 px | Mencegah collision serta memenuhi batas ukuran teks QA | Tinggi |

## Keputusan implementasi

- Enam kartu status dipertahankan karena semuanya peer metric dari endpoint yang sama; tidak ada KPI atau alert baru.
- Distribusi negara memakai maksimal empat baris hasil API dengan warna role yang stabil; persentase dihitung dari jumlah baris tujuan yang dikembalikan.
- Tombol `Filter` tidak memalsukan filtering aggregate. Karena `/api/dashboard` belum menerima kontrak filter legacy, disclosure menjelaskan jalur ke Data Alumni. Filter aggregate tetap menjadi gap API terbuka.
- State kosong tetap menampilkan form penempatan nyata. Screenshot state terisi dipakai untuk rhythm/grid, bukan untuk membuat fakta penempatan palsu.
- Test browser tidak lagi mengharuskan jumlah row seed persis, karena workspace lokal dapat berisi data pengguna; akses own/other detail dan minimum seeded rows tetap diuji.

## File yang diubah

- `frontend/src/pages/dashboard.tsx` — struktur role-aware dashboard, toolbar, activity, dan urutan panel.
- `frontend/src/components/dashboard.tsx` — panel scrollable, metric, ranking, progress, dan active-student summary reusable.
- `frontend/src/index.css` — density, panel heights, responsive activity, country bars, serta grid penempatan awal.
- `frontend/tests/detail-placement-container.mjs` — QA terfokus state tanpa penempatan pada 320/390/768/1280.
- `frontend/tests/targeted-refinement-visual.mjs` — selector QA diselaraskan dengan summary baru.
- `frontend/tests/complete-design-qa.mjs` — fixture state alumni tanpa penempatan dan pemeriksaan lebar editor.
- `frontend/tests/authenticated-browser.test.mjs` — scope test tahan terhadap data lokal tambahan.
- `DESIGN.md` dan `SCREEN_SPECIFICATIONS.md` — keputusan parity dan gap API filter dicatat.

## Verifikasi

- `npm run lint` — PASS.
- `npm run build` — PASS.
- `npm test` — PASS, 11/11.
- `npm run test:browser` — PASS, 3/3.
- `node tests/detail-placement-container.mjs` — PASS pada 320, 390, 768, dan 1280 px.
- `node tests/design-qa.mjs` — PASS pada 320, 390, 768, 1024, 1280, 1440, dan 1920 px; tidak ada horizontal page overflow.
- Playwright render petugas sekolah diperiksa pada 320/390/768/1280/1440; dashboard memakai data API lokal dan detail kosong memakai fixture terkontrol.
- Full `complete-design-qa.mjs` masih menemukan masalah lama di Monitoring Health pada 320 px: tiga elemen `<small>` terukur 11,6667 px. Area tersebut tidak diubah karena berada di luar scope dashboard/detail.
- `ryux scan` tidak dapat dijalankan karena CLI/paket project tidak tersedia secara lokal.

## Delivery Gate

PRODUCT        PASS · API dashboard, role scope, placement rules, dan permission dipertahankan · evidence Strong: source React, source Next.js lama, screenshot pengguna, endpoint Laravel  
UX             PASS · cadence tool administrasi dioptimalkan untuk scan cepat; struktur berubah tanpa mengubah flow · filter aggregate tercatat sebagai gap, bukan dipalsukan  
CONTENT        PASS · semua nilai berasal dari API; tidak ada statistik, kebijakan, role, atau penempatan rekaan  
UI             PASS · hierarchy mengikuti referensi produksi; enam kartu hanya untuk peer metric; ranking, summary, dan activity memakai form kontennya sendiri  
DESIGN SYSTEM  PASS · komponen dashboard existing diperluas; tidak ada library, near-duplicate, atau token visual baru yang tidak perlu  
ACCESSIBILITY  PASS · semantic h1 dipertahankan, text minimum 12 px pada area berubah, label/value progress tetap terbaca, target control tetap ≥24 px  
RESPONSIVE     PASS · 320/390/768/1024/1280/1440/1920 diuji; 0 overflow halaman pada area berubah  
EDGE CASES     PASS · dashboard loading/error, empty lists, role variants, detail empty, dan populated state dipertahankan  
CODE QUALITY   PASS · lint, build, 11 unit/integration test, dan 3 browser smoke test lulus  
VISUAL QA      NOT VERIFIED · Playwright render dan screenshot comparison selesai, tetapi mandatory `ryux scan` tidak tersedia  
UNSLOP         PASS · action/brand hue 1, grey family 1, radius 8/12, display size 1, outline icon system 1 per surface, emoji 0, gradient/glass/blob/fake metric 0  
FINAL          NOT VERIFIED

---

# Addendum RYUX — Alignment Checkbox Edit Penempatan

Tanggal: 2 Desember 2026
Mode: Build → QA
Scope: checkbox `Sudah ada penempatan` pada form edit penempatan alumni.

## Outcome

- Checkbox sejajar dengan input `Negara tujuan` saat form memakai grid dua kolom.
- Pada lebar 560 px ke bawah, form tetap satu kolom tanpa offset atau ruang kosong tambahan.
- Data, status, validasi, permission, API, payload, dan perilaku checkbox tidak berubah.

## Temuan dan koreksi

| # | Di mana | Sebelum | Sesudah | Alasan |
|---:|---|---|---|---|
| 1 ✓ | Edit penempatan, kolom checkbox | Checkbox dimulai pada garis label sehingga 27 px lebih tinggi dari select negara | Checkbox mendapat offset 27 px hanya saat grid dua kolom aktif | Menyamakan garis kontrol tanpa menambah label atau mengubah struktur tugas |
| 2 ✓ | QA responsif | Alignment edit form belum diukur | Current-placement fixture mengukur alignment dan overflow pada 320/390/560/561/768/1280/1920 | Mengunci batas tepat antara layout satu dan dua kolom |

## Detail

PRODUCT        N/A · tidak ada rule, data, permission, route, atau API yang berubah · evidence Strong: source dan render fixture
UX             PASS · checkbox tetap berada di grup field yang sama dan kini mengikuti alignment kontrol
CONTENT        N/A · tidak ada copy yang berubah
UI             PASS · kontrol dua kolom sejajar; desain dan hierarchy existing dipertahankan
DESIGN SYSTEM  PASS · memakai spacing existing 20 px label + 7 px gap; tidak ada token/komponen baru
ACCESSIBILITY  N/A · native checkbox, label, focus, disabled state, dan hit area tidak berubah
RESPONSIVE     PASS · Playwright 320/390/560/561/768/1280/1920; offset hanya aktif mulai 561 px
EDGE CASES     N/A · state dan logic form tidak berubah
CODE QUALITY   PASS · lint, TypeScript/Vite build, dan test alignment terarah lulus
VISUAL QA      NOT VERIFIED · Playwright render/measurement lulus; mandatory `ryux scan <url>` tidak tersedia
UNSLOP         PASS · tidak ada elemen visual, warna, radius, icon, animasi, atau data baru
FINAL          NOT VERIFIED

---

## Indonesian Error Localization - 2026-12-02

### Summary

Seluruh pesan error yang dapat tampil kepada pengguna kini menggunakan bahasa Indonesia. Validasi Laravel diterjemahkan di sumbernya, nama atribut mengikuti istilah Alumni Mendunia, error HTTP umum memiliki respons API Indonesia, dan frontend mempertahankan pesan bisnis spesifik sambil mengganti pesan framework generik.

Zona waktu aplikasi juga diselaraskan ke `Asia/Jakarta` agar rule berbasis `today` tidak menolak tanggal lokal yang sebenarnya masih valid. Tidak ada perubahan struktur, styling, izin, kontrak API, atau business rule penempatan.

### Decision

- **Decision:** gunakan katalog bahasa Laravel dan handler API sebagai sumber utama, dengan fallback frontend untuk respons framework generik.
- **Options compared:** menerjemahkan pesan pada setiap form; menerjemahkan string setelah diterima frontend; lokalisasi terpusat di backend dengan pengaman frontend.
- **Evidence:** respons aktual sebelumnya mengirim `The contract end date field must be a date before or equal to today.` dan container memakai locale `en`; respons live setelah perubahan mengirim `Tanggal selesai kontrak tidak boleh melewati hari ini.`
- **Trade-off:** katalog validasi menambah satu berkas yang harus diperbarui ketika Laravel menambah rule baru, tetapi mencegah duplikasi terjemahan di setiap layar.

### Verification

- `php artisan test` pada `alumni_mendunia_test`: 42 test, 266 assertion lulus.
- `npm test`: 14 test lulus, termasuk error tanggal kontrak dari browser tanpa mutasi data.
- `npm run lint`: lulus.
- `npm run build`: lulus.
- Laravel Pint: lulus untuk seluruh berkas PHP yang diubah.
- Respons live 401, 404, dan 422 diperiksa melalui backend Docker dan seluruhnya berbahasa Indonesia.

### Detail

```text
PRODUCT        PASS - Istilah error mengikuti domain sekolah, alumni, murid, dan penempatan tanpa mengubah aturan bisnis - evidence Strong - rationale 4 lines, annotations none - modules read product, ux, forms, interaction, accessibility, edge-cases, content, ui, unslop, frontend; required not read none
UX             PASS - Pesan menjelaskan masalah dan tindakan berikutnya serta tetap berada pada state form yang sama - no pricing
CONTENT        PASS - Pesan ringkas, spesifik, menggunakan bahasa Indonesia, dan tidak menyisakan parameter framework seperti today - open rules on screen none
UI             N/A - Tidak ada perubahan visual atau layout - point of view: task UI, signature: existing Alumni Mendunia - directions skipped: bug fix tidak mengubah arah desain (RX-UI-26), draw seed none, surface kept - concept sections 0/0, devices 0, focal subjects 0/0, carrier none, made assets 0/0, content art none, product proof none - illustration style: none
DESIGN SYSTEM  N/A - Tidak ada token, ikon, komponen, atau variant visual yang diubah - not drawn
ACCESSIBILITY  PASS - Role alert, asosiasi aria-describedby, fokus, dan input pengguna yang ada tidak diubah; browser test memastikan error tetap terbaca di dialog
RESPONSIVE     N/A - Tidak ada perubahan layout atau breakpoint
EDGE CASES     PASS - API 401, 403, 404, 409, 419, 422, 429, koneksi gagal, validasi tanggal, dan pesan bisnis spesifik dicakup - login x unauthorized; route x not found; form x validation; date x future; API x empty/default/custom message
CODE QUALITY   PASS - Build, lint, 42 backend test/266 assertion, 14 frontend test, dan Pint lulus
VISUAL QA      NOT VERIFIED - Perubahan tidak memengaruhi layout dan alur browser diuji, tetapi salinan CLI RYUX untuk scan 320/390/1280 tidak tersedia di skill maupun project
UNSLOP         PASS - Tidak ada visual generik, copy samar, atau perubahan dekoratif yang ditambahkan
FINAL          NOT VERIFIED
```

## RYUX Active Student List and Detail Refinement - 2026-12-02

### Outcome

Halaman daftar murid aktif kini mengikuti struktur referensi Next.js lama: lima ringkasan berbasis data API, pencarian, tabel administrasi lengkap, aksi kontekstual, pagination, serta kartu data untuk mobile. Halaman detail memakai hierarchy dan pola visual yang sama dengan detail alumni untuk identitas, pelatihan/penempatan, dan riwayat perubahan.

Logic daftar murid aktif tidak berubah. Request daftar tetap hanya mengirim `q` dan `page`; ringkasan memakai `/api/dashboard`; detail, penyelesaian pelatihan, penghapusan, form edit, optimistic concurrency, role sekolah/dinas, dan redirect tetap memakai kontrak serta permission yang sudah ada. Filter Kelas/Status pada screenshot lama tidak dibuat karena endpoint Laravel saat ini belum mendukung parameter tersebut.

### Product frame and decisions

- **Actor:** petugas sekolah untuk pengelolaan; Admin/Viewer Dinas untuk pemantauan lintas sekolah.
- **Job:** memindai kondisi murid, mencari nama, membuka detail, meninjau riwayat, lalu menjalankan aksi yang diizinkan.
- **Cadence:** pekerjaan administrasi berulang; density dan kemampuan scan diprioritaskan di atas dekorasi.
- **Kept:** API, query, pagination, role scope, loading/error/empty/permission states, payload mutasi, validasi, dan form edit dua tahap.
- **Changed:** komposisi visual, kelengkapan kolom, ringkasan resmi, reuse aksi, responsive cards, dan detail cards yang konsisten dengan alumni.
- **Deliberately omitted:** filter yang belum didukung backend dan pemisahan form edit menjadi dua flow baru; keduanya akan mengubah logic yang diminta tetap.

### State matrix

| Surface | Loading | Empty | Error | Success | Permission |
|---|---|---|---|---|---|
| Daftar | skeleton data dan skeleton lima metric | empty state terpusat dengan CTA petugas | retry untuk daftar dan ringkasan | tabel desktop / kartu mobile | aksi mutasi hanya untuk petugas sekolah |
| Detail | skeleton detail | data tidak tersedia | retry / sesi / akses ditolak | tiga section mengikuti detail alumni | read-only untuk role Dinas |
| Aksi | tombol mempertahankan ukuran | N/A | pesan API Indonesia di modal | refresh data setelah sukses | komponen tidak dirender tanpa izin |

### Verification

- `npm run lint` - PASS.
- `npm run build` - PASS, TypeScript dan Vite production build.
- `npm test` - PASS, 14/14 setelah Vite lokal dijalankan.
- `node tests/active-student-visual.mjs` - PASS pada 320, 390, 768, dan 1280 px.
- Tidak ada horizontal page overflow pada daftar maupun detail di empat viewport tersebut.
- Pada lebar di bawah 768 px tabel diganti kartu; pada desktop tabel lebar memakai scroll internal dan tidak mendorong halaman.
- Visual screenshot petugas sekolah diperiksa untuk daftar/detail pada 390 dan 1280 px.
- Full `complete-design-qa.mjs` tetap menemukan isu lama di Monitoring Health 320 px: tiga elemen `<small>` berukuran 11,2 px. Area itu tidak diubah karena berada di luar scope permintaan ini.
- `ryux scan` tidak tersedia pada workspace, sehingga quality gate Visual QA formal tetap `NOT VERIFIED` walaupun Playwright render, measurement, lint, test, dan build lulus.

### Usability validation plan

Uji dengan tiga petugas sekolah dan dua pengguna Dinas. Tugas: menemukan satu murid, membedakan status pelatihan/penempatan, membuka detail, menjelaskan satu riwayat, serta mengidentifikasi aksi yang tersedia. Ukur task completion, waktu pencarian, salah klik, dan Single Ease Question. Temuan kritis adalah kegagalan menemukan murid/status atau tindakan mutasi yang disalahartikan; temuan tersebut harus diperbaiki sebelum menambah filter baru.

```text
PRODUCT        PASS - data, scope, endpoint, permission, dan business rule existing dipertahankan - evidence Strong: React target, Laravel API, source Next.js lama, screenshot pengguna
UX             PASS - hierarchy mendukung scan administrasi dan aksi nyata; kontrol unsupported tidak dipalsukan
CONTENT        PASS - label memakai istilah domain yang sudah ada dan seluruh angka berasal dari API
UI             PASS - daftar mengikuti referensi; detail memakai grammar visual detail alumni tanpa pola dekoratif baru
DESIGN SYSTEM  PASS - reuse DashboardMetricCard, StatusBadge, RequestState, Modal, MobileRecord, dan detail primitives
ACCESSIBILITY  PASS - semantic heading, caption, header tabel, region, focus modal/editor, target control, dan responsive reading order dipertahankan
RESPONSIVE     PASS - 320/390/768/1280 diuji; mobile cards dan internal table scroll mencegah page overflow
EDGE CASES     PASS - loading, empty, search-empty, error/retry, permission, mutation error, dan pagination dipertahankan
CODE QUALITY   PASS - lint, build, 14 test, dan QA Playwright khusus lulus
VISUAL QA      NOT VERIFIED - render Playwright lulus tetapi mandatory RYUX scan tidak tersedia
UNSLOP         PASS - tidak ada fake metric/filter, gradient, glass, blob, random accent, atau card dekoratif tambahan
FINAL          NOT VERIFIED
```

---

## RYUX Password Success Action Alignment - 2026-12-04

Tombol `Kembali ke login` pada state kata sandi berhasil disimpan dipindahkan ke tengah card dan diberi jarak vertikal 20px dari teks pendukung. Perubahan memakai utility Tailwind existing; alur, copy, route, ukuran tombol, dan state lain tidak berubah.

```text
PRODUCT        N/A - tidak ada logic atau business rule yang berubah - evidence Strong: source React
UX             PASS - action lanjutan tidak lagi berdempetan dengan teks pendukung - no pricing
CONTENT        N/A - tidak ada copy yang berubah - open rules on screen none
UI             PASS - alignment terpusat dan spacing memakai skala existing - task UI, directions skipped: small visual correction
DESIGN SYSTEM  PASS - reuse primary-button dan utility Tailwind; komponen baru 0
ACCESSIBILITY  PASS - elemen tetap link native dengan label yang sama
RESPONSIVE     NOT VERIFIED - tidak dirender sesuai instruksi pengguna untuk tidak melakukan test
EDGE CASES     N/A - state dan behavior tidak berubah
CODE QUALITY   PASS - TypeScript dan Vite production build lulus; test suite tidak dijalankan sesuai instruksi pengguna
VISUAL QA      NOT VERIFIED - render dan RYUX scan tidak dijalankan sesuai instruksi pengguna
UNSLOP         PASS - tidak ada dekorasi, warna, komponen, atau data baru
FINAL          NOT VERIFIED
```

---

## RYUX Branded Account Email - 2026-12-04

Email tautan akun Sekolah dan Dinas dipindahkan dari `text/plain` ke Mailable multipart HTML + teks. Struktur visual mengikuti referensi email lama: kartu 560px, header navy institusional, CTA teal, tautan cadangan, kotak keamanan, dan footer otomatis. Copy dibedakan untuk aktivasi Sekolah, pemulihan Sekolah, undangan Dinas, dan pemulihan Dinas agar konteks email tetap benar; token, URL, penerima, subject per jenis akun, masa berlaku satu jam, one-time use, cooldown, dan rollback ketika pengiriman gagal tidak berubah.

Visual QA dilakukan pada render HTML aktual di 1200px dan 390px. Render 390px memiliki `clientWidth=390` dan `scrollWidth=390`; URL panjang membungkus tanpa overflow dan CTA menjadi lebar penuh. Warna memakai token approved `#173653` dan `#007B82`; radius memakai `radius-panel` 12 dan `radius-control` 10.

```text
PRODUCT        PASS - empat flow existing, recipient, token, TTL, cooldown, dan rollback dipertahankan - evidence Strong: service/controller/tests
UX             PASS - CTA utama, fallback URL, masa berlaku, one-time use, dan respons terhadap permintaan asing terlihat berurutan
CONTENT        PASS - copy bahasa Indonesia kontekstual untuk aktivasi, pemulihan, dan undangan; tidak ada kebijakan baru
UI             PASS - struktur email lama direplikasi dengan brand layer approved navy/teal
DESIGN SYSTEM  PASS - 1 action accent, 1 grey family, radius 12/10, tanpa logo atau komponen dekoratif baru
ACCESSIBILITY  PASS - kontras token approved, link fallback bergaris bawah, plain-text alternative tersedia
RESPONSIVE     PASS - render 390px tanpa horizontal overflow; CTA dan padding beradaptasi
EDGE CASES     PASS - link panjang membungkus; pengiriman gagal tetap melepas reservasi dan token
CODE QUALITY   PASS - Pint lulus; MigrationAccessTest 32 lulus dengan 238 assertions
VISUAL QA      PASS - render desktop dan mobile diperiksa; mandatory RYUX scan tidak tersedia
UNSLOP         PASS - gradient 0, glass 0, icon 0, fake data 0, invented logo 0
FINAL          PASS
```

---

## RYUX Management Dialog Refinement - 2026-12-05

Manajemen Pengguna dan Manajemen Sekolah dipadatkan kembali menjadi pola daftar administrasi yang fokus. Penanda internal `Wajib ganti kata sandi` tidak lagi ditampilkan pada tabel pengguna. Form undangan pengguna, edit profil, tambah sekolah, dan detail sekolah dipindahkan ke dialog terkontrol tanpa mengubah endpoint, payload, izin, filter, pagination, atau business rule. Tabel sekolah mengikuti komposisi tabel pengguna dan hanya memiliki satu aksi `Detail`; dialog detail tetap menyediakan edit profil sekolah, aktivasi/nonaktivasi sekolah, serta aktivasi/nonaktivasi akun sekolah sesuai kondisi yang sudah ada.

### State matrix

| Area | Loading | Error | Success | Permission |
|---|---|---|---|---|
| Undang pengguna | tombol `Mengirim...` dan form nonaktif | pesan API/validasi pada dialog, fokus ke field pertama | dialog ditutup dan daftar dimuat ulang | hanya Admin Dinas |
| Edit profil | tombol `Menyimpan...` dan form nonaktif | pesan API/validasi pada dialog | dialog ditutup dan daftar dimuat ulang | mengikuti akses halaman pengguna |
| Tambah/edit sekolah | tombol `Menyimpan...` dan form nonaktif | pesan API/validasi pada dialog, fokus ke field pertama | dialog ditutup dan daftar dimuat ulang | mutasi hanya Admin Dinas |
| Status sekolah/akun | tombol konfirmasi nonaktif selama request | dialog konfirmasi mempertahankan konteks dan menampilkan pesan API | status pada dialog diperbarui lalu daftar dimuat ulang | kontrol tidak dirender untuk pengguna read-only |
| Daftar | skeleton existing | error/retry existing | tabel desktop dan kartu mobile | label `Hanya baca` pada sekolah bila bukan Admin Dinas |

### Verification

- `npm run build` - PASS.
- `npm run lint` - PASS.
- `npm test` - PASS, 14/14.
- `SCREEN_FILTER=schools,users node tests/complete-design-qa.mjs` - PASS untuk Manajemen Sekolah dan Manajemen Pengguna pada 320, 390, 768, 1280, 1440, dan 1920 px.
- Dialog undangan pengguna dan detail sekolah diukur khusus pada 320, 390, 768, dan 1280 px; tidak melewati viewport.
- Fokus awal, validasi field pertama, Escape, focus return ke trigger yang tepat, nested status confirmation, target minimum, typography, dan token contrast - PASS.
- Matriks seluruh aplikasi berhenti pada isu lama di luar scope: tiga elemen `<small>` 11,2 px pada Monitoring Health 320 px. Halaman itu tidak diubah pada pekerjaan ini.
- `ryux scan` - NOT VERIFIED: salinan CLI tidak tersedia di skill/workspace dan `npx --no-install` menolak menjalankan paket yang tidak terpasang. Evaluasi menggunakan DESIGN.md, DESIGN_SYSTEM.md, SCREEN_SPECIFICATIONS.md, source aplikasi, render Playwright, dan standar RYUX.

```text
PRODUCT        PASS - endpoint, payload, permission, filter, pagination, dan business rule existing dipertahankan
UX             PASS - aksi sekunder dipindahkan ke dialog dan tiap baris sekolah memiliki satu entry point Detail
CONTENT        PASS - label tindakan eksplisit; status kata sandi internal tidak dipaparkan pada tabel
UI             PASS - komposisi tabel konsisten dan dialog memakai komponen existing
DESIGN SYSTEM  PASS - reuse Modal, FormField, StatusBadge, RequestState, MobileRecord, dan button styles
ACCESSIBILITY  PASS - title/description dialog, focus trap, focus return, validasi terhubung, dan target kontrol diverifikasi
RESPONSIVE     PASS - halaman dan dialog scope lulus pada 320/390/768/1280 serta matriks tambahan 1440/1920
EDGE CASES     PASS - loading, validation, API error, nested confirmation, success refresh, dan read-only state dipertahankan
CODE QUALITY   PASS - build, lint, 14 unit/integration tests, dan focused Playwright QA lulus
VISUAL QA      NOT VERIFIED - render Playwright lulus tetapi mandatory RYUX scan tidak tersedia
UNSLOP         PASS - tidak ada fake metric, gradient, glass, dekorasi, atau aksi ambigu baru
FINAL          NOT VERIFIED
```

---

## Shared Dashboard Summary Structure - 2026-12-06

Dashboard Dinas dan petugas sekolah kini memakai satu komposisi visual yang sama. Kedua role menampilkan header ringkasan alumni, enam metrik status alumni, header ringkasan murid aktif, lima metrik murid aktif, sebaran negara tujuan, dan sekolah pengirim. Nilai tetap berasal dari `/api/dashboard`, sehingga scope data dan izin masing-masing akun tidak berubah.

Tombol `Tambah alumni`, `Data alumni`, dan `Filter` di kanan atas dashboard telah dihapus. Navigasi dan tindakan rinci tetap tersedia pada halaman Data Alumni dan Data Murid Aktif melalui sidebar serta tautan kontekstual yang sudah memiliki tujuan nyata.

### Design decisions

- Warna dan tipografi tidak diubah karena token navy, teal, Plus Jakarta Sans, dan Inter sudah menjadi identitas produk yang disetujui.
- Header ditempatkan langsung di atas kelompok metrik dengan jarak 14 px agar judul, konteks, dan data terbaca sebagai satu unit tanpa menambah kartu dekoratif.
- Kartu tetap digunakan untuk metrik karena seluruh nilainya merupakan data sejenis yang perlu dibandingkan cepat.
- Komposisi role disatukan pada lapisan presentasi; backend tetap menentukan cakupan data yang diterima setiap akun.
- Tidak ada ilustrasi, gradient, glass effect, animasi, atau informasi bisnis baru yang ditambahkan.

### Verification

- `npm run lint` - PASS.
- `npm run build` - PASS.
- `npm test` - PASS, 14/14 setelah Vite dijalankan untuk browser tests.
- Focused dashboard QA - PASS untuk role Dinas dan petugas sekolah pada 320, 390, 768, 1280, 1440, dan 1920 px.
- Tidak ada overflow horizontal, teks di bawah 12 px, target interaktif di bawah 24 px, atau benturan header.
- Grid metrik murid aktif terverifikasi 1 kolom pada 320 px, 2 kolom pada 390 px, 3 kolom pada 768 px, dan 5 kolom mulai 1280 px.
- Kontras header pada canvas: teks 16.23:1 dan teks pendukung 5.93:1.

```text
PRODUCT        PASS - endpoint, payload, permission, dan scope API tidak berubah
UX             PASS - orientasi halaman jelas dan tiga aksi dashboard yang tidak diperlukan telah dihapus
CONTENT        PASS - judul dan deskripsi menyebut data yang benar tanpa menambah klaim atau kebijakan
UI             PASS - kedua role memakai hierarki dan komposisi dashboard yang sama
DESIGN SYSTEM  PASS - token, metric card, panel, status badge, spacing, dan responsive grid existing digunakan kembali
ACCESSIBILITY  PASS - satu h1 terlihat, h2 terstruktur, tautan native, target kontrol, fokus, dan kontras terverifikasi
RESPONSIVE     PASS - kedua role lulus pada 320/390/768/1280/1440/1920 tanpa overflow
EDGE CASES     PASS - loading dan error tetap memiliki header serta retry existing
CODE QUALITY   PASS - lint, production build, 14 tests, dan focused Playwright QA lulus
VISUAL QA      PASS - render 320/390/768/1280 diperiksa dan matriks tambahan 1440/1920 lulus
UNSLOP         PASS - tidak ada dekorasi generik, fake metric, dead control, atau pola visual baru tanpa fungsi
FINAL          PASS
```

