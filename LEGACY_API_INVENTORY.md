# Legacy API Inventory

Source: D:/alvien/backups/alumni-mendunia-phase0-20261126-123756. Next.js has four HTTP route handlers; most mutations are Server Actions, with direct Supabase queries or PostgreSQL RPCs. Do not mistake this for a REST API surface.

## HTTP route handlers

| Method and route | Contract and authorization | Source |
| --- | --- | --- |
| GET /auth/callback | Receives PKCE code and signed auth_context; exchanges code for SSR session, verifies user, then redirects to password page or context-aware error; no token values logged | app/auth/callback/route.ts; lib/auth/auth-flow-context.ts |
| GET /auth/confirm | Receives token_hash, OTP type and signed auth_context; verifies via Supabase Auth and SSR session; invite/recovery go to password page, other allowed types to dashboard | app/auth/confirm/route.ts |
| POST /api/monitoring/pageview | JSON path -> allowlist normalization -> active dashboard access -> record_app_pageview RPC; 400 invalid, 401 unauthenticated, 403 denied, 204 accepted/nonfatal DB telemetry failure | app/api/monitoring/pageview/route.ts; lib/system-monitoring/paths.ts |
| GET /dashboard/reports/export | Admin/viewer only; loads RLS-visible report rows and returns Excel-compatible CSV with no-store; 401/403/503 error statuses | app/dashboard/reports/export/route.ts; lib/monitoring/model.ts |

## Server Actions

| Area | Exported actions | Input / side effect | Evidence |
| --- | --- | --- | --- |
| Login | loginWithPassword | Mode school NPSN or Dinas email plus password; app IP limiter and Supabase Auth; verifies claims/profile/school before redirect | app/auth/login/actions.ts; lib/auth/login-schema.ts |
| School self-service auth | lookupSchool, requestSchoolActivation, requestSchoolRecovery | NPSN lookup; per-IP application limiter; per-school DB reservation/cooldown; invite or reset email; bind/cancel transaction; structured retry/failure kind | app/auth/login/school-actions.ts; lib/auth/school-mail-rate-limit.ts |
| Dinas recovery | requestPasswordRecovery | Email format and app rate guard; native Supabase reset email with signed flow context; generic acceptance semantics | app/auth/forgot-password/actions.ts; lib/auth/recovery-rate-limit.ts |
| Password setting | changePassword | Verified session; updateUser password; school activation completion or initial password gate clear via service-only RPC; session handling | app/auth/update-password/actions.ts |
| Alumni | saveAlumni, registerInitialPlacement, registerPlacement, updatePlacementDetails, registerAlumniWithPlacement | Staff-only, school scoped; guarded placement RPC and current-row timestamp checks; revalidation | app/dashboard/alumni/actions.ts; lib/alumni/schema.ts |
| Alumni status | changePlacementStatus | Staff-only, validates allowed transition and date, checks current row, invokes change_placement_status RPC; trigger history/audit | app/dashboard/alumni/status-actions.ts; lib/alumni/status.ts |
| Active students | saveActiveStudent, completeActiveStudentTraining, deleteActiveStudent, getActiveStudentHistory | Staff-only writes; optimistic updated_at on edit/complete; authorized history read for all permitted viewers; DB trigger history/audit | app/dashboard/murid-aktif/actions.ts; lib/active-students/schema.ts |
| Schools | saveSchool, changeSchoolStatus, getSchoolAccountDetails, changeSchoolAccountStatus | Admin mutations; account detail uses admin client only after active-admin recheck; school/linked account separate status | app/dashboard/schools/actions.ts |
| Users | saveUserProfile, inviteUser | Admin profile edit, Dinas invite/recovery; native Supabase Auth invitation and profile insert | app/dashboard/users/actions.ts; lib/users/schema.ts |

Browser-side logout is via Supabase client in components/logout-button.tsx and components/use-another-account.tsx.

## PostgreSQL RPCs invoked by current application

| Purpose | RPC names | Caller evidence | Migration evidence |
| --- | --- | --- | --- |
| School lookup and lifecycle | school_auth_lookup; school_activation_request; school_activation_bind; school_activation_cancel; school_activation_context; complete_school_activation | app/auth/login/school-actions.ts; lib/auth/school-login.ts; lib/auth/school-activation.ts; app/auth/update-password/actions.ts | 20261028000100, 20261028000200, 20261029000100 |
| School recovery | school_recovery_status; school_recovery_request; school_recovery_bind; school_recovery_cancel | app/auth/login/school-actions.ts | 20261114000100 |
| School status batch | get_school_auth_statuses | lib/schools/accounts.ts | 20261116000100 |
| Alumni placements/history | create_placement_guarded; update_current_placement_details; change_placement_status; get_status_history; get_status_histories | app/dashboard/alumni/actions.ts; status-actions.ts; lib/alumni/history.ts | 20261021000100; 20261023000100; 20261105000200; 20261116000100 |
| Active students | get_active_student_overview; delete_active_student; get_active_student_history | lib/active-students/data.ts; app/dashboard/murid-aktif/actions.ts | 20261112000100; 20261113000100; 20261116000100; 20261116000200 |
| Monitoring | record_app_pageview; get_system_monitoring_summary | app/api/monitoring/pageview/route.ts; lib/system-monitoring/data.ts | 20261109000100 |
| Password gate | complete_initial_password_change | app/auth/update-password/actions.ts | 20261026000100 |

The source also defines historical SQL RPCs such as provision_school_profile, begin/finish_school_password_reissue, and the retired custom-token school_auth_* set. They are not current app call paths. Evidence: 20261026000100, 20261027000100, 20261028000100, 20261028000200 migrations.

## External API use and error semantics

- Supabase Auth: signInWithPassword, getClaims/getUser, exchangeCodeForSession, verifyOtp, updateUser, resetPasswordForEmail, admin.inviteUserByEmail, admin.getUserById, admin.updateUserById, signOut. Evidence: app/auth and app/dashboard/users/actions.ts.
- Native invite/recovery initiation is an external side effect; a provider accepted email followed by bind failure cannot be rolled back by an ordinary DB transaction. Preserve idempotency, reservation expiry, and explicit retry handling when replacing the backend. Evidence: app/auth/login/school-actions.ts.
- Per-IP login and recovery guards are instance-local Maps. School mail limiter is also instance-local, while the per-NPSN school cooldown/reservation is persistent in PostgreSQL; provider limits remain external. A new multi-instance backend needs deliberate shared abuse controls. Evidence: lib/auth/login-rate-limit.ts; lib/auth/recovery-rate-limit.ts; lib/auth/school-mail-rate-limit.ts; school_auth_accounts migrations.
- app/api/monitoring/pageview returns 204 even when record_app_pageview fails; this prevents telemetry from breaking operational pages, but does not prove ingestion succeeded. Evidence: route.ts.
