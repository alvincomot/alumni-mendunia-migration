<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('active_students', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('school_id')->index();
            $table->string('full_name', 150);
            $table->string('skill_concentration', 150);
            $table->unsignedSmallInteger('grade');
            $table->boolean('kjp_status')->nullable();
            $table->boolean('parent_consent');
            $table->timestamp('parent_consent_at');
            $table->uuid('parent_consent_by');
            $table->string('training_status', 24);
            $table->string('provider_name', 200)->nullable();
            $table->string('placement_status', 8);
            $table->string('placement_country', 100)->nullable();
            $table->date('placement_date')->nullable();
            $table->unsignedSmallInteger('data_year');
            $table->uuid('created_by');
            $table->uuid('updated_by');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->index('data_year');
            $table->index('grade');
            $table->index('training_status');
            $table->index('placement_status');
            $table->index(['school_id', 'data_year', 'full_name', 'id'], 'active_students_school_year_name_idx');
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
            $table->foreign('parent_consent_by')->references('user_id')->on('profiles')->restrictOnDelete();
            $table->foreign('created_by')->references('user_id')->on('profiles')->restrictOnDelete();
            $table->foreign('updated_by')->references('user_id')->on('profiles')->restrictOnDelete();
        });

        Schema::create('active_student_histories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('student_id');
            $table->uuid('school_id')->index();
            $table->string('change_type', 24);
            $table->text('old_value')->nullable();
            $table->text('new_value')->nullable();
            $table->uuid('changed_by')->nullable();
            $table->timestamp('changed_at')->useCurrent();
            $table->index(['student_id', 'changed_at', 'id'], 'active_student_histories_student_time_idx');
            $table->foreign('student_id')->references('id')->on('active_students')->cascadeOnDelete();
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
            $table->foreign('changed_by')->references('user_id')->on('profiles')->nullOnDelete();
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_name_nonempty CHECK (CHAR_LENGTH(TRIM(full_name)) BETWEEN 1 AND 150)');
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_skill_nonempty CHECK (CHAR_LENGTH(TRIM(skill_concentration)) BETWEEN 1 AND 150)');
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_grade_check CHECK (grade BETWEEN 10 AND 13)');
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_parent_consent_check CHECK (parent_consent = 1)');
            DB::statement("ALTER TABLE active_students ADD CONSTRAINT active_students_training_status_check CHECK (training_status IN ('belum_pelatihan', 'aktif_pelatihan', 'selesai_pelatihan'))");
            DB::statement("ALTER TABLE active_students ADD CONSTRAINT active_students_placement_status_check CHECK (placement_status IN ('belum', 'sudah'))");
            DB::statement("ALTER TABLE active_students ADD CONSTRAINT active_students_placement_fields CHECK ((placement_status = 'belum' AND placement_country IS NULL AND placement_date IS NULL) OR (placement_status = 'sudah' AND placement_country IS NOT NULL AND placement_date IS NOT NULL))");
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_data_year_check CHECK (data_year BETWEEN 2000 AND 2100)');
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_kjp_status_required CHECK (kjp_status IS NOT NULL)');
            DB::statement('ALTER TABLE active_students ADD CONSTRAINT active_students_provider_name_required CHECK (provider_name IS NOT NULL AND CHAR_LENGTH(TRIM(provider_name)) BETWEEN 1 AND 200)');
            DB::statement("ALTER TABLE active_student_histories ADD CONSTRAINT active_student_histories_change_type_check CHECK (change_type IN ('training_status', 'provider_name', 'placement_status', 'placement_country', 'placement_date'))");
            DB::statement('ALTER TABLE active_student_histories ADD CONSTRAINT active_student_history_value_changed CHECK (NOT (old_value <=> new_value))');
            DB::unprepared("CREATE TRIGGER active_students_immutable_fields BEFORE UPDATE ON active_students FOR EACH ROW BEGIN IF NOT (OLD.school_id <=> NEW.school_id) OR NOT (OLD.data_year <=> NEW.data_year) OR NOT (OLD.parent_consent <=> NEW.parent_consent) OR NOT (OLD.parent_consent_at <=> NEW.parent_consent_at) OR NOT (OLD.parent_consent_by <=> NEW.parent_consent_by) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student school, data year, and consent are immutable'; END IF; END");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::unprepared('DROP TRIGGER IF EXISTS active_students_immutable_fields');
        }

        Schema::dropIfExists('active_student_histories');
        Schema::dropIfExists('active_students');
    }
};
