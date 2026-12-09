import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const envPath = new URL('../.env', import.meta.url)
let contents = readFileSync(envPath, 'utf8')
let password = contents.match(/^LOCAL_TEST_PASSWORD=(.+)$/m)?.[1]
if (!password) {
  password = randomBytes(24).toString('base64url')
  contents += `${contents.endsWith('\n') ? '' : '\n'}LOCAL_TEST_PASSWORD=${password}\n`
  writeFileSync(envPath, contents, { mode: 0o600 })
}

const result = spawnSync('docker', [
  'compose', 'exec', '-T',
  '-e', `LOCAL_TEST_PASSWORD=${password}`,
  'backend', 'php', 'artisan', 'db:seed', '--class=LocalDemoSeeder', '--force',
], { stdio: 'inherit', shell: false })

if (result.error) {
  process.stderr.write(`${result.error.message}\n`)
  process.exit(1)
}
if (result.status === 0) {
  process.stdout.write('Fictional local accounts are ready; password remains in ignored root .env.\n')
}
process.exit(result.status ?? 1)
