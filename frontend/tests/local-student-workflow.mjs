import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
const target = new URL(baseURL)
assert.ok(['localhost', '127.0.0.1'].includes(target.hostname), 'Write E2E requires localhost')
assert.equal(process.env.RUN_LOCAL_WRITE_E2E, '1', 'Set RUN_LOCAL_WRITE_E2E=1 only with the isolated fictional local fixture')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
const envPath = resolve(import.meta.dirname, '../../.env')
const envText = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^["']|["']$/g, '')
assert.ok(executablePath && password, 'Local browser and fictional test password are required')

test('school staff can create, edit, finish training and delete a fictional student', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    await page.goto(baseURL + '/auth/login')
    await page.getByLabel('NPSN').fill('00000001')
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    await page.getByText('NPSN: 00000001').waitFor()
    await page.getByLabel('Kata sandi', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.waitForURL('**/dashboard')

    await page.goto(baseURL + '/dashboard/murid-aktif/new')
    await page.getByRole('heading', { name: 'Tambah Murid Aktif' }).waitFor()
    const name = `Murid Uji Migrasi ${Date.now()}`
    await page.getByLabel('Nama murid (wajib)').fill(name)
    await page.getByLabel('Konsentrasi keahlian (wajib)').fill('Teknik Mesin Fiktif')
    await page.getByLabel('Status KJP (wajib)').selectOption('tidak')
    await page.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
    await page.getByLabel('Status pelatihan (wajib)').selectOption('aktif_pelatihan')
    await page.getByLabel('Nama LKP / SO / P3MI (wajib)').fill('LKP Fiktif')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Simpan Murid' }).click()
    await page.waitForURL(/\/dashboard\/murid-aktif\/[0-9a-f-]{36}$/)
    await page.getByRole('heading', { name }).waitFor()
    await page.getByText('LKP Fiktif', { exact: true }).first().waitFor()

    await page.getByRole('button', { name: 'Edit data murid' }).click()
    await page.getByLabel('Konsentrasi keahlian (wajib)').fill('Teknik Otomotif Fiktif')
    await page.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
    await page.getByRole('button', { name: 'Simpan perubahan' }).click()
    await page.getByText('Teknik Otomotif Fiktif').first().waitFor()
    await page.getByRole('button', { name: 'Selesaikan Pelatihan' }).click()
    const finishResponse = page.waitForResponse(response => response.request().method() === 'PATCH' && response.url().includes('/finish-training'))
    await page.getByRole('button', { name: 'Ya, selesaikan' }).click()
    const finished = await finishResponse
    assert.equal(finished.status(), 200, `Finish training failed: ${await finished.text()}`)
    await page.getByRole('button', { name: 'Selesaikan Pelatihan' }).waitFor({ state: 'hidden' })
    await page.getByText('Sudah selesai pelatihan', { exact: true }).first().waitFor()
    assert.ok((await page.locator('.history-card li').count()) >= 2)

    await page.getByRole('button', { name: 'Hapus murid' }).click()
    const deleteResponse = page.waitForResponse(response =>
      response.request().method() === 'DELETE' && /\/api\/active-students\/[0-9a-f-]{36}$/.test(new URL(response.url()).pathname)
    )
    await page.getByRole('button', { name: 'Ya, hapus murid' }).click()
    const deletion = await deleteResponse
    assert.equal(deletion.status(), 204, `Delete failed: ${(await page.getByRole('alert').allTextContents()).join(' | ')}`)
    await page.waitForURL('**/dashboard/murid-aktif')
    await page.getByRole('table').waitFor()
    assert.equal(await page.getByText(name).count(), 0)
  } finally {
    await browser.close()
  }
})
