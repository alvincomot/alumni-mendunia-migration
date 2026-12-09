<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class LocalDemoSeeder extends Seeder
{
    public function run(): void
    {
        $password = (string) env('LOCAL_TEST_PASSWORD', '');
        if (config('app.env') !== 'local'
            || config('database.default') !== 'mysql'
            || config('database.connections.mysql.database') !== 'alumni_mendunia_dev'
            || strlen($password) < 12) {
            throw new RuntimeException('Local demo seeding requires the isolated local database and LOCAL_TEST_PASSWORD.');
        }

        DB::transaction(function () use ($password): void {
            $schoolIds = [
                '00000001' => '11111111-1111-4111-8111-111111111111',
                '00000002' => '22222222-2222-4222-8222-222222222222',
            ];
            foreach ($schoolIds as $npsn => $id) {
                DB::table('schools')->updateOrInsert(['id' => $id], [
                    'npsn' => $npsn,
                    'name' => $npsn === '00000001' ? 'SMK Fiktif Satu' : 'SMK Fiktif Dua',
                    'city' => $npsn === '00000001' ? 'Jakarta Selatan I' : 'Jakarta Timur I',
                    'is_active' => true,
                    'created_at' => now(),
                ]);
            }

            $people = [
                ['school-one@example.test', 'Petugas Fiktif Satu', 'petugas_sekolah', $schoolIds['00000001']],
                ['school-two@example.test', 'Petugas Fiktif Dua', 'petugas_sekolah', $schoolIds['00000002']],
                ['admin@example.test', 'Admin Fiktif', 'admin_dinas', null],
                ['viewer@example.test', 'Viewer Fiktif', 'viewer_dinas', null],
            ];
            $schoolUserIds = [];
            foreach ($people as [$email, $name, $role, $schoolId]) {
                $user = User::query()->firstOrCreate(['email' => $email], [
                    'name' => $name,
                    'password' => $password,
                ]);
                DB::table('profiles')->updateOrInsert(['user_id' => $user->id], [
                    'full_name' => $name,
                    'role' => $role,
                    'school_id' => $schoolId,
                    'is_active' => true,
                    'must_change_password' => false,
                    'created_at' => now(),
                ]);
                if ($schoolId !== null) {
                    $schoolUserIds[$schoolId] = $user->id;
                    DB::table('school_auth_accounts')->where('school_id', $schoolId)->update([
                        'user_id' => $user->id,
                        'email' => $email,
                        'status' => 'ACTIVE',
                        'updated_at' => now(),
                    ]);
                }
            }

            foreach ($schoolIds as $npsn => $schoolId) {
                $alumniId = $npsn === '00000001' ? 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1' : 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
                $placementId = $npsn === '00000001' ? 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1' : 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
                $studentId = $npsn === '00000001' ? 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1' : 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2';
                DB::table('alumni')->updateOrInsert(['id' => $alumniId], [
                    'school_id' => $schoolId,
                    'full_name' => $npsn === '00000001' ? 'Alumni Fiktif Satu' : 'Alumni Fiktif Dua',
                    'graduation_year' => 2024,
                    'major' => 'Teknik Kendaraan Ringan',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                DB::table('placements')->updateOrInsert(['id' => $placementId], [
                    'alumni_id' => $alumniId,
                    'destination_country' => 'Jepang',
                    'status' => 'persiapan_berangkat',
                    'is_current' => true,
                    'placement_secured' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                DB::table('active_students')->updateOrInsert(['id' => $studentId], [
                    'school_id' => $schoolId,
                    'full_name' => $npsn === '00000001' ? 'Murid Fiktif Satu' : 'Murid Fiktif Dua',
                    'skill_concentration' => 'Teknik Kendaraan Ringan',
                    'grade' => 12,
                    'kjp_status' => true,
                    'parent_consent' => true,
                    'parent_consent_at' => now(),
                    'parent_consent_by' => $schoolUserIds[$schoolId],
                    'training_status' => 'aktif_pelatihan',
                    'provider_name' => 'LKP Fiktif',
                    'placement_status' => 'belum',
                    'data_year' => 2026,
                    'created_by' => $schoolUserIds[$schoolId],
                    'updated_by' => $schoolUserIds[$schoolId],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });
    }
}
