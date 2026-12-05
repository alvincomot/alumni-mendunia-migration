import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw new Error('QA murid aktif hanya boleh dijalankan pada frontend lokal.')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Chrome atau Edge lokal diperlukan untuk QA visual.')

const user = {
  id: 'qa-school',
  full_name: 'Petugas QA',
  role: 'petugas_sekolah',
  school_id: 'school-1',
  school_name: 'SMK Negeri 1 Jakarta',
  must_change_password: false,
}
const student = {
  id: 'student-1',
  full_name: 'Ayu Lestari',
  school_name: 'SMK Negeri 1 Jakarta',
  school_npsn: '00000001',
  skill_concentration: 'Tata Boga',
  grade: 12,
  kjp_status: true,
  training_status: 'aktif_pelatihan',
  provider_name: 'LKP Nusantara',
  placement_status: 'sudah',
  placement_country: 'Jepang',
  placement_date: '2026-08-15',
  data_year: 2026,
  updated_at: '2026-12-01T02:00:00Z',
}
const studentDetail = {
  ...student,
  parent_consent: true,
  parent_consent_at: '2026-11-30',
  school: { id: 'school-1', name: 'SMK Negeri 1 Jakarta', npsn: '00000001' },
  histories: Array.from({ length: 6 }, (_, index) => ({
    id: `history-${index + 1}`,
    student_id: student.id,
    school_id: 'school-1',
    change_type: index % 2 === 0 ? 'training_status' : 'provider_name',
    old_value: index % 2 === 0 ? 'belum_pelatihan' : 'Belum dicatat',
    new_value: index % 2 === 0 ? 'aktif_pelatihan' : 'LKP Nusantara',
    changed_by: user.id,
    changed_at: `2026-12-0${index + 1}T02:00:00Z`,
    actor_name: user.full_name,
  })),
}
const studentPage = { data: [student], current_page: 1, last_page: 1, total: 1, per_page: 15 }
const dashboard = {
  data: {
    alumni: {},
    students: {
      total: 1,
      participating_schools: 1,
      belum_pelatihan: 0,
      aktif_pelatihan: 1,
      selesai_pelatihan: 0,
      sudah_penempatan: 1,
    },
  },
}

function json(route, body, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
}

async function mock(page) {
  const calls = { dashboard: 0, studentLists: [] }
  await page.route('**/api/**', route => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/auth/me') return json(route, { user })
    if (url.pathname === '/api/dashboard') { calls.dashboard += 1; return json(route, dashboard) }
    if (url.pathname === '/api/active-students/student-1') return json(route, { data: studentDetail })
    if (url.pathname === '/api/active-students') {
      calls.studentLists.push(Object.fromEntries(url.searchParams))
      return json(route, studentPage)
    }
    if (url.pathname === '/api/monitoring/pageview' || url.pathname === '/api/auth/logout') return json(route, { success: true })
    return json(route, { success: true })
  })
  return calls
}

async function assertNoPageOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.ok(overflow <= 1, `${label} memiliki overflow horizontal halaman sebesar ${overflow}px.`)
}

const browser = await chromium.launch({ executablePath, headless: true })
try {
  const widths = [[320, 780], [390, 844], [768, 900], [1280, 900]]
  for (const [width, height] of widths) {
    const list = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    const calls = await mock(list)
    await list.goto(`${baseURL}/dashboard/murid-aktif`)
    if (width >= 768) await list.getByRole('table').waitFor()
    else await list.getByRole('list', { name: 'Daftar murid' }).waitFor()
    assert.equal(calls.dashboard, 0, 'Halaman daftar murid aktif tidak boleh meminta ringkasan dashboard.')
    assert.equal(await list.getByRole('region', { name: 'Ringkasan murid aktif' }).count(), 0)
    for (const metric of ['Total Murid', 'Belum Pelatihan', 'Aktif Pelatihan', 'Sudah Selesai Pelatihan', 'Sudah Mendapat Penempatan']) assert.equal(await list.getByText(metric, { exact: true }).count(), 0)
    await list.getByLabel('Cari nama murid').waitFor()
    await list.getByLabel('Status pelatihan').waitFor()
    await list.getByLabel('Kelas').waitFor()
    await list.getByRole('link', { name: 'Tambah Murid' }).waitFor()
    assert.equal(await list.getByRole('button', { name: /^Hapus/ }).count(), 0, 'Tindakan hapus tidak boleh tampil pada daftar murid.')
    await assertNoPageOverflow(list, `daftar-${width}`)
    assert.equal(await list.getByRole('table').isVisible(), width >= 768, `Tabel daftar tidak sesuai pada ${width}px.`)
    assert.equal(await list.getByRole('list', { name: 'Daftar murid' }).isVisible(), width < 768, `Kartu daftar tidak sesuai pada ${width}px.`)
    if (width >= 768) {
      for (const column of ['Nama murid', 'Konsentrasi keahlian', 'Kelas', 'Status KJP', 'Status pelatihan', 'LKP/SO/P3MI', 'Status penempatan', 'Tahun pendataan', 'Tindakan']) {
        await list.getByRole('columnheader', { name: column, exact: true }).waitFor()
      }
    }
    if (width === 1280) {
      const statusFilter = list.getByLabel('Status pelatihan')
      const addButton = list.getByRole('link', { name: 'Tambah Murid' })
      const [filterBox, buttonBox] = await Promise.all([statusFilter.boundingBox(), addButton.boundingBox()])
      assert.ok(filterBox && buttonBox && Math.abs(filterBox.y - buttonBox.y) <= 2, `Tombol Tambah Murid harus sejajar dengan kontrol filter. Filter=${JSON.stringify(filterBox)}, tombol=${JSON.stringify(buttonBox)}`)
      await statusFilter.selectOption('aktif_pelatihan')
      await list.getByLabel('Kelas').selectOption('12')
      const filteredRequest = list.waitForRequest(request => {
        const url = new URL(request.url())
        return url.pathname === '/api/active-students' && url.searchParams.get('training_status') === 'aktif_pelatihan' && url.searchParams.get('grade') === '12'
      })
      await list.getByRole('button', { name: 'Terapkan' }).click()
      await list.waitForURL(url => url.searchParams.get('training_status') === 'aktif_pelatihan' && url.searchParams.get('grade') === '12')
      await filteredRequest
    }
    if (width === 390 || width === 1280) await list.screenshot({ path: join(tmpdir(), `alumni-mendunia-student-list-${width}.png`), fullPage: true })
    await list.close()

    const detail = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await mock(detail)
    await detail.goto(`${baseURL}/dashboard/murid-aktif/student-1`)
    await detail.getByRole('heading', { name: student.full_name, exact: true }).waitFor()
    for (const section of ['Identitas murid', 'Pelatihan dan penempatan', 'Riwayat perubahan']) {
      await detail.getByRole('heading', { name: section, exact: true }).waitFor()
    }
    await detail.getByText('Dikonfirmasi 30 November 2026', { exact: true }).waitFor()
    await detail.getByRole('button', { name: 'Edit data murid' }).waitFor()
    const finishTraining = detail.getByRole('button', { name: 'Selesaikan Pelatihan' })
    const deleteStudent = detail.getByRole('button', { name: 'Hapus murid' })
    await finishTraining.waitFor()
    await deleteStudent.waitFor()
    const editPlacement = detail.getByRole('button', { name: 'Edit penempatan' })
    assert.match(await finishTraining.getAttribute('class') ?? '', /transition-button/, 'Aksi progres harus memakai warna teal.')
    assert.match(await editPlacement.getAttribute('class') ?? '', /outline-button/, 'Aksi edit harus memakai gaya outline.')
    assert.match(await deleteStudent.getAttribute('class') ?? '', /danger-button/, 'Aksi hapus harus memakai warna bahaya.')
    const actionGroup = editPlacement.locator('..')
    assert.equal(await actionGroup.getByRole('button', { name: 'Selesaikan Pelatihan' }).count(), 1, 'Aksi pelatihan harus berada dalam baris tindakan yang sama.')
    assert.equal(await actionGroup.getByRole('button', { name: 'Hapus murid' }).count(), 1, 'Aksi hapus harus berada dalam baris tindakan yang sama.')
    const history = detail.getByRole('list', { name: 'Riwayat perubahan murid, dari yang paling awal' })
    const historyMetrics = await history.evaluate(node => ({
      clientHeight: node.clientHeight,
      maxHeight: getComputedStyle(node).maxHeight,
      overflowY: getComputedStyle(node).overflowY,
      scrollHeight: node.scrollHeight,
      tabIndex: node.tabIndex,
    }))
    assert.equal(historyMetrics.overflowY, 'auto', 'Riwayat perubahan harus memiliki scrollbar internal.')
    assert.ok(historyMetrics.scrollHeight > historyMetrics.clientHeight, `Riwayat harus dibatasi tinggi dan dapat digulir: ${JSON.stringify(historyMetrics)}`)
    assert.equal(historyMetrics.tabIndex, 0, 'Area riwayat yang dapat digulir harus dapat menerima fokus keyboard.')
    if (width === 1280) {
      const boxes = await Promise.all([finishTraining.boundingBox(), editPlacement.boundingBox(), deleteStudent.boundingBox()])
      assert.ok(boxes.every(Boolean) && Math.max(...boxes.map(box => box.y)) - Math.min(...boxes.map(box => box.y)) <= 2, `Semua tindakan detail harus sejajar pada desktop: ${JSON.stringify(boxes)}`)
    }
    await editPlacement.click()
    await detail.getByRole('region', { name: 'Edit penempatan murid' }).waitFor()
    await detail.getByRole('button', { name: 'Batal' }).last().click()
    await editPlacement.waitFor()
    await assertNoPageOverflow(detail, `detail-${width}`)
    if (width === 390 || width === 1280) await detail.screenshot({ path: join(tmpdir(), `alumni-mendunia-student-detail-${width}.png`), fullPage: true })
    await detail.close()
  }

  process.stdout.write(`QA murid aktif lulus pada 320px, 390px, 768px, dan 1280px. Screenshot tersimpan di ${tmpdir()}.\n`)
} finally {
  await browser.close()
}
