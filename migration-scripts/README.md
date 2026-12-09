# Local data conversion rehearsal

The source database has not been backed up or restored locally. Do not run this against hosted production. Keep any export JSON outside this repository; it contains personal data and must remain private.

1. Verify a complete Supabase/PostgreSQL backup and restore to an isolated local PostgreSQL instance. Compare schema and row counts before export. The SQL in `export-readonly.sql` reads that restored snapshot and excludes Auth password hashes and tokens.
2. From the restored PostgreSQL instance, redirect `psql -X -qAt -f migration-scripts/export-readonly.sql` to a private JSON file outside the repository. Do not print the JSON to a terminal or chat. Use the local restored database connection, never hosted production directly.
3. Run `node migration-scripts/validate-export.mjs <private-export.json>`. Record only the printed SHA-256 and table counts. Preserve NPSN as eight-character strings.
4. Start the isolated MariaDB development database and run Laravel migrations. With a verified empty `alumni_mendunia_dev` or `alumni_mendunia_test`, execute `php artisan legacy:import <private-export.json> --sha256=<validated hash>` for a dry run, then add `--apply` for the local rehearsal. The import command rejects other environments and nonempty target tables.
5. Compare source/target counts and UUID relationships. The importer preserves timestamps in UTC, status history, audit records, and pageview aggregates. It clears old email cooldowns and reservations because Supabase provider operations cannot be replayed in Laravel.
6. All imported accounts receive random unusable passwords and `must_change_password=true`. Password hashes are not carried across auth providers. Users must complete verified email recovery in the new app. Test recovery with fictional accounts before any cutover.

The current importer was verified with a fictional local fixture. Real data conversion, Auth identities, historic nullable student records, and hosted schema differences remain unverified until a real backup and restore are available. If the restored data violates the new MariaDB constraints, reconcile data in a separate reviewed migration plan; do not weaken constraints or silently drop records.
