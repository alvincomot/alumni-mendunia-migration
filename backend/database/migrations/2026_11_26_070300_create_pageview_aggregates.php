<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_pageviews_daily', function (Blueprint $table) {
            $table->date('day');
            $table->string('path', 80);
            $table->unsignedBigInteger('view_count')->default(0);
            $table->timestamp('updated_at')->useCurrent();
            $table->primary(['day', 'path']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE app_pageviews_daily ADD CONSTRAINT app_pageviews_daily_path_check CHECK (path IN ('/dashboard', '/dashboard/alumni', '/dashboard/alumni/new', '/dashboard/alumni/[id]', '/dashboard/murid-aktif', '/dashboard/schools', '/dashboard/users', '/dashboard/reports', '/dashboard/monitoring'))");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('app_pageviews_daily');
    }
};
