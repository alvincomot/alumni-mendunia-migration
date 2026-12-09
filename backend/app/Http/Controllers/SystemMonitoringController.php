<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SystemMonitoringController extends Controller
{
    private const PATHS = [
        '/dashboard', '/dashboard/alumni', '/dashboard/alumni/new',
        '/dashboard/alumni/[id]', '/dashboard/murid-aktif',
        '/dashboard/murid-aktif/new', '/dashboard/murid-aktif/[id]',
        '/dashboard/schools', '/dashboard/users', '/dashboard/reports',
        '/dashboard/monitoring',
    ];

    public function pageview(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $user = $request->user();
        $identity = $user instanceof User ? $access->forUser($user) : null;
        abort_unless($identity, 403);
        $data = $request->validate(['path' => ['required', 'string', 'max:200']]);
        $path = rtrim($data['path'], '/') ?: '/';
        if (Str::isUuid(basename($path)) && str_starts_with($path, '/dashboard/alumni/')) {
            $path = '/dashboard/alumni/[id]';
        }
        if (Str::isUuid(basename($path)) && str_starts_with($path, '/dashboard/murid-aktif/')) {
            $path = '/dashboard/murid-aktif/[id]';
        }
        if (! in_array($path, self::PATHS, true)) {
            throw ValidationException::withMessages(['path' => 'Halaman tidak dapat dipantau.']);
        }
        if ($identity['role'] === 'petugas_sekolah' && in_array($path, [
            '/dashboard/schools', '/dashboard/users', '/dashboard/reports', '/dashboard/monitoring',
        ], true)) {
            abort(403);
        }
        if ($identity['role'] === 'viewer_dinas' && in_array($path, [
            '/dashboard/alumni/new', '/dashboard/murid-aktif/new',
            '/dashboard/users', '/dashboard/monitoring',
        ], true)) {
            abort(403);
        }
        if ($identity['role'] === 'admin_dinas' && in_array($path, [
            '/dashboard/alumni/new', '/dashboard/murid-aktif/new',
        ], true)) {
            abort(403);
        }

        if (in_array($path, ['/dashboard/alumni/[id]', '/dashboard/murid-aktif/[id]'], true)) {
            $table = $path === '/dashboard/alumni/[id]' ? 'alumni' : 'active_students';
            $record = DB::table($table)->where('id', basename(rtrim($data['path'], '/')));
            if ($identity['role'] === 'petugas_sekolah') {
                $record->where('school_id', $identity['school_id']);
            }
            abort_unless($record->exists(), 404);
        }

        DB::table('app_pageviews_daily')->upsert([
            ['day' => now()->toDateString(), 'path' => $path, 'view_count' => 1, 'updated_at' => now()],
        ], ['day', 'path'], ['view_count' => DB::raw('view_count + 1'), 'updated_at' => now()]);

        return response()->json(null, 204);
    }

    public function summary(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $this->admin($request, $access);
        $period = $this->period($request);
        $start = microtime(true);
        try {
            DB::table('schools')->limit(1)->value('id');
            $databaseAvailable = true;
        } catch (\Throwable $error) {
            report($error);
            $databaseAvailable = false;
        }

        $views = DB::table('app_pageviews_daily')
            ->whereBetween('day', [$period['from'], $period['to']])
            ->select('day', 'path', 'view_count')->orderBy('day')->orderBy('path')->get();
        $daily = $views->groupBy('day')->map(fn ($rows, $day) => [
            'day' => $day, 'views' => $rows->sum('view_count'),
        ])->values();
        $paths = $views->groupBy('path')->map(fn ($rows, $path) => [
            'path' => $path, 'views' => $rows->sum('view_count'),
        ])->sortByDesc('views')->values();

        $totalSchools = DB::table('schools')->count();
        $activeSchools = DB::table('school_auth_accounts')->where('status', 'ACTIVE')->count();
        $studentAdditions = DB::table('audit_logs')->where('entity_type', 'active_students')
            ->where('action', 'INSERT')->whereDate('occurred_at', '>=', $period['from'])
            ->whereDate('occurred_at', '<=', $period['to'])->count();
        $alumniAdditions = DB::table('audit_logs')->where('entity_type', 'alumni')
            ->where('action', 'INSERT')->whereDate('occurred_at', '>=', $period['from'])
            ->whereDate('occurred_at', '<=', $period['to'])->count();

        return response()->json(['data' => [
            'period' => $period,
            'total_schools' => $totalSchools,
            'active_schools' => $activeSchools,
            'pending_schools' => $totalSchools - $activeSchools,
            'total_views' => $views->sum('view_count'),
            'daily_views' => $daily,
            'top_paths' => $paths,
            'student_additions' => $studentAdditions,
            'alumni_additions' => $alumniAdditions,
            'health' => [
                'database' => $databaseAvailable ? 'available' : 'unavailable',
                'application' => 'available',
                'mail' => 'not_monitored',
                'checked_at' => now()->toIso8601String(),
                'database_duration_ms' => round((microtime(true) - $start) * 1000, 2),
            ],
        ]]);
    }

    public function audit(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $this->admin($request, $access);
        $period = $this->period($request);
        $filters = $request->validate([
            'action' => ['sometimes', Rule::in(['INSERT', 'UPDATE', 'DELETE'])],
            'entity_type' => ['sometimes', Rule::in(['schools', 'profiles', 'alumni', 'placements', 'active_students'])],
            'actor_id' => ['sometimes', 'uuid'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);
        $query = DB::table('audit_logs as log')
            ->leftJoin('profiles as actor', 'actor.user_id', '=', 'log.actor_id')
            ->leftJoin('schools as school', 'school.id', '=', 'log.school_id')
            ->whereDate('log.occurred_at', '>=', $period['from'])
            ->whereDate('log.occurred_at', '<=', $period['to'])
            ->select('log.id', 'log.actor_id', 'actor.full_name as actor_name', 'log.action',
                'log.entity_type', 'log.entity_id', 'log.school_id', 'school.name as school_name', 'log.occurred_at');
        foreach (['action', 'entity_type', 'actor_id'] as $field) {
            if (isset($filters[$field])) {
                $query->where('log.'.$field, $filters[$field]);
            }
        }

        return response()->json($query->orderByDesc('log.occurred_at')->orderByDesc('log.id')
            ->paginate((int) ($filters['per_page'] ?? 20)));
    }

    private function period(Request $request): array
    {
        $data = $request->validate([
            'from' => ['sometimes', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'date_format:Y-m-d'],
        ]);
        $from = Carbon::parse($data['from'] ?? now()->subDays(6)->toDateString());
        $to = Carbon::parse($data['to'] ?? now()->toDateString());
        if ($from->greaterThan($to) || $from->diffInDays($to) > 30 || $to->greaterThan(now()->endOfDay())) {
            throw ValidationException::withMessages(['from' => 'Periode harus berurutan dan maksimal 31 hari sampai hari ini.']);
        }

        return ['from' => $from->toDateString(), 'to' => $to->toDateString()];
    }

    private function admin(Request $request, AuthenticatedAccess $access): void
    {
        $user = $request->user();
        $identity = $user instanceof User ? $access->forUser($user) : null;
        abort_unless($identity && $identity['role'] === 'admin_dinas', 403);
    }
}
