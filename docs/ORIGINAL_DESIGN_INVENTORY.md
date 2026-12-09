# Original Design Inventory

Tanggal audit: 27 November 2026  
Source of truth: `D:\alvien\project\alumni-mendunia\alumni-mendunia`  
Target: `D:\alvien\project\alumni-mendunia-migration\frontend`

## Baseline dan batas audit

- Source Next.js terverifikasi pada branch `feat/stitch-dashboard-redesign`, commit `bbb4b4c`, worktree bersih.
- `HEAD...origin/main` menunjukkan source branch tertinggal 8 commit dan memiliki 1 commit yang tidak ada di `origin/main`. Tidak ada metadata deployment yang cukup untuk membuktikan branch production.
- Sesuai brief, source code pada branch aktif tetap menjadi design source of truth. Screenshot production hanya menjadi referensi sekunder.
- Source Next.js diperlakukan read-only. Seluruh perubahan ada di target React + Vite.
- Target belum memiliki commit Git awal; checkpoint berbasis hash disimpan di `docs/REPLICATION_CHECKPOINT.md`.

## Teknologi desain asli

| Bagian | Temuan teramati | Sumber |
|---|---|---|
| Framework | Next.js, React 19 | `package.json` |
| Styling | Tailwind CSS 3.4 dan CSS variables | `tailwind.config.ts`, `app/globals.css` |
| UI primitives | Radix Dialog, Label, Popover, Slot, Toast | `package.json`, `components/ui/*` |
| Icons | `DashboardIcon` SVG khusus untuk shell/detail; Lucide pada komponen lain | `components/dashboard-icon.tsx`, `package.json` |
| Fonts | Inter untuk body; Plus Jakarta Sans untuk heading | `app/layout.tsx`, `tailwind.config.ts` |
| Assets | Logo `smk-bisa-hebat.webp`; favicon `smk-bisa-hebat-icon.webp` | `public/images/*` |
| Locale | Bahasa Indonesia; tanggal Indonesia; riwayat waktu WIB | page dan helper source |

Hash SHA-256 logo source dan target sama: `A155731F1AAD3344A6813426E07966867819AD65B9890A75DB4BD404A759DB97`.

## Tokens asli

Nilai berikut dibaca dari `app/globals.css`; nilai hex adalah ekuivalen untuk pemetaan target.

| Role | CSS source | Target ekuivalen |
|---|---|---|
| Background/canvas | `210 33.33% 97.65%` | `#F7F9FB` |
| Foreground | `204 9.09% 10.78%` | `#191C1E` |
| Card/popover | `0 0% 100%` | `#FFFFFF` |
| Primary/navy | `210 54% 19.61%` | `#17324D` |
| Accent/ring | `185.95 89.12% 28.82%` | `#087E8B` |
| Destructive | `0 75.47% 41.57%` | `#BA1A1A` |
| Secondary/muted surface | `210 18.18% 95.69%` | permukaan abu-biru muda |
| Border | `214.29 31.82% 91.37%` | garis abu-biru muda |
| Input border | `212.73 26.83% 83.92%` | garis input lebih kuat |
| Base radius | `0.5rem` | 8 px |

## Typography asli

| Style | Family | Size / line-height | Weight |
|---|---|---|---|
| Body | Inter | 14 / 24 px | 400 |
| Form control | Inter | 16 px mobile, 14 px mulai `md` | 400 |
| Page title | Plus Jakarta Sans | 24 / 32 px | 700 |
| Section title | Plus Jakarta Sans | 18 / 28 px | 600 |
| Card title | Plus Jakarta Sans | 16 / 24 px | 600 |
| Supporting/label | Inter | 13 / 20 px | 400–500 |
| Meta | Inter | 12 / 20 px | 400 |
| Stat | Inter | 28 / 36 px; 32 / 40 px mulai `sm` | 700 |

## Layout dan responsive behavior

- Breakpoints mengikuti default Tailwind: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536 px.
- Sidebar desktop: fixed, 288 px (`w-72`), putih, border kanan, padding horizontal 16 px dan vertikal 24 px.
- Header: sticky, tinggi 64 px, border bawah, padding 16 px mobile dan 24 px mulai `sm`.
- Konten: padding 16/20 px mobile; 24 px mulai `sm`.
- Desktop memakai body fixed dan area konten scroll sendiri mulai 1024 px.
- Mobile menyembunyikan sidebar dan memakai drawer selebar 288 px, maksimum `100vw - 32px`.
- Search header maksimum 384 px dan selalu mempertahankan target sentuh 44 px.
- Detail Alumni: satu kolom pada mobile; identitas menjadi 3 kolom mulai 768 px; detail penempatan 2 kolom mulai 768 px dan 3 kolom mulai 1280 px.
- Kartu menggunakan border dan background putih tanpa shadow dekoratif. Shadow dipakai untuk overlay/dialog sesuai primitive.

## Shared shell

Navigation berdasarkan source `components/dashboard-sidebar.tsx`:

| Role | Menu |
|---|---|
| `petugas_sekolah` | Dashboard, Data Alumni, Data Murid Aktif |
| `viewer_dinas` | Dashboard, Data Alumni, Data Murid Aktif, Laporan |
| `admin_dinas` | Dashboard, Data Alumni, Data Murid Aktif, Manajemen Sekolah, Manajemen Pengguna, Laporan, Monitoring Sistem |

Pola aktif: navy solid, teks putih, radius 8 px. Item tidak aktif memakai muted foreground dan surface sekunder saat hover. Logo asli dipertahankan; footer berbunyi “Dinas Pendidikan / Provinsi DKI Jakarta”.

## Inventaris route asli

### Auth

- `/auth/login`
- `/auth/forgot-password`
- `/auth/update-password`
- `/auth/sign-up`
- `/auth/sign-up-success`
- `/auth/access-denied`
- `/auth/error`

### Dashboard

- `/dashboard`
- `/dashboard/alumni`
- `/dashboard/alumni/new`
- `/dashboard/alumni/[id]`
- `/dashboard/murid-aktif`
- `/dashboard/murid-aktif/new`
- `/dashboard/murid-aktif/[id]`
- `/dashboard/schools`
- `/dashboard/users`
- `/dashboard/reports`
- `/dashboard/monitoring`
- `/dashboard/audit-logs`
- error, loading, dan not-found states pada kelompok route yang menyediakannya.

## Keluarga komponen asli

- Alumni: form, registration, country combobox, placement form/editor, status action, status history, page frame.
- Murid aktif: summary, filters, editor, registration, actions, history.
- Data: filters, pagination, report table.
- Management: school dialogs/account state/row actions; user dialog.
- Monitoring: filters, summary, distribution, charts, ranking, audit log, health, usage, tabs.
- UI state: page/table/form/detail/chart skeleton, loading indicator, toast, dialog, popover, input, label, button.

## Detail Alumni: struktur source of truth

Urutan pada `app/dashboard/alumni/[id]/page.tsx`:

1. Navigasi kembali dan, bila dapat menulis, “Tambah alumni lain”.
2. Nama alumni dan subtitle “Detail alumni”.
3. Kartu Identitas alumni: sekolah, tahun kelulusan, jurusan, edit identitas.
4. Kartu Kondisi penempatan saat ini: badge status dan field berdasarkan status/data yang tersedia.
5. Aksi status yang kontekstual dan edit penempatan.
6. Kartu Riwayat Status, dikelompokkan per placement, dari penempatan saat ini hingga terdahulu.
7. Empty/loading/error/permission mengikuti state API dan akses aktual; tidak ada data dummy.

## Interaction dan state asli

- Semua aksi status meminta konfirmasi dan mencatat perubahan ke riwayat.
- Pada daftar, status `persiapan_berangkat` menyediakan “Konfirmasi Berangkat”.
- Pada detail, status yang sama menyediakan “Batalkan Keberangkatan”; `aktif_bekerja` menyediakan “Selesaikan Kontrak”.
- Edit identitas dan penempatan dilakukan inline pada detail.
- Loading memakai skeleton spesifik konteks; error route memiliki jalan kembali atau retry; akses ditentukan role/server access.
- Focus-visible memakai ring accent; skip link tersedia; target kontrol utama minimum 44 px.

## Unknowns yang tetap terbuka

- Branch/commit yang persis dipakai production belum dapat diverifikasi.
- Screenshot production yang tersedia tidak identik dengan branch aktif. Untuk port fase ini, source aktif dipakai karena merupakan prioritas nomor satu dalam brief.
- Audit ini menginventarisasi seluruh route dan keluarga komponen. Ekstraksi kelas dan visual mendalam baru diselesaikan untuk shared shell dan Detail Alumni sesuai fase implementasi yang diminta.
