<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function show(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        $identity = $access->forUser($user);
        abort_unless($identity, 403);
        $schoolId = $identity['role'] === 'petugas_sekolah' ? $identity['school_id'] : null;

        $alumni = DB::table('alumni');
        $placements = DB::table('placements as placement')
            ->join('alumni as alumnus', 'alumnus.id', '=', 'placement.alumni_id')
            ->where('placement.is_current', true);
        $students = DB::table('active_students');
        if ($schoolId) {
            $alumni->where('school_id', $schoolId);
            $placements->where('alumnus.school_id', $schoolId);
            $students->where('school_id', $schoolId);
        }

        $alumniTotal = (clone $alumni)->count();
        $statusRows = (clone $placements)
            ->select('placement.status', DB::raw('COUNT(*) as total'))
            ->groupBy('placement.status')->pluck('total', 'status');
        $securedTotal = (clone $placements)->where('placement.placement_secured', true)->count();
        $countryRows = (clone $placements)
            ->where('placement.placement_secured', true)
            ->select('placement.destination_country', DB::raw('COUNT(*) as total'))
            ->groupBy('placement.destination_country')
            ->orderByDesc('total')->limit(10)->get();
        $yearRows = (clone $alumni)
            ->select('graduation_year', DB::raw('COUNT(*) as total'))
            ->groupBy('graduation_year')
            ->orderByDesc('graduation_year')->limit(10)->get();
        $schoolRows = (clone $alumni)
            ->join('schools as school', 'school.id', '=', 'alumni.school_id')
            ->select('school.id', 'school.name', DB::raw('COUNT(*) as total'))
            ->groupBy('school.id', 'school.name')
            ->orderByDesc('total')->limit(10)->get();
        $historyRows = DB::table('status_histories as history')
            ->join('placements as placement', 'placement.id', '=', 'history.placement_id')
            ->join('alumni as alumnus', 'alumnus.id', '=', 'placement.alumni_id')
            ->when($schoolId, fn ($query) => $query->where('alumnus.school_id', $schoolId))
            ->select('history.id', 'history.old_status', 'history.new_status', 'history.changed_at',
                'alumnus.id as alumni_id', 'alumnus.full_name as alumni_name')
            ->orderByDesc('history.changed_at')->limit(8)->get();
        $studentTotal = (clone $students)->count();
        $trainingRows = (clone $students)
            ->select('training_status', DB::raw('COUNT(*) as total'))
            ->groupBy('training_status')->pluck('total', 'training_status');

        return response()->json(['data' => [
            'alumni' => [
                'total' => $alumniTotal,
                'persiapan_berangkat' => (int) ($statusRows['persiapan_berangkat'] ?? 0),
                'aktif_bekerja' => (int) ($statusRows['aktif_bekerja'] ?? 0),
                'selesai_kontrak' => (int) ($statusRows['selesai_kontrak'] ?? 0),
                'batal_berangkat' => (int) ($statusRows['batal_berangkat'] ?? 0),
                'belum_ada_penempatan' => $alumniTotal - $securedTotal,
                'countries' => $countryRows,
                'graduation_years' => $yearRows,
                'schools' => $schoolRows,
                'recent_statuses' => $historyRows,
            ],
            'students' => [
                'total' => $studentTotal,
                'participating_schools' => (clone $students)->distinct()->count('school_id'),
                'belum_pelatihan' => (int) ($trainingRows['belum_pelatihan'] ?? 0),
                'aktif_pelatihan' => (int) ($trainingRows['aktif_pelatihan'] ?? 0),
                'selesai_pelatihan' => (int) ($trainingRows['selesai_pelatihan'] ?? 0),
                'sudah_penempatan' => (clone $students)->where('placement_status', 'sudah')->count(),
            ],
        ]]);
    }
}
