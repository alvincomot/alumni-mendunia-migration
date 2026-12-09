# Legacy UI Inventory

Source: D:/alvien/backups/alumni-mendunia-phase0-20261126-123756. This is a code inventory of the latest snapshot, not a browser screenshot review. No page files or assets were edited.

## Navigation and visual system

- Shared dashboard shell: fixed desktop sidebar, mobile dialog navigation, sticky topbar with alumni search, account identity and logout. Sidebar links vary by role; active route is highlighted. Evidence: app/dashboard/layout.tsx; components/dashboard-sidebar.tsx.
- Sidebar brand image is public/images/smk-bisa-hebat.webp, rendered through next/image at max-width 160px. Shared design palette: navy #17324D, teal #087E8B, light background #F7F9FB, white surfaces, subtle borders and rounded-xl cards. Fonts: Plus Jakarta Sans for headings, Inter for body. Evidence: components/dashboard-sidebar.tsx; DESIGN.md; app/globals.css; app/layout.tsx.
- Root DESIGN.md and design-reference/dashboard, design-reference/login, design-reference/alumni/new exist. They are visual references, not runtime routes. Evidence: design-reference files; DESIGN.md.
- Desktop content uses a persistent authenticated shell with route loading boundaries. Lists use table skeletons, forms use form skeletons, details use detail skeletons, and dashboard/monitoring use dashboard skeletons. Evidence: app/dashboard/layout.tsx; app/dashboard/**/loading.tsx; components/ui/loading/.

## Page map

| Route | Main UI and interactions | State/role notes |
| --- | --- | --- |
| / | Redirect to login | app/page.tsx |
| /auth/login | Two-mode School/Dinas login; School NPSN lookup then password, activation/recovery paths; session check | app/auth/login/page.tsx; components/login-form.tsx |
| /auth/forgot-password | Dinas email recovery form | app/auth/forgot-password/page.tsx |
| /auth/update-password | Verified-session password creation/reset | app/auth/update-password/page.tsx |
| /auth/error | Signed-context School activation/recovery and Dinas invitation/recovery messages; neutral fallback; fragment scrubber | app/auth/error/page.tsx; components/auth/auth-error-fragment-scrubber.tsx |
| /auth/access-denied | Access denied navigation | app/auth/access-denied/page.tsx |
| /auth/sign-up, /auth/sign-up-success | Legacy redirects to login | corresponding page.tsx |
| /protected | Redirect to dashboard | app/protected/page.tsx |
| /dashboard | Role-aware alumni statistics, destination chart, graduation ranking, school ranking, recent status activity; active-student summary for school staff | app/dashboard/page.tsx |
| /dashboard/alumni | Search/filter list, status badges, detail and departure confirmation actions; staff add button | app/dashboard/alumni/page.tsx; components/data/filters.tsx |
| /dashboard/alumni/new | Two-step identity and initial placement form with live summary | app/dashboard/alumni/new/page.tsx; components/alumni/alumni-registration-form.tsx |
| /dashboard/alumni/[id] | Full detail with identity, current placement, inline editors, status actions, historical placements and arrow before/after history | app/dashboard/alumni/[id]/page.tsx; components/alumni/* |
| /dashboard/murid-aktif | 10-row paginated list, search/filter, KPI cards, Dinas distributions; staff add/complete/delete | app/dashboard/murid-aktif/page.tsx; components/active-students/* |
| /dashboard/murid-aktif/new | Two-step student identity and training/placement form with summary | app/dashboard/murid-aktif/new/page.tsx; student-registration-form.tsx |
| /dashboard/murid-aktif/[id] | Full detail identity, program/placement, inline editors for staff, before/after history | app/dashboard/murid-aktif/[id]/page.tsx; student-editor.tsx; student-history.tsx |
| /dashboard/schools | School search/status table, admin add/edit/status/account dialogs; viewer read-only | app/dashboard/schools/page.tsx; components/schools/* |
| /dashboard/users | Profile table, filters, invite and edit dialogs, admin only | app/dashboard/users/page.tsx; components/users/user-dialog.tsx |
| /dashboard/reports | Summary tiles, distributions by school/country/year/sector, paginated detail, CSV export | app/dashboard/reports/page.tsx; components/monitoring/summary.tsx |
| /dashboard/monitoring | Admin tabs: usage, audit log, health; refresh and period filter | app/dashboard/monitoring/page.tsx; components/monitoring/* |
| /dashboard/audit-logs | Redirect to monitoring audit tab | app/dashboard/audit-logs/page.tsx |

The route map contains 21 page files and four separate handlers documented in LEGACY_API_INVENTORY.md. There are no App Router route groups in this snapshot.

## Important interaction details

- Alumni status actions are contextual: confirm departure only from preparation, cancel departure from preparation, complete contract only from active; dates are required for departure/contract completion. Status history is grouped per placement and shows before -> after. Evidence: components/alumni/status-action.tsx; components/alumni/status-history.tsx; lib/alumni/status.ts.
- Active student editor is inline on the full detail page, split between identity and program cards. Table has detail action; staff can complete training from an active-training row through confirmation. Dinas pages remain read-only. Evidence: app/dashboard/murid-aktif/[id]/page.tsx; components/active-students/student-editor.tsx; student-actions.tsx.
- School/user mutations live in dialogs; School form labels the persisted city field as Sudin and restricts options to eleven DKI regions. Evidence: components/schools/school-dialog.tsx; lib/schools/schema.ts; components/users/user-dialog.tsx.
- Report page has a single Unduh CSV action with a separate CSV handler. Monitoring audit detail is a right-side dialog panel, while health reflects only checks that have data sources. Evidence: app/dashboard/reports/page.tsx; components/monitoring/audit-log-detail.tsx; docs/system-monitoring.md.
- Dashboard list page headings are screen-reader-only on several routes, as requested in prior UI work. Detail/new pages keep visible headings. Evidence: app/dashboard/page.tsx; app/dashboard/alumni/page.tsx; app/dashboard/murid-aktif/page.tsx; app/dashboard/alumni/new/page.tsx.

## Loading, error, and empty states

- Loading boundaries exist at dashboard root and the alumni, active-student, schools, users, reports, monitoring and audit route shapes; new/detail alumni and student also have narrow loading.tsx files. Evidence: app/dashboard/**/loading.tsx.
- Error boundaries exist at app root, dashboard root, alumni, active students, schools and monitoring. Record-specific not-found pages exist for alumni and active student details. Evidence: app/error.tsx; app/dashboard/**/error.tsx; app/dashboard/alumni/not-found.tsx; app/dashboard/murid-aktif/not-found.tsx.
- Empty states for no alumni, students, schools, report rows and unavailable monitoring data are rendered after load rather than leaving skeletons. Evidence: app/dashboard/alumni/page.tsx; murid-aktif/page.tsx; schools/page.tsx; reports/page.tsx; monitoring/page.tsx.
- Auth error page uses a neutral fallback when signed context is absent or invalid and clears URL fragments in the browser. Evidence: app/auth/error/page.tsx; components/auth/auth-error-fragment-scrubber.tsx.

## UI migration checks

1. Preserve Indonesian content, role-specific navigation, keyboard focus, the mobile sidebar and full-page detail/edit structure.
2. Preserve the same loading/error/empty semantics; do not show a successful page merely because an auth redirect or access-denied component returns HTTP 200.
3. Preserve the layout's return-to-list URL/filter behavior and pending form values on validation errors. Evidence: docs/mvp-setup.md; lib/alumni/navigation.ts; lib/active-students/navigation.ts.
4. Confirm rendered visual parity in an actual browser later; this inventory is a source audit only.
