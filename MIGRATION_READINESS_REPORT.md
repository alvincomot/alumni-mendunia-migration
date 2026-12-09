# Migration readiness â€” Phase 0

Date: 2026-11-26 (Asia/Jakarta)

## Decision

**Phase 0 backup verification: PASS for the local source snapshot. Full migration readiness: BLOCKED.** No React, Laravel, MariaDB, production database, or deployment changes have begun. Phase 1 may perform read-only inventory in the separate migration workspace; implementation and data movement must wait for the missing evidence below.

## Verified source and backup

| Item | Evidence |
| --- | --- |
| Source | `D:\alvien\project\alumni-mendunia\alumni-mendunia` |
| Active branch / HEAD | `feat/stitch-dashboard-redesign` / `bbb4b4cd764f6fe77bb94c73af0a9bbc7388cd26` |
| Source worktree | Clean at verification; no uncommitted files found |
| Current snapshot | `D:\alvien\backups\alumni-mendunia-phase0-20261126-123756` |
| Previous snapshot | `D:\alvien\backups\alumni-mendunia-pre-migration-20261126-122536` (preserved) |
| Current file verification | 834 included source files, 834 backup files; 0 missing, extra, or SHA-256 mismatches |
| Current checksum file | `_backup-metadata/SHA256SUMS.tsv`; 834 entries rechecked against backup, 0 failures; SHA-256 `E39C0D0F3827164B3EF683681F2EE329CE534DAFAC2FF17294992026F093DA12` |
| Git history | Bundle verification exit 0; `git fsck --full --no-reflogs` exit 0 in backup; bundle SHA-256 `00FCCE332B12D6E3DDF75377AF5DA87503D3AB373735E66B71892D7BD9251820` |
| Previous snapshot | 833/833 checksum entries rechecked, 0 failures; HEAD `cbc2cdd084f6e474f62a48381b9e6a3533ea72a2` |
| Backup access | Windows ACL inheritance disabled; current user, SYSTEM, and Administrators have access |

The snapshot includes the source tree, Git metadata, ignored local configuration files, tests, docs, and design references. Generated `.next` and `node_modules` directories were excluded because they can be rebuilt. Do not upload the backup, checksum list, or environment files to Git or a public web root. The backup is about 10.45 MB of included source files, plus metadata and Git bundle. The newer snapshot captures the current committed login change; the older snapshot remains intact.

Both backup locations and the original source reside on partitions of physical disk 0. Therefore, two directory copies do **not** yet provide protection against disk failure. A separately stored, encrypted copy and a restore rehearsal are still required for disaster recovery.

## Initial read-only inventory

- The active repository is a Next.js application; `package.json` contains Next.js development/build scripts and k6 performance scripts.
- `app/` currently contains 21 `page.tsx` files and 4 `route.ts` files. The prior k6 discovery reported 20 page routes and 4 handlers; Phase 1 must reconcile file count against routable URLs and route groups before claiming coverage.
- `supabase/migrations/` contains 19 SQL migration files. This count does not prove which migrations ran on the hosted database or what objects exist there now.
- `docs/` contains 16 files; `design-reference/` contains 8 files. Feature and visual parity still require full per-route and per-component audit.
- No application source file was edited during this phase.
- Local `supabase`, `pg_dump`, `psql`, `php`, `composer`, and MariaDB/MySQL client commands are unavailable. The local environment file does not contain a database-password key. This prevents a verified hosted database dump from this workstation with the currently available configuration.

## Readiness blockers and required evidence

| Area | Current evidence | Required before implementation or data migration |
| --- | --- | --- |
| Hosted Supabase database | No current logical backup or tested restore was available in this workspace | Approved, private export of required schemas/data including auth identities, row counts, relationships, and a restore rehearsal on an isolated target. A repository copy is insufficient. |
| Supabase Storage | No bucket object export or inventory was available | Inventory and separate backup of bucket metadata and binary objects, with checksum and restore verification. |
| Hosting account | No account-specific cPanel/SSH/PHP/MariaDB information was available | Verify PHP version and Laravel extensions, MariaDB version/limits, SSH/Composer, cron, disk/inodes, TLS, subdomain document-root options, and SMTP policy in the actual Unlimited Medium account. Do not share passwords in this report. |
| Secure backend layout | Rumahweb's public cPanel guide states subdomain document roots are restricted to `public_html` and descendants; the requested `backend/public` layout with private Laravel files outside the public root is not yet proven feasible on this account | Validate a layout that serves only Laravel `public` through `api` while keeping `.env`, `vendor`, storage, and application code inaccessible from the main domain and API. Reject layouts that expose these files. |
| Email and account migration | SMTP capability, quotas, and Supabase password-hash portability are unverified | Verify transactional email capacity and design a safe identity/password transition that does not duplicate accounts or assume hashes are compatible. |
| Recovery copy | C: and D: share physical disk 0 | Store an encrypted source and data backup on a different physical device or trusted backup destination, then verify restore. |

Laravel 13 requires PHP 8.3 or newer according to the [official deployment requirements](https://laravel.com/framework/docs/13.x/deployment). Rumahweb's [document-root guide](https://www.rumahweb.com/journal/cara-mengganti-document-root-addon-dan-subdomain-di-cpanel/) describes the `public_html` restriction for subdomains; this public article is a risk signal, not account-specific confirmation. Supabase's [backup documentation](https://supabase.com/docs/guides/platform/backups) and [backup/restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) should be used when planning an approved export.

## Phase gate

- **Phase 0 local source preservation: PASS.** Current and prior snapshots are intact and hash-verified.
- **Full operational readiness: BLOCKED.** Hosted data, file objects, separate physical backup, and target hosting compatibility are not verified.
- **Phase 1 permitted scope:** read-only audit of the legacy repository and documentation in the separate workspace. Do not start source implementation, production migration, deployment, or cutover.
- **Next acceptance evidence:** approved hosted backup and isolated restore proof; secure hosting layout proof; version/extension and resource inventory; email capability; documented password transition; full feature/design/database audit.

This report records verified facts and open gates. It is not a feature parity, security, or completed migration report.

## Repeatable verification

Run `.\verify-backup.ps1 -BackupPath 'D:\alvien\backups\alumni-mendunia-phase0-20261126-123756'` from this workspace. The same script was run on both snapshots: current 834/834 and previous 833/833 files, zero failures, Git bundle and fsck exit 0. This validates local backup files; it does not validate hosted data or disaster recovery from a different disk.

