<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        DB::statement('ALTER TABLE app_pageviews_daily DROP CONSTRAINT app_pageviews_daily_path_check');
        DB::statement("ALTER TABLE app_pageviews_daily ADD CONSTRAINT app_pageviews_daily_path_check CHECK (path IN ('/dashboard', '/dashboard/alumni', '/dashboard/alumni/new', '/dashboard/alumni/[id]', '/dashboard/murid-aktif', '/dashboard/murid-aktif/new', '/dashboard/murid-aktif/[id]', '/dashboard/schools', '/dashboard/users', '/dashboard/reports', '/dashboard/monitoring'))");
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $newRows = DB::table('app_pageviews_daily')->whereIn('path', [
            '/dashboard/murid-aktif/new', '/dashboard/murid-aktif/[id]',
        ])->exists();
        if ($newRows) {
            throw new RuntimeException('Export student pageview rows before reverting this constraint.');
        }

        DB::statement('ALTER TABLE app_pageviews_daily DROP CONSTRAINT app_pageviews_daily_path_check');
        DB::statement("ALTER TABLE app_pageviews_daily ADD CONSTRAINT app_pageviews_daily_path_check CHECK (path IN ('/dashboard', '/dashboard/alumni', '/dashboard/alumni/new', '/dashboard/alumni/[id]', '/dashboard/murid-aktif', '/dashboard/schools', '/dashboard/users', '/dashboard/reports', '/dashboard/monitoring'))");
    }
};
