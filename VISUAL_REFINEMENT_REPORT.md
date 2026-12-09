# Visual Refinement Report — Alumni Mendunia

Tanggal: 27 November 2026  
Mode RYUX: Analyze → Design alignment → Build → Critique → QA  
Ruang lingkup: frontend React + Vite di `frontend/`; source Next.js lama dan backend tidak diubah

## Hasil

Refinement mengembalikan kualitas visual produksi yang terlihat pada `design-reference/Screenshot (525).png` tanpa menyalin angka referensi atau mengubah alur produk. Arah yang diterapkan adalah **Modern Institutional Workspace**: rail putih dengan identitas institusional yang kuat, kanvas kerja biru-abu muda, tindakan teal, hierarki data yang jelas, dan kepadatan yang sesuai aplikasi administrasi.

Dashboard menjadi pusat perubahan. Enam jumlah lifecycle alumni yang memang tersedia dari `/api/dashboard` sekarang menjadi first read, disusul sebaran negara, angkatan, sekolah pengirim, aktivitas status, dan ringkasan murid aktif. Semua nilai produksi tetap berasal dari API; persentase negara dihitung hanya dari baris negara yang dikembalikan dan denominator-nya dijelaskan pada layar.

## Dasar keputusan

| Bukti | Klasifikasi | Penggunaan |
| --- | --- | --- |
| `design-reference/Screenshot (525).png` | Observed, kuat | Otoritas utama untuk shell putih, komposisi dashboard, kedalaman, dan karakter institusional |
| `design-reference/Screenshot (524).png` | Observed, kuat | Kondisi React sebelum refinement: rail gelap dominan dan hierarki dashboard terlalu datar |
| `frontend/src` | Observed, kuat | Rute, role, komponen, state, kontrak interaksi, dan data yang benar-benar tersedia |
| `DESIGN.md`, `DESIGN_SYSTEM.md`, `SCREEN_SPECIFICATIONS.md` | Approved | Batas arah, token, komponen, state, dan responsivitas |
| Preferensi kepadatan pengguna | Inferred | Dipakai secara konservatif; tidak menghapus informasi atau fitur |

Tidak ada kebijakan, statistik, tenggat, atau business rule baru yang diasumsikan.

## Perubahan utama

### 1. Shell dan navigasi

- Rail desktop berubah dari blok navy dominan menjadi permukaan putih 288 px, atau 256 px pada desktop kompak.
- Logo resmi diperbesar dan diberi ruang sebagai jangkar identitas; item aktif memakai navy solid, item lain memakai teks slate dan hover tenang.
- Topbar tetap ringkas dan fungsional: pencarian alumni, identitas akun, role, dan logout.
- Drawer mobile mempertahankan semantik modal, Escape, focus trap, focus return, dan perpindahan fokus ke konten setelah navigasi.

### 2. Dashboard

- Enam `DashboardMetricCard` menampilkan status alumni yang berhubungan, bukan metrik dekoratif acak.
- `DashboardPanel`, `DashboardProgressList`, dan `DashboardRankList` menjadi primitive reusable untuk distribusi, ranking, aktivitas, dan ringkasan.
- Warna semantik dipakai untuk mempercepat pengenalan status; ikon Lucide selalu memiliki arti yang berhubungan dengan label.
- Ranking dan progress memakai label serta angka tekstual sehingga makna tidak bergantung pada warna atau panjang bar.
- Tidak ada gradient, glassmorphism, blob, animated counter, peta dekoratif, atau fake metric.

### 3. Sistem visual lintas layar

- Token disatukan pada kanvas `#F5F7FA`, surface putih, navy `#173653`, teal accent `#00858D`, dan action `#007B82` yang memenuhi kontras teks putih.
- Plus Jakarta Sans dipertahankan untuk heading dan Inter untuk body/UI; angka utama memakai tabular numerals.
- Radius dibatasi pada 10/12/16 px sesuai fungsi, pill hanya untuk status, dan shadow kuat hanya untuk overlay.
- Table, toolbar, form, detail panel, request state, tab monitoring, dialog, dan mobile record summary memakai boundary, spacing, dan elevation yang konsisten.
- Login dipindahkan ke kanvas terang dengan panel form yang jelas, sementara hero navy institusional dipertahankan.

### 4. Responsive dan density

- Dashboard: 3 kolom pada desktop luas, 2 kolom pada tablet dan 390 px, 1 kolom pada 320 px.
- Di bawah 1024 px rail berubah menjadi drawer; tabel lebar menjadi record summary di bawah 768 px, kecuali laporan yang tetap menyediakan region scroll berlabel pada 768 px.
- Kontrol mempertahankan tinggi minimal 44 px; teks persisten tidak turun di bawah 12 px.
- Ruang kosong digunakan untuk pemisahan kelompok kerja, bukan untuk membuat aplikasi administrasi terasa renggang.

## Reuse dan file implementasi

| Area | Implementasi |
| --- | --- |
| Dashboard page | `frontend/src/pages/dashboard.tsx` |
| Dashboard primitives | `frontend/src/components/dashboard.tsx` |
| Tokens, shell, responsive, dan seluruh surface pattern | `frontend/src/index.css` |
| Komponen UI yang dipertahankan | `frontend/src/components/ui.tsx` |
| Matrix visual QA | `frontend/tests/design-qa.mjs`, `frontend/tests/complete-design-qa.mjs` |
| Authenticated integration QA | `frontend/tests/authenticated-browser.test.mjs` |

Komponen dan primitive lama dipakai kembali selama kontraknya sesuai. Komponen baru hanya dibuat untuk pola dashboard yang berulang dan memiliki struktur semantik yang sama.

## Sengaja tidak diubah

- Endpoint, payload, CSRF/session flow, permission matrix, role, dan route.
- Lifecycle alumni/murid, valid transition, validasi, serta konsekuensi aksi.
- Global alumni search, fitur CRUD, laporan, monitoring, dan audit.
- Radix dialog, React Hook Form, Zod, serta pola data table/record summary yang sudah memenuhi kebutuhan.
- Asset logo resmi; tidak dibuat logo atau identitas institusi baru.

## Risiko dan trade-off

1. Dashboard mobile lebih panjang karena enam status resmi tetap ditampilkan; 390 px memakai dua kolom untuk mengurangi scroll, sedangkan 320 px kembali satu kolom demi keterbacaan.
2. Sidebar 288 px mengambil ruang lebih banyak daripada build sebelumnya, tetapi mengembalikan identitas produksi dan tetap turun menjadi 256 px sebelum berubah ke drawer.
3. Persentase sebaran negara bukan persentase terhadap seluruh alumni; copy pada panel menjelaskan bahwa denominator adalah tujuan yang ditampilkan.
4. Pemeriksaan assistive technology nyata dan scanner resmi RYUX belum tersedia, sehingga keduanya tidak diklaim lulus.

## Kesimpulan

Refinement memenuhi arah yang disetujui dan menghilangkan pola generik utama tanpa memperluas scope produk. Bukti QA, hasil lint/build, matriks layar/state, batas verifikasi, dan masalah tersisa dicatat di `VISUAL_QA_REPORT.md` serta `report.md`.
