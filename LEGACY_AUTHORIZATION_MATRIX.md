# Legacy Authorization Matrix

Source: D:/alvien/backups/alumni-mendunia-phase0-20261126-123756. The matrix describes observed server and RLS rules after the ordered local migrations. It is not a live penetration test.

## Shared gate

The dashboard layout calls requireAccess -> getAlumniAccess. It verifies Supabase SSR claims, a matching active profile and recognized role, and blocks must_change_password. School staff additionally require a linked active school; database helper functions also require school_auth_accounts.status = ACTIVE and a matching Auth user for school reads/writes. Missing session redirects to /auth/login; password-change state redirects to /auth/update-password; denied role/profile redirects to /auth/access-denied. Evidence: app/dashboard/layout.tsx; lib/auth/access.ts; lib/alumni/access.ts; supabase/migrations/20261028000200_native_school_self_activation.sql.

Legend: R = read, W = create/update or action, D = delete, X = denied, C = conditional. This table covers authorized application behavior; row ownership is enforced again in RLS.

| Area or operation | petugas_sekolah | admin_dinas | viewer_dinas | Evidence |
| --- | --- | --- | --- | --- |
| Dashboard /dashboard | R own school | R all | R all | app/dashboard/page.tsx; lib/monitoring/data.ts |
| Alumni list/detail | R own school | R all | R all | app/dashboard/alumni/page.tsx; app/dashboard/alumni/[id]/page.tsx; alumni_select RLS |
| Alumni create/identity edit | W own school | X | X | app/dashboard/alumni/actions.ts; app/dashboard/alumni/new/page.tsx; alumni_insert/update RLS |
| Placement create/correct/status | W own school's alumni; guarded current record | X | X | app/dashboard/alumni/actions.ts; status-actions.ts; create_placement_guarded/change_placement_status RPC |
| Status history | R own school's placements | R all | R all | status_histories_select RLS; get_status_histories RPC |
| Active student list/detail/history | R own school | R all | R all | app/dashboard/murid-aktif/page.tsx; [id]/page.tsx; active_students_select RLS |
| Active student create/edit/complete training/delete | W/D own school | X | X | app/dashboard/murid-aktif/actions.ts; active_students policies; delete_active_student RPC |
| School directory | X | R/W | R | app/dashboard/schools/page.tsx; lib/schools/access.ts; schools policies |
| School account details/status | X | R/W | X | app/dashboard/schools/actions.ts; service-role lookup only after admin recheck |
| User management and Dinas invite | X | R/W | X | app/dashboard/users/page.tsx; users/actions.ts; profiles policies |
| Reports and CSV | X | R | R | app/dashboard/reports/page.tsx; reports/export/route.ts |
| System monitoring, audit, health | X | R | X | app/dashboard/monitoring/page.tsx; audit_logs_select; app_pageviews_daily_admin_select |
| Pageview recording | C authenticated active profile, allowed path | C | C | app/api/monitoring/pageview/route.ts; record_app_pageview RPC |
| School activation/recovery request | Public NPSN flow subject to state, IP, DB and provider rate limits | Same public flow | Same public flow | app/auth/login/school-actions.ts; school_* RPCs |
| Password recovery Dinas | Public email flow with generic response/rate limit | Same | Same | app/auth/forgot-password/actions.ts |
| Password change | Verified Auth session and role/context rules | Same | Same | app/auth/update-password/actions.ts; app/auth/update-password/page.tsx |

## Row-level boundaries

- app_private.can_read_school permits active Dinas profiles across schools, or an active School Staff profile for its own active school with ACTIVE school_auth_accounts and must_change_password=false. app_private.can_write_school permits only that qualified staff on its own school. These helpers drive alumni, placements and active student policies. Evidence: supabase/migrations/20261028000200_native_school_self_activation.sql; 20261021000100_initial_schema.sql; 20261112000100_active_students.sql.
- Schools and profiles are editable only by active admins through RLS. Profile administration guard prevents self-demotion/deactivation, invalid school assignment, and removal of the last active Admin Dinas. Evidence: 20261023000200_guard_profile_administration.sql; 20261023000300_guard_last_active_admin.sql.
- Direct client writes to placement status/date/current flags and status_histories are not granted. Guarded RPC and trigger path maintains atomic status history and audit. Direct authenticated grant on active_students excludes school_id, consent timestamp/actor, data_year update and audit metadata. Evidence: 20261021000100_initial_schema.sql; 20261112000100_active_students.sql.
- School lifecycle RPCs are service_role-only; server actions validate NPSN/state and use server-only admin client. Supabase Auth provider limits still apply. Evidence: 20261028000200_native_school_self_activation.sql; 20261114000100_separate_school_recovery_cooldown.sql; app/auth/login/school-actions.ts.

## Route behavior caveats

- /dashboard/schools shows an access-denied component for school staff after its own getSchoolAccess check; this can be an HTTP 200 page containing denial, so an HTTP-only test must inspect content. Evidence: app/dashboard/schools/page.tsx.
- /dashboard/alumni/new similarly returns AlumniAccessDenied for Dinas roles, while /dashboard/murid-aktif/new uses requireAccess([petugas_sekolah]) and redirects denied roles. Evidence: corresponding page.tsx files.
- /dashboard/audit-logs redirects authorized admins to /dashboard/monitoring?tab=audit. /protected redirects to /dashboard. Root and legacy sign-up aliases redirect to login. Evidence: respective page.tsx files.
- A detail UUID belonging to a different school should be inaccessible to staff through explicit school filter/RLS; a missing or invalid UUID resolves notFound. Dinas may read cross-school. Evidence: app/dashboard/alumni/[id]/page.tsx; app/dashboard/murid-aktif/[id]/page.tsx; RLS.
- Do not treat sidebar visibility or redirects as the security boundary; every replacement endpoint must preserve role/row checks and test with valid sessions for all three roles.
