# Legacy Database Schema

Source: all 19 ordered SQL files in D:/alvien/backups/alumni-mendunia-phase0-20261126-123756/supabase/migrations. This is the expected final local schema after all files are applied in order. Live target schema and Supabase migration history were not queried in this audit.

## Relations

| Relation | Key columns and constraints | Source |
| --- | --- | --- |
| public.schools | id UUID PK; npsn VARCHAR(8) unique and exactly eight digits; name; city; is_active; created_at | 20261021000100_initial_schema.sql |
| public.profiles | user_id PK/FK auth.users; full_name; role in admin_dinas, viewer_dinas, petugas_sekolah; school_id required only for school staff; is_active; must_change_password; created_at; partial unique index permits one active staff account per school | 20261021000100_initial_schema.sql; 20261026000100_secure_school_account_provisioning.sql |
| public.alumni | id UUID PK; school_id FK; full_name; graduation_year 1990-2100; major; created_at/updated_at | 20261021000100_initial_schema.sql |
| public.placements | id PK; alumni_id FK; destination_country; nullable work_sector, company_name, planned_departure, actual_departure, employment_start, contract_end_date; status in four lifecycle states; is_current; created_at/updated_at; later nullable placement_secured and placement_provider_name. Partial unique index gives at most one current placement per alumnus | 20261021000100_initial_schema.sql; 20261105000100_initial_placement_state.sql |
| public.status_histories | id PK; placement_id FK; old_status nullable; new_status; changed_by FK; note; changed_at. Trigger writes on placement create/status update | 20261021000100_initial_schema.sql |
| public.audit_logs | id PK; actor_id FK nullable; action INSERT/UPDATE/DELETE; entity_type; entity_id; occurred_at; later nullable school_id and active_students entity type | 20261021000100_initial_schema.sql; 20261112000100_active_students.sql |
| public.active_students | id PK; school_id FK; identity, grade 10-13, KJP flag, immutable parental consent proof, training status, provider, conditional placement country/date, immutable data_year, actor and timestamps. Later NOT VALID constraints require non-null KJP/provider for future writes | 20261112000100_active_students.sql; 20261113000100_require_active_student_fields_and_fix_history.sql |
| public.active_student_histories | id PK; student_id FK ON DELETE CASCADE; school_id; change_type; old/new value; changed_by/time. Tracks selected training/provider/placement changes, not every identity field | 20261112000100_active_students.sql |
| public.app_pageviews_daily | composite PK(day,path); view_count; updated_at. Restricted normalized path allowlist and admin-only SELECT RLS; per-day aggregates retain no visitor identity | 20261109000100_system_monitoring.sql; 20261112000100_active_students.sql |
| app_private.school_auth_accounts | school_id PK; Auth user link, account status UNCLAIMED/PENDING_ACTIVATION/ACTIVE/SUSPENDED, email, lifecycle timestamps; activation reservation/request/expiry/fingerprint; separate recovery sent/reservation fields | 20261028000100_school_account_lifecycle.sql; 20261028000200_native_school_self_activation.sql; 20261029000100_harden_school_activation_completion.sql; 20261114000100_separate_school_recovery_cooldown.sql |
| app_private.school_auth_tokens | legacy hashed activation/reset token table retained structurally, but custom-token public RPCs were removed when native Supabase invitation was introduced | 20261028000100_school_account_lifecycle.sql; 20261028000200_native_school_self_activation.sql |
| app_private.school_password_reissues | legacy reissue request table keyed by Auth user, request_id unique, actor and started_at | 20261027000100_school_password_reissuance.sql |

## Relationships and invariants

- schools -> alumni -> placements -> status_histories; one current placement maximum per alumni. Placement state and permitted dates are enforced by CHECKs, guarded RPCs and triggers. 20261105000100 adds placement_secured as three-valued data: true, false, NULL unknown legacy. The legacy company_name is not the same field as placement_provider_name. Evidence: 20261021000100_initial_schema.sql; 20261105000100_initial_placement_state.sql; docs/initial-placement-state.md.
- schools -> active_students -> active_student_histories. Deleting a student cascades its histories by design; a dedicated RPC authorizes deletion, while audit_logs retains a minimal deletion event. Other alumni/placement history FKs use RESTRICT. Evidence: 20261112000100_active_students.sql.
- School activation and recovery reservations lock the account row. Activation uses last_sent_at; recovery uses recovery_last_sent_at after 20261114000100. Recovery's stale operation clears after five minutes; successful bind sets a 60-second school cooldown. Evidence: 20261114000100_separate_school_recovery_cooldown.sql; 20261028000200_native_school_self_activation.sql.
- All six initial public tables, active_student tables and app_pageviews_daily have RLS enabled. Base public table grants are column-restricted; authenticated reads are filtered by policies and helper functions. Service-only School lifecycle RPCs revoke PUBLIC/anon/authenticated EXECUTE. Evidence: 20261021000100_initial_schema.sql; 20261112000100_active_students.sql; 20261114000100_separate_school_recovery_cooldown.sql.
- Current app uses batch reads from 20261116000100: get_status_histories, get_school_auth_statuses, and get_active_student_overview. 20261116000200 removes per-school monitoring rows from the overview payload without dropping student data. Evidence: both 20261116 migrations.

## Migration sequence and compatibility markers

1. 20261021000100 initial schema.
2. 20261023000100 guarded placement registration.
3. 20261023000200 profile administration guard.
4. 20261023000300 last-active-admin guard.
5. 20261026000100 school account provisioning/password flag.
6. 20261027000100 school password reissuance.
7. 20261028000100 school account lifecycle.
8. 20261028000200 native self-activation and custom-token RPC retirement.
9. 20261029000100 activation completion hardening.
10. 20261105000100 initial placement state.
11. 20261105000200 placement edit RPC.
12. 20261106000100 preserve planned departure on edit.
13. 20261106000200 require contract end date.
14. 20261109000100 system monitoring.
15. 20261112000100 active students.
16. 20261113000100 require student KJP/provider and fix history.
17. 20261114000100 separate recovery cooldown.
18. 20261116000100 batch reads.
19. 20261116000200 remove school monitoring aggregate.

## Items to verify before rebuilding or applying

- Compare actual target migration history and schema. Local SQL existence is not proof of application to hosted or the new database.
- Do not rename city to sudin silently: UI uses Sudin options but database and existing queries still use city. Evidence: lib/schools/schema.ts; app/dashboard/schools/actions.ts.
- NOT VALID checks added in 20261113000100 allow historical nullable KJP/provider rows to remain until explicitly validated; a new ORM model must allow reading those rows while requiring values on new writes.
- School token/reissue tables remain historical schema. Determine retention and cleanup only after migration review; current native activation must not be replaced with custom token issuance.
- Confirm all SECURITY DEFINER function grants/search_path, trigger behavior, and RLS with database integration tests; never infer permissions from page UI alone.
