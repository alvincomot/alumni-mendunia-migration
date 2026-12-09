import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://localhost:5173'
assert.ok(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname), 'Visual QA hanya boleh memakai frontend lokal')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Chrome atau Edge lokal diperlukan')

const envPath = resolve(import.meta.dirname, '../../.env')
const envText = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^['"]|['"]$/g, '')
if (!password) throw new Error('LOCAL_TEST_PASSWORD diperlukan untuk data lokal')

const outputDirectory = resolve(import.meta.dirname, '../../docs/visual-regression')
mkdirSync(outputDirectory, { recursive: true })
const alumniId = process.env.ALUMNI_ID || 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
const viewports = [
  { width: 320, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1280, height: 960 },
  { width: 1440, height: 1000 },
]

async function signIn(page) {
  page.setDefaultTimeout(20000)
  await page.goto(`${baseURL}/auth/login`)
  await page.getByLabel('NPSN').fill('00000001')
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByText('NPSN: 00000001').waitFor()
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForURL('**/dashboard')
}

const browser = await chromium.launch({ executablePath, headless: true })
const results = []
try {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 1, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const errors = []
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', error => errors.push(error.message))
  await signIn(page)
  errors.length = 0
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await page.goto(`${baseURL}/dashboard/alumni/${alumniId}`)
    await page.getByRole('heading', { level: 1 }).waitFor()
    await page.getByRole('heading', { name: 'Riwayat Status' }).waitFor()
    const metrics = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      bodyWidth: document.body.scrollWidth,
    }))
    const screenshot = resolve(outputDirectory, `react-detail-${viewport.width}.png`)
    await page.screenshot({ path: screenshot, fullPage: true })
    results.push({ ...viewport, screenshot, errors: [...errors], horizontalOverflow: Math.max(metrics.documentWidth, metrics.bodyWidth) > metrics.viewportWidth + 1, metrics })
    errors.length = 0
  }
  await context.close()
} finally {
  await browser.close()
}

writeFileSync(resolve(outputDirectory, 'react-detail-results.json'), JSON.stringify(results, null, 2))
if (results.some(result => result.errors.length || result.horizontalOverflow)) {
  throw new Error(`Visual QA menemukan masalah: ${JSON.stringify(results, null, 2)}`)
}
console.log(JSON.stringify(results, null, 2))
