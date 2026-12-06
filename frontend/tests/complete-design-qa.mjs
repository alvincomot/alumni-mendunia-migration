import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('Design QA requires a local frontend')
const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Local Chrome or Edge is required')

const users = {
  admin: { id: 'qa-admin', full_name: 'Admin QA', role: 'admin_dinas', school_id: null, school_name: null, must_change_password: false },
  petugas: { id: 'qa-school', full_name: 'Petugas QA', role: 'petugas_sekolah', school_id: 's1', school_name: 'SMK Negeri 1 Jakarta', must_change_password: false },
  viewer: { id: 'qa-viewer', full_name: 'Viewer QA', role: 'viewer_dinas', school_id: null, school_name: null, must_change_password: false },
}
const dashboard = { data: { alumni: { total: 1284, persiapan_berangkat: 168, aktif_bekerja: 714, selesai_kontrak: 231, batal_berangkat: 42, belum_ada_penempatan: 129, countries: [{ destination_country: 'Jepang', total: 438 }, { destination_country: 'Malaysia', total: 207 }, { destination_country: 'Singapura', total: 86 }], graduation_years: [{ graduation_year: 2025, total: 312 }, { graduation_year: 2024, total: 286 }, { graduation_year: 2023, total: 235 }], schools: [{ id: 's1', name: 'SMK Negeri 1 Jakarta', total: 96 }, { id: 's2', name: 'SMK Negeri 2 Jakarta', total: 84 }], recent_statuses: [{ id: 'h1', old_status: 'persiapan_berangkat', new_status: 'aktif_bekerja', changed_at: '2026-11-27T02:20:00Z', alumni_id: 'a1', alumni_name: 'Siti Rahma' }, { id: 'h2', old_status: null, new_status: 'persiapan_berangkat', changed_at: '2026-11-26T08:15:00Z', alumni_id: 'a2', alumni_name: 'Fajar Nugraha' }] }, students: { total: 892, participating_schools: 47, belum_pelatihan: 214, aktif_pelatihan: 338, selesai_pelatihan: 240, sudah_penempatan: 100 } } }
const alumniRows = [{ id: 'a1', full_name: 'Siti Rahma', graduation_year: 2025, major: 'Perhotelan', school_name: 'SMK Negeri 1 Jakarta', current_status: 'aktif_bekerja', destination_country: 'Jepang' }, { id: 'a2', full_name: 'Fajar Nugraha', graduation_year: 2024, major: 'Teknik Mesin', school_name: 'SMK Negeri 2 Jakarta', current_status: 'persiapan_berangkat', destination_country: 'Malaysia' }, { id: 'a3', full_name: 'Nadia Putri', graduation_year: 2023, major: 'Tata Boga', school_name: 'SMK Negeri 3 Jakarta', current_status: null, destination_country: null }]
const alumniPage = { data: alumniRows, current_page: 1, last_page: 1, total: alumniRows.length, per_page: 15 }
const alumniFull = { id: 'a1', full_name: 'Siti Rahma', graduation_year: 2025, major: 'Perhotelan', updated_at: '2026-11-26T08:00:00Z', school: { id: 's1', name: 'SMK Negeri 1 Jakarta', npsn: '00000001' }, current_placement: { id: 'pl1', updated_at: '2026-11-26T08:00:00Z', destination_country: 'Jepang', status: 'aktif_bekerja', placement_secured: true, placement_provider_name: 'LKP Nusantara', work_sector: 'Hospitality', company_name: 'Hotel QA', planned_departure: '2026-06-10', actual_departure: '2026-06-12', employment_start: '2026-06-15', contract_end_date: null }, status_histories: [{ id: 'ah1', placement_id: 'pl1', old_status: 'persiapan_berangkat', new_status: 'aktif_bekerja', changed_by: 'qa-school', note: 'Dokumen lengkap', changed_at: '2026-06-12T08:00:00Z', actor_name: 'Petugas QA' }] }
const alumniWithoutPlacement = { id: 'a3', full_name: 'Nadia Putri', graduation_year: 2023, major: 'Tata Boga', updated_at: '2026-11-26T08:00:00Z', school: { id: 's1', name: 'SMK Negeri 1 Jakarta', npsn: '00000001' }, current_placement: null, placements: [], status_histories: [] }
const studentRows = [{ id: 'st1', full_name: 'Ayu Lestari', school_name: 'SMK Negeri 1 Jakarta', skill_concentration: 'Tata Boga', grade: 12, kjp_status: true, training_status: 'aktif_pelatihan', provider_name: 'LKP Nusantara', placement_status: 'sudah', placement_country: 'Jepang', placement_date: '2026-08-15', data_year: 2026 }]
const studentPage = { data: studentRows, current_page: 1, last_page: 1, total: 1, per_page: 15 }
const studentFull = { ...studentRows[0], updated_at: '2026-11-26T08:00:00Z', parent_consent: true, school: { id: 's1', name: 'SMK Negeri 1 Jakarta', npsn: '00000001' }, histories: [{ id: 'sh1', student_id: 'st1', school_id: 's1', change_type: 'training_status', old_value: 'belum_pelatihan', new_value: 'aktif_pelatihan', changed_by: 'qa-school', changed_at: '2026-10-02T09:00:00Z', actor_name: 'Petugas QA' }] }
const schoolPage = { data: [{ id: 's1', npsn: '00000001', name: 'SMK Negeri 1 Jakarta', sudin: 'Jakarta Pusat I', is_active: true, account_status: 'ACTIVE', account_profile_active: true }, { id: 's2', npsn: '00000002', name: 'SMK Negeri 2 Jakarta', sudin: 'Jakarta Utara I', is_active: false, account_status: 'PENDING_ACTIVATION', account_profile_active: null }], current_page: 1, last_page: 1, total: 2 }
const userPage = { data: [{ user_id: 'u1', full_name: 'Admin QA', email: 'admin@example.test', role: 'admin_dinas', school_id: null, school_name: null, is_active: true, must_change_password: false, email_verified_at: '2026-11-01T00:00:00Z' }, { user_id: 'u2', full_name: 'Petugas Sekolah', email: 'sekolah@example.test', role: 'petugas_sekolah', school_id: 's1', school_name: 'SMK Negeri 1 Jakarta', is_active: true, must_change_password: true, email_verified_at: null }], current_page: 1, last_page: 1, total: 2 }
const report = { summary: { total: 1284, persiapan_berangkat: 168, aktif_bekerja: 714, selesai_kontrak: 231, batal_berangkat: 42, belum_ada_penempatan: 129 }, rows: { data: alumniRows.map(row => ({ ...row, status: row.current_status, placement_secured: row.id !== 'a3', work_sector: row.id === 'a1' ? 'Hospitality' : null })), current_page: 1, last_page: 1, total: 3 } }
const monitoring = { data: { period: { from: '2026-11-21', to: '2026-11-27' }, total_schools: 74, active_schools: 52, pending_schools: 22, total_views: 1482, daily_views: [{ day: '2026-11-21', views: 0 }, { day: '2026-11-22', views: 91 }, { day: '2026-11-23', views: 175 }, { day: '2026-11-24', views: 226 }, { day: '2026-11-25', views: 194 }, { day: '2026-11-26', views: 253 }, { day: '2026-11-27', views: 147 }], top_paths: [{ path: '/dashboard/alumni', views: 472 }, { path: '/dashboard/murid-aktif', views: 319 }], student_additions: 38, alumni_additions: 24, health: { database: 'available', application: 'available', mail: 'unknown', checked_at: '2026-11-27T03:00:00Z', database_duration_ms: 12 } } }
const auditPage = { data: [{ id: 'audit-1', actor_name: 'Admin QA', action: 'UPDATE', entity_type: 'alumni', entity_id: 'a1', school_name: 'SMK Negeri 1 Jakarta', occurred_at: '2026-11-27T03:00:00Z' }], current_page: 1, last_page: 1, total: 1 }

function json(route, body, status = 200) { return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }) }
async function mock(page, { user = users.admin, authenticated = true, failOnce = '', delay = '' } = {}) {
  let failed = false
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, body: '' }))
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url())
    const path = url.pathname
    const method = route.request().method()
    if (delay === path && method === 'GET') await new Promise(resolve => setTimeout(resolve, 1500))
    if (failOnce === path && method === 'GET' && !failed) {
      failed = true
      return json(route, { message: 'Gangguan QA terverifikasi.' }, 500)
    }
    if (path === '/api/auth/me') return authenticated ? json(route, { user }) : json(route, { message: 'Unauthenticated' }, 401)
    if (path === '/api/auth/login') return json(route, { message: 'Identitas atau kata sandi tidak valid.' }, 422)
    if (path === '/api/dashboard') return json(route, dashboard)
    if (path === '/api/alumni/a1') return json(route, { data: alumniFull })
    if (path === '/api/alumni/a3') return json(route, { data: alumniWithoutPlacement })
    if (path === '/api/alumni') return json(route, url.searchParams.get('q') === 'TidakAda' ? { ...alumniPage, data: [], total: 0 } : alumniPage)
    if (path === '/api/active-students/st1') return json(route, { data: studentFull })
    if (path === '/api/active-students') return json(route, studentPage)
    if (path === '/api/schools') return json(route, schoolPage)
    if (path === '/api/users') return json(route, userPage)
    if (path === '/api/reports') return json(route, report)
    if (path === '/api/reports/export') return route.fulfill({ status: 200, contentType: 'text/csv', body: 'Nama,Status\nSiti Rahma,Aktif bekerja\n' })
    if (path === '/api/monitoring') return json(route, monitoring)
    if (path === '/api/audit-logs') return json(route, auditPage)
    if (path === '/api/auth/logout' || path === '/api/monitoring/pageview') return json(route, { success: true })
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return json(route, { data: { id: 'qa-created' }, success: true })
    return json(route, {})
  })
}

function luminance(hex) {
  const values = [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16) / 255).map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2]
}
function contrast(a, b) { const x = luminance(a); const y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
function verifyTokenContrast() {
  const pairs = [
    ['text/surface', '#172b43', '#ffffff', 4.5], ['muted/surface', '#66788a', '#ffffff', 4.5], ['nav/surface', '#173653', '#ffffff', 4.5],
    ['white/action', '#ffffff', '#007b82', 4.5], ['control-border/surface', '#8496a8', '#ffffff', 3], ['success-text/surface', '#0b6d52', '#ffffff', 4.5],
    ['warning-text/surface', '#85570b', '#ffffff', 4.5], ['danger-text/surface', '#a33636', '#ffffff', 4.5], ['focus/surface', '#007b82', '#ffffff', 3],
  ]
  for (const [name, foreground, background, minimum] of pairs) assert.ok(contrast(foreground, background) >= minimum, `${name} contrast is below ${minimum}:1`)
}

async function inspectPage(page, name) {
  const result = await page.evaluate(() => {
    const visible = element => {
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0
    }
    const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const tinyText = [...document.querySelectorAll('body *')].filter(element => visible(element) && !element.closest('.sr-only') && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()) && Number.parseFloat(getComputedStyle(element).fontSize) < 11.9).map(element => `${element.tagName.toLowerCase()}.${element.className || ''}:${getComputedStyle(element).fontSize}`)
    const smallTargets = [...document.querySelectorAll('a, button, input:not([type="hidden"]), select, textarea, summary')].filter(element => {
      if (!visible(element) || element.closest('.sr-only')) return false
      const rect = element.getBoundingClientRect()
      if (element.matches('input[type="checkbox"], input[type="radio"]')) {
        const label = element.closest('label')
        if (label) { const labelRect = label.getBoundingClientRect(); return labelRect.width < 24 || labelRect.height < 24 }
      }
      return rect.width < 24 || rect.height < 24
    }).map(element => `${element.tagName.toLowerCase()}#${element.id}.${element.className || ''}`)
    const header = document.querySelector('.page-heading')?.getBoundingClientRect()
    const actions = document.querySelector('.page-actions')?.getBoundingClientRect()
    const headerCollision = header && actions ? !(header.right <= actions.left || actions.right <= header.left || header.bottom <= actions.top || actions.bottom <= header.top) : false
    return { overflow, tinyText, smallTargets, headerCollision }
  })
  assert.ok(result.overflow <= 1, `${name} has ${result.overflow}px horizontal page overflow`)
  assert.deepEqual(result.tinyText, [], `${name} renders text below 12px: ${result.tinyText.join(', ')}`)
  assert.deepEqual(result.smallTargets, [], `${name} has targets below 24px: ${result.smallTargets.join(', ')}`)
  assert.equal(result.headerCollision, false, `${name} has a page heading/action collision`)
}

async function inspectDialogBounds(page, dialog, name) {
  const result = await dialog.evaluate(element => {
    const rect = element.getBoundingClientRect()
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    }
  })
  assert.ok(result.left >= 0 && result.right <= result.viewportWidth + 1, `${name} exceeds the viewport horizontally`)
  assert.ok(result.top >= 0 && result.bottom <= result.viewportHeight + 1, `${name} exceeds the viewport vertically`)
}

const browser = await chromium.launch({ executablePath, headless: true })
try {
  verifyTokenContrast()
  const widths = [[320, 780], [390, 844], [768, 900], [1280, 900], [1440, 960], [1920, 1080]]
  const screens = [
    ['login', '/auth/login', 'Masuk ke sistem', null], ['dashboard', '/dashboard', 'Ringkasan data alumni', 'admin'],
    ['alumni-list', '/dashboard/alumni', 'Data Alumni', 'admin'], ['alumni-detail', '/dashboard/alumni/a1', 'Siti Rahma', 'petugas'],
    ['alumni-detail-empty', '/dashboard/alumni/a3', 'Nadia Putri', 'petugas'],
    ['alumni-new', '/dashboard/alumni/new', 'Tambah Alumni', 'petugas'], ['student-list', '/dashboard/murid-aktif', 'Data Murid Aktif', 'admin'],
    ['student-detail', '/dashboard/murid-aktif/st1', 'Ayu Lestari', 'petugas'], ['student-new', '/dashboard/murid-aktif/new', 'Tambah Murid Aktif', 'petugas'],
    ['schools', '/dashboard/schools', 'Manajemen Sekolah', 'admin'], ['users', '/dashboard/users', 'Manajemen Pengguna', 'admin'],
    ['reports', '/dashboard/reports', 'Laporan Alumni', 'viewer'], ['monitoring-summary', '/dashboard/monitoring', 'Monitoring Sistem', 'admin'],
    ['monitoring-audit', '/dashboard/monitoring?tab=audit', 'Monitoring Sistem', 'admin'], ['monitoring-health', '/dashboard/monitoring?tab=health', 'Monitoring Sistem', 'admin'],
  ]
  const screenFilter = process.env.SCREEN_FILTER?.split(',').map(value => value.trim()).filter(Boolean)
  const matrixScreens = screenFilter?.length ? screens.filter(([name]) => screenFilter.includes(name)) : screens
  if (!process.env.SKIP_MATRIX) for (const [width, height] of widths) {
    for (const [name, path, heading, role] of matrixScreens) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      const consoleErrors = []
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
      await mock(page, role ? { user: users[role] } : { authenticated: false })
      await page.goto(baseURL + path)
      await page.getByRole('heading', { name: heading, exact: true }).waitFor()
      await page.waitForTimeout(40)
      await inspectPage(page, `${name}-${width}`)
      const unexpectedErrors = consoleErrors.filter(message => !(name === 'login' && message.includes('401 (Unauthorized)')))
      assert.deepEqual(unexpectedErrors, [], `${name}-${width} emitted console errors: ${unexpectedErrors.join(' | ')}`)
      if (name === 'alumni-list') {
        assert.equal(await page.getByRole('table').isVisible(), width >= 768)
        assert.equal(await page.getByRole('list', { name: 'Daftar alumni' }).isVisible(), width < 768)
      }
      if (name === 'dashboard') {
        await page.getByRole('heading', { name: 'Ringkasan data murid aktif', exact: true }).waitFor()
        for (const metric of ['Total Murid Berminat', 'Sekolah Berpartisipasi', 'Aktif Pelatihan', 'Sudah Selesai Pelatihan', 'Sudah Mendapat Penempatan']) await page.getByText(metric, { exact: true }).waitFor()
        for (const removedAction of ['Tambah alumni', 'Data alumni', 'Filter']) assert.equal(await page.getByRole('button', { name: removedAction, exact: true }).count() + await page.getByRole('link', { name: removedAction, exact: true }).count(), 0)
        assert.equal(await page.getByText('Berdasarkan Angkatan', { exact: true }).count(), 0)
        assert.equal(await page.getByText('Aktivitas Status Terbaru', { exact: true }).count(), 0)
        await page.getByText('Sebaran Negara Tujuan', { exact: true }).waitFor()
        await page.getByText('Top SMK Pengirim', { exact: true }).waitFor()
        const studentColumns = await page.locator('.dashboard-student-metric-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)
        assert.equal(studentColumns, width >= 1280 ? 5 : width >= 768 ? 3 : width >= 360 ? 2 : 1)
      }
      if (name === 'student-list') {
        assert.equal(await page.getByText('Ringkasan data murid aktif', { exact: true }).count(), 0)
        assert.equal(await page.getByText('Total Murid Berminat', { exact: true }).count(), 0)
      }
      if (name === 'users') assert.equal(await page.getByText('Wajib ganti kata sandi').count(), 0, 'password-change state must not appear in the management table')
      if (name === 'alumni-detail-empty' && width >= 1280) {
        const placementWidths = await page.evaluate(() => {
          const card = document.querySelector('#placement-heading')?.closest('.alumni-detail-card')
          const editor = document.querySelector('.initial-placement-editor')
          if (!card || !editor) return null
          return { card: card.getBoundingClientRect().width, editor: editor.getBoundingClientRect().width }
        })
        assert.ok(placementWidths && placementWidths.editor >= placementWidths.card - 50, 'initial placement editor must use the placement card width')
      }
      if (name === 'reports' && width === 768) {
        const tableRegion = page.getByRole('region', { name: 'Tabel laporan alumni' })
        await tableRegion.focus()
        await page.keyboard.press('ArrowRight')
        await page.waitForTimeout(60)
        assert.ok(await tableRegion.evaluate(element => element.scrollLeft > 0), 'wide report table must be keyboard-scrollable')
      }
      if ((name === 'dashboard' && [320, 390, 768, 1280].includes(width)) || (name === 'alumni-detail-empty' && width === 1280) || (name === 'reports' && width === 768)) await page.screenshot({ path: `../qa-${name}-${width}.png`, fullPage: true })
      await page.close()
    }
  }

  for (const [width, height] of widths) {
    const schoolDashboard = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await mock(schoolDashboard, { user: users.petugas })
    await schoolDashboard.goto(baseURL + '/dashboard')
    await schoolDashboard.getByRole('heading', { name: 'Ringkasan data alumni', exact: true }).waitFor()
    await schoolDashboard.getByRole('heading', { name: 'Ringkasan data murid aktif', exact: true }).waitFor()
    await schoolDashboard.getByText('Sekolah Berpartisipasi', { exact: true }).waitFor()
    await schoolDashboard.getByText('Top SMK Pengirim', { exact: true }).waitFor()
    assert.equal(await schoolDashboard.getByText('Berdasarkan Angkatan', { exact: true }).count(), 0)
    assert.equal(await schoolDashboard.getByText('Aktivitas Status Terbaru', { exact: true }).count(), 0)
    for (const removedAction of ['Tambah alumni', 'Data alumni', 'Filter']) assert.equal(await schoolDashboard.getByRole('button', { name: removedAction, exact: true }).count() + await schoolDashboard.getByRole('link', { name: removedAction, exact: true }).count(), 0)
    const studentColumns = await schoolDashboard.locator('.dashboard-student-metric-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)
    assert.equal(studentColumns, width >= 1280 ? 5 : width >= 768 ? 3 : width >= 360 ? 2 : 1)
    await inspectPage(schoolDashboard, `school-dashboard-${width}`)
    await schoolDashboard.close()
  }

  if (process.env.DASHBOARD_ONLY === '1') {
    process.stdout.write('Dashboard QA passed for Dinas and school roles at 320px, 390px, 768px, 1280px, 1440px, and 1920px, including action removal, responsive columns, typography, targets, and overflow checks.\n')
  } else {

  const mobileNav = await browser.newPage({ viewport: { width: 320, height: 780 } })
  await mock(mobileNav)
  await mobileNav.goto(baseURL + '/dashboard')
  const menuTrigger = mobileNav.getByRole('button', { name: 'Buka navigasi' })
  await menuTrigger.click()
  assert.equal(await mobileNav.getByRole('dialog').isVisible(), true)
  await mobileNav.keyboard.press('Escape')
  await mobileNav.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Buka navigasi')
  assert.equal(await menuTrigger.evaluate(element => document.activeElement === element), true)
  await menuTrigger.click()
  await mobileNav.getByRole('dialog').getByRole('link', { name: 'Data Alumni' }).click()
  await mobileNav.getByRole('heading', { name: 'Data Alumni' }).waitFor()
  await mobileNav.waitForTimeout(40)
  assert.equal(await mobileNav.locator('#main-content').evaluate(element => document.activeElement === element), true, 'route change must focus main content')
  await mobileNav.close()

  const schoolMobile = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await mock(schoolMobile)
  await schoolMobile.goto(baseURL + '/dashboard/schools')
  await schoolMobile.getByRole('heading', { name: 'Manajemen Sekolah' }).waitFor()
  const filterToggle = schoolMobile.getByRole('button', { name: 'Filter', exact: true })
  assert.equal(await schoolMobile.getByLabel('Status').isVisible(), false)
  await filterToggle.click()
  assert.equal(await filterToggle.getAttribute('aria-expanded'), 'true')
  assert.equal(await schoolMobile.getByLabel('Status').isVisible(), true)
  const firstSchoolDetail = schoolMobile.locator('.mobile-record-list').getByRole('button', { name: 'Detail' }).first()
  await firstSchoolDetail.click()
  const schoolDetailDialog = schoolMobile.getByRole('dialog', { name: 'Detail sekolah' })
  assert.equal(await schoolDetailDialog.isVisible(), true)
  assert.equal(await schoolDetailDialog.getByLabel('NPSN (wajib)').inputValue(), '00000001')
  await schoolDetailDialog.getByRole('button', { name: 'Nonaktifkan sekolah' }).click()
  const schoolStatusDialog = schoolMobile.getByRole('dialog', { name: 'Nonaktifkan sekolah?' })
  assert.equal(await schoolStatusDialog.isVisible(), true)
  await schoolMobile.screenshot({ path: '../qa-schools-dialog-390.png', fullPage: true })
  await schoolMobile.keyboard.press('Escape')
  assert.equal(await schoolStatusDialog.count(), 0)
  assert.equal(await schoolDetailDialog.isVisible(), true)
  await schoolMobile.keyboard.press('Escape')
  assert.equal(await schoolMobile.getByRole('dialog').count(), 0)
  await schoolMobile.getByRole('button', { name: 'Tambah sekolah' }).click()
  const addSchoolDialog = schoolMobile.getByRole('dialog', { name: 'Tambah sekolah' })
  await addSchoolDialog.getByRole('button', { name: 'Simpan sekolah' }).click()
  const schoolNpsn = addSchoolDialog.getByLabel('NPSN (wajib)')
  assert.equal(await schoolNpsn.getAttribute('aria-invalid'), 'true')
  assert.equal(await schoolNpsn.evaluate(element => document.activeElement === element), true)
  await schoolMobile.keyboard.press('Escape')
  await schoolMobile.close()

  const userMobile = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await mock(userMobile)
  await userMobile.goto(baseURL + '/dashboard/users')
  await userMobile.getByRole('heading', { name: 'Manajemen Pengguna' }).waitFor()
  assert.equal(await userMobile.getByText('Wajib ganti kata sandi').count(), 0)
  const inviteTrigger = userMobile.getByRole('button', { name: 'Undang pengguna Dinas' })
  await inviteTrigger.click()
  const inviteDialog = userMobile.getByRole('dialog', { name: 'Undang pengguna Dinas' })
  const inviteName = inviteDialog.getByLabel('Nama lengkap (wajib)')
  assert.equal(await inviteName.evaluate(element => document.activeElement === element), true)
  await inviteDialog.getByRole('button', { name: 'Kirim undangan' }).click()
  assert.equal(await inviteName.getAttribute('aria-invalid'), 'true')
  assert.equal(await inviteName.evaluate(element => document.activeElement === element), true)
  await userMobile.screenshot({ path: '../qa-users-dialog-390.png', fullPage: true })
  await userMobile.keyboard.press('Escape')
  assert.equal(await inviteTrigger.evaluate(element => document.activeElement === element), true)
  const editProfile = userMobile.locator('.mobile-record-list').getByRole('button', { name: 'Edit profil' }).first()
  await editProfile.click()
  const editUserDialog = userMobile.getByRole('dialog', { name: 'Edit profil pengguna' })
  assert.equal(await editUserDialog.getByLabel('Nama lengkap (wajib)').inputValue(), 'Admin QA')
  assert.equal(await editUserDialog.locator('.management-form-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length), 1)
  await userMobile.screenshot({ path: '../qa-users-edit-dialog-390.png', fullPage: true })
  await userMobile.keyboard.press('Escape')
  assert.equal(await editProfile.evaluate(element => document.activeElement === element), true)
  await userMobile.close()

  for (const width of [320, 390, 768, 1280]) {
    const modalPage = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 900 } })
    await mock(modalPage)
    await modalPage.goto(baseURL + '/dashboard/users')
    await modalPage.getByRole('button', { name: 'Undang pengguna Dinas' }).click()
    const inviteUserDialog = modalPage.getByRole('dialog', { name: 'Undang pengguna Dinas' })
    await inspectDialogBounds(modalPage, inviteUserDialog, `invite-user-dialog-${width}`)
    assert.equal(await inviteUserDialog.locator('.management-form-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length), width < 768 ? 1 : 2)
    if (width === 1280) await modalPage.screenshot({ path: '../qa-users-invite-dialog-1280.png', fullPage: true })
    await modalPage.keyboard.press('Escape')
    await modalPage.goto(baseURL + '/dashboard/schools')
    const detailButton = width < 768
      ? modalPage.locator('.mobile-record-list').getByRole('button', { name: 'Detail' }).first()
      : modalPage.getByRole('table').getByRole('button', { name: 'Detail' }).first()
    await detailButton.click()
    const schoolDetailDialog = modalPage.getByRole('dialog', { name: 'Detail sekolah' })
    await inspectDialogBounds(modalPage, schoolDetailDialog, `school-detail-dialog-${width}`)
    assert.equal(await schoolDetailDialog.locator('.management-form-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length), width < 768 ? 1 : 2)
    if (width === 1280) await modalPage.screenshot({ path: '../qa-schools-detail-dialog-1280.png', fullPage: true })
    await modalPage.keyboard.press('Escape')
    await modalPage.getByRole('button', { name: 'Tambah sekolah' }).click()
    const addSchoolDialog = modalPage.getByRole('dialog', { name: 'Tambah sekolah' })
    await inspectDialogBounds(modalPage, addSchoolDialog, `add-school-dialog-${width}`)
    assert.equal(await addSchoolDialog.locator('.management-form-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length), width < 768 ? 1 : 2)
    if (width === 1280) await modalPage.screenshot({ path: '../qa-schools-add-dialog-1280.png', fullPage: true })
    await modalPage.close()
  }

  const studentEdit = await browser.newPage({ viewport: { width: 320, height: 780 } })
  await mock(studentEdit, { user: users.petugas })
  await studentEdit.goto(baseURL + '/dashboard/murid-aktif/st1')
  await studentEdit.getByRole('heading', { name: 'Ayu Lestari' }).waitFor()
  const editStudent = studentEdit.getByRole('button', { name: 'Edit data murid' })
  await editStudent.click()
  assert.equal(await studentEdit.locator('#student-inline-editor').evaluate(element => document.activeElement === element), true)
  await studentEdit.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
  const placement = studentEdit.getByLabel('Sudah mendapat penempatan? (wajib)')
  await placement.selectOption('belum')
  const clearDialog = studentEdit.getByRole('dialog', { name: 'Hapus data penempatan?' })
  assert.equal(await clearDialog.isVisible(), true)
  assert.equal(await placement.inputValue(), 'sudah', 'placement status must not change before confirmation')
  await clearDialog.getByRole('button', { name: 'Batal' }).click()
  assert.equal(await placement.inputValue(), 'sudah')
  await placement.selectOption('belum')
  await studentEdit.getByRole('dialog', { name: 'Hapus data penempatan?' }).getByRole('button', { name: 'Ubah dan hapus data' }).click()
  assert.equal(await placement.inputValue(), 'belum')
  assert.equal(await studentEdit.getByLabel('Negara penempatan (wajib)').count(), 0)
  await studentEdit.getByRole('button', { name: 'Kembali ke identitas' }).click()
  await studentEdit.getByRole('button', { name: 'Batal' }).click()
  assert.equal(await studentEdit.getByRole('button', { name: 'Edit data murid' }).evaluate(element => document.activeElement === element), true)
  await studentEdit.close()

  const invalidForm = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await mock(invalidForm, { user: users.petugas })
  await invalidForm.goto(baseURL + '/dashboard/murid-aktif/new')
  await invalidForm.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
  const nameField = invalidForm.getByLabel('Nama murid (wajib)')
  assert.equal(await nameField.getAttribute('aria-invalid'), 'true')
  assert.equal(await nameField.evaluate(element => document.activeElement === element), true)
  await invalidForm.close()

  const monitoringTabs = await browser.newPage({ viewport: { width: 768, height: 900 } })
  await mock(monitoringTabs)
  await monitoringTabs.goto(baseURL + '/dashboard/monitoring')
  const summaryTab = monitoringTabs.getByRole('tab', { name: 'Ringkasan Penggunaan' })
  await summaryTab.focus()
  await monitoringTabs.keyboard.press('ArrowRight')
  const auditTab = monitoringTabs.getByRole('tab', { name: 'Audit Log' })
  await monitoringTabs.waitForFunction(() => document.querySelector('#monitor-tab-audit')?.getAttribute('aria-selected') === 'true')
  assert.equal(await auditTab.getAttribute('aria-selected'), 'true')
  assert.equal(await auditTab.evaluate(element => document.activeElement === element), true)
  await monitoringTabs.getByRole('table').waitFor()
  await monitoringTabs.close()

  const states = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await mock(states, { failOnce: '/api/alumni', delay: '/api/alumni' })
  await states.goto(baseURL + '/dashboard/alumni')
  await states.locator('.data-skeleton .sr-only', { hasText: 'Memuat data alumni...' }).waitFor({ state: 'attached' })
  await states.getByRole('heading', { name: 'Data belum dapat dimuat' }).waitFor()
  await states.getByRole('button', { name: 'Coba lagi' }).click()
  await states.getByRole('list', { name: 'Daftar alumni' }).waitFor()
  assert.match(await states.getByRole('heading', { name: 'Data Alumni' }).getAttribute('class'), /\bsr-only\b/)
  await states.getByLabel('Negara tujuan').selectOption('Jepang')
  await states.getByLabel('Status penempatan').selectOption('aktif_bekerja')
  await states.getByLabel('Cari nama alumni').fill('TidakAda')
  await states.getByRole('button', { name: 'Terapkan' }).click()
  await states.waitForURL(url => url.searchParams.get('country') === 'Jepang' && url.searchParams.get('status') === 'aktif_bekerja')
  await states.getByRole('heading', { name: 'Tidak ada alumni yang sesuai filter' }).waitFor()
  await states.getByRole('button', { name: 'Reset filter' }).click()
  await states.getByRole('list', { name: 'Daftar alumni' }).waitFor()
  await states.close()

  const permission = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await mock(permission)
  await permission.goto(baseURL + '/dashboard/murid-aktif/new')
  await permission.getByRole('heading', { name: 'Akses ditolak' }).waitFor()
  await permission.close()

  const loginFailure = await browser.newPage({ viewport: { width: 320, height: 780 } })
  await mock(loginFailure, { authenticated: false })
  await loginFailure.goto(baseURL + '/auth/login')
  await loginFailure.getByRole('button', { name: 'Dinas' }).click()
  await loginFailure.getByLabel('Email').fill('admin@example.test')
  await loginFailure.locator('#login-password').fill('salah-sekali')
  await loginFailure.getByRole('button', { name: 'Masuk', exact: true }).click()
  await loginFailure.getByRole('alert').waitFor()
  assert.equal(await loginFailure.getByLabel('Email').inputValue(), 'admin@example.test')
  await loginFailure.close()

  const matrixResult = process.env.SKIP_MATRIX
    ? 'Interaction and state QA passed with responsive dialog checks at 320px, 390px, 768px, and 1280px'
    : `Complete frontend QA passed for ${matrixScreens.length} major screens at 320px, 390px, 768px, 1280px, 1440px, and 1920px`
  process.stdout.write(`${matrixResult}, plus target-size, typography, focus, and token-contrast checks.\n`)
  }
} finally {
  await browser.close()
}
