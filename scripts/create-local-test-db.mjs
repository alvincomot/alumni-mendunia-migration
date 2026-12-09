import { spawnSync } from 'node:child_process';

const sql = [
  'CREATE DATABASE IF NOT EXISTS alumni_mendunia_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
  "GRANT ALL PRIVILEGES ON alumni_mendunia_test.* TO 'alumni_dev'@'%'",
  'FLUSH PRIVILEGES',
].join('; ') + ';';

const result = spawnSync('docker', [
  'compose', 'exec', '-T', 'db', 'sh', '-c',
  'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD"',
], { input: sql, stdio: ['pipe', 'inherit', 'inherit'], shell: false });

process.exit(result.status ?? 1);
