import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const projectRoot = resolve(import.meta.dirname, '..')
const workspaceRoot = resolve(projectRoot, '..')
const sourceRoot = 'D:/alvien/project/alumni-mendunia/alumni-mendunia'
const fixtureRoot = resolve(import.meta.dirname, 'fixtures/original-detail')
const outputDirectory = resolve(workspaceRoot, 'docs/visual-regression')
const baseURL = process.env.FRONTEND_URL || 'http://localhost:5173'
const alumniId = process.env.ALUMNI_ID || 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
const viewports = [
  { width: 320, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 900 },
  { width: 1280, height: 960 },
  { width: 1440, height: 1000 },
]

assert.ok(existsSync(join(sourceRoot, 'app/dashboard/alumni/[id]/page.tsx')), 'Source Detail Alumni tidak ditemukan')
mkdirSync(outputDirectory, { recursive: true })
const chromePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(path => path && existsSync(path))
if (!chromePath) throw new Error('Chrome atau Edge lokal diperlukan')

const envText = readFileSync(resolve(workspaceRoot, '.env'), 'utf8')
const passwordLine = envText.split(/\r?\n/).find(line => line.startsWith('LOCAL_TEST_PASSWORD='))
const password = process.env.LOCAL_TEST_PASSWORD || passwordLine?.slice('LOCAL_TEST_PASSWORD='.length).replace(/^['"]|['"]$/g, '')
if (!password) throw new Error('LOCAL_TEST_PASSWORD diperlukan')

async function loadLocalData(browser) {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  await page.goto(`${baseURL}/auth/login`)
  await page.getByLabel('NPSN').fill('00000001')
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByText('NPSN: 00000001').waitFor()
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForURL('**/dashboard')
  const payload = await page.evaluate(async id => {
    const [detail, session] = await Promise.all([fetch(`/api/alumni/${id}`), fetch('/api/auth/me')])
    if (!detail.ok || !session.ok) throw new Error(`API lokal gagal: detail ${detail.status}, session ${session.status}`)
    return { record: (await detail.json()).data, user: (await session.json()).user }
  }, alumniId)
  await context.close()
  return payload
}

const sourceConfig = (await import(pathToFileURL(join(sourceRoot, 'tailwind.config.ts')).href)).default
const css = await postcss([tailwindcss({
  ...sourceConfig,
  content: [
    join(sourceRoot, 'app/dashboard/alumni/[id]/page.tsx'),
    join(sourceRoot, 'components/dashboard-sidebar.tsx'),
    join(sourceRoot, 'components/dashboard-icon.tsx'),
    join(sourceRoot, 'components/alumni/**/*.tsx'),
    join(sourceRoot, 'components/ui/**/*.tsx'),
    join(fixtureRoot, 'main.tsx'),
  ],
})]).process(readFileSync(join(sourceRoot, 'app/globals.css'), 'utf8'), { from: undefined })

const browser = await chromium.launch({ executablePath: chromePath, headless: true })
let server
try {
  const { record, user } = await loadLocalData(browser)
  const dataModule = `export const record=${JSON.stringify(record)};export const user=${JSON.stringify(user)};`
  const accessModule = `
    import {record,user} from 'virtual:fixture-data';
    const rows={alumni:{...record,school_id:record.school.id},schools:{name:record.school.name},placements:record.placements??[]};
    function query(table){const q={select(){return q},eq(){return q},order(){return q},async maybeSingle(){return {data:rows[table]??null,error:null}},then(resolve,reject){return Promise.resolve({data:rows[table]??null,error:null}).then(resolve,reject)}};return q}
    export async function getAlumniAccess(){return {allowed:true,canWrite:true,role:'petugas_sekolah',userId:user.id,schoolId:record.school.id,schoolName:record.school.name,fullName:user.full_name,supabase:{from:query}}}
  `
  const historyModule = `
    import {record} from 'virtual:fixture-data';
    export async function getPlacementHistories(_client,ids){return new Map(ids.map(id=>[id,{entries:(record.status_histories??[]).filter(entry=>entry.placement_id===id).map(entry=>({...entry,changed_by_name:entry.actor_name})),error:false}]))}
  `
  const mocks = new Map([
    ['server-only', ''],
    ['next/headers', `export async function cookies(){return {get(){},set(){}}};export async function headers(){return {get(){return null}}}`],
    ['next/link', `import React from 'react';export default React.forwardRef(function Link({href,...props},ref){return React.createElement('a',{...props,ref,href:typeof href==='string'?href:'#'})})`],
    ['next/image', `import React from 'react';export default function Image({priority,...props}){return React.createElement('img',props)} `],
    ['next/navigation', `export const usePathname=()=>'/dashboard/alumni/${alumniId}';export const useRouter=()=>({refresh(){},push(){},replace(){}});export function redirect(value){throw Error('Unexpected redirect '+value)};export function notFound(){throw Error('Unexpected not found')}`],
    ['@/lib/alumni/access', accessModule],
    ['virtual:fixture-access', accessModule],
    ['@/lib/alumni/history', historyModule],
    ['virtual:fixture-history', historyModule],
    ['@/app/dashboard/alumni/actions', `export async function saveAlumni(){return {success:true}};export async function updatePlacementDetails(){return {success:true}};export async function registerPlacement(){return {success:true}};export async function registerAlumniWithPlacement(){return {success:true}}`],
    ['virtual:fixture-actions', `export async function saveAlumni(){return {success:true}};export async function updatePlacementDetails(){return {success:true}};export async function registerPlacement(){return {success:true}};export async function registerAlumniWithPlacement(){return {success:true}}`],
    ['@/app/dashboard/alumni/status-actions', `export async function changePlacementStatus(){return {success:true,message:'Tersimpan'}}`],
    ['virtual:fixture-status-actions', `export async function changePlacementStatus(){return {success:true,message:'Tersimpan'}}`],
  ])
  const plugin = {
    name: 'original-detail-reference',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'virtual:source-css') return '\0virtual:source-css.css'
      if (id === 'virtual:fixture-data' || mocks.has(id)) return `\0${id}`
    },
    load(id) {
      if (id === '\0virtual:fixture-data') return dataModule
      if (id === '\0virtual:source-css.css') return `:root{--font-inter:Inter,Arial,sans-serif;--font-plus-jakarta:'Plus Jakarta Sans',Inter,Arial,sans-serif}${css.css}`
      const key = id.slice(1)
      if (mocks.has(key)) return mocks.get(key)
    },
    configureServer(viteServer) {
      viteServer.middlewares.use((request, response, next) => {
        if (request.url === '/images/smk-bisa-hebat.webp') {
          response.setHeader('Content-Type', 'image/webp')
          response.end(readFileSync(join(sourceRoot, 'public/images/smk-bisa-hebat.webp')))
          return
        }
        const artifact = request.url?.match(/^\/__artifact\/(.+)$/)?.[1]
        if (artifact) {
          const path = resolve(outputDirectory, artifact)
          if (path.startsWith(outputDirectory) && existsSync(path)) {
            response.setHeader('Content-Type', 'image/png')
            response.end(readFileSync(path))
            return
          }
        }
        next()
      })
    },
  }
  server = await createServer({
    root: fixtureRoot,
    plugins: [plugin, react()],
    define: { 'process.env': '{}', 'process.env.NODE_ENV': '"test"' },
    resolve: {
      alias: [
        { find: /^@\/lib\/alumni\/access$/, replacement: 'virtual:fixture-access' },
        { find: /^@\/lib\/alumni\/history$/, replacement: 'virtual:fixture-history' },
        { find: /^@\/app\/dashboard\/alumni\/actions$/, replacement: 'virtual:fixture-actions' },
        { find: /^@\/app\/dashboard\/alumni\/status-actions$/, replacement: 'virtual:fixture-status-actions' },
        { find: '@', replacement: sourceRoot },
      ],
      dedupe: ['react', 'react-dom'],
    },
    server: { host: '127.0.0.1', port: 0, strictPort: false, fs: { allow: [sourceRoot, projectRoot] } },
    logLevel: 'error',
  })
  await server.listen()
  const address = server.httpServer.address()
  const fixtureURL = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 5174}`
  const page = await browser.newPage({ viewport: viewports[0], deviceScaleFactor: 1, reducedMotion: 'reduce' })
  const results = []
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await page.goto(fixtureURL, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { level: 1 }).waitFor()
    const originalName = `original-detail-${viewport.width}.png`
    await page.screenshot({ path: resolve(outputDirectory, originalName), fullPage: true })
    const targetName = `react-detail-${viewport.width}.png`
    if (!existsSync(resolve(outputDirectory, targetName))) continue
    await page.setViewportSize({ width: Math.max(900, viewport.width * 2), height: viewport.height })
    await page.goto(`${fixtureURL}/__comparison`, { waitUntil: 'domcontentloaded' }).catch(() => {})
    const metrics = await page.evaluate(async ({ fixtureURL, originalName, targetName, width }) => {
      const load = name => new Promise((resolveImage, reject) => { const image = new Image(); image.onload = () => resolveImage(image); image.onerror = reject; image.src = `${fixtureURL}/__artifact/${name}` })
      const [original, target] = await Promise.all([load(originalName), load(targetName)])
      const canvas = document.createElement('canvas')
      const height = Math.max(original.naturalHeight, target.naturalHeight)
      canvas.width = width * 2
      canvas.height = height
      const context = canvas.getContext('2d')
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(original, 0, 0); context.drawImage(target, width, 0)
      document.body.replaceChildren(canvas)
      document.body.style.margin = '0'
      const read = image => { const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,width,height);x.drawImage(image,0,0);return x.getImageData(0,0,width,height).data }
      const a=read(original),b=read(target);let changed=0,total=width*height
      for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>72)changed++}
      return { height, changedPixels: changed, totalPixels: total, changedRatio: changed/total }
    }, { fixtureURL, originalName, targetName, width: viewport.width })
    await page.screenshot({ path: resolve(outputDirectory, `side-by-side-detail-${viewport.width}.png`), fullPage: true })
    await page.setViewportSize(viewport)
    await page.evaluate(async ({ fixtureURL, originalName, targetName, width }) => {
      const load = name => new Promise((resolveImage, reject) => { const image = new Image(); image.onload = () => resolveImage(image); image.onerror = reject; image.src = `${fixtureURL}/__artifact/${name}` })
      const [original, target] = await Promise.all([load(originalName), load(targetName)])
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.max(original.naturalHeight, target.naturalHeight)
      const context = canvas.getContext('2d')
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(original, 0, 0)
      context.globalAlpha = 0.5
      context.drawImage(target, 0, 0)
      document.body.replaceChildren(canvas)
      document.body.style.margin = '0'
    }, { fixtureURL, originalName, targetName, width: viewport.width })
    await page.screenshot({ path: resolve(outputDirectory, `overlay-detail-${viewport.width}.png`), fullPage: true })
    await page.evaluate(async ({ fixtureURL, originalName, targetName, width }) => {
      const load = name => new Promise((resolveImage, reject) => { const image = new Image(); image.onload = () => resolveImage(image); image.onerror = reject; image.src = `${fixtureURL}/__artifact/${name}` })
      const [original, target] = await Promise.all([load(originalName), load(targetName)])
      const height = Math.max(original.naturalHeight, target.naturalHeight)
      const read = image => { const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,width,height);context.drawImage(image,0,0);return context.getImageData(0,0,width,height).data }
      const a = read(original)
      const b = read(target)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      const output = context.createImageData(width, height)
      for (let index = 0; index < a.length; index += 4) {
        const delta = Math.max(Math.abs(a[index] - b[index]), Math.abs(a[index + 1] - b[index + 1]), Math.abs(a[index + 2] - b[index + 2]))
        const value = 255 - Math.min(255, delta * 4)
        output.data[index] = value
        output.data[index + 1] = value
        output.data[index + 2] = value
        output.data[index + 3] = 255
      }
      context.putImageData(output, 0, 0)
      document.body.replaceChildren(canvas)
      document.body.style.margin = '0'
    }, { fixtureURL, originalName, targetName, width: viewport.width })
    await page.screenshot({ path: resolve(outputDirectory, `diff-detail-${viewport.width}.png`), fullPage: true })
    results.push({ ...viewport, ...metrics })
  }
  writeFileSync(resolve(outputDirectory, 'detail-parity-results.json'), JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 2))
  await page.close()
} finally {
  if (server) await server.close()
  await browser.close()
}
