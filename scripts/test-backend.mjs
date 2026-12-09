import { spawnSync } from 'node:child_process'

const args = [
  'compose', 'exec', '-T',
  '-e', 'APP_ENV=testing',
  '-e', 'DB_DATABASE=alumni_mendunia_test',
  'backend', 'php', 'artisan', 'test',
  ...process.argv.slice(2),
]

const result = spawnSync('docker', args, { stdio: 'inherit', shell: false })
if (result.error) {
  process.stderr.write(`${result.error.message}\n`)
  process.exit(1)
}
process.exit(result.status ?? 1)
