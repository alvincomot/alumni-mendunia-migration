<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class AuthenticatedAccess
{
    public function forUser(User $user, bool $allowPasswordChange = false): ?array
    {
        $profile = DB::table('profiles')
            ->where('user_id', $user->id)
            ->first();

        if (! $profile || ! $profile->is_active || ($profile->must_change_password && ! $allowPasswordChange)) {
            return null;
        }

        if (in_array($profile->role, ['admin_dinas', 'viewer_dinas'], true)) {
            if ($profile->school_id !== null) {
                return null;
            }

            return [
                'id' => $user->id,
                'full_name' => $profile->full_name,
                'role' => $profile->role,
                'must_change_password' => (bool) $profile->must_change_password,
                'school_id' => null,
                'school_name' => null,
            ];
        }

        if ($profile->role !== 'petugas_sekolah' || ! $profile->school_id) {
            return null;
        }

        $school = DB::table('schools')
            ->join('school_auth_accounts', 'school_auth_accounts.school_id', '=', 'schools.id')
            ->where('schools.id', $profile->school_id)
            ->where('schools.is_active', true)
            ->where('school_auth_accounts.status', 'ACTIVE')
            ->where('school_auth_accounts.user_id', $user->id)
            ->select('schools.id', 'schools.name')
            ->first();

        if (! $school) {
            return null;
        }

        return [
            'id' => $user->id,
            'full_name' => $profile->full_name,
            'role' => $profile->role,
            'must_change_password' => (bool) $profile->must_change_password,
            'school_id' => $school->id,
            'school_name' => $school->name,
        ];
    }
}
