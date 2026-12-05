import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const projectRoot = resolve(import.meta.dirname, '..')
const workspaceRoot = resolve(projectRoot, '..')
const baseURL = process.env.FRONTEND_URL || 'http://localhost:5173'
const alumniId = process.env.ALUMNI_ID || 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
const chromePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(path => path && existsSync(path))
const envText = readFileSync(resolve(workspaceRoot, '.env'), 'utf8')
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^['"]|['"]$/g, '')

test('Detail Alumni editors and status validation remain reachable without mutating data', async () => {
  assert.ok(chromePath, 'Chrome atau Edge lokal diperlukan')
  assert.ok(password, 'LOCAL_TEST_PASSWORD diperlukan')
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })
  const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  try {
    await page.goto(`${baseURL}/auth/login`)
    await page.getByLabel('NPSN').fill('00000001')
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    await page.getByText('NPSN: 00000001').waitFor()
    await page.getByLabel('Kata sandi', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.waitForURL('**/dashboard')
    await page.goto(`${baseURL}/dashboard/alumni/${alumniId}`)
    await page.getByRole('heading', { level: 1 }).waitFor()

    await page.getByRole('button', { name: 'Edit identitas alumni' }).click()
    await page.getByRole('region', { name: 'Edit identitas alumni' }).waitFor()
    await page.getByRole('region', { name: 'Edit identitas alumni' }).getByRole('button', { name: 'Batal' }).click()
    await assert.rejects(page.getByRole('region', { name: 'Edit identitas alumni' }).waitFor({ state: 'visible', timeout: 500 }))

    await page.getByRole('button', { name: 'Edit penempatan' }).click()
    await page.getByRole('region', { name: 'Edit penempatan alumni' }).waitFor()
    await page.getByRole('region', { name: 'Edit penempatan alumni' }).getByRole('button', { name: 'Batal' }).click()
    await assert.rejects(page.getByRole('region', { name: 'Edit penempatan alumni' }).waitFor({ state: 'visible', timeout: 500 }))

    await page.getByRole('button', { name: /^Selesaikan Kontrak:/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Selesaikan Kontrak', exact: true }).click()
    await page.getByText('Tanggal selesai kontrak wajib diisi.').waitFor()
    await page.getByRole('dialog').getByLabel('Tanggal selesai kontrak (wajib)').fill('2100-01-01')
    await page.getByRole('dialog').getByRole('button', { name: 'Selesaikan Kontrak', exact: true }).click()
    await page.getByText('Tanggal selesai kontrak tidak boleh melewati hari ini.').first().waitFor()
    assert.equal(await page.getByText(/The contract end date field/i).count(), 0)
    await page.getByRole('dialog').getByRole('button', { name: 'Kembali' }).click()
    await page.getByRole('button', { name: /^Selesaikan Kontrak:/ }).waitFor()
  } finally {
    await context.close()
    await browser.close()
  }
})
