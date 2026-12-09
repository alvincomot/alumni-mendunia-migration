import test from 'node:test';
import assert from 'node:assert/strict';
import { validateExport } from './validate-export.mjs';

function emptyExport() {
  return Object.fromEntries([
    'auth_users', 'schools', 'profiles', 'school_auth_accounts', 'alumni',
    'placements', 'status_histories', 'active_students',
    'active_student_histories', 'audit_logs', 'app_pageviews_daily',
  ].map((table) => [table, []]));
}

test('accept empty isolated export without exposing rows', () => {
  const counts = validateExport(emptyExport());
  assert.equal(counts.schools, 0);
});

test('reject NPSN that loses leading zeros', () => {
  const source = emptyExport();
  source.schools.push({ id: 'school-1', npsn: 1 });
  source.school_auth_accounts.push({ school_id: 'school-1', status: 'UNCLAIMED' });
  assert.throws(() => validateExport(source), /invalid NPSN/);
});

test('reject broken student and alumni relationships', () => {
  const source = emptyExport();
  source.alumni.push({ id: 'alumni-1', school_id: 'missing-school' });
  assert.throws(() => validateExport(source), /invalid school_id/);
});

test('reject active school account without linked user', () => {
  const source = emptyExport();
  source.schools.push({ id: 'school-1', npsn: '00000001' });
  source.school_auth_accounts.push({ school_id: 'school-1', status: 'ACTIVE' });
  assert.throws(() => validateExport(source), /active account without user/);
});
