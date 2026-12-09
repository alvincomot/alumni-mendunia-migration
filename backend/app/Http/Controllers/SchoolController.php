<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\School;
use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SchoolController extends Controller
{
    private const SUDIN = [
        'Jakarta Pusat I', 'Jakarta Pusat II', 'Jakarta Utara I',
        'Jakarta Utara II', 'Jakarta Barat I', 'Jakarta Barat II',
        'Jakarta Selatan I', 'Jakarta Selatan II', 'Jakarta Timur I',
        'Jakarta Timur II', 'Kepulauan Seribu',
    ];

    public function index(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $this->authorizeDinas($request, $access);
        $filters = $request->validate([
            'q' => ['sometimes', 'string', 'max:100'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $query = DB::table('schools as school')
            ->leftJoin('school_auth_accounts as account', 'account.school_id', '=', 'school.id')
            ->leftJoin('profiles as staff', function ($join): void {
                $join->on('staff.user_id', '=', 'account.user_id')
                    ->on('staff.school_id', '=', 'school.id');
            })
            ->select('school.id', 'school.npsn', 'school.name', 'school.city as sudin',
                'school.is_active', 'account.status as account_status',
                'staff.is_active as account_profile_active');

        if (isset($filters['q']) && trim($filters['q']) !== '') {
            $term = addcslashes(trim($filters['q']), '%_\\');
            $query->where(function ($builder) use ($term): void {
                $builder->where('school.npsn', 'like', '%'.$term.'%')
                    ->orWhere('school.name', 'like', '%'.$term.'%')
                    ->orWhere('school.city', 'like', '%'.$term.'%');
            });
        }
        if (isset($filters['status'])) {
            $query->where('school.is_active', $filters['status'] === 'active');
        }

        return response()->json($query->orderBy('school.name')->orderBy('school.id')
            ->paginate((int) ($filters['per_page'] ?? 20)));
    }

    public function show(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $this->authorizeDinas($request, $access);
        $school = DB::table('schools as school')
            ->leftJoin('school_auth_accounts as account', 'account.school_id', '=', 'school.id')
            ->leftJoin('profiles as staff', function ($join): void {
                $join->on('staff.user_id', '=', 'account.user_id')
                    ->on('staff.school_id', '=', 'school.id');
            })
            ->where('school.id', $id)
            ->select('school.id', 'school.npsn', 'school.name', 'school.city as sudin',
                'school.is_active', 'account.status as account_status',
                'account.email as account_email', 'account.activated_at',
                'staff.is_active as account_profile_active')
            ->first();
        abort_unless($school, 404);

        return response()->json(['data' => $school]);
    }

    public function store(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $admin = $this->authorizeAdmin($request, $access);
        $data = $request->validate($this->schoolRules());

        $school = DB::transaction(function () use ($data, $admin): School {
            $school = School::create([
                'npsn' => $data['npsn'],
                'name' => trim($data['name']),
                'city' => $data['sudin'],
                'is_active' => true,
            ]);
            $this->audit($admin->id, $school->id, 'INSERT');

            return $school;
        }, 3);

        return response()->json(['data' => ['id' => $school->id]], 201);
    }

    public function update(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $admin = $this->authorizeAdmin($request, $access);
        $data = $request->validate($this->schoolRules($id));

        $school = DB::transaction(function () use ($id, $data, $admin): School {
            $school = School::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            $school->fill([
                'npsn' => $data['npsn'],
                'name' => trim($data['name']),
                'city' => $data['sudin'],
            ]);
            if ($school->isDirty()) {
                $school->save();
                $this->audit($admin->id, $school->id, 'UPDATE');
            }

            return $school;
        }, 3);

        return response()->json(['data' => ['id' => $school->id]]);
    }

    public function updateStatus(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $admin = $this->authorizeAdmin($request, $access);
        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
            'expected_is_active' => ['required', 'boolean'],
        ]);
        if ($data['is_active'] === $data['expected_is_active']) {
            throw ValidationException::withMessages(['is_active' => 'Status baru harus berbeda.']);
        }

        $school = DB::transaction(function () use ($id, $data, $admin): School {
            $school = School::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            if ($school->is_active !== $data['expected_is_active']) {
                abort(409, 'Status sekolah sudah berubah. Muat ulang halaman.');
            }
            $school->is_active = $data['is_active'];
            $school->save();
            $this->audit($admin->id, $school->id, 'UPDATE');

            return $school;
        }, 3);

        return response()->json(['data' => ['id' => $school->id, 'is_active' => $school->is_active]]);
    }

    public function updateAccountStatus(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $admin = $this->authorizeAdmin($request, $access);
        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
            'expected_is_active' => ['required', 'boolean'],
        ]);
        if ($data['is_active'] === $data['expected_is_active']) {
            throw ValidationException::withMessages(['is_active' => 'Status baru harus berbeda.']);
        }

        $userId = DB::transaction(function () use ($id, $data, $admin): string {
            $school = School::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            if ($data['is_active'] && ! $school->is_active) {
                throw ValidationException::withMessages(['is_active' => 'Aktifkan sekolah terlebih dahulu.']);
            }
            $account = DB::table('school_auth_accounts')->where('school_id', $id)->lockForUpdate()->first();
            abort_unless($account && $account->status === 'ACTIVE' && $account->user_id, 409,
                'Akun sekolah belum aktif. Muat ulang informasi akun.');
            $profile = DB::table('profiles')->where('user_id', $account->user_id)->lockForUpdate()->first();
            abort_unless($profile && $profile->role === 'petugas_sekolah' && $profile->school_id === $id,
                409, 'Profil petugas sekolah tidak sesuai. Muat ulang informasi akun.');
            abort_unless((bool) $profile->is_active === (bool) $data['expected_is_active'],
                409, 'Status akun sudah berubah. Muat ulang informasi akun.');
            if ($data['is_active'] && DB::table('profiles')->where('school_id', $id)
                ->where('role', 'petugas_sekolah')->where('is_active', true)
                ->where('user_id', '<>', $profile->user_id)->exists()) {
                abort(409, 'Sekolah sudah memiliki akun petugas aktif lain.');
            }

            DB::table('profiles')->where('user_id', $profile->user_id)->update([
                'is_active' => (bool) $data['is_active'],
            ]);
            AuditLog::create([
                'actor_id' => $admin->id, 'action' => 'UPDATE',
                'entity_type' => 'profiles', 'entity_id' => $profile->user_id,
                'school_id' => $id,
            ]);

            return $profile->user_id;
        }, 3);

        return response()->json(['data' => ['user_id' => $userId, 'is_active' => (bool) $data['is_active']]]);
    }

    private function schoolRules(?string $exceptId = null): array
    {
        return [
            'npsn' => ['required', 'string', 'regex:/^[0-9]{8}$/D', Rule::unique('schools', 'npsn')->ignore($exceptId)],
            'name' => ['required', 'string', 'max:200', function ($attribute, $value, $fail): void {
                if (trim($value) === '') {
                    $fail('Nama sekolah wajib diisi.');
                }
            }],
            'sudin' => ['required', Rule::in(self::SUDIN)],
        ];
    }

    private function authorizeDinas(Request $request, AuthenticatedAccess $access): array
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        $identity = $access->forUser($user);
        abort_unless($identity && in_array($identity['role'], ['admin_dinas', 'viewer_dinas'], true), 403);

        return $identity;
    }

    private function authorizeAdmin(Request $request, AuthenticatedAccess $access): User
    {
        $identity = $this->authorizeDinas($request, $access);
        abort_unless($identity['role'] === 'admin_dinas', 403);

        return $request->user();
    }

    private function audit(string $actorId, string $schoolId, string $action): void
    {
        AuditLog::create([
            'actor_id' => $actorId,
            'action' => $action,
            'entity_type' => 'schools',
            'entity_id' => $schoolId,
            'school_id' => $schoolId,
        ]);
    }
}
