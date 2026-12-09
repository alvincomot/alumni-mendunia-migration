import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const executablePath = candidates.find(path => existsSync(path))
const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'

test('public login and private-route redirect work at mobile width', async () => {
  assert.ok(executablePath, 'Set CHROME_PATH to a local Chrome or Edge executable')
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    await page.goto(baseURL + '/auth/login')
    await page.getByRole('heading', { name: 'Masuk ke sistem' }).waitFor()
    if (process.env.SCREENSHOT_PATH) await page.screenshot({ path: process.env.SCREENSHOT_PATH })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Login must fit mobile viewport')
    await page.getByRole('button', { name: 'Dinas' }).click()
    assert.equal(await page.getByLabel('Email').isVisible(), true)
    await page.getByRole('button', { name: 'Sekolah' }).click()
    await page.getByLabel('NPSN').fill('123')
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    assert.equal(await page.getByRole('alert').textContent(), 'NPSN harus terdiri dari 8 digit.')
    await page.goto(baseURL + '/dashboard/alumni')
    await page.waitForURL('**/auth/login')
    assert.equal(await page.getByRole('heading', { name: 'Masuk ke sistem' }).isVisible(), true)
  } finally {
    await browser.close()
  }
})

test('school lookup handles a fictional NPSN without a server error', async () => {
  assert.ok(executablePath, 'Set CHROME_PATH to a local Chrome or Edge executable')
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    await page.goto(baseURL + '/auth/login')
    await page.getByLabel('NPSN').fill('12345678')
    const responsePromise = page.waitForResponse(response => response.url().includes('/api/auth/schools/resolve'))
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    const response = await responsePromise
    assert.ok(response.status() < 500, `School lookup returned HTTP ${response.status()}`)
    if (response.ok()) await page.getByText('NPSN: 12345678').waitFor()
    else await page.getByRole('alert').waitFor()
  } finally {
    await browser.close()
  }
})

test('mail recovery navigation and token URL cleanup stay separate by account type', async () => {
  assert.ok(executablePath, 'Set CHROME_PATH to a local Chrome or Edge executable')
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    await page.goto(baseURL + '/auth/login')
    await page.getByRole('button', { name: 'Dinas' }).click()
    await page.getByRole('link', { name: 'Lupa kata sandi?' }).click()
    await page.getByRole('heading', { name: 'Pulihkan kata sandi Dinas' }).waitFor()
    await page.getByRole('link', { name: 'Kembali ke login' }).click()
    await page.getByRole('heading', { name: 'Masuk ke sistem' }).waitFor()
    await page.goto(baseURL + '/auth/school-recovery?npsn=00000001')
    await page.getByRole('heading', { name: 'Pulihkan kata sandi Sekolah' }).waitFor()
    assert.equal(await page.locator('#mail-npsn').inputValue(), '00000001')
    await page.goto(baseURL + '/auth/update-password?flow=school_activation&npsn=00000001&token=' + 'f'.repeat(64))
    await page.getByRole('heading', { name: 'Buat kata sandi baru' }).waitFor()
    assert.equal(new URL(page.url()).search, '', 'The token must be removed from the address bar')
    assert.equal(await page.getByRole('link', { name: 'Minta tautan baru' }).getAttribute('href'), '/auth/school-recovery?npsn=00000001')
    await page.goto(baseURL + '/auth/update-password?flow=dinas_recovery&email=example%40test.invalid#token=' + 'e'.repeat(64))
    await page.getByRole('heading', { name: 'Buat kata sandi baru' }).waitFor()
    assert.equal(new URL(page.url()).hash, '', 'A fragment token must be removed from the address bar')
  } finally {
    await browser.close()
  }
})
