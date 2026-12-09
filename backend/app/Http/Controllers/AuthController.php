<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function resolveSchool(Request $request): JsonResponse
    {
        $data = $request->validate([
            'npsn' => ['required', 'string', 'regex:/^[0-9]{8}$/'],
        ]);

        $school = DB::table('schools')
            ->leftJoin('school_auth_accounts', 'school_auth_accounts.school_id', '=', 'schools.id')
            ->where('schools.npsn', $data['npsn'])
            ->select('schools.npsn', 'schools.name', 'schools.is_active', 'school_auth_accounts.status')
            ->first();

        if (! $school) {
            return response()->json(['message' => 'Sekolah tidak ditemukan.'], 404);
        }

        return response()->json([
            'school' => [
                'npsn' => $school->npsn,
                'name' => $school->name,
                'status' => $school->is_active ? ($school->status ?? 'UNCLAIMED') : 'SUSPENDED',
            ],
        ]);
    }

    public function login(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        if (! $request->hasSession()) {
            return response()->json(['message' => 'Sesi browser tidak valid.'], 403);
        }

        $data = $request->validate([
            'mode' => ['required', Rule::in(['school', 'dinas'])],
            'identity' => ['required', 'string', 'max:254'],
            'password' => ['required', 'string'],
        ]);

        $identity = trim($data['identity']);
        if ($data['mode'] === 'school' && ! preg_match('/^[0-9]{8}$/D', $identity)) {
            return $this->invalidLogin();
        }
        if ($data['mode'] === 'dinas' && ! filter_var($identity, FILTER_VALIDATE_EMAIL)) {
            return $this->invalidLogin();
        }

        $expectedUserId = null;
        $expectedSchoolId = null;
        if ($data['mode'] === 'school') {
            $account = DB::table('schools')
                ->join('school_auth_accounts', 'school_auth_accounts.school_id', '=', 'schools.id')
                ->join('users', 'users.id', '=', 'school_auth_accounts.user_id')
                ->where('schools.npsn', $identity)
                ->where('schools.is_active', true)
                ->where('school_auth_accounts.status', 'ACTIVE')
                ->select('users.id', 'users.email', 'schools.id as school_id')
                ->first();

            if (! $account) {
                return $this->invalidLogin();
            }

            $expectedUserId = $account->id;
            $expectedSchoolId = $account->school_id;
            $identity = $account->email;
        }

        if (! Auth::attempt(['email' => mb_strtolower($identity), 'password' => $data['password']])) {
            return $this->invalidLogin();
        }

        $user = Auth::user();
        if (! $user instanceof User || ($expectedUserId && $user->id !== $expectedUserId)) {
            return $this->rejectAuthenticatedLogin($request);
        }

        $profile = DB::table('profiles')->where('user_id', $user->id)->first();
        if (! $profile || ! $profile->is_active) {
            return $this->rejectAuthenticatedLogin($request);
        }

        if ($data['mode'] === 'dinas') {
            if (! in_array($profile->role, ['admin_dinas', 'viewer_dinas'], true) || $profile->school_id !== null) {
                return $this->rejectAuthenticatedLogin($request);
            }
        } elseif ($profile->role !== 'petugas_sekolah' || $profile->school_id !== $expectedSchoolId) {
            return $this->rejectAuthenticatedLogin($request);
        }

        if (! $profile->must_change_password && ! $access->forUser($user)) {
            return $this->rejectAuthenticatedLogin($request);
        }

        $request->session()->regenerate();

        return response()->json([
            'success' => true,
            'redirectTo' => $profile->must_change_password ? '/auth/update-password' : '/dashboard',
        ]);
    }

    public function me(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $user = $request->user();
        if (! $user instanceof User) {
            return response()->json(['message' => 'Sesi tidak tersedia.'], 401);
        }

        $identity = $access->forUser($user, allowPasswordChange: true);
        if (! $identity) {
            return response()->json(['message' => 'Akses akun tidak tersedia.'], 403);
        }

        return response()->json(['user' => $identity]);
    }

    public function updatePassword(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);

        $user = $request->user();
        if (! $user instanceof User || ! $access->forUser($user, allowPasswordChange: true)) {
            return response()->json(['message' => 'Sesi akun tidak valid.'], 403);
        }

        if (Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.'], 422);
        }

        $mustChange = DB::table('profiles')
            ->where('user_id', $user->id)
            ->value('must_change_password');

        DB::transaction(function () use ($user, $data, $mustChange): void {
            $user->password = $data['password'];
            $user->save();
            if ($mustChange) {
                DB::table('profiles')
                    ->where('user_id', $user->id)
                    ->update(['must_change_password' => false]);
            }
        });

        if ($mustChange) {
            $request->session()->regenerate();

            return response()->json([
                'success' => true,
                'message' => 'Kata sandi berhasil diperbarui.',
                'redirectTo' => '/dashboard',
            ]);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui.',
            'redirectTo' => '/auth/login',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    private function invalidLogin(): JsonResponse
    {
        return response()->json(['success' => false, 'message' => 'Identitas atau kata sandi tidak valid.'], 422);
    }

    private function rejectAuthenticatedLogin(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return $this->invalidLogin();
    }
}
