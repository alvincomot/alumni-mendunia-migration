import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
assert.ok(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname), 'CSRF test requires localhost')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
const envPath = resolve(import.meta.dirname, '../../.env')
const envText = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^["']|["']$/g, '')

test('an authenticated session rejects a POST without the CSRF header', { timeout: 30000 }, async t => {
  if (!executablePath || !password) return t.skip('Local browser and fictional test password are required')
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto(baseURL + '/auth/login')
    await page.getByLabel('NPSN').fill('00000001')
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    await page.getByText('NPSN: 00000001').waitFor()
    await page.getByLabel('Kata sandi', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.waitForURL('**/dashboard')

    const sessionCookies = await context.cookies()
    assert.ok(sessionCookies.some(cookie => cookie.name.endsWith('-session') && cookie.httpOnly), 'Login must create a real Laravel session')
    const response = await context.request.post(baseURL + '/api/monitoring/pageview', {
      headers: { Origin: baseURL, Referer: baseURL + '/dashboard', Accept: 'application/json' },
      data: { path: '/dashboard' },
    })
    assert.equal(response.status(), 419)
    await context.close()
  } finally {
    await browser.close()
  }
})
