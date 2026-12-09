import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('Design QA requires a local frontend')
const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Local Chrome or Edge is required')

const user = { id: 'qa-admin', full_name: 'Admin QA', role: 'admin_dinas', school_id: null, school_name: null, must_change_password: false }
const dashboard = { data: { alumni: { total: 1284, persiapan_berangkat: 168, aktif_bekerja: 714, selesai_kontrak: 231, batal_berangkat: 42, belum_ada_penempatan: 129, countries: [{ destination_country: 'Jepang', total: 438 }, { destination_country: 'Malaysia', total: 207 }, { destination_country: 'Singapura', total: 86 }], graduation_years: [{ graduation_year: 2025, total: 312 }, { graduation_year: 2024, total: 286 }, { graduation_year: 2023, total: 235 }], schools: [{ id: 's1', name: 'SMK Negeri 1 Jakarta', total: 96 }, { id: 's2', name: 'SMK Negeri 2 Jakarta', total: 84 }], recent_statuses: [{ id: 'h1', old_status: 'persiapan_berangkat', new_status: 'aktif_bekerja', changed_at: '2026-11-27T02:20:00Z', alumni_id: 'a1', alumni_name: 'Siti Rahma' }, { id: 'h2', old_status: null, new_status: 'persiapan_berangkat', changed_at: '2026-11-26T08:15:00Z', alumni_id: 'a2', alumni_name: 'Fajar Nugraha' }] }, students: { total: 892, participating_schools: 47, belum_pelatihan: 214, aktif_pelatihan: 338, selesai_pelatihan: 240, sudah_penempatan: 100 } } }
const alumniPage = { data: [{ id: 'a1', full_name: 'Siti Rahma', graduation_year: 2025, major: 'Perhotelan', school_name: 'SMK Negeri 1 Jakarta', current_status: 'aktif_bekerja', destination_country: 'Jepang' }, { id: 'a2', full_name: 'Fajar Nugraha', graduation_year: 2024, major: 'Teknik Mesin', school_name: 'SMK Negeri 2 Jakarta', current_status: 'persiapan_berangkat', destination_country: 'Malaysia' }, { id: 'a3', full_name: 'Nadia Putri', graduation_year: 2023, major: 'Tata Boga', school_name: 'SMK Negeri 3 Jakarta', current_status: null, destination_country: null }], current_page: 1, last_page: 1, total: 3, per_page: 15 }
const schoolPage = { data: [{ id: 's1', npsn: '00000001', name: 'SMK Negeri 1 Jakarta', sudin: 'Jakarta Pusat I', is_active: true, account_status: 'ACTIVE', account_profile_active: true }, { id: 's2', npsn: '00000002', name: 'SMK Negeri 2 Jakarta', sudin: 'Jakarta Utara I', is_active: false, account_status: 'PENDING_ACTIVATION', account_profile_active: null }], current_page: 1, last_page: 1, total: 2 }
const userPage = { data: [{ user_id: 'u1', full_name: 'Admin QA', email: 'admin@example.test', role: 'admin_dinas', school_id: null, school_name: null, is_active: true, must_change_password: false, email_verified_at: '2026-11-01T00:00:00Z' }, { user_id: 'u2', full_name: 'Petugas Sekolah', email: 'sekolah@example.test', role: 'petugas_sekolah', school_id: 's1', school_name: 'SMK Negeri 1 Jakarta', is_active: true, must_change_password: true, email_verified_at: null }], current_page: 1, last_page: 1, total: 2 }
const monitoring = { data: { period: { from: '2026-11-21', to: '2026-11-27' }, total_schools: 74, active_schools: 52, pending_schools: 22, total_views: 1482, daily_views: [{ day: '2026-11-21', views: 0 }, { day: '2026-11-22', views: 91 }, { day: '2026-11-23', views: 175 }, { day: '2026-11-24', views: 226 }, { day: '2026-11-25', views: 194 }, { day: '2026-11-26', views: 253 }, { day: '2026-11-27', views: 147 }], top_paths: [{ path: '/dashboard/alumni', views: 472 }, { path: '/dashboard/murid-aktif', views: 319 }], student_additions: 38, alumni_additions: 24, health: { database: 'available', application: 'available', mail: 'unknown', checked_at: '2026-11-27T03:00:00Z', database_duration_ms: 12 } } }

async function mock(page) {
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname
    const body = path === '/api/auth/me' ? { user } : path === '/api/dashboard' ? dashboard : path === '/api/alumni' ? alumniPage : path === '/api/schools' ? schoolPage : path === '/api/users' ? userPage : path === '/api/monitoring' ? monitoring : {}
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

const browser = await chromium.launch({ executablePath, headless: true })
try {
  const cases = [
    ['dashboard-320', '/dashboard', 320, 780, 'Dashboard'],
    ['dashboard-1920', '/dashboard', 1920, 1080, 'Dashboard'],
    ['dashboard-1440', '/dashboard', 1440, 900, 'Dashboard'],
    ['dashboard-desktop', '/dashboard', 1280, 900, 'Dashboard'],
    ['dashboard-mobile', '/dashboard', 390, 844, 'Dashboard'],
    ['dashboard-tablet', '/dashboard', 768, 900, 'Dashboard'],
    ['dashboard-compact-desktop', '/dashboard', 1024, 900, 'Dashboard'],
    ['alumni-desktop', '/dashboard/alumni', 1280, 900, 'Data Alumni'],
    ['alumni-mobile', '/dashboard/alumni', 390, 844, 'Data Alumni'],
    ['schools-mobile', '/dashboard/schools', 390, 844, 'Manajemen Sekolah'],
    ['users-mobile', '/dashboard/users', 390, 844, 'Manajemen Pengguna'],
    ['monitoring-desktop', '/dashboard/monitoring', 1280, 900, 'Monitoring Sistem'],
  ]
  for (const [name, path, width, height, heading] of cases) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await mock(page)
    await page.goto(baseURL + path)
    await page.getByRole('heading', { name: heading }).waitFor()
    await page.waitForTimeout(150)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    assert.ok(overflow <= 1, `${name} has ${overflow}px horizontal page overflow`)
    if (name === 'alumni-desktop') assert.equal(await page.getByRole('table').count(), 1)
    if (name === 'alumni-mobile') {
      assert.equal(await page.getByRole('table').isVisible(), false)
      assert.equal(await page.getByRole('list', { name: 'Daftar alumni' }).isVisible(), true)
    }
    if (path === '/dashboard' && width < 1024) {
      await page.getByRole('button', { name: 'Buka navigasi' }).click()
      assert.equal(await page.getByRole('dialog').isVisible(), true)
      await page.keyboard.press('Escape')
    }
    await page.screenshot({ path: `../qa-${name}.png`, fullPage: true })
    await page.close()
  }
  process.stdout.write('Design QA passed at 320px, 390px, 768px, 1024px, 1280px, 1440px, and 1920px with no page overflow.\n')
} finally {
  await browser.close()
}
