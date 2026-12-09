# Page Replication Matrix

Definisi status:

- `NOT STARTED`: route belum diinventarisasi atau belum ada pekerjaan replikasi.
- `SOURCE AUDITED`: source, komponen, dan dependency telah dipetakan; target belum dibandingkan visual.
- `PORTED`: struktur/styling source telah diadaptasi, belum memiliki bukti visual lengkap.
- `VISUAL TESTED`: sudah dirender dan diperiksa pada viewport yang relevan.
- `VERIFIED`: memiliki screenshot comparison dan pemeriksaan fungsi dalam scope.

| Halaman / state | Source route | Target route | Status | Bukti / catatan |
|---|---|---|---|---|
| Shared dashboard shell | `app/dashboard/layout.tsx` | semua `/dashboard/*` | VISUAL TESTED | Terlihat dalam comparison Detail Alumni pada 320, 390, 768, 1280, 1440. |
| Detail Alumni | `/dashboard/alumni/[id]` | `/dashboard/alumni/:id` | VERIFIED | Source/React/side-by-side/overlay/diff tersedia untuk 5 viewport; loaded state dan API aktual diuji. |
| Data Alumni | `/dashboard/alumni` | `/dashboard/alumni` | SOURCE AUDITED | Aksi list source dipertahankan; visual halaman penuh menunggu fase Data Alumni. |
| Tambah Alumni | `/dashboard/alumni/new` | `/dashboard/alumni/new` | SOURCE AUDITED | Existing target belum dibandingkan dengan source. |
| Edit Alumni | inline pada detail | inline pada detail | PORTED | Editor dan kontrak API tersedia; dialog/form interaction masuk functional test. |
| Dashboard | `/dashboard` | `/dashboard` | SOURCE AUDITED | Shared shell terport; isi dashboard belum direplikasi. |
| Data Murid Aktif | `/dashboard/murid-aktif` | `/dashboard/murid-aktif` | SOURCE AUDITED | Target existing, belum visual comparison. |
| Tambah Murid Aktif | `/dashboard/murid-aktif/new` | `/dashboard/murid-aktif/new` | SOURCE AUDITED | Target existing, belum visual comparison. |
| Detail/Edit Murid Aktif | `/dashboard/murid-aktif/[id]` | `/dashboard/murid-aktif/:id` | SOURCE AUDITED | Target existing, belum visual comparison. |
| Manajemen Sekolah | `/dashboard/schools` | `/dashboard/schools` | SOURCE AUDITED | Admin only; target existing, belum visual comparison. |
| Manajemen Pengguna | `/dashboard/users` | `/dashboard/users` | SOURCE AUDITED | Admin only; target existing, belum visual comparison. |
| Laporan | `/dashboard/reports` | `/dashboard/reports` | SOURCE AUDITED | Dinas roles; export behavior bukan scope perubahan. |
| Monitoring Sistem | `/dashboard/monitoring` | `/dashboard/monitoring` | SOURCE AUDITED | Admin only; target existing, belum visual comparison. |
| Audit Logs | `/dashboard/audit-logs` | belum ada route mandiri | SOURCE AUDITED | Harus diputuskan dari feature parity/backend scope pada fase terkait; tidak dibuat asumsi. |
| Login | `/auth/login` | `/auth/login` | SOURCE AUDITED | Business flow target existing; belum direplikasi visual. |
| Forgot/recovery | `/auth/forgot-password` | route activation/recovery target | SOURCE AUDITED | Route model berbeda; butuh pemetaan flow khusus, bukan perubahan fase ini. |
| Update password | `/auth/update-password` | `/auth/update-password` | SOURCE AUDITED | Belum visual comparison. |
| Sign-up dan sign-up success | `/auth/sign-up`, `/auth/sign-up-success` | tidak ada padanan langsung | SOURCE AUDITED | Jangan ditambahkan tanpa konfirmasi scope dan kontrak Laravel. |
| Access denied | `/auth/access-denied` | state permission inline | SOURCE AUDITED | Target menangani 403 lewat `RequestState`; route khusus belum direplikasi. |
| Error / not found | route-level error dan not-found | `RequestState` / fallback router | SOURCE AUDITED | State Detail Alumni sudah terimplementasi; audit visual state belum lengkap. |

## Fase selesai dalam iterasi ini

1. Audit token, asset, font, route, role navigation, dan keluarga komponen source.
2. Port shared shell.
3. Port Detail Alumni beserta editor/status/history yang terkait.
4. Visual regression Detail Alumni dengan data Laravel aktual.

Halaman lain sengaja tidak dinyatakan `PORTED` atau `VERIFIED` hanya karena implementasi target lama sudah ada.
