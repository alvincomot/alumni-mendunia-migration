<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class ImportLegacyExport extends Command
{
    protected $signature = 'legacy:import {file : Absolute path to private JSON export}
        {--sha256= : Hash printed by validate-export.mjs}
        {--apply : Import into an empty local MariaDB database}';

    protected $description = 'Validate and import a Supabase export into an empty isolated local database';

    private const TABLE_COLUMNS = [
        'schools' => ['id', 'npsn', 'name', 'city', 'is_active', 'created_at'],
        'profiles' => ['user_id', 'full_name', 'role', 'school_id', 'is_active', 'created_at'],
        'alumni' => ['id', 'school_id', 'full_name', 'graduation_year', 'major', 'created_at', 'updated_at'],
        'placements' => ['id', 'alumni_id', 'destination_country', 'work_sector', 'company_name',
            'status', 'planned_departure', 'actual_departure', 'employment_start', 'contract_end_date',
            'is_current', 'placement_secured', 'placement_provider_name', 'created_at', 'updated_at'],
        'status_histories' => ['id', 'placement_id', 'old_status', 'new_status', 'changed_by', 'note', 'changed_at'],
        'active_students' => ['id', 'school_id', 'full_name', 'skill_concentration', 'grade',
            'kjp_status', 'parent_consent', 'parent_consent_at', 'parent_consent_by',
            'training_status', 'provider_name', 'placement_status', 'placement_country',
            'placement_date', 'data_year', 'created_by', 'updated_by', 'created_at', 'updated_at'],
        'active_student_histories' => ['id', 'student_id', 'school_id', 'change_type',
            'old_value', 'new_value', 'changed_by', 'changed_at'],
        'audit_logs' => ['id', 'actor_id', 'action', 'entity_type', 'entity_id', 'school_id', 'occurred_at'],
        'app_pageviews_daily' => ['day', 'path', 'view_count', 'updated_at'],
    ];

    private const TIMESTAMPS = [
        'created_at', 'updated_at', 'changed_at', 'occurred_at', 'parent_consent_at',
        'email_verified_at', 'activated_at',
    ];

    public function handle(): int
    {
        if (! in_array(config('app.env'), ['local', 'testing'], true)
            || ! in_array(DB::connection()->getDatabaseName(), ['alumni_mendunia_dev', 'alumni_mendunia_test'], true)) {
            $this->error('Import is restricted to isolated local development databases.');

            return self::FAILURE;
        }

        $file = realpath((string) $this->argument('file'));
        if (! $file || ! is_file($file)) {
            $this->error('Private export file not found.');

            return self::FAILURE;
        }
        $expectedHash = (string) $this->option('sha256');
        if (! preg_match('/^[a-f0-9]{64}$/', $expectedHash)
            || ! hash_equals($expectedHash, hash_file('sha256', $file))) {
            $this->error('Export hash differs from the validated snapshot.');

            return self::FAILURE;
        }
        $data = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
        foreach (['auth_users', 'school_auth_accounts', ...array_keys(self::TABLE_COLUMNS)] as $table) {
            if (! isset($data[$table]) || ! is_array($data[$table])) {
                throw new RuntimeException("Missing validated table: {$table}");
            }
        }
        $counts = array_map('count', $data);
        $this->line(json_encode(['validated_file_sha256' => $expectedHash, 'source_counts' => $counts], JSON_THROW_ON_ERROR));
        if (! $this->option('apply')) {
            $this->warn('Dry run only. No database rows written.');

            return self::SUCCESS;
        }

        foreach (['users', 'schools', 'alumni', 'active_students', 'audit_logs'] as $table) {
            if (DB::table($table)->exists()) {
                $this->error("Target {$table} is not empty. Import aborted without writes.");

                return self::FAILURE;
            }
        }

        DB::transaction(function () use ($data): void {
            foreach ($data['auth_users'] as $row) {
                DB::table('users')->insert([
                    'id' => $row['id'],
                    'name' => $row['email'],
                    'email' => mb_strtolower(trim($row['email'])),
                    'email_verified_at' => $this->timestamp($row['email_confirmed_at'] ?? null),
                    'password' => Hash::make(Str::random(64)),
                    'remember_token' => null,
                    'created_at' => $this->timestamp($row['created_at'] ?? now()),
                    'updated_at' => $this->timestamp($row['updated_at'] ?? now()),
                ]);
            }

            foreach ($data['schools'] as $row) {
                DB::table('schools')->insert($this->columns($row, 'schools'));
            }
            foreach ($data['school_auth_accounts'] as $row) {
                DB::table('school_auth_accounts')->where('school_id', $row['school_id'])->update([
                    'user_id' => $row['user_id'] ?? null,
                    'status' => $row['status'],
                    'resume_status' => $row['resume_status'] ?? null,
                    'email' => isset($row['email']) ? mb_strtolower(trim($row['email'])) : null,
                    'email_verified_at' => $this->timestamp($row['email_verified_at'] ?? null),
                    'activated_at' => $this->timestamp($row['activated_at'] ?? null),
                    'last_sent_at' => null,
                    'recovery_last_sent_at' => null,
                    'operation_id' => null,
                    'recovery_operation_id' => null,
                    'activation_request_id' => null,
                    'activation_expires_at' => null,
                ]);
            }
            foreach ($data['profiles'] as $row) {
                $profile = $this->columns($row, 'profiles');
                $profile['must_change_password'] = true;
                DB::table('profiles')->insert($profile);
            }
            foreach (['alumni', 'placements', 'status_histories', 'active_students',
                'active_student_histories', 'audit_logs', 'app_pageviews_daily'] as $table) {
                foreach ($data[$table] as $row) {
                    DB::table($table)->insert($this->columns($row, $table));
                }
            }
            foreach (['auth_users', 'school_auth_accounts', ...array_keys(self::TABLE_COLUMNS)] as $sourceTable) {
                $targetTable = $sourceTable === 'auth_users' ? 'users' : $sourceTable;
                if (DB::table($targetTable)->count() !== count($data[$sourceTable])) {
                    throw new RuntimeException("Count mismatch during import: {$sourceTable}");
                }
            }
        }, 3);

        $targetCounts = [];
        foreach (array_keys(self::TABLE_COLUMNS) as $table) {
            $targetCounts[$table] = DB::table($table)->count();
        }
        $this->line(json_encode(['target_counts' => $targetCounts], JSON_THROW_ON_ERROR));
        $this->warn('Imported accounts have randomized unusable passwords. Password recovery is required before login.');

        return self::SUCCESS;
    }

    private function columns(array $row, string $table): array
    {
        $result = [];
        foreach (self::TABLE_COLUMNS[$table] as $column) {
            if (array_key_exists($column, $row)) {
                $result[$column] = in_array($column, self::TIMESTAMPS, true)
                    ? $this->timestamp($row[$column]) : $row[$column];
            }
        }

        return $result;
    }

    private function timestamp(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        return Carbon::parse($value)->utc()->format('Y-m-d H:i:s.u');
    }
}
