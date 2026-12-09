import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const baseURL = process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) {
  throw new Error('Visual capture requires a local frontend')
}
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!executablePath) throw new Error('Local Chrome or Edge is required')

const browser = await chromium.launch({ executablePath, headless: true })
try {
  for (const [name, width, height] of [['desktop', 1280, 1024], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    await page.goto(baseURL + '/auth/login')
    await page.getByRole('heading', { name: 'Masuk ke sistem' }).waitFor()
    await page.screenshot({ path: `../login-${name}-current.png` })
    await page.close()
  }
} finally {
  await browser.close()
}
