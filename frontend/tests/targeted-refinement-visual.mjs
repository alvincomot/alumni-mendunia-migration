import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://localhost:5173'
assert.ok(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname), 'Visual QA hanya boleh memakai frontend lokal')

const phase = process.env.CAPTURE_PHASE || 'after'
assert.ok(['before', 'after'].includes(phase), 'CAPTURE_PHASE harus before atau after')

const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Chrome atau Edge lokal diperlukan')

const envPath = resolve(import.meta.dirname, '../../.env')
const envText = existsSync(envPath) ? readFileSync(envPath, 'utf8') : ''
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^["']|["']$/g, '')
if (!password) throw new Error('LOCAL_TEST_PASSWORD diperlukan untuk data lokal')

const outputDirectory = resolve(import.meta.dirname, `../../docs/targeted-refinement/${phase}`)
mkdirSync(outputDirectory, { recursive: true })

const viewports = [
  { width: 320, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1280, height: 960 },
  { width: 1440, height: 1000 },
]
const screens = [
  { name: 'dashboard', path: '/dashboard', heading: 'Dashboard', ready: 'Ringkasan Murid Aktif' },
  { name: 'add-alumni', path: '/dashboard/alumni/new', heading: 'Tambah Alumni', ready: 'Identitas Alumni' },
  { name: 'add-student', path: '/dashboard/murid-aktif/new', heading: 'Tambah Murid Aktif', ready: 'Identitas Murid' },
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

  for (const screen of screens) {
    for (const viewport of viewports) {
      errors.length = 0
      await page.setViewportSize(viewport)
      await page.goto(`${baseURL}${screen.path}`)
      await page.getByRole('heading', { name: screen.heading, level: 1 }).waitFor()
      await page.getByText(screen.ready, { exact: true }).first().waitFor()
      await page.waitForTimeout(150)

      const metrics = await page.evaluate(() => {
        const root = document.documentElement
        const main = document.querySelector('#main-content')
        const shell = document.querySelector('.student-form-shell')
        const summary = document.querySelector('.dashboard-student-summary')
        const visible = element => {
          const style = getComputedStyle(element)
          const box = element.getBoundingClientRect()
          return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && box.width > 0 && box.height > 0
        }
        const rect = element => element ? (() => {
          const box = element.getBoundingClientRect()
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height }
        })() : null
        return {
          viewportWidth: root.clientWidth,
          documentWidth: root.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          mainWidth: main?.scrollWidth ?? 0,
          mainClientWidth: main?.clientWidth ?? 0,
          summaryItems: summary?.querySelectorAll(':scope > div').length ?? 0,
          summary: rect(summary),
          formShell: rect(shell),
          stepCount: document.querySelectorAll('.form-steps > *').length,
          headerStudentCtaCount: [...document.querySelectorAll('.page-actions a, .page-actions button')]
            .filter(element => element.textContent?.trim().toLowerCase().includes('tambah murid aktif')).length,
          tinyText: [...document.querySelectorAll('body *')]
            .filter(element => visible(element) && !element.closest('.sr-only') && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()) && Number.parseFloat(getComputedStyle(element).fontSize) < 11.9)
            .map(element => `${element.tagName.toLowerCase()}.${element.className || ''}:${getComputedStyle(element).fontSize}`),
          smallTargets: [...document.querySelectorAll('a, button, input:not([type="hidden"]), select, textarea, summary')]
            .filter(element => {
              if (!visible(element) || element.closest('.sr-only')) return false
              const box = element.getBoundingClientRect()
              if (element.matches('input[type="checkbox"], input[type="radio"]')) {
                const label = element.closest('label')
                if (label) { const labelBox = label.getBoundingClientRect(); return labelBox.width < 24 || labelBox.height < 24 }
              }
              return box.width < 24 || box.height < 24
            })
            .map(element => `${element.tagName.toLowerCase()}#${element.id}.${element.className || ''}`),
          unlabeledFields: [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')]
            .filter(element => visible(element) && !element.getAttribute('aria-label') && !element.getAttribute('aria-labelledby') && !(element.id && document.querySelector(`label[for="${CSS.escape(element.id)}"]`)) && !element.closest('label'))
            .map(element => `${element.tagName.toLowerCase()}#${element.id}`),
        }
      })
      const screenshot = resolve(outputDirectory, `${screen.name}-${viewport.width}.png`)
      await page.screenshot({ path: screenshot, fullPage: true })
      let targetScreenshot = null
      if (screen.name === 'dashboard') {
        targetScreenshot = resolve(outputDirectory, `${screen.name}-summary-${viewport.width}.png`)
        await page.locator('.student-summary').screenshot({ path: targetScreenshot })
      }
      results.push({
        phase,
        screen: screen.name,
        ...viewport,
        screenshot,
        targetScreenshot,
        errors: [...errors],
        horizontalOverflow: Math.max(metrics.documentWidth, metrics.bodyWidth) > metrics.viewportWidth + 1 || metrics.mainWidth > metrics.mainClientWidth + 1,
        accessibilityIssues: [...metrics.tinyText, ...metrics.smallTargets, ...metrics.unlabeledFields],
        metrics,
      })
    }
  }

  if (phase === 'after') {
    for (const viewport of viewports) {
      errors.length = 0
      await page.setViewportSize(viewport)
      await page.goto(`${baseURL}/dashboard/murid-aktif/new`)
      await page.getByLabel('Nama murid (wajib)').fill('Pemeriksaan tampilan')
      await page.getByLabel('Konsentrasi keahlian (wajib)').fill('Teknik komputer')
      await page.getByLabel('Status KJP (wajib)').selectOption('tidak')
      await page.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
      await page.getByRole('heading', { name: 'Pelatihan dan Penempatan' }).waitFor()
      const currentStep = await page.locator('.form-step[aria-current="step"] .form-step-copy b').textContent()
      assert.equal(currentStep?.trim(), 'Pelatihan dan Penempatan')
      const metrics = await page.evaluate(() => {
        const visible = element => {
          const style = getComputedStyle(element)
          const box = element.getBoundingClientRect()
          return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && box.width > 0 && box.height > 0
        }
        return {
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          tinyText: [...document.querySelectorAll('body *')]
            .filter(element => visible(element) && !element.closest('.sr-only') && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()) && Number.parseFloat(getComputedStyle(element).fontSize) < 11.9)
            .map(element => `${element.tagName.toLowerCase()}.${element.className || ''}:${getComputedStyle(element).fontSize}`),
          smallTargets: [...document.querySelectorAll('a, button, input:not([type="hidden"]), select, textarea, summary')]
            .filter(element => {
              if (!visible(element) || element.closest('.sr-only')) return false
              const box = element.getBoundingClientRect()
              if (element.matches('input[type="checkbox"], input[type="radio"]')) {
                const label = element.closest('label')
                if (label) { const labelBox = label.getBoundingClientRect(); return labelBox.width < 24 || labelBox.height < 24 }
              }
              return box.width < 24 || box.height < 24
            })
            .map(element => `${element.tagName.toLowerCase()}#${element.id}.${element.className || ''}`),
        }
      })
      const screenshot = resolve(outputDirectory, `add-student-step-2-${viewport.width}.png`)
      await page.screenshot({ path: screenshot, fullPage: true })
      results.push({
        phase,
        screen: 'add-student-step-2',
        ...viewport,
        screenshot,
        targetScreenshot: null,
        errors: [...errors],
        horizontalOverflow: Math.max(metrics.documentWidth, metrics.bodyWidth) > metrics.viewportWidth + 1,
        accessibilityIssues: [...metrics.tinyText, ...metrics.smallTargets],
        metrics,
      })
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${baseURL}/dashboard/alumni/new`)
    await page.getByRole('button', { name: 'Lanjut ke penempatan' }).click()
    await page.getByText('Nama lengkap wajib diisi.').waitFor()
    assert.equal(await page.locator('#alumni-name').evaluate(element => element === document.activeElement), true)

    await page.goto(`${baseURL}/dashboard/murid-aktif/new`)
    await page.getByRole('button', { name: 'Lanjut ke pelatihan' }).click()
    await page.getByText('Nama murid wajib diisi.').waitFor()
    assert.equal(await page.getByLabel('Nama murid (wajib)').evaluate(element => element === document.activeElement), true)
  }
  await context.close()
} finally {
  await browser.close()
}

writeFileSync(resolve(outputDirectory, 'results.json'), JSON.stringify(results, null, 2))
if (results.some(result => result.errors.length || result.horizontalOverflow || result.accessibilityIssues.length)) {
  throw new Error(`Visual QA menemukan masalah: ${JSON.stringify(results, null, 2)}`)
}
console.log(JSON.stringify(results, null, 2))
