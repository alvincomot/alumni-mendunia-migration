import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const requiredTables = [
  'auth_users', 'schools', 'profiles', 'school_auth_accounts', 'alumni',
  'placements', 'status_histories', 'active_students',
  'active_student_histories', 'audit_logs', 'app_pageviews_daily',
];

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function indexRows(rows, field, table) {
  const index = new Map();
  for (const row of rows) {
    ensure(row && typeof row === 'object' && !Array.isArray(row), `${table}: row is not an object`);
    const key = row[field];
    ensure(typeof key === 'string' && key.length > 0, `${table}: missing ${field}`);
    ensure(!index.has(key), `${table}: duplicate ${field}`);
    index.set(key, row);
  }
  return index;
}

function foreignKey(rows, field, parent, table, nullable = false) {
  for (const row of rows) {
    if (nullable && row[field] == null) continue;
    ensure(parent.has(row[field]), `${table}: invalid ${field}`);
  }
}

export function validateExport(data) {
  for (const table of requiredTables) {
    ensure(Array.isArray(data[table]), `${table}: expected JSON array`);
  }
  const users = indexRows(data.auth_users, 'id', 'auth_users');
  const schools = indexRows(data.schools, 'id', 'schools');
  const profiles = indexRows(data.profiles, 'user_id', 'profiles');
  const accounts = indexRows(data.school_auth_accounts, 'school_id', 'school_auth_accounts');
  const alumni = indexRows(data.alumni, 'id', 'alumni');
  const placements = indexRows(data.placements, 'id', 'placements');
  const students = indexRows(data.active_students, 'id', 'active_students');

  const emailIndex = new Set();
  for (const row of data.auth_users) {
    ensure(typeof row.email === 'string' && row.email.includes('@'), 'auth_users: invalid email');
    const email = row.email.trim().toLowerCase();
    ensure(!emailIndex.has(email), 'auth_users: duplicate normalized email');
    emailIndex.add(email);
  }
  const npsnIndex = new Set();
  for (const school of data.schools) {
    ensure(typeof school.npsn === 'string' && /^[0-9]{8}$/.test(school.npsn), 'schools: invalid NPSN');
    ensure(!npsnIndex.has(school.npsn), 'schools: duplicate NPSN');
    npsnIndex.add(school.npsn);
    ensure(accounts.has(school.id), 'schools: missing school_auth_accounts row');
  }

  foreignKey(data.profiles, 'user_id', users, 'profiles');
  foreignKey(data.profiles, 'school_id', schools, 'profiles', true);
  foreignKey(data.school_auth_accounts, 'school_id', schools, 'school_auth_accounts');
  foreignKey(data.school_auth_accounts, 'user_id', users, 'school_auth_accounts', true);
  foreignKey(data.alumni, 'school_id', schools, 'alumni');
  foreignKey(data.placements, 'alumni_id', alumni, 'placements');
  foreignKey(data.status_histories, 'placement_id', placements, 'status_histories');
  foreignKey(data.status_histories, 'changed_by', profiles, 'status_histories', true);
  foreignKey(data.active_students, 'school_id', schools, 'active_students');
  foreignKey(data.active_students, 'created_by', profiles, 'active_students');
  foreignKey(data.active_students, 'updated_by', profiles, 'active_students');
  foreignKey(data.active_student_histories, 'student_id', students, 'active_student_histories');
  foreignKey(data.active_student_histories, 'school_id', schools, 'active_student_histories');
  foreignKey(data.audit_logs, 'actor_id', profiles, 'audit_logs', true);
  foreignKey(data.audit_logs, 'school_id', schools, 'audit_logs', true);

  for (const row of data.profiles) {
    ensure(['admin_dinas', 'viewer_dinas', 'petugas_sekolah'].includes(row.role), 'profiles: invalid role');
    ensure((row.role === 'petugas_sekolah') === (row.school_id != null), 'profiles: role-school mismatch');
  }
  for (const row of data.school_auth_accounts) {
    ensure(['UNCLAIMED', 'PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED'].includes(row.status), 'school_auth_accounts: invalid status');
    if (row.status === 'ACTIVE') ensure(row.user_id != null, 'school_auth_accounts: active account without user');
  }
  for (const row of data.placements) {
    ensure(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'].includes(row.status), 'placements: invalid status');
  }
  for (const row of data.active_students) {
    ensure(['belum_pelatihan', 'aktif_pelatihan', 'selesai_pelatihan'].includes(row.training_status), 'active_students: invalid training status');
    ensure(['belum', 'sudah'].includes(row.placement_status), 'active_students: invalid placement status');
  }
  return Object.fromEntries(requiredTables.map((table) => [table, data[table].length]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node migration-scripts/validate-export.mjs <private-export.json>');
    process.exitCode = 2;
  } else {
    try {
      const source = await readFile(resolve(file));
      const data = JSON.parse(source.toString('utf8'));
      console.log(JSON.stringify({ valid: true, sha256: createHash('sha256').update(source).digest('hex'), counts: validateExport(data) }, null, 2));
    } catch (error) {
      console.error(`Export invalid: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
