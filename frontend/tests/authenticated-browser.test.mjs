import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
const target = new URL(baseURL)
assert.ok(['localhost', '127.0.0.1'].includes(target.hostname), 'Authenticated browser tests require a local target')

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean)
const executablePath = candidates.find(path => existsSync(path))
const localEnv = resolve(import.meta.dirname, '../../.env')
const envText = existsSync(localEnv) ? readFileSync(localEnv, 'utf8') : ''
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^['"]|['"]$/g, '')

const alumniIds = ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2']
const studentIds = ['cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2']

async function signIn(page, identity, mode) {
  // The local PHP container is intentionally exercised end-to-end and may
  // serialize several auth/pageview requests on a cold Windows Docker host.
  page.setDefaultTimeout(15000)
  await page.goto(baseURL + '/auth/login')
  await page.getByRole('heading', { name: 'Masuk ke sistem' }).waitFor()
  if (mode === 'school') {
    await page.getByLabel('NPSN').fill(identity)
    await page.getByRole('button', { name: 'Lanjutkan' }).click()
    try { await page.getByText(`NPSN: ${identity}`).waitFor() }
    catch (error) { throw new Error(`School lookup failed: ${(await page.getByRole('alert').allTextContents()).join(' | ')}`, { cause: error }) }
  } else {
    await page.getByRole('button', { name: 'Dinas' }).click()
    await page.getByLabel('Email').fill(identity)
  }
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  try { await page.waitForURL('**/dashboard', { timeout: 8000 }) }
  catch (error) { throw new Error(`Login did not reach dashboard: ${(await page.getByRole('alert').allTextContents()).join(' | ')}`, { cause: error }) }
  await page.getByText('Total Alumni').waitFor()
  if (process.env.DASHBOARD_SCREENSHOT_PATH) await page.screenshot({ path: process.env.DASHBOARD_SCREENSHOT_PATH, fullPage: true })
}

async function openList(page, path, expectedMinimumRows) {
  await page.goto(baseURL + path)
  try { await page.getByRole('table').waitFor() }
  catch (error) { throw new Error(`List ${path} did not load: ${(await page.getByRole('alert').allTextContents()).join(' | ')}; headings: ${(await page.getByRole('heading').allTextContents()).join(' | ')}`, { cause: error }) }
  assert.ok(await page.locator('tbody tr').count() >= expectedMinimumRows)
}

async function openDetail(page, path, allowed) {
  await page.goto(baseURL + path)
  if (allowed) {
    await page.locator('.record-detail').getByRole('heading', { level: 1 }).waitFor()
    assert.equal(await page.getByText('Data tidak ditemukan').count(), 0)
  } else {
    await page.getByRole('heading', { name: 'Data tidak ditemukan' }).waitFor()
  }
}

test('local fictitious users receive scoped read-only pages', { timeout: 420000 }, async t => {
  if (!executablePath || !password) return t.skip('Local Chrome and LOCAL_TEST_PASSWORD are required')
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    for (const account of [
      { identity: '00000001', mode: 'school', listCount: 1, own: 0, other: 1 },
      { identity: '00000002', mode: 'school', listCount: 1, own: 1, other: 0 },
      { identity: 'admin@example.test', mode: 'dinas', listCount: 2 },
      { identity: 'viewer@example.test', mode: 'dinas', listCount: 2 },
    ]) {
      if (process.env.ONLY_ACCOUNT && process.env.ONLY_ACCOUNT !== account.identity) continue
      await t.test(account.identity, { timeout: 90000 }, async () => {
        const context = await browser.newContext()
        const page = await context.newPage()
        if (process.env.DEBUG_AUTH) {
          page.on('console', message => console.log('browser console', message.type(), message.text()))
          page.on('pageerror', error => console.log('browser pageerror', error.message))
          page.on('response', async response => {
          if (!/\/(sanctum\/csrf-cookie|api\/)/.test(new URL(response.url()).pathname)) return
          const requestHeaders = await response.request().allHeaders()
          const cookies = await context.cookies()
          console.log('auth diagnostic', response.request().method(), new URL(response.url()).pathname, response.status(), 'xsrf header', Boolean(requestHeaders['x-xsrf-token']), 'cookies', cookies.map(cookie => `${cookie.name}:${cookie.domain}:${cookie.path}`))
          })
        }
        try {
          await signIn(page, account.identity, account.mode)
          const pageviewResponse = page.waitForResponse(response =>
            new URL(response.url()).pathname === '/api/monitoring/pageview' && response.request().method() === 'POST'
          )
          await openList(page, '/dashboard/alumni', account.listCount)
          assert.equal((await pageviewResponse).status(), 204)
          await openList(page, '/dashboard/murid-aktif', account.listCount)
          const ownIds = account.own === undefined ? [0, 1] : [account.own]
          for (const index of ownIds) {
            await openDetail(page, `/dashboard/alumni/${alumniIds[index]}`, true)
            await openDetail(page, `/dashboard/murid-aktif/${studentIds[index]}`, true)
            if (account.mode === 'school') await page.getByRole('button', { name: 'Hapus murid' }).waitFor()
            else assert.equal(await page.getByRole('button', { name: 'Hapus murid' }).count(), 0)
          }
          if (account.other !== undefined) {
            await openDetail(page, `/dashboard/alumni/${alumniIds[account.other]}`, false)
            await openDetail(page, `/dashboard/murid-aktif/${studentIds[account.other]}`, false)
            await page.goto(baseURL + '/dashboard/schools')
            await page.getByRole('heading', { name: 'Akses ditolak' }).waitFor()
            await page.goto(baseURL + '/dashboard/reports')
            await page.getByRole('heading', { name: 'Akses ditolak' }).waitFor()
          } else {
            await page.goto(baseURL + '/dashboard/schools')
            await page.getByRole('heading', { name: 'Manajemen Sekolah' }).waitFor()
            await page.getByRole('table').waitFor()
            await page.goto(baseURL + '/dashboard/reports')
            await page.getByRole('heading', { name: 'Laporan Alumni' }).waitFor()
            await page.getByRole('table').waitFor()
            if (account.identity === 'admin@example.test') {
              const downloadPromise = page.waitForEvent('download')
              await page.getByRole('button', { name: 'Unduh CSV' }).click()
              const download = await downloadPromise
              assert.match(download.suggestedFilename(), /^laporan-alumni-\d{4}-\d{2}-\d{2}\.csv$/)
              await page.goto(baseURL + '/dashboard/users')
              await page.getByRole('heading', { name: 'Manajemen Pengguna' }).waitFor()
              await page.getByRole('table').waitFor()
              await page.goto(baseURL + '/dashboard/monitoring')
              await page.getByRole('heading', { name: 'Monitoring Sistem' }).waitFor()
              await page.getByText('Total sekolah').waitFor()
              await page.getByRole('tab', { name: 'Audit Log' }).click()
              await page.getByRole('table').or(page.getByRole('heading', { name: 'Belum ada perubahan tercatat' })).waitFor()
            } else {
              await page.goto(baseURL + '/dashboard/users')
              await page.getByRole('heading', { name: 'Akses ditolak' }).waitFor()
              await page.goto(baseURL + '/dashboard/monitoring')
              await page.getByRole('heading', { name: 'Akses ditolak' }).waitFor()
            }
          }
          if (account.identity === 'viewer@example.test') {
            assert.equal(await page.getByRole('button', { name: /edit|hapus|simpan/i }).count(), 0)
          }
        } finally { await context.close() }
      })
    }
  } finally { await browser.close() }
})
