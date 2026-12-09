# Legacy Feature Inventory

Source: read-only snapshot at D:/alvien/backups/alumni-mendunia-phase0-20261126-123756. This inventory describes the code and ordered local migrations, not verified live behavior. No source or hosted state was changed.

## Scope and route count

The snapshot contains 21 app/page.tsx files and four app/route.ts handlers. No page lives in an App Router route-group folder. Root, sign-up aliases, protected, and audit-logs contain redirects; they are routes but not independent workflows. Evidence: app/page.tsx, app/auth/sign-up/page.tsx, app/auth/sign-up-success/page.tsx, app/protected/page.tsx, app/dashboard/audit-logs/page.tsx. The prior k6 manifest's 20-page count is therefore not the raw page-file count.

| Feature | Current behavior | Evidence |
| --- | --- | --- |
| School login | NPSN lookup, password login, School identity display, active-account checks, password change gate | app/auth/login/page.tsx; app/auth/login/school-actions.ts; app/auth/login/actions.ts; lib/auth/school-login.ts; lib/alumni/access.ts |
| School account activation | UNCLAIMED/PENDING_ACTIVATION native Supabase invitation or reset link, reservation/bind/cancel RPC, school and IP cooldowns | app/auth/login/school-actions.ts; lib/auth/school-auth.ts; supabase/migrations/20261028000200_native_school_self_activation.sql |
| School password recovery | ACTIVE account uses separate recovery request/status/bind/cancel RPC and native Auth reset email | app/auth/login/school-actions.ts; supabase/migrations/20261114000100_separate_school_recovery_cooldown.sql |
| Dinas invite and recovery | Admin invites Dinas identity through Supabase Auth; email recovery uses resetPasswordForEmail | app/dashboard/users/actions.ts; app/auth/forgot-password/actions.ts; lib/users/admin.ts |
| Email callbacks and password creation | Signed auth-flow context; PKCE callback and token_hash OTP confirmation; verified session required before password update | app/auth/callback/route.ts; app/auth/confirm/route.ts; app/auth/update-password/actions.ts; lib/auth/auth-flow-context.ts |
| Dashboard | Role-aware alumni KPIs, country distribution, graduation-year and school ranking, recent status activity; school dashboard has active-student panel | app/dashboard/page.tsx; lib/monitoring/data.ts; components/active-students/dashboard-summary.tsx |
| Alumni | School-scoped registration, edit identity, initial and successor placement, current placement correction, detail and status history | app/dashboard/alumni/actions.ts; app/dashboard/alumni/page.tsx; app/dashboard/alumni/new/page.tsx; app/dashboard/alumni/[id]/page.tsx |
| Placement transitions | Preparation -> active with actual departure; active -> completed with contract end; preparation -> cancelled. Terminal statuses can precede a guarded new placement. DB triggers record history/audit | lib/alumni/status.ts; app/dashboard/alumni/status-actions.ts; supabase/migrations/20261106000200_require_contract_end_date_on_completion.sql |
| Active students | School-owned student records, two-step create, inline edit on full detail page, complete training action, delete, history, Dinas cross-school read-only view | app/dashboard/murid-aktif/actions.ts; app/dashboard/murid-aktif/[id]/page.tsx; components/active-students/student-registration-form.tsx; docs/active-students.md |
| Schools | Admin create/edit/status, account details/status; viewer read-only; school area labelled Sudin | app/dashboard/schools/page.tsx; app/dashboard/schools/actions.ts; lib/schools/schema.ts |
| Users | Admin-only profile editing and Dinas invitations; school self-activation is separate | app/dashboard/users/page.tsx; app/dashboard/users/actions.ts; lib/users/schema.ts |
| Reports | Admin/viewer summaries, distributions, paginated alumni detail and Excel-compatible CSV download | app/dashboard/reports/page.tsx; app/dashboard/reports/export/route.ts; lib/monitoring/model.ts |
| System monitoring | Admin-only usage, audit, health tabs; normalized aggregate pageviews and recent activity | app/dashboard/monitoring/page.tsx; app/api/monitoring/pageview/route.ts; docs/system-monitoring.md |
| Performance checks | k6 route discovery, isolated test sessions, smoke/spike/report scripts | tests/performance/discover-routes.mjs; tests/performance/all-pages.js; package.json |

## Business and persistence constraints

- School staff may write only their active school's data. Admin and viewer Dinas read across schools; neither has alumni/student write access through the UI. Evidence: lib/alumni/access.ts, app/dashboard/alumni/actions.ts, app/dashboard/murid-aktif/actions.ts, app_private.can_read_school/can_write_school in supabase/migrations/20261028000200_native_school_self_activation.sql.
- A new alumni can be saved with a placement; the legacy UI preserves identity if placement registration fails and uses guarded placement registration with expected current ID. Evidence: app/dashboard/alumni/actions.ts, docs/mvp-setup.md, supabase/migrations/20261023000100_guard_placement_registration.sql.
- Active student placement status BELUM clears country/date, SUDAH requires both. KJP status and provider name are required on new writes after the 20261113000100 migration, whereas placement country/date remain conditional. Evidence: lib/active-students/schema.ts; supabase/migrations/20261112000100_active_students.sql; supabase/migrations/20261113000100_require_active_student_fields_and_fix_history.sql.
- Data are prototype/fictional per AGENTS.md. No student-to-alumni automatic conversion exists. Evidence: docs/active-students.md.

## Migration-relevant discrepancies

1. docs/mvp-setup.md explicitly says formal SRS, activity diagrams, and ERD are absent from docs. Treat migrations and current code as observed behavior, and confirm business scope with owners before broad redesign.
2. The UI calls the school area Sudin, but the persisted column is schools.city; saveSchool maps sudin -> city. Evidence: lib/schools/schema.ts; app/dashboard/schools/actions.ts; initial_schema.sql.
3. app_private.school_auth_tokens was introduced for a custom-token lifecycle, while native activation migration drops the custom-token public RPCs. Do not revive old token flows during migration. Evidence: 20261028000100_school_account_lifecycle.sql; 20261028000200_native_school_self_activation.sql.
4. Not all written docs reflect the latest migration state; for example docs/mvp-setup.md describes the native activation migration as pending, while later docs claim other migrations were applied. Verify the target database migration history independently before deploy.
