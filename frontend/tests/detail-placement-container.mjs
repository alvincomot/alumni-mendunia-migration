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

async function mock(page) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const body = path === '/api/auth/me' ? { user } : path === '/api/alumni/a3' ? { data: alumni } : { success: true }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

const browser = await chromium.launch({ executablePath, headless: true })
try {
  for (const viewport of [{ width: 320, height: 780 }, { width: 390, height: 844 }, { width: 768, height: 900 }, { width: 1280, height: 960 }]) {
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
    await page.close()
  }
  process.stdout.write('Detail placement container QA passed at 320px, 390px, 768px, and 1280px.\n')
} finally {
  await browser.close()
}
