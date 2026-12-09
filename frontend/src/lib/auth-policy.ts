import type { Role } from './api'

const allowedPaths: Record<Role, readonly string[]> = {
  petugas_sekolah: ['/dashboard', '/dashboard/alumni', '/dashboard/murid-aktif'],
  admin_dinas: ['/dashboard', '/dashboard/alumni', '/dashboard/murid-aktif', '/dashboard/schools', '/dashboard/users', '/dashboard/reports', '/dashboard/monitoring'],
  viewer_dinas: ['/dashboard', '/dashboard/alumni', '/dashboard/murid-aktif', '/dashboard/reports'],
}

export function canAccess(role: Role, path: string): boolean {
  return allowedPaths[role].some(allowed => path === allowed || (allowed !== '/dashboard' && path.startsWith(allowed + '/')))
}

export function authDestination(user: { must_change_password: boolean } | null): string {
  if (!user) return '/auth/login'
  return user.must_change_password ? '/auth/update-password' : '/dashboard'
}
