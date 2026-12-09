<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class SchemaInvariantsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() !== 'mysql') {
            $this->markTestSkipped('Database invariants are tested against local MariaDB.');
        }

        DB::beginTransaction();
    }

    protected function tearDown(): void
    {
        if (DB::transactionLevel() > 0) {
            DB::rollBack();
        }

        parent::tearDown();
    }

    public function test_school_npsn_preserves_leading_zeros_and_rejects_invalid_values(): void
    {
        $schoolId = $this->createSchool('00000001');

        $this->assertSame('00000001', DB::table('schools')->where('id', $schoolId)->value('npsn'));
        $this->assertSame('UNCLAIMED', DB::table('school_auth_accounts')->where('school_id', $schoolId)->value('status'));
        $this->assertQueryRejected(fn () => $this->createSchool('1234567'));
        $this->assertQueryRejected(fn () => $this->createSchool('1234567A'));
    }

    public function test_foreign_keys_and_one_active_staff_per_school(): void
    {
        $this->assertQueryRejected(fn () => $this->createAlumnus((string) Str::uuid()));

        $schoolId = $this->createSchool('00000002');
        $firstUser = $this->createUser('first@example.test');
        $secondUser = $this->createUser('second@example.test');

        $this->createSchoolStaff($firstUser, $schoolId);
        $this->assertQueryRejected(fn () => $this->createSchoolStaff($secondUser, $schoolId));

        DB::table('profiles')->where('user_id', $firstUser)->update(['is_active' => false]);
        $this->createSchoolStaff($secondUser, $schoolId);
        $this->assertSame(2, DB::table('profiles')->where('school_id', $schoolId)->count());
    }

    public function test_one_current_placement_and_status_dates_are_enforced(): void
    {
        $schoolId = $this->createSchool('00000003');
        $alumniId = $this->createAlumnus($schoolId);
        $firstId = $this->createPlacement($alumniId);

        $this->assertQueryRejected(fn () => $this->createPlacement($alumniId));
        $this->assertQueryRejected(fn () => $this->createPlacement($alumniId, [
            'is_current' => false,
            'actual_departure' => '2026-11-26',
        ]));
        $this->assertQueryRejected(fn () => $this->createPlacement($alumniId, [
            'is_current' => false,
            'status' => 'invalid_status',
        ]));

        DB::table('placements')->where('id', $firstId)->update(['is_current' => false]);
        $secondId = $this->createPlacement($alumniId);
        $this->assertNotSame($firstId, $secondId);
    }

    public function test_school_identity_and_student_consent_cannot_be_reassigned(): void
    {
        $schoolId = $this->createSchool('00000004');
        $otherSchoolId = $this->createSchool('00000005');
        $userId = $this->createUser('student-staff@example.test');
        $this->createSchoolStaff($userId, $schoolId);
        $alumniId = $this->createAlumnus($schoolId);

        $this->assertQueryRejected(fn () => DB::table('alumni')->where('id', $alumniId)->update(['school_id' => $otherSchoolId]));

        $studentId = (string) Str::uuid();
        $student = [
            'id' => $studentId,
            'school_id' => $schoolId,
            'full_name' => 'Murid Uji',
            'skill_concentration' => 'Teknik Kendaraan Ringan',
            'grade' => 12,
            'kjp_status' => true,
            'parent_consent' => true,
            'parent_consent_at' => '2026-11-26 10:00:00',
            'parent_consent_by' => $userId,
            'training_status' => 'aktif_pelatihan',
            'provider_name' => 'LKP Uji',
            'placement_status' => 'belum',
            'data_year' => 2026,
            'created_by' => $userId,
            'updated_by' => $userId,
        ];
        DB::table('active_students')->insert($student);

        $this->assertQueryRejected(fn () => DB::table('active_students')->where('id', $studentId)->update(['data_year' => 2027]));
        $this->assertQueryRejected(fn () => DB::table('active_students')->where('id', $studentId)->update(['school_id' => $otherSchoolId]));
        $this->assertQueryRejected(fn () => DB::table('active_students')->where('id', $studentId)->update(['parent_consent_at' => '2026-11-27 10:00:00']));
        $this->assertQueryRejected(fn () => DB::table('active_students')->insert(array_merge($student, [
            'id' => (string) Str::uuid(),
            'provider_name' => null,
        ])));
    }

    private function createSchool(string $npsn): string
    {
        $id = (string) Str::uuid();
        DB::table('schools')->insert(['id' => $id, 'npsn' => $npsn, 'name' => 'SMK Uji', 'city' => 'Jakarta Selatan I']);

        return $id;
    }

    private function createUser(string $email): string
    {
        $id = (string) Str::uuid();
        DB::table('users')->insert(['id' => $id, 'name' => 'Petugas Uji', 'email' => $email, 'password' => 'test-only-hash']);

        return $id;
    }

    private function createSchoolStaff(string $userId, string $schoolId): void
    {
        DB::table('profiles')->insert([
            'user_id' => $userId,
            'full_name' => 'Petugas Uji',
            'role' => 'petugas_sekolah',
            'school_id' => $schoolId,
            'is_active' => true,
        ]);
    }

    private function createAlumnus(string $schoolId): string
    {
        $id = (string) Str::uuid();
        DB::table('alumni')->insert([
            'id' => $id,
            'school_id' => $schoolId,
            'full_name' => 'Alumni Uji',
            'graduation_year' => 2025,
            'major' => 'Teknik Kendaraan Ringan',
        ]);

        return $id;
    }

    private function createPlacement(string $alumniId, array $overrides = []): string
    {
        $id = (string) Str::uuid();
        DB::table('placements')->insert(array_merge([
            'id' => $id,
            'alumni_id' => $alumniId,
            'destination_country' => 'Jepang',
            'status' => 'persiapan_berangkat',
            'is_current' => true,
        ], $overrides));

        return $id;
    }

    private function assertQueryRejected(callable $callback): void
    {
        try {
            $callback();
            $this->fail('The database accepted a row that violates an invariant.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }
    }
}
