<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class UserManagementController extends Controller
{
    public function index(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $this->admin($request, $access);
        $filters = $request->validate([
            'q' => ['sometimes', 'string', 'max:100'],
            'role' => ['sometimes', Rule::in(['admin_dinas', 'viewer_dinas', 'petugas_sekolah'])],
            'school_id' => ['sometimes', 'uuid'],
            'is_active' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = DB::table('profiles as profile')
            ->join('users as account', 'account.id', '=', 'profile.user_id')
            ->leftJoin('schools as school', 'school.id', '=', 'profile.school_id')
            ->select('profile.user_id', 'profile.full_name', 'profile.role', 'profile.school_id',
                'profile.is_active', 'profile.must_change_password', 'account.email',
                'account.email_verified_at', 'school.name as school_name');
        if (! empty($filters['q'])) {
            $term = addcslashes(trim($filters['q']), '%_\\');
            $query->where(function ($builder) use ($term): void {
                $builder->where('profile.full_name', 'like', '%'.$term.'%')
                    ->orWhere('account.email', 'like', '%'.$term.'%');
            });
        }
        foreach (['role', 'school_id', 'is_active'] as $field) {
            if (array_key_exists($field, $filters)) {
                $query->where('profile.'.$field, $filters[$field]);
            }
        }

        return response()->json($query->orderBy('profile.full_name')->orderBy('profile.user_id')
            ->paginate((int) ($filters['per_page'] ?? 20)));
    }

    public function update(Request $request, AuthenticatedAccess $access, string $id): JsonResponse
    {
        abort_unless(Str::isUuid($id), 404);
        $actor = $this->admin($request, $access);
        $data = $request->validate([
            'full_name' => ['required', 'string', 'max:150'],
            'role' => ['required', Rule::in(['admin_dinas', 'viewer_dinas', 'petugas_sekolah'])],
            'school_id' => ['nullable', 'uuid'],
            'is_active' => ['required', 'boolean'],
        ]);
        $data['full_name'] = trim($data['full_name']);
        if ($data['full_name'] === '') {
            throw ValidationException::withMessages(['full_name' => 'Nama lengkap wajib diisi.']);
        }
        $schoolId = $data['school_id'] ?? null;
        if (($data['role'] === 'petugas_sekolah') !== ($schoolId !== null)) {
            throw ValidationException::withMessages(['school_id' => 'Penugasan sekolah tidak sesuai dengan peran.']);
        }
        if ($actor->id === $id && (! $data['is_active'] || $data['role'] !== 'admin_dinas')) {
            throw ValidationException::withMessages(['role' => 'Akun admin sendiri tidak dapat dinonaktifkan atau diturunkan.']);
        }

        $profile = DB::transaction(function () use ($actor, $id, $data, $schoolId): object {
            $admins = DB::table('profiles')->where('role', 'admin_dinas')->where('is_active', true)
                ->orderBy('user_id')->lockForUpdate()->get();
            $profile = DB::table('profiles')->where('user_id', $id)->lockForUpdate()->first();
            abort_unless($profile, 404);
            if ($profile->role === 'admin_dinas' && $profile->is_active
                && ($data['role'] !== 'admin_dinas' || ! $data['is_active']) && $admins->count() <= 1) {
                throw ValidationException::withMessages(['role' => 'Admin Dinas aktif terakhir tidak dapat dinonaktifkan.']);
            }
            if ($schoolId && ! DB::table('schools')->where('id', $schoolId)->where('is_active', true)->exists()) {
                throw ValidationException::withMessages(['school_id' => 'Pilih sekolah yang masih aktif.']);
            }

            $linkedAccount = DB::table('school_auth_accounts')->where('user_id', $id)->first();
            if ($linkedAccount && ($data['role'] !== 'petugas_sekolah' || $schoolId !== $linkedAccount->school_id)) {
                throw ValidationException::withMessages(['school_id' => 'Akun sekolah yang sudah terhubung tidak dapat dipindah melalui edit profil.']);
            }
            if ($data['role'] === 'petugas_sekolah' && (! $linkedAccount || $linkedAccount->school_id !== $schoolId)) {
                throw ValidationException::withMessages(['school_id' => 'Akun sekolah harus terhubung melalui aktivasi NPSN.']);
            }

            $changed = $profile->full_name !== $data['full_name'] || $profile->role !== $data['role']
                || $profile->school_id !== $schoolId || (bool) $profile->is_active !== (bool) $data['is_active'];
            if ($changed) {
                DB::table('profiles')->where('user_id', $id)->update([
                    'full_name' => $data['full_name'], 'role' => $data['role'],
                    'school_id' => $schoolId, 'is_active' => (bool) $data['is_active'],
                ]);
                AuditLog::create(['actor_id' => $actor->id, 'action' => 'UPDATE',
                    'entity_type' => 'profiles', 'entity_id' => $id, 'school_id' => $schoolId]);
            }

            return DB::table('profiles')->where('user_id', $id)->first();
        }, 3);

        return response()->json(['data' => $profile]);
    }

    private function admin(Request $request, AuthenticatedAccess $access): User
    {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $identity = $access->forUser($actor);
        abort_unless($identity && $identity['role'] === 'admin_dinas', 403);

        return $actor;
    }
}
