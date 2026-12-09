-- Read-only export from a separately restored PostgreSQL snapshot.
-- Run only after a verified full backup and restore. Redirect stdout to a private file.
-- Auth password hashes and authentication tokens are intentionally excluded.
SELECT jsonb_build_object(
  'auth_users', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', id, 'email', email, 'email_confirmed_at', email_confirmed_at,
      'created_at', created_at, 'updated_at', updated_at)), '[]'::jsonb) FROM auth.users),
  'schools', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.schools t),
  'profiles', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.profiles t),
  'school_auth_accounts', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'school_id', school_id, 'user_id', user_id, 'status', status,
      'resume_status', resume_status, 'email', email,
      'email_verified_at', email_verified_at, 'activated_at', activated_at,
      'last_sent_at', last_sent_at)), '[]'::jsonb) FROM app_private.school_auth_accounts),
  'alumni', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.alumni t),
  'placements', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.placements t),
  'status_histories', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.status_histories t),
  'active_students', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.active_students t),
  'active_student_histories', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.active_student_histories t),
  'audit_logs', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.audit_logs t),
  'app_pageviews_daily', (SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb) FROM public.app_pageviews_daily t)
);
