<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class LegacyImportTest extends TestCase
{
    private ?string $fixture = null;

    protected function setUp(): void
    {
        parent::setUp();
        if (config('app.env') !== 'testing' || DB::connection()->getDatabaseName() !== 'alumni_mendunia_test') {
            throw new \RuntimeException('Import tests require the isolated alumni_mendunia_test database.');
        }
        DB::beginTransaction();
    }

    protected function tearDown(): void
    {
        DB::rollBack();
        if ($this->fixture && is_file($this->fixture)) {
            unlink($this->fixture);
        }
        parent::tearDown();
    }

    public function test_local_import_preserves_ids_and_forces_password_recovery(): void
    {
        $userId = (string) Str::uuid();
        $schoolId = (string) Str::uuid();
        $alumniId = (string) Str::uuid();
        $placementId = (string) Str::uuid();
        $studentId = (string) Str::uuid();
        $now = '2026-11-26T08:00:00Z';
        $data = [
            'auth_users' => [['id' => $userId, 'email' => 'school@example.test',
                'created_at' => $now, 'updated_at' => $now, 'email_confirmed_at' => $now,
                'encrypted_password' => 'old-hash-must-not-be-reused']],
            'schools' => [['id' => $schoolId, 'npsn' => '00000001', 'name' => 'SMK Fiktif',
                'city' => 'Jakarta Selatan I', 'is_active' => true, 'created_at' => $now]],
            'profiles' => [['user_id' => $userId, 'full_name' => 'Petugas Fiktif',
                'role' => 'petugas_sekolah', 'school_id' => $schoolId,
                'is_active' => true, 'created_at' => $now]],
            'school_auth_accounts' => [['school_id' => $schoolId, 'user_id' => $userId,
                'status' => 'ACTIVE', 'email' => 'school@example.test',
                'email_verified_at' => $now, 'activated_at' => $now,
                'last_sent_at' => $now]],
            'alumni' => [['id' => $alumniId, 'school_id' => $schoolId,
                'full_name' => 'Alumni Fiktif', 'graduation_year' => 2024,
                'major' => 'Teknik Kendaraan Ringan', 'created_at' => $now, 'updated_at' => $now]],
            'placements' => [['id' => $placementId, 'alumni_id' => $alumniId,
                'destination_country' => 'Jepang', 'status' => 'persiapan_berangkat',
                'placement_secured' => false, 'is_current' => true,
                'created_at' => $now, 'updated_at' => $now]],
            'status_histories' => [['id' => (string) Str::uuid(), 'placement_id' => $placementId,
                'old_status' => null, 'new_status' => 'persiapan_berangkat',
                'changed_by' => $userId, 'changed_at' => $now]],
            'active_students' => [['id' => $studentId, 'school_id' => $schoolId,
                'full_name' => 'Murid Fiktif', 'skill_concentration' => 'Teknik Mesin',
                'grade' => 12, 'kjp_status' => true, 'parent_consent' => true,
                'parent_consent_at' => $now, 'parent_consent_by' => $userId,
                'training_status' => 'aktif_pelatihan', 'provider_name' => 'LKP Fiktif',
                'placement_status' => 'belum', 'placement_country' => null,
                'placement_date' => null, 'data_year' => 2026,
                'created_by' => $userId, 'updated_by' => $userId,
                'created_at' => $now, 'updated_at' => $now]],
            'active_student_histories' => [],
            'audit_logs' => [],
            'app_pageviews_daily' => [],
        ];
        $this->fixture = storage_path('app/private-import-fixture-'.Str::uuid().'.json');
        file_put_contents($this->fixture, json_encode($data, JSON_THROW_ON_ERROR));
        $hash = hash_file('sha256', $this->fixture);

        $this->artisan('legacy:import', ['file' => $this->fixture, '--sha256' => $hash])->assertSuccessful();
        $this->assertDatabaseCount('users', 0);
        $this->artisan('legacy:import', ['file' => $this->fixture, '--sha256' => $hash, '--apply' => true])->assertSuccessful();
        $this->assertDatabaseHas('schools', ['id' => $schoolId, 'npsn' => '00000001']);
        $this->assertDatabaseHas('profiles', ['user_id' => $userId, 'must_change_password' => true]);
        $this->assertDatabaseHas('school_auth_accounts', ['school_id' => $schoolId,
            'status' => 'ACTIVE', 'last_sent_at' => null]);
        $this->assertDatabaseHas('alumni', ['id' => $alumniId]);
        $this->assertDatabaseHas('active_students', ['id' => $studentId]);
        $this->assertDatabaseHas('status_histories', ['placement_id' => $placementId]);
        $this->assertNotSame('old-hash-must-not-be-reused', DB::table('users')->where('id', $userId)->value('password'));
        $this->artisan('legacy:import', ['file' => $this->fixture, '--sha256' => $hash, '--apply' => true])->assertFailed();
    }
}
