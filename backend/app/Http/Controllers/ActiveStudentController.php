<?php

namespace App\Http\Controllers;

use App\Http\Requests\ActiveStudentMutationRequest;
use App\Models\User;
use App\Services\ActiveStudentService;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ActiveStudentController extends Controller
{
    public function store(ActiveStudentMutationRequest $request, ActiveStudentService $service): JsonResponse
    {
        $student = $service->create($request->user(), $request->validated());

        return response()->json(['data' => ['id' => $student->id]], 201);
    }

    public function update(ActiveStudentMutationRequest $request, ActiveStudentService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $student = $service->update($request->user(), $id, $request->validated());

        return response()->json(['data' => ['id' => $student->id, 'updated_at' => $student->updated_at]]);
    }

    public function finishTraining(Request $request, ActiveStudentService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $input = $request->validate(['expected_updated_at' => ['required', 'date']]);
        $student = $service->finishTraining($request->user(), $id, $input['expected_updated_at']);

        return response()->json(['data' => ['id' => $student->id, 'training_status' => $student->training_status]]);
    }

    public function destroy(Request $request, ActiveStudentService $service, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $input = $request->validate(['expected_updated_at' => ['required', 'date']]);
        $service->delete($request->user(), $id, $input['expected_updated_at']);

        return response()->json(null, 204);
    }

    public function index(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $identity = $this->identity($request, $access);
        $filters = $request->validate([
            'q' => ['sometimes', 'string', 'max:100'],
            'training_status' => ['sometimes', Rule::in(['belum_pelatihan', 'aktif_pelatihan', 'selesai_pelatihan'])],
            'grade' => ['sometimes', 'integer', 'between:10,13'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $query = DB::table('active_students as student')
            ->join('schools as school', 'school.id', '=', 'student.school_id')
            ->select('student.*', 'school.name as school_name', 'school.npsn as school_npsn');

        if ($identity['role'] === 'petugas_sekolah') {
            $query->where('student.school_id', $identity['school_id']);
        }

        if (isset($filters['q']) && trim($filters['q']) !== '') {
            $term = addcslashes(trim($filters['q']), '%_\\');
            $query->where('student.full_name', 'like', '%'.$term.'%');
        }

        if (isset($filters['training_status'])) {
            $query->where('student.training_status', $filters['training_status']);
        }

        if (isset($filters['grade'])) {
            $query->where('student.grade', $filters['grade']);
        }

        return response()->json($query
            ->orderBy('student.full_name')
            ->orderBy('student.id')
            ->paginate((int) ($filters['per_page'] ?? 20)));
    }

    public function show(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $identity = $this->identity($request, $access);

        $query = DB::table('active_students as student')
            ->join('schools as school', 'school.id', '=', 'student.school_id')
            ->where('student.id', $id)
            ->select('student.*', 'school.name as school_name', 'school.npsn as school_npsn');

        if ($identity['role'] === 'petugas_sekolah') {
            $query->where('student.school_id', $identity['school_id']);
        }

        $student = $query->first();
        abort_unless($student, 404);

        $histories = DB::table('active_student_histories as history')
            ->leftJoin('profiles as actor', 'actor.user_id', '=', 'history.changed_by')
            ->where('history.student_id', $student->id)
            ->select('history.*', 'actor.full_name as actor_name')
            ->orderBy('history.changed_at')
            ->orderBy('history.id')
            ->get();

        $data = (array) $student;
        $data['school'] = [
            'id' => $student->school_id,
            'name' => $student->school_name,
            'npsn' => $student->school_npsn,
        ];
        $data['histories'] = $histories;

        return response()->json(['data' => $data]);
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
