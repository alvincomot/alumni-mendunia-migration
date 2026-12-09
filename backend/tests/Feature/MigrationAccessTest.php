<?php

namespace Tests\Feature;

use App\Mail\AccountAccessLink;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Tests\TestCase;

class MigrationAccessTest extends TestCase
{
    private User $schoolUser;

    private User $adminUser;

    private User $viewerUser;

    private string $ownAlumniId;

    private string $otherAlumniId;

    private string $ownStudentId;

    private string $otherStudentId;

    private string $ownPlacementId;

    private string $otherPlacementId;

    protected function setUp(): void
    {
        parent::setUp();

        if (config('app.env') !== 'testing' || config('database.connections.mysql.database') !== 'alumni_mendunia_test') {
            throw new \RuntimeException('Migration access tests require the isolated alumni_mendunia_test database.');
        }

        DB::beginTransaction();
        $this->seedFictionalRecords();
        $this->withHeader('Origin', 'http://localhost:5173');
    }

    protected function tearDown(): void
    {
        DB::rollBack();
        parent::tearDown();
    }

    public function test_school_staff_can_read_only_own_records(): void
    {
        $this->actingAs($this->schoolUser);

        $this->getJson('/api/alumni')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->ownAlumniId);
        $this->getJson('/api/alumni/'.$this->ownAlumniId)->assertOk();
        $this->getJson('/api/alumni/'.$this->otherAlumniId)->assertNotFound();

        $this->getJson('/api/active-students')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->ownStudentId);
        $this->getJson('/api/active-students/'.$this->ownStudentId)->assertOk();
        $this->getJson('/api/active-students/'.$this->otherStudentId)->assertNotFound();
    }

    public function test_alumni_detail_returns_placement_flags_as_booleans(): void
    {
        $this->actingAs($this->schoolUser);

        DB::table('placements')->where('id', $this->ownPlacementId)->update([
            'placement_secured' => true,
            'placement_provider_name' => 'LKP Fiktif',
            'work_sector' => 'Manufaktur',
            'planned_departure' => '2026-12-15',
        ]);

        $this->getJson('/api/alumni/'.$this->ownAlumniId)
            ->assertOk()
            ->assertJsonPath('data.current_placement.placement_secured', true)
            ->assertJsonPath('data.current_placement.is_current', true)
            ->assertJsonPath('data.placements.0.placement_secured', true);

        DB::table('placements')->where('id', $this->ownPlacementId)->update([
            'placement_secured' => false,
            'placement_provider_name' => null,
            'work_sector' => null,
            'planned_departure' => null,
        ]);

        $this->getJson('/api/alumni/'.$this->ownAlumniId)
            ->assertOk()
            ->assertJsonPath('data.current_placement.placement_secured', false)
            ->assertJsonPath('data.current_placement.is_current', true)
            ->assertJsonPath('data.placements.0.placement_secured', false);
    }

    public function test_dinas_roles_can_read_records_across_schools(): void
    {
        foreach ([$this->adminUser, $this->viewerUser] as $user) {
            $this->actingAs($user);
            $this->getJson('/api/alumni')->assertOk()->assertJsonCount(2, 'data');
            $this->getJson('/api/active-students')->assertOk()->assertJsonCount(2, 'data');
            $this->getJson('/api/alumni/'.$this->otherAlumniId)->assertOk();
            $this->getJson('/api/active-students/'.$this->otherStudentId)->assertOk();
        }
    }

    public function test_private_records_reject_missing_session(): void
    {
        $this->getJson('/api/alumni')->assertUnauthorized();
        $this->getJson('/api/active-students')->assertUnauthorized();
    }

    public function test_search_input_cannot_broaden_school_scope_or_execute_sql(): void
    {
        $this->actingAs($this->schoolUser);
        $this->getJson('/api/alumni?q='.rawurlencode("' OR 1=1 --"))
            ->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/alumni?q=%25')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/active-students?q='.rawurlencode("' OR 1=1 --"))
            ->assertOk()->assertJsonCount(0, 'data');
        $this->actingAs($this->adminUser)->getJson('/api/schools?q='.rawurlencode("' OR 1=1 --"))
            ->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_alumni_filters_preserve_school_scope_and_validate_supported_values(): void
    {
        $this->actingAs($this->schoolUser);

        $this->getJson('/api/alumni?country=Jepang&status=persiapan_berangkat')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->ownAlumniId);
        $this->getJson('/api/alumni?country=Malaysia')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        DB::table('placements')->where('id', $this->ownPlacementId)->update(['is_current' => false]);

        $this->getJson('/api/alumni?status=unplaced')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->ownAlumniId);
        $this->getJson('/api/alumni?status=tidak_valid')->assertUnprocessable();
        $this->getJson('/api/alumni?country=Negara%20Tidak%20Valid')->assertUnprocessable();
    }

    public function test_active_student_filters_preserve_school_scope_and_validate_supported_values(): void
    {
        DB::table('active_students')->where('id', $this->otherStudentId)->update([
            'grade' => 11,
            'training_status' => 'selesai_pelatihan',
        ]);

        $this->actingAs($this->schoolUser);
        $this->getJson('/api/active-students?training_status=aktif_pelatihan&grade=12')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->ownStudentId);
        $this->getJson('/api/active-students?training_status=selesai_pelatihan')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($this->adminUser)
            ->getJson('/api/active-students?training_status=selesai_pelatihan&grade=11')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->otherStudentId);
        $this->getJson('/api/active-students?training_status=tidak_valid')->assertUnprocessable();
        $this->getJson('/api/active-students?grade=9')->assertUnprocessable();
    }

    public function test_password_change_gate_blocks_data_but_exposes_account_state(): void
    {
        DB::table('profiles')->where('user_id', $this->schoolUser->id)
            ->update(['must_change_password' => true]);
        $this->actingAs($this->schoolUser);

        $this->getJson('/api/auth/me')->assertOk()
            ->assertJsonPath('user.must_change_password', true);
        $this->getJson('/api/alumni')->assertForbidden();
    }

    public function test_npsn_lookup_keeps_leading_zeros_and_school_status(): void
    {
        $this->postJson('/api/auth/schools/resolve', ['npsn' => '00000001'])
            ->assertOk()
            ->assertJsonPath('school.npsn', '00000001')
            ->assertJsonPath('school.status', 'ACTIVE');
    }

    public function test_school_login_uses_real_password_and_validated_account_link(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/auth/login', [
                'mode' => 'school',
                'identity' => '00000001',
                'password' => 'ExamplePassword-1',
            ])
            ->assertOk()
            ->assertJsonPath('redirectTo', '/dashboard');

        $this->getJson('/api/auth/me')->assertOk()
            ->assertJsonPath('user.role', 'petugas_sekolah')
            ->assertJsonPath('user.school_name', 'SMK Fiktif Satu');
    }

    public function test_invalid_password_does_not_create_a_session(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/auth/login', [
                'mode' => 'dinas',
                'identity' => 'admin@example.test',
                'password' => 'wrong-password',
            ])
            ->assertUnprocessable();

        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_logout_uses_the_web_session_guard_and_invalidates_the_session(): void
    {
        $this->actingAs($this->adminUser);

        $this->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_initial_password_change_clears_gate(): void
    {
        DB::table('profiles')->where('user_id', $this->viewerUser->id)
            ->update(['must_change_password' => true]);
        $this->actingAs($this->viewerUser);

        $this->postJson('/api/auth/update-password', [
            'password' => 'ReplacementPassword-4',
            'password_confirmation' => 'ReplacementPassword-4',
        ])->assertOk()->assertJsonPath('redirectTo', '/dashboard');

        $this->getJson('/api/auth/me')->assertOk()
            ->assertJsonPath('user.must_change_password', false);
    }

    public function test_departure_without_date_does_not_change_status_or_history(): void
    {
        $this->actingAs($this->schoolUser);

        $this->patchJson('/api/placements/'.$this->ownPlacementId.'/status', [
            'expected_status' => 'persiapan_berangkat',
            'new_status' => 'aktif_bekerja',
        ])->assertUnprocessable()->assertJsonValidationErrors('actual_departure');

        $this->assertDatabaseHas('placements', [
            'id' => $this->ownPlacementId,
            'status' => 'persiapan_berangkat',
            'actual_departure' => null,
        ]);
        $this->assertDatabaseMissing('status_histories', ['placement_id' => $this->ownPlacementId]);
        $this->assertDatabaseMissing('audit_logs', ['entity_id' => $this->ownPlacementId]);
    }

    public function test_valid_departure_writes_status_date_history_and_audit_atomically(): void
    {
        $this->actingAs($this->schoolUser);
        $departure = now()->subDay()->toDateString();

        $this->patchJson('/api/placements/'.$this->ownPlacementId.'/status', [
            'expected_status' => 'persiapan_berangkat',
            'new_status' => 'aktif_bekerja',
            'actual_departure' => $departure,
            'note' => 'Konfirmasi fiktif',
        ])->assertOk()
            ->assertJsonPath('data.status', 'aktif_bekerja')
            ->assertJsonPath('data.actual_departure', $departure);

        $this->assertDatabaseHas('placements', ['id' => $this->ownPlacementId, 'status' => 'aktif_bekerja', 'actual_departure' => $departure]);
        $this->assertDatabaseHas('status_histories', [
            'placement_id' => $this->ownPlacementId,
            'old_status' => 'persiapan_berangkat',
            'new_status' => 'aktif_bekerja',
            'changed_by' => $this->schoolUser->id,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'entity_type' => 'placements',
            'entity_id' => $this->ownPlacementId,
            'action' => 'UPDATE',
            'actor_id' => $this->schoolUser->id,
        ]);

        $this->patchJson('/api/placements/'.$this->ownPlacementId.'/status', [
            'expected_status' => 'persiapan_berangkat',
            'new_status' => 'aktif_bekerja',
            'actual_departure' => $departure,
        ])->assertStatus(409);
        $this->assertSame(1, DB::table('status_histories')->where('placement_id', $this->ownPlacementId)->count());
        $this->assertSame(1, DB::table('audit_logs')->where('entity_id', $this->ownPlacementId)->count());
    }

    public function test_only_own_active_school_officer_can_change_placement(): void
    {
        $input = [
            'expected_status' => 'persiapan_berangkat',
            'new_status' => 'batal_berangkat',
        ];

        $this->actingAs($this->adminUser)
            ->patchJson('/api/placements/'.$this->ownPlacementId.'/status', $input)
            ->assertForbidden();
        $this->actingAs($this->viewerUser)
            ->patchJson('/api/placements/'.$this->ownPlacementId.'/status', $input)
            ->assertForbidden();
        $this->actingAs($this->schoolUser)
            ->patchJson('/api/placements/'.$this->otherPlacementId.'/status', $input)
            ->assertNotFound();
        $this->assertDatabaseMissing('audit_logs', ['entity_id' => $this->ownPlacementId]);
    }

    public function test_school_creates_student_with_server_owned_school_and_history(): void
    {
        $this->actingAs($this->schoolUser);
        $payload = $this->studentPayload();
        $payload['school_id'] = '22222222-2222-4222-8222-222222222222';
        $response = $this->postJson('/api/active-students', $payload)
            ->assertCreated();
        $id = $response->json('data.id');
        $schoolId = DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id');

        $this->assertDatabaseHas('active_students', [
            'id' => $id,
            'school_id' => $schoolId,
            'full_name' => 'Murid Fiktif Baru',
            'parent_consent_by' => $this->schoolUser->id,
        ]);
        $this->assertDatabaseHas('active_student_histories', [
            'student_id' => $id,
            'change_type' => 'training_status',
            'old_value' => null,
            'new_value' => 'aktif_pelatihan',
        ]);
        $this->assertDatabaseHas('audit_logs', ['entity_id' => $id, 'action' => 'INSERT']);
    }

    public function test_student_update_and_finish_training_preserve_history(): void
    {
        $this->actingAs($this->schoolUser);
        $version = DB::table('active_students')->where('id', $this->ownStudentId)->value('updated_at');
        $payload = $this->studentPayload();
        $payload['full_name'] = 'Murid Fiktif Satu';
        $payload['provider_name'] = 'LKP Fiktif Baru';
        $payload['expected_updated_at'] = $version;

        $this->putJson('/api/active-students/'.$this->ownStudentId, $payload)->assertOk();
        $this->assertDatabaseHas('active_student_histories', [
            'student_id' => $this->ownStudentId,
            'change_type' => 'provider_name',
            'old_value' => 'LKP Fiktif',
            'new_value' => 'LKP Fiktif Baru',
        ]);
        $freshVersion = DB::table('active_students')->where('id', $this->ownStudentId)->value('updated_at');
        $this->assertNotSame($version, $freshVersion);
        $this->putJson('/api/active-students/'.$this->ownStudentId, $payload)->assertStatus(409);
        $this->patchJson('/api/active-students/'.$this->ownStudentId.'/finish-training', [
            'expected_updated_at' => $freshVersion,
        ])->assertOk()->assertJsonPath('data.training_status', 'selesai_pelatihan');
        $this->assertDatabaseHas('active_student_histories', [
            'student_id' => $this->ownStudentId,
            'change_type' => 'training_status',
            'old_value' => 'aktif_pelatihan',
            'new_value' => 'selesai_pelatihan',
        ]);
    }

    public function test_student_mutations_reject_other_schools_and_dinas(): void
    {
        $payload = $this->studentPayload();
        $this->actingAs($this->adminUser)->postJson('/api/active-students', $payload)->assertForbidden();
        $version = DB::table('active_students')->where('id', $this->otherStudentId)->value('updated_at');
        $this->actingAs($this->schoolUser)->patchJson('/api/active-students/'.$this->otherStudentId.'/finish-training', [
            'expected_updated_at' => $version,
        ])->assertNotFound();
        $this->assertDatabaseHas('active_students', ['id' => $this->otherStudentId, 'training_status' => 'aktif_pelatihan']);
    }

    public function test_dashboard_summary_respects_school_scope(): void
    {
        $this->actingAs($this->schoolUser);
        $this->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('data.alumni.total', 1)
            ->assertJsonPath('data.alumni.belum_ada_penempatan', 1)
            ->assertJsonPath('data.students.total', 1);

        $this->actingAs($this->viewerUser);
        $this->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('data.alumni.total', 2)
            ->assertJsonPath('data.students.total', 2);
    }

    public function test_school_registers_alumni_and_initial_placement_without_client_school_id(): void
    {
        $this->actingAs($this->schoolUser);
        $created = $this->postJson('/api/alumni', [
            'full_name' => 'Alumni Fiktif Baru',
            'graduation_year' => 2025,
            'major' => 'Kuliner',
            'school_id' => '22222222-2222-4222-8222-222222222222',
        ])->assertCreated();
        $id = $created->json('data.id');
        $schoolId = DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id');
        $this->assertDatabaseHas('alumni', ['id' => $id, 'school_id' => $schoolId]);
        $this->assertDatabaseHas('audit_logs', ['entity_id' => $id, 'action' => 'INSERT']);

        $placement = $this->postJson('/api/alumni/'.$id.'/placements', [
            'expected_current_id' => null,
            'destination_country' => 'Jepang',
            'placement_secured' => false,
            'status' => 'persiapan_berangkat',
        ])->assertCreated()->assertJsonPath('data.status', 'persiapan_berangkat');
        $placementId = $placement->json('data.id');
        $this->assertDatabaseHas('status_histories', [
            'placement_id' => $placementId,
            'old_status' => null,
            'new_status' => 'persiapan_berangkat',
        ]);
        $this->postJson('/api/alumni/'.$id.'/placements', [
            'expected_current_id' => null,
            'destination_country' => 'Jepang',
            'placement_secured' => false,
            'status' => 'persiapan_berangkat',
        ])->assertStatus(409);
        $this->assertSame(1, DB::table('placements')->where('alumni_id', $id)->count());
    }

    public function test_alumni_identity_update_rejects_stale_form_and_dinas_write(): void
    {
        $version = DB::table('alumni')->where('id', $this->ownAlumniId)->value('updated_at');
        $payload = [
            'full_name' => 'Alumni Fiktif Direvisi',
            'graduation_year' => 2025,
            'major' => 'Teknik Kendaraan Ringan',
            'expected_updated_at' => $version,
        ];
        $this->actingAs($this->viewerUser)->putJson('/api/alumni/'.$this->ownAlumniId, $payload)->assertForbidden();
        $this->actingAs($this->schoolUser)->putJson('/api/alumni/'.$this->ownAlumniId, $payload)->assertOk();
        $this->putJson('/api/alumni/'.$this->ownAlumniId, $payload)->assertStatus(409);
        $this->assertDatabaseHas('alumni', ['id' => $this->ownAlumniId, 'full_name' => 'Alumni Fiktif Direvisi']);
        $this->assertDatabaseHas('audit_logs', ['entity_id' => $this->ownAlumniId, 'action' => 'UPDATE']);
    }

    public function test_dinas_can_manage_schools_and_account_starts_unclaimed(): void
    {
        $this->actingAs($this->adminUser);
        $created = $this->postJson('/api/schools', [
            'npsn' => '00000003',
            'name' => 'SMK Fiktif Tiga',
            'sudin' => 'Jakarta Selatan II',
        ])->assertCreated();
        $id = $created->json('data.id');

        $this->assertDatabaseHas('schools', ['id' => $id, 'npsn' => '00000003', 'city' => 'Jakarta Selatan II']);
        $this->assertDatabaseHas('school_auth_accounts', ['school_id' => $id, 'status' => 'UNCLAIMED']);
        $this->getJson('/api/schools/'.$id)->assertOk()->assertJsonPath('data.account_status', 'UNCLAIMED');

        $this->putJson('/api/schools/'.$id, [
            'npsn' => '00000003',
            'name' => 'SMK Fiktif Tiga Baru',
            'sudin' => 'Jakarta Timur I',
        ])->assertOk();
        $this->patchJson('/api/schools/'.$id.'/status', [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertOk()->assertJsonPath('data.is_active', false);
        $this->patchJson('/api/schools/'.$id.'/status', [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertStatus(409);
        $this->assertSame(3, DB::table('audit_logs')->where('entity_id', $id)->count());
    }

    public function test_school_write_access_is_admin_only_and_sudin_is_validated(): void
    {
        $payload = ['npsn' => '00000004', 'name' => 'SMK Fiktif Empat', 'sudin' => 'Jakarta Barat I'];
        $this->actingAs($this->schoolUser)->getJson('/api/schools')->assertForbidden();
        $this->postJson('/api/schools', $payload)->assertForbidden();
        $this->actingAs($this->viewerUser)->getJson('/api/schools')->assertOk();
        $this->postJson('/api/schools', $payload)->assertForbidden();
        $this->actingAs($this->adminUser)->postJson('/api/schools', [
            'npsn' => '00000004', 'name' => 'SMK Fiktif Empat', 'sudin' => 'Jakarta',
        ])->assertUnprocessable()->assertJsonValidationErrors('sudin');
        $this->assertDatabaseMissing('schools', ['npsn' => '00000004']);
    }

    public function test_admin_can_toggle_school_account_without_changing_school_status(): void
    {
        $schoolId = DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id');
        $url = '/api/schools/'.$schoolId.'/account-status';

        $this->actingAs($this->viewerUser)->patchJson($url, [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertForbidden();
        $this->actingAs($this->adminUser)->patchJson($url, [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertOk()->assertJsonPath('data.is_active', false);
        $this->getJson('/api/schools/'.$schoolId)->assertOk()
            ->assertJsonPath('data.account_profile_active', 0)
            ->assertJsonPath('data.is_active', 1);
        $this->patchJson($url, [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertStatus(409);
        $this->actingAs($this->schoolUser)->getJson('/api/alumni')->assertForbidden();

        $this->actingAs($this->adminUser)->patchJson($url, [
            'is_active' => true, 'expected_is_active' => false,
        ])->assertOk();
        $this->actingAs($this->schoolUser)->getJson('/api/alumni')->assertOk();
        $this->assertSame(2, DB::table('audit_logs')->where('entity_type', 'profiles')
            ->where('entity_id', $this->schoolUser->id)->count());
    }

    public function test_school_account_cannot_be_reactivated_while_school_is_inactive(): void
    {
        $schoolId = DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id');
        $this->actingAs($this->adminUser);
        $url = '/api/schools/'.$schoolId.'/account-status';
        $this->patchJson($url, ['is_active' => false, 'expected_is_active' => true])->assertOk();
        $this->patchJson('/api/schools/'.$schoolId.'/status', [
            'is_active' => false, 'expected_is_active' => true,
        ])->assertOk();
        $this->patchJson($url, ['is_active' => true, 'expected_is_active' => false])
            ->assertUnprocessable()->assertJsonValidationErrors('is_active');
        $this->assertDatabaseHas('profiles', ['user_id' => $this->schoolUser->id, 'is_active' => false]);
    }

    public function test_reports_scope_and_export_keep_private_data_and_escape_formulas(): void
    {
        $this->actingAs($this->schoolUser)->getJson('/api/reports')->assertForbidden();
        $this->get('/api/reports/export')->assertForbidden();

        DB::table('alumni')->where('id', $this->ownAlumniId)->update(['full_name' => '=SUM(1,1)']);
        $this->actingAs($this->viewerUser);
        $this->getJson('/api/reports?status=unplaced')->assertOk()
            ->assertJsonPath('summary.total', 2);
        $this->getJson('/api/reports?school='.DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id'))
            ->assertOk()->assertJsonPath('summary.total', 1);

        $response = $this->get('/api/reports/export');
        $response->assertOk()->assertHeader('Content-Type', 'text/csv; charset=utf-8');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertStringStartsWith("\xEF\xBB\xBF", $response->streamedContent());
        $this->assertStringContainsString("'=SUM(1,1)", $response->streamedContent());
    }

    public function test_current_placement_edit_preserves_status_history_and_scope(): void
    {
        $version = DB::table('placements')->where('id', $this->ownPlacementId)->value('updated_at');
        $payload = [
            'expected_updated_at' => $version,
            'destination_country' => 'Jepang',
            'placement_secured' => true,
            'placement_provider_name' => 'LKP Fiktif',
            'work_sector' => 'Manufaktur',
            'planned_departure' => '2026-12-15',
            'actual_departure' => null,
            'employment_start' => null,
            'contract_end_date' => null,
        ];

        $this->actingAs($this->viewerUser)->putJson('/api/placements/'.$this->ownPlacementId, $payload)->assertForbidden();
        $this->actingAs($this->schoolUser)->putJson('/api/placements/'.$this->otherPlacementId, $payload)->assertNotFound();
        $this->putJson('/api/placements/'.$this->ownPlacementId, $payload + ['status' => 'aktif_bekerja'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->putJson('/api/placements/'.$this->ownPlacementId, $payload)->assertOk();
        $this->assertDatabaseHas('placements', [
            'id' => $this->ownPlacementId, 'destination_country' => 'Jepang',
            'status' => 'persiapan_berangkat', 'placement_provider_name' => 'LKP Fiktif',
        ]);
        $this->assertDatabaseMissing('status_histories', ['placement_id' => $this->ownPlacementId]);
        $this->assertSame(1, DB::table('audit_logs')->where('entity_id', $this->ownPlacementId)->count());
        $this->putJson('/api/placements/'.$this->ownPlacementId, $payload)->assertStatus(409);
    }

    public function test_account_access_email_renders_branded_html_and_plain_text(): void
    {
        $actionUrl = 'http://localhost:5173/auth/update-password?flow=school_recovery&npsn=00000003#token=mail-test-token';
        $mail = new AccountAccessLink('school_recovery', $actionUrl);

        $html = $mail->render();

        $mail->assertHasSubject('Tautan akun Sekolah — Alumni Mendunia SMK');
        $mail->assertSeeInHtml('Atur Ulang Kata Sandi');
        $mail->assertSeeInHtml($actionUrl);
        $mail->assertSeeInText('Bukan Anda yang meminta?');
        $mail->assertSeeInText($actionUrl);
        $this->assertStringContainsString('bgcolor="#173653"', $html);
        $this->assertStringContainsString('bgcolor="#007B82"', $html);
        $this->assertStringContainsString('Dinas Pendidikan Provinsi DKI Jakarta', $html);
        $this->assertStringContainsString('Pesan otomatis dari Alumni Mendunia SMK.', $html);
    }

    public function test_school_activation_and_recovery_have_separate_nonextending_cooldowns(): void
    {
        Mail::fake();
        $schoolId = (string) Str::uuid();
        DB::table('schools')->insert([
            'id' => $schoolId, 'npsn' => '00000003', 'name' => 'SMK Fiktif Tiga',
            'city' => 'Jakarta Timur I', 'is_active' => true,
        ]);

        $activation = ['npsn' => '00000003', 'email' => 'school3@example.test'];
        $this->postJson('/api/auth/schools/activation', $activation)->assertAccepted()
            ->assertJsonPath('flow', 'school_activation')
            ->assertJsonStructure(['retry_at', 'retry_after']);
        $sentAt = DB::table('school_auth_accounts')->where('school_id', $schoolId)->value('last_sent_at');
        $this->postJson('/api/auth/schools/activation', $activation)->assertStatus(429)
            ->assertJsonPath('source', 'school');
        $this->assertSame($sentAt, DB::table('school_auth_accounts')->where('school_id', $schoolId)->value('last_sent_at'));

        $token = str_repeat('a', 64);
        DB::table('school_auth_tokens')->where('school_id', $schoolId)->where('purpose', 'activation')
            ->update(['token_hash' => hash('sha256', $token)]);
        $this->postJson('/api/auth/schools/redeem', [
            'npsn' => '00000003', 'flow' => 'school_activation', 'token' => $token,
            'password' => 'NewSchoolPassword-1', 'password_confirmation' => 'NewSchoolPassword-1',
        ])->assertOk();
        $this->postJson('/api/auth/schools/redeem', [
            'npsn' => '00000003', 'flow' => 'school_activation', 'token' => $token,
            'password' => 'NewSchoolPassword-1', 'password_confirmation' => 'NewSchoolPassword-1',
        ])->assertUnprocessable();
        $this->assertDatabaseHas('school_auth_accounts', ['school_id' => $schoolId, 'status' => 'ACTIVE']);

        $this->postJson('/api/auth/schools/recovery', ['npsn' => '00000003'])->assertAccepted()
            ->assertJsonPath('flow', 'school_recovery');
        $this->postJson('/api/auth/schools/recovery', ['npsn' => '00000003'])->assertStatus(429);
        $this->assertSame($sentAt, DB::table('school_auth_accounts')->where('school_id', $schoolId)->value('last_sent_at'));
        Mail::assertSent(AccountAccessLink::class, 2);
    }

    public function test_failed_school_email_releases_reservation_without_consuming_cooldown(): void
    {
        $schoolId = (string) Str::uuid();
        DB::table('schools')->insert([
            'id' => $schoolId, 'npsn' => '00000004', 'name' => 'SMK Fiktif Empat',
            'city' => 'Jakarta Barat I', 'is_active' => true,
        ]);
        Mail::shouldReceive('send')->once()->andThrow(new \RuntimeException('Fictional mail failure'));
        $this->postJson('/api/auth/schools/activation', [
            'npsn' => '00000004', 'email' => 'school4@example.test',
        ])->assertStatus(503)->assertJsonPath('source', 'mail');
        $this->assertDatabaseHas('school_auth_accounts', [
            'school_id' => $schoolId, 'status' => 'UNCLAIMED',
            'last_sent_at' => null, 'operation_id' => null,
        ]);
        $this->assertDatabaseMissing('school_auth_tokens', ['school_id' => $schoolId]);
    }

    public function test_dinas_invite_and_recovery_require_valid_tokens_and_roles(): void
    {
        Mail::fake();
        $payload = ['email' => 'new-viewer@example.test', 'full_name' => 'Viewer Fiktif Baru', 'role' => 'viewer_dinas'];
        $this->actingAs($this->viewerUser)->postJson('/api/auth/dinas/invite', $payload)->assertForbidden();
        $this->actingAs($this->adminUser)->postJson('/api/auth/dinas/invite', $payload)->assertCreated();
        $invited = User::query()->where('email', $payload['email'])->firstOrFail();
        $this->assertDatabaseHas('profiles', ['user_id' => $invited->id, 'role' => 'viewer_dinas', 'must_change_password' => true]);

        $token = Password::broker()->createToken($invited);
        $this->postJson('/api/auth/dinas/redeem', [
            'email' => $payload['email'], 'flow' => 'dinas_invite', 'token' => $token,
            'password' => 'NewDinasPassword-1', 'password_confirmation' => 'NewDinasPassword-1',
        ])->assertOk();
        $this->assertDatabaseHas('profiles', ['user_id' => $invited->id, 'must_change_password' => false]);
        $this->postJson('/api/auth/dinas/redeem', [
            'email' => $payload['email'], 'flow' => 'dinas_invite', 'token' => $token,
            'password' => 'NewDinasPassword-2', 'password_confirmation' => 'NewDinasPassword-2',
        ])->assertUnprocessable();

        $this->postJson('/api/auth/dinas/recovery', ['email' => $payload['email']])->assertAccepted();
        $this->postJson('/api/auth/dinas/recovery', ['email' => $payload['email']])->assertStatus(429)
            ->assertJsonPath('source', 'account');
        $this->postJson('/api/auth/dinas/recovery', ['email' => 'unknown@example.test'])->assertAccepted();
        $this->postJson('/api/auth/dinas/recovery', ['email' => $this->schoolUser->email])->assertAccepted();
        Mail::assertSent(AccountAccessLink::class, 2);
    }

    public function test_user_management_is_admin_only_and_preserves_school_account_links(): void
    {
        $schoolId = DB::table('profiles')->where('user_id', $this->schoolUser->id)->value('school_id');
        $this->actingAs($this->schoolUser)->getJson('/api/users')->assertForbidden();
        $this->actingAs($this->viewerUser)->getJson('/api/users')->assertForbidden();
        $this->actingAs($this->adminUser)->getJson('/api/users')->assertOk()->assertJsonCount(4, 'data');

        $this->putJson('/api/users/'.$this->adminUser->id, [
            'full_name' => 'Admin Fiktif', 'role' => 'viewer_dinas',
            'school_id' => null, 'is_active' => true,
        ])->assertUnprocessable();
        $this->putJson('/api/users/'.$this->schoolUser->id, [
            'full_name' => 'Petugas Fiktif Satu', 'role' => 'petugas_sekolah',
            'school_id' => DB::table('schools')->where('id', '!=', $schoolId)->value('id'),
            'is_active' => true,
        ])->assertUnprocessable();
        $this->putJson('/api/users/'.$this->viewerUser->id, [
            'full_name' => 'Viewer Fiktif Diperbarui', 'role' => 'viewer_dinas',
            'school_id' => null, 'is_active' => true,
        ])->assertOk()->assertJsonPath('data.full_name', 'Viewer Fiktif Diperbarui');
        $this->assertDatabaseHas('audit_logs', ['entity_type' => 'profiles', 'entity_id' => $this->viewerUser->id]);
    }

    public function test_monitoring_and_audit_are_admin_only_and_pageviews_use_allowlisted_paths(): void
    {
        $this->actingAs($this->schoolUser)->getJson('/api/monitoring')->assertForbidden();
        $this->actingAs($this->viewerUser)->getJson('/api/audit-logs')->assertForbidden();
        $this->actingAs($this->schoolUser)->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/alumni/'.$this->ownAlumniId,
        ])->assertNoContent();
        $this->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/alumni/'.$this->ownAlumniId,
        ])->assertNoContent();
        $this->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/murid-aktif/'.$this->ownStudentId,
        ])->assertNoContent();
        $this->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/murid-aktif/new',
        ])->assertNoContent();
        $this->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/alumni/'.$this->otherAlumniId,
        ])->assertNotFound();
        $this->postJson('/api/monitoring/pageview', [
            'path' => '/dashboard/murid-aktif/'.$this->otherStudentId,
        ])->assertNotFound();
        $this->postJson('/api/monitoring/pageview', ['path' => '/dashboard/users'])->assertForbidden();
        $this->postJson('/api/monitoring/pageview', ['path' => '/dashboard?token=secret'])->assertUnprocessable();
        $this->assertDatabaseHas('app_pageviews_daily', [
            'path' => '/dashboard/alumni/[id]', 'view_count' => 2,
        ]);
        $this->assertDatabaseHas('app_pageviews_daily', [
            'path' => '/dashboard/murid-aktif/[id]', 'view_count' => 1,
        ]);

        $this->actingAs($this->adminUser)->getJson('/api/monitoring')->assertOk()
            ->assertJsonPath('data.total_views', 4)
            ->assertJsonPath('data.health.mail', 'not_monitored');
        $this->getJson('/api/audit-logs')->assertOk();
    }

    public function test_student_delete_is_scoped_and_audited(): void
    {
        $version = DB::table('active_students')->where('id', $this->ownStudentId)->value('updated_at');
        $this->actingAs($this->viewerUser)->deleteJson('/api/active-students/'.$this->ownStudentId, [
            'expected_updated_at' => $version,
        ])->assertForbidden();
        $this->actingAs($this->schoolUser)->deleteJson('/api/active-students/'.$this->otherStudentId, [
            'expected_updated_at' => $version,
        ])->assertNotFound();
        $this->deleteJson('/api/active-students/'.$this->ownStudentId, [
            'expected_updated_at' => $version,
        ])->assertNoContent();
        $this->assertDatabaseMissing('active_students', ['id' => $this->ownStudentId]);
        $this->assertDatabaseHas('audit_logs', [
            'entity_type' => 'active_students', 'entity_id' => $this->ownStudentId, 'action' => 'DELETE',
        ]);
    }

    private function studentPayload(): array
    {
        return [
            'full_name' => 'Murid Fiktif Baru',
            'skill_concentration' => 'Teknik Kendaraan Ringan',
            'grade' => 12,
            'kjp_status' => true,
            'data_year' => 2026,
            'parent_consent' => true,
            'training_status' => 'aktif_pelatihan',
            'provider_name' => 'LKP Fiktif',
            'placement_status' => 'belum',
            'placement_country' => null,
            'placement_date' => null,
        ];
    }

    private function seedFictionalRecords(): void
    {
        $schoolOne = (string) Str::uuid();
        $schoolTwo = (string) Str::uuid();
        $now = now();

        DB::table('schools')->insert([
            ['id' => $schoolOne, 'npsn' => '00000001', 'name' => 'SMK Fiktif Satu', 'city' => 'Jakarta Selatan I', 'is_active' => true, 'created_at' => $now],
            ['id' => $schoolTwo, 'npsn' => '00000002', 'name' => 'SMK Fiktif Dua', 'city' => 'Jakarta Timur I', 'is_active' => true, 'created_at' => $now],
        ]);

        $this->schoolUser = User::create(['name' => 'Petugas Fiktif Satu', 'email' => 'school-one@example.test', 'password' => 'ExamplePassword-1']);
        $schoolUserTwo = User::create(['name' => 'Petugas Fiktif Dua', 'email' => 'school-two@example.test', 'password' => 'ExamplePassword-2']);
        $this->adminUser = User::create(['name' => 'Admin Fiktif', 'email' => 'admin@example.test', 'password' => 'ExamplePassword-3']);
        $this->viewerUser = User::create(['name' => 'Viewer Fiktif', 'email' => 'viewer@example.test', 'password' => 'ExamplePassword-4']);

        DB::table('profiles')->insert([
            ['user_id' => $this->schoolUser->id, 'full_name' => 'Petugas Fiktif Satu', 'role' => 'petugas_sekolah', 'school_id' => $schoolOne, 'is_active' => true, 'must_change_password' => false, 'created_at' => $now],
            ['user_id' => $schoolUserTwo->id, 'full_name' => 'Petugas Fiktif Dua', 'role' => 'petugas_sekolah', 'school_id' => $schoolTwo, 'is_active' => true, 'must_change_password' => false, 'created_at' => $now],
            ['user_id' => $this->adminUser->id, 'full_name' => 'Admin Fiktif', 'role' => 'admin_dinas', 'school_id' => null, 'is_active' => true, 'must_change_password' => false, 'created_at' => $now],
            ['user_id' => $this->viewerUser->id, 'full_name' => 'Viewer Fiktif', 'role' => 'viewer_dinas', 'school_id' => null, 'is_active' => true, 'must_change_password' => false, 'created_at' => $now],
        ]);

        DB::table('school_auth_accounts')->where('school_id', $schoolOne)->update([
            'user_id' => $this->schoolUser->id,
            'status' => 'ACTIVE',
            'email' => 'school-one@example.test',
            'updated_at' => $now,
        ]);
        DB::table('school_auth_accounts')->where('school_id', $schoolTwo)->update([
            'user_id' => $schoolUserTwo->id,
            'status' => 'ACTIVE',
            'email' => 'school-two@example.test',
            'updated_at' => $now,
        ]);

        $this->ownAlumniId = (string) Str::uuid();
        $this->otherAlumniId = (string) Str::uuid();
        DB::table('alumni')->insert([
            ['id' => $this->ownAlumniId, 'school_id' => $schoolOne, 'full_name' => 'Alumni Fiktif Satu', 'graduation_year' => 2024, 'major' => 'Teknik Kendaraan Ringan', 'created_at' => $now, 'updated_at' => $now],
            ['id' => $this->otherAlumniId, 'school_id' => $schoolTwo, 'full_name' => 'Alumni Fiktif Dua', 'graduation_year' => 2023, 'major' => 'Kuliner', 'created_at' => $now, 'updated_at' => $now],
        ]);

        $this->ownPlacementId = (string) Str::uuid();
        $this->otherPlacementId = (string) Str::uuid();
        DB::table('placements')->insert([
            [
                'id' => $this->ownPlacementId,
                'alumni_id' => $this->ownAlumniId,
                'destination_country' => 'Jepang',
                'status' => 'persiapan_berangkat',
                'is_current' => true,
                'placement_secured' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => $this->otherPlacementId,
                'alumni_id' => $this->otherAlumniId,
                'destination_country' => 'Malaysia',
                'status' => 'persiapan_berangkat',
                'is_current' => true,
                'placement_secured' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        $this->ownStudentId = (string) Str::uuid();
        $this->otherStudentId = (string) Str::uuid();
        $base = [
            'skill_concentration' => 'Teknik Kendaraan Ringan', 'grade' => 12, 'kjp_status' => true,
            'parent_consent' => true, 'parent_consent_at' => $now, 'training_status' => 'aktif_pelatihan',
            'provider_name' => 'LKP Fiktif', 'placement_status' => 'belum', 'data_year' => 2026,
            'created_at' => $now, 'updated_at' => $now,
        ];
        DB::table('active_students')->insert([
            array_merge($base, ['id' => $this->ownStudentId, 'school_id' => $schoolOne, 'full_name' => 'Murid Fiktif Satu', 'parent_consent_by' => $this->schoolUser->id, 'created_by' => $this->schoolUser->id, 'updated_by' => $this->schoolUser->id]),
            array_merge($base, ['id' => $this->otherStudentId, 'school_id' => $schoolTwo, 'full_name' => 'Murid Fiktif Dua', 'parent_consent_by' => $schoolUserTwo->id, 'created_by' => $schoolUserTwo->id, 'updated_by' => $schoolUserTwo->id]),
        ]);
    }
}
