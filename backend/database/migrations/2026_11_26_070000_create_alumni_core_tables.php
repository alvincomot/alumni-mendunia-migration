<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('schools', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('npsn', 8)->unique();
            $table->string('name', 200);
            $table->string('city', 100);
            $table->boolean('is_active')->default(true);
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('profiles', function (Blueprint $table) {
            $table->uuid('user_id')->primary();
            $table->string('full_name', 150);
            $table->string('role', 24);
            $table->uuid('school_id')->nullable()->index();
            $table->boolean('is_active')->default(true);
            $table->boolean('must_change_password')->default(false);
            $table->timestamp('created_at')->useCurrent();
            $table->foreign('user_id')->references('id')->on('users')->restrictOnDelete();
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
        });

        Schema::create('alumni', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('school_id')->index();
            $table->string('full_name', 150);
            $table->unsignedSmallInteger('graduation_year')->index();
            $table->string('major', 150);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
        });

        Schema::create('placements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('alumni_id')->index();
            $table->string('destination_country', 100);
            $table->string('work_sector', 150)->nullable();
            $table->string('company_name', 200)->nullable();
            $table->string('status', 24)->default('persiapan_berangkat');
            $table->date('planned_departure')->nullable();
            $table->date('actual_departure')->nullable();
            $table->date('employment_start')->nullable();
            $table->date('contract_end_date')->nullable();
            $table->boolean('is_current')->default(true);
            $table->boolean('placement_secured')->nullable();
            $table->string('placement_provider_name', 200)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->index(['status', 'is_current']);
            $table->index(['placement_secured', 'is_current']);
            $table->foreign('alumni_id')->references('id')->on('alumni')->restrictOnDelete();
        });

        Schema::create('status_histories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('placement_id');
            $table->string('old_status', 24)->nullable();
            $table->string('new_status', 24);
            $table->uuid('changed_by')->nullable();
            $table->string('note', 500)->nullable();
            $table->timestamp('changed_at')->useCurrent();
            $table->index(['placement_id', 'changed_at']);
            $table->index('changed_at');
            $table->foreign('placement_id')->references('id')->on('placements')->restrictOnDelete();
            $table->foreign('changed_by')->references('user_id')->on('profiles')->nullOnDelete();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('actor_id')->nullable();
            $table->string('action', 6);
            $table->string('entity_type', 24);
            $table->uuid('entity_id');
            $table->uuid('school_id')->nullable();
            $table->timestamp('occurred_at')->useCurrent();
            $table->index('occurred_at');
            $table->index(['actor_id', 'occurred_at']);
            $table->index(['school_id', 'occurred_at']);
            $table->foreign('actor_id')->references('user_id')->on('profiles')->nullOnDelete();
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE schools ADD CONSTRAINT schools_npsn_format CHECK (npsn REGEXP '^[0-9]{8}$')");
            DB::statement('ALTER TABLE schools ADD CONSTRAINT schools_name_nonempty CHECK (CHAR_LENGTH(TRIM(name)) BETWEEN 1 AND 200)');
            DB::statement('ALTER TABLE schools ADD CONSTRAINT schools_city_nonempty CHECK (CHAR_LENGTH(TRIM(city)) BETWEEN 1 AND 100)');
            DB::statement("ALTER TABLE profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('admin_dinas', 'viewer_dinas', 'petugas_sekolah'))");
            DB::statement("ALTER TABLE profiles ADD CONSTRAINT profiles_school_by_role CHECK ((role = 'petugas_sekolah' AND school_id IS NOT NULL) OR (role IN ('admin_dinas', 'viewer_dinas') AND school_id IS NULL))");
            DB::statement("ALTER TABLE profiles ADD COLUMN active_school_staff_id VARCHAR(36) GENERATED ALWAYS AS (IF(is_active = 1 AND role = 'petugas_sekolah', RTRIM(school_id), NULL)) STORED, ADD UNIQUE INDEX profiles_one_active_school_staff_idx (active_school_staff_id)");
            DB::statement('ALTER TABLE alumni ADD CONSTRAINT alumni_graduation_year_check CHECK (graduation_year BETWEEN 1990 AND 2100)');
            DB::statement('ALTER TABLE alumni ADD CONSTRAINT alumni_name_nonempty CHECK (CHAR_LENGTH(TRIM(full_name)) BETWEEN 1 AND 150)');
            DB::statement('ALTER TABLE alumni ADD CONSTRAINT alumni_major_nonempty CHECK (CHAR_LENGTH(TRIM(major)) BETWEEN 1 AND 150)');
            DB::statement("ALTER TABLE placements ADD CONSTRAINT placements_status_check CHECK (status IN ('persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'))");
            DB::statement('ALTER TABLE placements ADD CONSTRAINT placements_country_nonempty CHECK (CHAR_LENGTH(TRIM(destination_country)) BETWEEN 1 AND 100)');
            DB::statement("ALTER TABLE placements ADD CONSTRAINT placement_dates_by_status CHECK ((actual_departure IS NULL OR status IN ('aktif_bekerja', 'selesai_kontrak')) AND (employment_start IS NULL OR status IN ('aktif_bekerja', 'selesai_kontrak')) AND (contract_end_date IS NULL OR status = 'selesai_kontrak'))");
            DB::statement('ALTER TABLE placements ADD CONSTRAINT placement_date_order CHECK ((actual_departure IS NULL OR employment_start IS NULL OR employment_start >= actual_departure) AND (employment_start IS NULL OR contract_end_date IS NULL OR contract_end_date >= employment_start) AND (actual_departure IS NULL OR contract_end_date IS NULL OR contract_end_date >= actual_departure))');
            DB::statement('ALTER TABLE placements ADD CONSTRAINT placement_unsecured_fields_empty CHECK (placement_secured IS NULL OR placement_secured <> 0 OR (placement_provider_name IS NULL AND work_sector IS NULL AND planned_departure IS NULL))');
            DB::statement("ALTER TABLE placements ADD CONSTRAINT placement_secured_status_consistency CHECK (placement_secured IS NULL OR placement_secured <> 0 OR status NOT IN ('aktif_bekerja', 'selesai_kontrak'))");
            DB::statement('ALTER TABLE placements ADD COLUMN current_alumni_id VARCHAR(36) GENERATED ALWAYS AS (IF(is_current = 1, RTRIM(alumni_id), NULL)) STORED, ADD UNIQUE INDEX placements_one_current_per_alumni (current_alumni_id)');
            DB::statement("ALTER TABLE status_histories ADD CONSTRAINT histories_status_check CHECK (new_status IN ('persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat') AND (old_status IS NULL OR old_status IN ('persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'))) ");
            DB::statement('ALTER TABLE status_histories ADD CONSTRAINT history_status_must_change CHECK (old_status IS NULL OR old_status <> new_status)');
            DB::statement("ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_action_check CHECK (action IN ('INSERT', 'UPDATE', 'DELETE'))");
            DB::statement("ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_entity_type_check CHECK (entity_type IN ('schools', 'profiles', 'alumni', 'placements', 'active_students'))");
            DB::unprepared("CREATE TRIGGER alumni_school_immutable BEFORE UPDATE ON alumni FOR EACH ROW BEGIN IF NOT (OLD.school_id <=> NEW.school_id) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Alumni school cannot change'; END IF; END");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::unprepared('DROP TRIGGER IF EXISTS alumni_school_immutable');
        }

        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('status_histories');
        Schema::dropIfExists('placements');
        Schema::dropIfExists('alumni');
        Schema::dropIfExists('profiles');
        Schema::dropIfExists('schools');
    }
};
