<?php

namespace App\Http\Controllers;

use App\Mail\AccountAccessLink;
use App\Models\AuditLog;
use App\Models\User;
use App\Services\AuthenticatedAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class DinasAccountController extends Controller
{
    public function requestRecovery(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:254']]);
        $email = mb_strtolower(trim($data['email']));
        $user = User::query()->where('email', $email)->first();
        $profile = $user ? DB::table('profiles')->where('user_id', $user->id)->first() : null;
        if (! $profile || ! $profile->is_active || ! in_array($profile->role, ['admin_dinas', 'viewer_dinas'], true)) {
            return response()->json(['message' => 'Jika akun valid, tautan pemulihan telah dikirim.'], 202);
        }

        try {
            $status = Password::broker()->sendResetLink(['email' => $email], function (User $recipient, string $token): void {
                $this->sendMail($recipient, $token, 'dinas_recovery');
            });
        } catch (Throwable $error) {
            Password::broker()->deleteToken($user);
            report($error);

            return response()->json(['message' => 'Email belum dapat dikirim. Coba lagi nanti.', 'source' => 'mail'], 503);
        }
        if ($status === Password::RESET_THROTTLED) {
            $createdAt = DB::table('password_reset_tokens')->where('email', $email)->value('created_at');
            $retryAt = $createdAt ? Carbon::parse($createdAt)->addSeconds(60) : now()->addSeconds(60);

            return response()->json(['message' => 'Permintaan masih dalam masa tunggu.',
                'source' => 'account', 'retry_at' => $retryAt->toIso8601String(),
                'retry_after' => max(1, (int) ceil(now()->diffInSeconds($retryAt, false)))], 429);
        }

        return response()->json(['message' => 'Jika akun valid, tautan pemulihan telah dikirim.'], 202);
    }

    public function invite(Request $request, AuthenticatedAccess $access): JsonResponse
    {
        $actor = $request->user();
        $identity = $actor instanceof User ? $access->forUser($actor) : null;
        abort_unless($identity && $identity['role'] === 'admin_dinas', 403);
        $data = $request->validate([
            'email' => ['required', 'email', 'max:254', Rule::unique('users', 'email')],
            'full_name' => ['required', 'string', 'max:150'],
            'role' => ['required', Rule::in(['admin_dinas', 'viewer_dinas'])],
        ]);
        $email = mb_strtolower(trim($data['email']));
        $name = trim($data['full_name']);
        if ($name === '') {
            return response()->json(['message' => 'Nama wajib diisi.'], 422);
        }

        $user = DB::transaction(function () use ($email, $name, $data, $actor): User {
            $user = User::create(['name' => $name, 'email' => $email,
                'password' => bin2hex(random_bytes(32))]);
            DB::table('profiles')->insert(['user_id' => $user->id, 'full_name' => $name,
                'role' => $data['role'], 'school_id' => null, 'is_active' => true,
                'must_change_password' => true, 'created_at' => now()]);
            AuditLog::create(['actor_id' => $actor->id, 'action' => 'INSERT',
                'entity_type' => 'profiles', 'entity_id' => $user->id]);

            return $user;
        }, 3);

        try {
            Password::broker()->sendResetLink(['email' => $email], function (User $recipient, string $token): void {
                $this->sendMail($recipient, $token, 'dinas_invite');
            });
        } catch (Throwable $error) {
            Password::broker()->deleteToken($user);
            DB::transaction(function () use ($user): void {
                DB::table('audit_logs')->where('entity_type', 'profiles')->where('entity_id', $user->id)->delete();
                DB::table('profiles')->where('user_id', $user->id)->delete();
                $user->delete();
            });
            report($error);

            return response()->json(['message' => 'Undangan belum dapat dikirim.', 'source' => 'mail'], 503);
        }

        return response()->json(['data' => ['id' => $user->id], 'message' => 'Undangan telah dikirim.'], 201);
    }

    public function redeem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'flow' => ['required', Rule::in(['dinas_invite', 'dinas_recovery'])],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);
        $email = mb_strtolower(trim($data['email']));
        $user = User::query()->where('email', $email)->first();
        $profile = $user ? DB::table('profiles')->where('user_id', $user->id)->first() : null;
        if (! $profile || ! $profile->is_active || ! in_array($profile->role, ['admin_dinas', 'viewer_dinas'], true)
            || ($data['flow'] === 'dinas_invite' && ! $profile->must_change_password)) {
            return response()->json(['message' => 'Tautan tidak valid atau kedaluwarsa.'], 422);
        }

        $result = Password::broker()->reset([
            'email' => $email, 'token' => $data['token'], 'password' => $data['password'],
        ], function (User $recipient, string $password): void {
            DB::transaction(function () use ($recipient, $password): void {
                $recipient->password = $password;
                $recipient->email_verified_at = now();
                $recipient->setRememberToken(Str::random(60));
                $recipient->save();
                DB::table('profiles')->where('user_id', $recipient->id)->update(['must_change_password' => false]);
            }, 3);
        });
        if ($result !== Password::PASSWORD_RESET) {
            return response()->json(['message' => 'Tautan tidak valid atau kedaluwarsa.'], 422);
        }

        return response()->json(['message' => 'Kata sandi berhasil disimpan. Silakan masuk.']);
    }

    private function sendMail(User $recipient, string $token, string $flow): void
    {
        $url = rtrim((string) config('auth_flow.frontend_url'), '/').'/auth/update-password?flow='.$flow
            .'&email='.rawurlencode($recipient->email).'#token='.$token;
        Mail::send(
            (new AccountAccessLink($flow, $url))->to($recipient->email),
        );
    }
}
