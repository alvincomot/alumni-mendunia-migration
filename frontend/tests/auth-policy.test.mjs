import test from 'node:test'
import assert from 'node:assert/strict'
import { authDestination, canAccess } from '../src/lib/auth-policy.ts'

test('password change gate survives a refreshed session', () => {
  assert.equal(authDestination(null), '/auth/login')
  assert.equal(authDestination({ must_change_password: true }), '/auth/update-password')
  assert.equal(authDestination({ must_change_password: false }), '/dashboard')
})

test('school staff can see only allowed routes, including own detail route shape', () => {
  assert.equal(canAccess('petugas_sekolah', '/dashboard/alumni/00000000-0000-0000-0000-000000000001'), true)
  assert.equal(canAccess('petugas_sekolah', '/dashboard/users'), false)
  assert.equal(canAccess('petugas_sekolah', '/dashboard/reports'), false)
})

test('viewer cannot access administrative modules', () => {
  assert.equal(canAccess('viewer_dinas', '/dashboard/reports'), true)
  assert.equal(canAccess('viewer_dinas', '/dashboard/schools'), false)
  assert.equal(canAccess('viewer_dinas', '/dashboard/monitoring'), false)
})

test('admin can access administration but unknown routes remain denied', () => {
  assert.equal(canAccess('admin_dinas', '/dashboard/users'), true)
  assert.equal(canAccess('admin_dinas', '/dashboard/unknown'), false)
})
