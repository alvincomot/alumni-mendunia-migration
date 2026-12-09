<?php

namespace App\Http\Controllers;

use App\Http\Requests\AlumniMutationRequest;
use App\Http\Requests\PlacementEditRequest;
use App\Http\Requests\PlacementMutationRequest;
use App\Models\User;
use App\Services\AlumniMutationService;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AlumniController extends Controller
{
    public function store(AlumniMutationRequest $request, AlumniMutationService $service): JsonResponse
    {
        $alumnus = $service->create($request->user(), $request->validated());

        return response()->json(['data' => ['id' => $alumnus->id, 'updated_at' => $alumnus->updated_at]], 201);
    }

    public function update(AlumniMutationRequest $request, AlumniMutationService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $alumnus = $service->update($request->user(), $id, $request->validated());

        return response()->json(['data' => ['id' => $alumnus->id, 'updated_at' => $alumnus->updated_at]]);
    }

    public function addPlacement(PlacementMutationRequest $request, AlumniMutationService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $placement = $service->addPlacement($request->user(), $id, $request->validated());

        return response()->json(['data' => ['id' => $placement->id, 'status' => $placement->status]], 201);
    }

    public function updatePlacement(PlacementEditRequest $request, AlumniMutationService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $placement = $service->updatePlacement($request->user(), $id, $request->validated());

        return response()->json(['data' => ['id' => $placement->id, 'updated_at' => $placement->updated_at]]);
    }

    public function index(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $identity = $this->identity($request, $access);
        $countries = json_decode(file_get_contents(resource_path('countries.json')), true, 512, JSON_THROW_ON_ERROR);
        $filters = $request->validate([
            'q' => ['sometimes', 'string', 'max:100'],
            'country' => ['sometimes', Rule::in(array_values($countries))],
            'status' => ['sometimes', Rule::in(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat', 'unplaced'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $query = DB::table('alumni as a')
            ->join('schools as s', 's.id', '=', 'a.school_id')
            ->leftJoin('placements as p', function ($join): void {
                $join->on('p.alumni_id', '=', 'a.id')->where('p.is_current', true);
            })
            ->select(
                'a.id', 'a.full_name', 'a.graduation_year', 'a.major',
                'a.school_id', 's.name as school_name', 's.npsn as school_npsn',
                'p.status as current_status', 'p.destination_country',
            );

        if ($identity['role'] === 'petugas_sekolah') {
            $query->where('a.school_id', $identity['school_id']);
        }

        if (isset($filters['q']) && trim($filters['q']) !== '') {
            $term = addcslashes(trim($filters['q']), '%_\\');
            $query->where('a.full_name', 'like', '%'.$term.'%');
        }

        if (isset($filters['country'])) {
            $query->where('p.destination_country', $filters['country']);
        }

        if (($filters['status'] ?? null) === 'unplaced') {
            $query->whereNull('p.id');
        } elseif (isset($filters['status'])) {
            $query->where('p.status', $filters['status']);
        }

        return response()->json($query
            ->orderBy('a.full_name')
            ->orderBy('a.id')
            ->paginate((int) ($filters['per_page'] ?? 20)));
    }

    public function show(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $identity = $this->identity($request, $access);

        $query = DB::table('alumni as a')
            ->join('schools as s', 's.id', '=', 'a.school_id')
            ->where('a.id', $id)
            ->select('a.*', 's.name as school_name', 's.npsn as school_npsn');

        if ($identity['role'] === 'petugas_sekolah') {
            $query->where('a.school_id', $identity['school_id']);
        }

        $alumnus = $query->first();
        abort_unless($alumnus, 404);

        $placements = DB::table('placements')
            ->where('alumni_id', $alumnus->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(function (object $placement): object {
                $placement->is_current = (bool) $placement->is_current;
                $placement->placement_secured = $placement->placement_secured === null
                    ? null
                    : (bool) $placement->placement_secured;

                return $placement;
            });
        $placementIds = $placements->pluck('id')->all();
        $histories = $placementIds === [] ? collect() : DB::table('status_histories as h')
            ->leftJoin('profiles as actor', 'actor.user_id', '=', 'h.changed_by')
            ->whereIn('h.placement_id', $placementIds)
            ->select('h.*', 'actor.full_name as actor_name')
            ->orderBy('h.changed_at')
            ->orderBy('h.id')
            ->get();

        return response()->json(['data' => [
            'id' => $alumnus->id,
            'full_name' => $alumnus->full_name,
            'graduation_year' => $alumnus->graduation_year,
            'major' => $alumnus->major,
            'updated_at' => $alumnus->updated_at,
            'school' => [
                'id' => $alumnus->school_id,
                'name' => $alumnus->school_name,
                'npsn' => $alumnus->school_npsn,
            ],
            'current_placement' => $placements->firstWhere('is_current', true),
            'placements' => $placements,
            'status_histories' => $histories,
        ]]);
    }

    private function identity(Request $request, AuthenticatedAccess $access): array
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        $identity = $access->forUser($user);
        abort_unless($identity, 403);

        return $identity;
    }
}
