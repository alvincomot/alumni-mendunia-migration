# Component Mapping — Next.js ke React + Vite

Status pada dokumen ini menilai pekerjaan replikasi, bukan sekadar keberadaan komponen lama di target.

| Area | Source Next.js | Target React + Vite | Status | Catatan adaptasi |
|---|---|---|---|---|
| Dashboard shell | `app/dashboard/layout.tsx` | `src/App.tsx` (`DashboardShell`) | VISUAL TESTED | Next server layout menjadi React Router outlet; ukuran dan struktur visual dipertahankan. |
| Sidebar | `components/dashboard-sidebar.tsx` | `src/App.tsx`, `src/index.css` | VISUAL TESTED | Role-based menu tetap memakai role API Laravel. |
| Custom icons | `components/dashboard-icon.tsx` | `src/components/dashboard-icon.tsx` | PORTED | Path SVG dipindahkan langsung; tidak diganti icon generik. |
| Global tokens | `app/globals.css`, `tailwind.config.ts` | `src/index.css` | PORTED | Font, warna, radius, shell spacing, dan breakpoint dipetakan. |
| Header search/account/logout | `app/dashboard/layout.tsx`, `components/logout-button.tsx` | `src/App.tsx` | VISUAL TESTED | Search tetap mengarah ke daftar alumni; API logout Laravel dipertahankan. |
| Mobile navigation | `components/dashboard-sidebar.tsx` | Radix Dialog pada `src/App.tsx` | VISUAL TESTED | Trigger fixed, spacer 44 px, drawer, focus management melalui Radix. |
| Alumni detail page | `app/dashboard/alumni/[id]/page.tsx` | `src/pages/records.tsx` (`AlumniDetail`) | VERIFIED | Data berasal dari `/api/alumni/:id`; urutan dan grouping source dipertahankan. |
| Alumni identity editor | `components/alumni/alumni-form.tsx` | `src/pages/alumni-actions.tsx` | PORTED | Server action menjadi Laravel API; editor tetap inline. |
| Placement editor | `components/alumni/placement-editor.tsx` | `src/pages/alumni-actions.tsx` | PORTED | Kontrak API/validasi existing dipertahankan. |
| Placement creation | `components/alumni/placement-form.tsx` | `src/pages/alumni-form.tsx` | PORTED | Mendukung penempatan awal dan berikutnya dengan optimistic concurrency existing. |
| Status action | `components/alumni/status-action.tsx` | `src/pages/alumni-actions.tsx` | PORTED | Context list/detail dan transisi yang tersedia tetap mengikuti source/API. |
| Status history | `components/alumni/status-history.tsx` | `src/pages/records.tsx` | VERIFIED | Grouping berdasarkan placement dan urutan kronologis dari API aktual. |
| Detail loading | `app/dashboard/alumni/[id]/loading.tsx` | `DataSkeleton` | PORTED | State sudah tersedia; visual fixture utama menguji state loaded. |
| Error/permission/not found | route error/not-found source | `RequestError` / `RequestState` | PORTED | Pesan dan retry mengikuti respons aktual 401/403/404/5xx. |
| Alumni list | `app/dashboard/alumni/page.tsx` | `src/pages/records.tsx` | SOURCE AUDITED | Aksi “Konfirmasi Berangkat” dipulihkan secara frontend-only dengan lazy detail fetch; replikasi visual halaman penuh masuk fase berikut. |
| Alumni create | `app/dashboard/alumni/new/page.tsx` | `src/pages/alumni-form.tsx` | SOURCE AUDITED | Target berfungsi, tetapi belum direplikasi/visual-tested terhadap source. |
| Dashboard content | `app/dashboard/page.tsx`, `components/dashboard-panel.tsx` | `src/pages/dashboard.tsx` | SOURCE AUDITED | Shared shell sudah berubah; komposisi dashboard belum menjadi scope fase ini. |
| Murid aktif | `app/dashboard/murid-aktif/**`, `components/active-students/**` | `src/pages/records.tsx`, `student-form.tsx` | SOURCE AUDITED | Belum direplikasi page-by-page. |
| Sekolah | `app/dashboard/schools/**`, `components/schools/**` | `src/pages/schools.tsx` | SOURCE AUDITED | Belum direplikasi page-by-page. |
| Pengguna | `app/dashboard/users/**`, `components/users/**` | `src/pages/users.tsx` | SOURCE AUDITED | Belum direplikasi page-by-page. |
| Laporan | `app/dashboard/reports/**`, `components/data/report-table.tsx` | `src/pages/reports.tsx` | SOURCE AUDITED | Belum direplikasi page-by-page. |
| Monitoring/audit | `app/dashboard/monitoring/**`, `audit-logs/**` | `src/pages/monitoring.tsx` | SOURCE AUDITED | Audit logs source belum memiliki route target tersendiri. |
| Authentication | `app/auth/**`, auth components | auth flow di `src/App.tsx` | SOURCE AUDITED | Business flow target dipertahankan; replikasi visual belum dilakukan. |

## Komponen baru yang memang diperlukan

- `DashboardIcon`: port langsung dari source untuk menghindari substitusi visual.
- `AlumniListStatusAction`: adapter React untuk mengambil placement ID dari detail API saat aksi list dibuka. Ini diperlukan karena response list Laravel tidak mengandung `placement_id`; backend tidak diubah.
- Fixture visual source di `tests/fixtures/original-detail`: harness pengujian, bukan komponen produk.

Tidak ada design pattern baru yang ditambahkan untuk fase shared shell dan Detail Alumni.
