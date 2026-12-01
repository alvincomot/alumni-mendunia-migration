import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
assert.ok(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname), 'Visual QA hanya boleh memakai frontend lokal')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Chrome atau Edge lokal diperlukan')

const user = { id: 'qa-school', full_name: 'Petugas QA', role: 'petugas_sekolah', school_id: 's1', school_name: 'SMK Negeri 1 Jakarta', must_change_password: false }
const alumni = {
  id: 'a3',
  full_name: 'Nadia Putri',
  graduation_year: 2023,
  major: 'Tata Boga',
  updated_at: '2026-11-26T08:00:00Z',
  school: { id: 's1', name: 'SMK Negeri 1 Jakarta', npsn: '00000001' },
  current_placement: null,
  placements: [],
  status_histories: [],
}
const currentPlacement = {
  id: 'p4',
  alumni_id: 'a4',
  destination_country: 'Amerika Serikat',
  placement_secured: true,
  placement_provider_name: 'LKP',
  work_sector: 'Pertanian',
  company_name: null,
  planned_departure: null,
  actual_departure: '2026-12-01',
  employment_start: null,
  contract_end_date: null,
  status: 'aktif_bekerja',
  is_current: true,
  created_at: '2026-12-01T08:00:00Z',
  updated_at: '2026-12-01T08:00:00Z',
}
const alumniWithPlacement = {
  ...alumni,
  id: 'a4',
  full_name: 'Alumni Aktif QA',
  current_placement: currentPlacement,
  placements: [currentPlacement],
}

async function mock(page) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const body = path === '/api/auth/me'
      ? { user }
      : path === '/api/alumni/a3'
        ? { data: alumni }
        : path === '/api/alumni/a4'
          ? { data: alumniWithPlacement }
          : { success: true }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

const browser = await chromium.launch({ executablePath, headless: true })
try {
  for (const viewport of [{ width: 320, height: 780 }, { width: 390, height: 844 }, { width: 560, height: 900 }, { width: 561, height: 900 }, { width: 768, height: 900 }, { width: 1280, height: 960 }, { width: 1920, height: 1080 }]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await mock(page)
    await page.goto(`${baseURL}/dashboard/alumni/a3`)
    await page.getByRole('heading', { name: 'Nadia Putri', level: 1 }).waitFor()
    await page.getByRole('heading', { name: 'Penempatan Awal' }).waitFor()

    const metrics = await page.evaluate(() => {
      const card = document.querySelector('#placement-heading')?.closest('.alumni-detail-card')
      const editor = document.querySelector('.initial-placement-editor')
      return {
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        cardWidth: card?.getBoundingClientRect().width ?? 0,
        editorWidth: editor?.getBoundingClientRect().width ?? 0,
      }
    })
    assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1, `${viewport.width}px memiliki overflow horizontal`)
    assert.ok(metrics.editorWidth >= metrics.cardWidth - 50, `${viewport.width}px editor penempatan belum memenuhi lebar kartu`)
    assert.equal(await page.getByLabel('Negara tujuan (wajib)').isVisible(), true)
    assert.equal(await page.getByRole('button', { name: 'Simpan penempatan awal' }).isVisible(), true)

    await page.getByRole('button', { name: 'Simpan penempatan awal' }).click()
    await page.getByText('Negara tujuan wajib dipilih.').waitFor()
    const validationLayout = await page.evaluate(() => {
      const country = document.querySelector('#placement-negara-tujuan-wajib')
      const status = document.querySelector('#placement-status-awal-wajib')
      const secured = document.querySelector('.initial-placement-editor .consent-check')
      const error = document.querySelector('#placement-negara-tujuan-wajib-error')
      const rect = element => {
        const bounds = element?.getBoundingClientRect()
        return bounds ? { top: bounds.top, bottom: bounds.bottom } : null
      }
      return {
        country: rect(country),
        status: rect(status),
        secured: rect(secured),
        error: rect(error),
      }
    })
    assert.ok(validationLayout.error.top >= validationLayout.country.bottom, `${viewport.width}px pesan error menimpa kontrol negara`)
    if (viewport.width >= 768) {
      assert.ok(Math.abs(validationLayout.country.top - validationLayout.status.top) <= 1, `${viewport.width}px status awal bergeser saat negara error`)
      assert.ok(Math.abs(validationLayout.country.top - validationLayout.secured.top) <= 1, `${viewport.width}px checkbox penempatan bergeser saat negara error`)
    }
    if (viewport.width === 1280) await page.screenshot({ path: '../qa-alumni-detail-empty-1280.png', fullPage: true })

    await page.goto(`${baseURL}/dashboard/alumni/a4`)
    await page.getByRole('heading', { name: 'Alumni Aktif QA', level: 1 }).waitFor()
    await page.getByRole('button', { name: 'Edit penempatan' }).click()
    await page.locator('.placement-edit-form').waitFor()
    const editLayout = await page.evaluate(() => {
      const country = document.querySelector('#edit-country')?.getBoundingClientRect()
      const secured = document.querySelector('.placement-edit-form .consent-check')?.getBoundingClientRect()
      return {
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        country: country ? { top: country.top, bottom: country.bottom } : null,
        secured: secured ? { top: secured.top, bottom: secured.bottom } : null,
      }
    })
    assert.ok(editLayout.documentWidth <= editLayout.viewportWidth + 1, `${viewport.width}px form edit memiliki overflow horizontal`)
    if (viewport.width > 560) {
      assert.ok(Math.abs(editLayout.country.top - editLayout.secured.top) <= 1, `${viewport.width}px checkbox edit penempatan tidak sejajar dengan negara`)
    } else {
      assert.ok(editLayout.secured.top > editLayout.country.bottom, `${viewport.width}px checkbox edit penempatan bertabrakan dengan negara`)
    }
    await page.close()
  }
  process.stdout.write('Detail placement container and edit-form alignment QA passed at 320px, 390px, 560px, 561px, 768px, 1280px, and 1920px.\n')
} finally {
  await browser.close()
}
