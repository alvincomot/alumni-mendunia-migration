# Visual QA Report — Alumni Mendunia

Tanggal: 27 November 2026  
Target: frontend React + Vite lokal  
Referensi: `DESIGN.md`, `DESIGN_SYSTEM.md`, `SCREEN_SPECIFICATIONS.md`, dan `design-reference/Screenshot (525).png`

## Status

**Browser visual and interaction QA: PASS.** Tidak ditemukan horizontal page overflow, collision heading/action, teks persisten di bawah 12 px, target interaksi di bawah 24 px, atau console error tak terduga pada matriks mock terisolasi.

**Official RYUX visual scan: NOT VERIFIED.** CLI/binary scanner tidak tersedia di skill folder, workspace, atau PATH. Render Playwright dan inspeksi screenshot adalah bukti tambahan, bukan pengganti scanner resmi.

**Assistive technology: NOT VERIFIED.** Keyboard, focus, semantik, contrast token, dan target size diperiksa, tetapi NVDA/JAWS/VoiceOver, Windows High Contrast, dan zoom browser 200% belum dijalankan.

## Matriks layar dan viewport

Semua layar berikut dirender dan diperiksa pada **320, 390, 768, 1280, 1440, dan 1920 px**:

| Kelompok | Layar |
| --- | --- |
| Akses | Login |
| Overview | Dashboard |
| Alumni | List, detail, create |
| Murid aktif | List, detail, create |
| Administrasi | School management, user management |
| Evidence | Reports |
| Monitoring | Summary, audit log, health |

Pemeriksaan overflow tambahan dashboard juga dijalankan pada 1024 px, yaitu threshold perubahan drawer menjadi rail.

## Interaction dan state coverage

| Area | State/interaksi | Hasil |
| --- | --- | --- |
| Mobile navigation | Open, Escape, focus return, pilih link, route focus | PASS |
| Filter mobile | Collapsed, expanded, `aria-expanded` | PASS |
| Dialog sekolah | Trigger dari disclosure, modal, Escape, disclosure tertutup | PASS |
| Form murid | Step, invalid submit, first-error focus, `aria-invalid` | PASS |
| Conditional placement | Cancel mempertahankan nilai; confirm baru membersihkan | PASS |
| Inline editor | Focus entry dan focus return | PASS |
| Monitoring tabs | ArrowRight, selected/focused tab, panel load | PASS |
| Request flow | Loading → error → retry → populated | PASS |
| Pencarian | Populated → no-results → clear → populated | PASS |
| Permission | Akses ditolak tanpa mutation affordance | PASS |
| Login failure | Alert tampil dan email tetap tersimpan | PASS |
| Tabel laporan | Region berlabel dan keyboard horizontal scroll pada 768 px | PASS |

## Pengukuran visual dan accessibility

| Check | Nilai/hasil |
| --- | --- |
| Body text `#172B43` / putih | 14.35:1 |
| Supporting text `#66788A` / putih | 4.55:1 |
| Primary action putih / `#007B82` | 5.05:1 |
| Control border `#8496A8` / putih | 3.04:1 |
| Persistent text minimum | 12 px, PASS |
| Interactive target floor | 24 px pada audit otomatis; kontrol utama 44 px, PASS |
| Horizontal document overflow | 0–1 px tolerance, PASS |
| Heading/action collision | Tidak ditemukan |
| Ikon | Satu set Lucide; critical action tetap memiliki label |
| Reduced motion | Nonessential animation dinonaktifkan melalui media query |

Rasio di atas adalah pemeriksaan token dan kombinasi utama. Ini bukan klaim bahwa seluruh UI telah diaudit oleh screen reader atau perangkat fisik.

## Inspeksi screenshot

Sampel yang diperiksa secara visual:

- `qa-dashboard-1920.png`: rail, topbar, 3×2 lifecycle metrics, country distribution, ranking, activity, dan student summary.
- `qa-dashboard-mobile.png`: 390 px, dua kolom lifecycle metric, stack panel, tanpa collision/overflow.
- `qa-dashboard-320.png`: satu kolom metric dan kontrol tetap terbaca.
- `qa-alumni-desktop.png` dan `qa-alumni-mobile.png`: table-to-record-summary behavior.
- `qa-monitoring-desktop.png`, `qa-reports-768.png`, dan `qa-schools-dialog-390.png`: panel, keyboard-scroll table, serta overlay mobile.

## Verifikasi perintah

| Perintah | Hasil |
| --- | --- |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `node tests/design-qa.mjs` | PASS pada 320/390/768/1024/1280/1440/1920 |
| `node tests/complete-design-qa.mjs` | PASS, 14 layar × 6 viewport plus interaction/state checks |
| `npm run test:browser` | PASS, 3/3 public/auth navigation checks |
| `node --test tests/auth-policy.test.mjs tests/security-csrf.test.mjs` | PASS, 5/5 policy, password-gate, route, dan CSRF checks |
| `node --test tests/authenticated-browser.test.mjs` | PASS, 5/5: NPSN `00000001`, NPSN `00000002`, admin, viewer, dan parent suite |
| Full sequential authenticated run pertama | Menemukan timeout harness yang terlalu ketat; setelah dinaikkan dari 8/45 detik menjadi 15/90 detik, full rerun PASS |
| `npx --no-install @ryuxdsgn/design-intelligence scan frontend/src --design` | NOT VERIFIED; package `@ryuxdsgn/design-intelligence@2.24.7` tidak terpasang |

Uji authenticated tidak mengubah source backend. Log container menunjukkan endpoint yang diuji merespons; latensi serial auth/pageview pada host Windows membuat timeout awal terlalu ketat.

## Masalah tersisa

1. Jalankan scanner resmi RYUX ketika executable tersedia; hingga saat itu `VISUAL QA` tetap **NOT VERIFIED** pada Delivery Gate.
2. Jalankan NVDA atau screen reader yang digunakan tim, Windows High Contrast, dan zoom 200% sebelum release sign-off.
3. Uji usability dengan petugas sekolah, Admin Dinas, dan Viewer Dinas masih diperlukan untuk menilai kecepatan tugas, bukan hanya correctness UI.

## Batas bukti

- Fixture di `complete-design-qa.mjs` hanya untuk render/test browser dan tidak masuk ke UI produksi.
- Screenshot referensi lama digunakan untuk bahasa visual, bukan sebagai sumber data produk.
- Tidak ada claim tentang jumlah sekolah, negara, alumni, atau murid yang dibuat di luar respons API aktif.
