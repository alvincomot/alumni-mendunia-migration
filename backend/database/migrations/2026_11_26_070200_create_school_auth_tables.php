<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('school_auth_accounts', function (Blueprint $table) {
            $table->uuid('school_id')->primary();
            $table->uuid('user_id')->nullable()->unique();
            $table->string('status', 24)->default('UNCLAIMED');
            $table->string('resume_status', 24)->nullable();
            $table->string('email', 254)->nullable()->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('activated_at')->nullable();
            $table->timestamp('last_sent_at')->nullable();
            $table->uuid('operation_id')->nullable()->unique();
            $table->timestamp('operation_started_at')->nullable();
            $table->uuid('activation_request_id')->nullable()->unique();
            $table->timestamp('activation_requested_at')->nullable();
            $table->timestamp('activation_expires_at')->nullable();
            $table->boolean('activation_operation_is_new')->default(false);
            $table->unsignedInteger('activation_operation_ttl_seconds')->nullable();
            $table->string('activation_password_fingerprint', 32)->nullable();
            $table->timestamp('recovery_last_sent_at')->nullable();
            $table->uuid('recovery_operation_id')->nullable()->unique();
            $table->timestamp('recovery_operation_started_at')->nullable();
            $table->uuid('recovery_last_operation_id')->nullable()->unique();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('school_id')->references('id')->on('schools')->restrictOnDelete();
            $table->foreign('user_id')->references('id')->on('users')->restrictOnDelete();
        });

        Schema::create('school_auth_tokens', function (Blueprint $table) {
            $table->uuid('school_id');
            $table->string('purpose', 10);
            $table->string('token_hash', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->primary(['school_id', 'purpose']);
            $table->foreign('school_id')->references('school_id')->on('school_auth_accounts')->cascadeOnDelete();
        });

        Schema::create('school_password_reissues', function (Blueprint $table) {
            $table->uuid('user_id')->primary();
            $table->uuid('request_id')->unique();
            $table->uuid('actor_id');
            $table->timestamp('started_at')->useCurrent();
            $table->foreign('user_id')->references('user_id')->on('profiles')->cascadeOnDelete();
            $table->foreign('actor_id')->references('user_id')->on('profiles')->cascadeOnDelete();
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_status_check CHECK (status IN ('UNCLAIMED', 'PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED'))");
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_resume_status_check CHECK (resume_status IS NULL OR resume_status IN ('UNCLAIMED', 'PENDING_ACTIVATION', 'ACTIVE'))");
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_pending_email_check CHECK (status <> 'PENDING_ACTIVATION' OR email IS NOT NULL)");
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_active_user_check CHECK (status <> 'ACTIVE' OR user_id IS NOT NULL)");
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_email_normalized_check CHECK (email IS NULL OR (BINARY email = BINARY LOWER(TRIM(email)) AND CHAR_LENGTH(email) BETWEEN 3 AND 254 AND email LIKE '%@%'))");
            DB::statement('ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_activation_ttl_check CHECK (activation_operation_ttl_seconds IS NULL OR activation_operation_ttl_seconds BETWEEN 300 AND 86400)');
            DB::statement("ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_fingerprint_check CHECK (activation_password_fingerprint IS NULL OR activation_password_fingerprint REGEXP '^[a-f0-9]{32}$')");
            DB::statement('ALTER TABLE school_auth_accounts ADD CONSTRAINT school_auth_recovery_operation_fields_check CHECK ((recovery_operation_id IS NULL) = (recovery_operation_started_at IS NULL))');
            DB::statement("ALTER TABLE school_auth_tokens ADD CONSTRAINT school_auth_tokens_purpose_check CHECK (purpose IN ('activation', 'reset'))");
            DB::statement("ALTER TABLE school_auth_tokens ADD CONSTRAINT school_auth_tokens_hash_check CHECK (token_hash REGEXP '^[a-f0-9]{64}$')");
            DB::unprepared("CREATE TRIGGER schools_initialize_auth AFTER INSERT ON schools FOR EACH ROW INSERT INTO school_auth_accounts (school_id, status) VALUES (NEW.id, 'UNCLAIMED')");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::unprepared('DROP TRIGGER IF EXISTS schools_initialize_auth');
        }

        Schema::dropIfExists('school_password_reissues');
        Schema::dropIfExists('school_auth_tokens');
        Schema::dropIfExists('school_auth_accounts');
    }
};
