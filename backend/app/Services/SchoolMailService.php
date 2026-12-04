<?php

namespace App\Services;

use App\Mail\AccountAccessLink;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class SchoolMailService
{
    public function request(string $npsn, ?string $email, string $requestedFlow): array
    {
        $reservation = DB::transaction(function () use ($npsn, $email, $requestedFlow): array {
            $school = DB::table('schools')->where('npsn', $npsn)->first();
            if (! $school || ! $school->is_active) {
                return ['status' => 404, 'message' => 'Sekolah tidak tersedia.'];
            }
            $account = DB::table('school_auth_accounts')->where('school_id', $school->id)->lockForUpdate()->first();
            if (! $account || $account->status === 'SUSPENDED') {
                return ['status' => 403, 'message' => 'Akun sekolah tidak tersedia.'];
            }
            $flow = $account->status === 'ACTIVE' ? 'school_recovery' : 'school_activation';
            if ($requestedFlow === 'school_recovery' && $flow !== 'school_recovery') {
                return ['status' => 409, 'message' => 'Akun sekolah belum aktif. Gunakan alur aktivasi.'];
            }
            if ($flow === 'school_activation') {
                if (! $email) {
                    return ['status' => 422, 'message' => 'Email sekolah wajib diisi.'];
                }
                if ($account->email && $account->email !== $email) {
                    return ['status' => 409, 'message' => 'Email aktivasi tidak cocok dengan permintaan sebelumnya.'];
                }
                if (DB::table('users')->where('email', $email)->exists()
                    || DB::table('school_auth_accounts')->where('email', $email)->where('school_id', '<>', $school->id)->exists()) {
                    return ['status' => 409, 'message' => 'Email sudah terhubung dengan akun lain.'];
                }
            } elseif (! $account->user_id || ! $account->email) {
                return ['status' => 409, 'message' => 'Status akun sekolah tidak valid.'];
            }

            $now = now();
            $lastSent = $flow === 'school_recovery' ? $account->recovery_last_sent_at : $account->last_sent_at;
            $cooldown = (int) config('auth_flow.school_cooldown_seconds');
            if ($lastSent) {
                $retryAt = Carbon::parse($lastSent)->addSeconds($cooldown);
                if ($retryAt->isAfter($now)) {
                    return $this->rateLimited($flow, $retryAt);
                }
            }
            $operationField = $flow === 'school_recovery' ? 'recovery_operation_id' : 'operation_id';
            $startedField = $flow === 'school_recovery' ? 'recovery_operation_started_at' : 'operation_started_at';
            if ($account->{$operationField} && $account->{$startedField}) {
                $expires = Carbon::parse($account->{$startedField})->addSeconds((int) config('auth_flow.reservation_seconds'));
                if ($expires->isAfter($now)) {
                    return $this->rateLimited($flow, $expires);
                }
            }

            $operationId = (string) Str::uuid();
            $token = bin2hex(random_bytes(32));
            $recipient = $flow === 'school_recovery' ? $account->email : $email;
            $update = [$operationField => $operationId, $startedField => $now];
            if ($flow === 'school_activation') {
                $update += [
                    'status' => 'PENDING_ACTIVATION',
                    'email' => $recipient,
                    'activation_request_id' => (string) Str::uuid(),
                    'activation_requested_at' => $now,
                    'activation_expires_at' => $now->copy()->addSeconds((int) config('auth_flow.link_ttl_seconds')),
                ];
            }
            DB::table('school_auth_accounts')->where('school_id', $school->id)->update($update);
            DB::table('school_auth_tokens')->updateOrInsert(
                ['school_id' => $school->id, 'purpose' => $flow === 'school_recovery' ? 'reset' : 'activation'],
                ['token_hash' => hash('sha256', $token), 'expires_at' => $now->copy()->addSeconds((int) config('auth_flow.link_ttl_seconds')),
                    'used_at' => null, 'created_at' => $now],
            );

            return [
                'status' => 202,
                'flow' => $flow,
                'school_id' => $school->id,
                'recipient' => $recipient,
                'operation_id' => $operationId,
                'token' => $token,
                'previous_status' => $account->status,
                'previous_email' => $account->email,
            ];
        }, 3);

        if ($reservation['status'] !== 202) {
            return $reservation;
        }

        $flow = $reservation['flow'];
        $url = rtrim((string) config('auth_flow.frontend_url'), '/').'/auth/update-password?flow='.$flow
            .'&npsn='.$npsn.'#token='.$reservation['token'];
        try {
            Mail::send(
                (new AccountAccessLink($flow, $url))->to($reservation['recipient']),
            );
        } catch (Throwable $error) {
            $this->cancel($reservation);
            report($error);

            return ['status' => 503, 'source' => 'mail', 'message' => 'Email belum dapat dikirim. Coba lagi nanti.'];
        }

        DB::transaction(function () use ($reservation): void {
            $account = DB::table('school_auth_accounts')->where('school_id', $reservation['school_id'])->lockForUpdate()->first();
            $operationField = $reservation['flow'] === 'school_recovery' ? 'recovery_operation_id' : 'operation_id';
            $startedField = $reservation['flow'] === 'school_recovery' ? 'recovery_operation_started_at' : 'operation_started_at';
            $sentField = $reservation['flow'] === 'school_recovery' ? 'recovery_last_sent_at' : 'last_sent_at';
            if ($account && $account->{$operationField} === $reservation['operation_id']) {
                DB::table('school_auth_accounts')->where('school_id', $reservation['school_id'])->update([
                    $operationField => null, $startedField => null, $sentField => now(),
                ]);
            }
        }, 3);

        $retryAt = now()->addSeconds((int) config('auth_flow.school_cooldown_seconds'));

        return ['status' => 202, 'flow' => $flow, 'message' => 'Jika permintaan valid, tautan telah dikirim.',
            'retry_at' => $retryAt->toIso8601String(), 'retry_after' => (int) config('auth_flow.school_cooldown_seconds')];
    }

    public function redeem(string $npsn, string $token, string $password, string $flow): array
    {
        return DB::transaction(function () use ($npsn, $token, $password, $flow): array {
            $school = DB::table('schools')->where('npsn', $npsn)->where('is_active', true)->first();
            if (! $school) {
                return ['status' => 422, 'message' => 'Tautan tidak valid atau kedaluwarsa.'];
            }
            $account = DB::table('school_auth_accounts')->where('school_id', $school->id)->lockForUpdate()->first();
            $purpose = $flow === 'school_recovery' ? 'reset' : 'activation';
            $record = DB::table('school_auth_tokens')->where('school_id', $school->id)->where('purpose', $purpose)
                ->lockForUpdate()->first();
            if (! $record || $record->used_at || Carbon::parse($record->expires_at)->isPast()
                || ! hash_equals($record->token_hash, hash('sha256', $token))) {
                return ['status' => 422, 'message' => 'Tautan tidak valid atau kedaluwarsa.'];
            }
            if ($flow === 'school_activation') {
                if (! $account || $account->status !== 'PENDING_ACTIVATION' || ! $account->email) {
                    return ['status' => 409, 'message' => 'Status akun sekolah telah berubah.'];
                }
                $user = new User(['name' => 'Petugas '.$school->name,
                    'email' => $account->email, 'password' => $password]);
                $user->email_verified_at = now();
                $user->save();
                DB::table('profiles')->insert(['user_id' => $user->id, 'full_name' => 'Petugas '.$school->name,
                    'role' => 'petugas_sekolah', 'school_id' => $school->id, 'is_active' => true,
                    'must_change_password' => false, 'created_at' => now()]);
                DB::table('school_auth_accounts')->where('school_id', $school->id)->update([
                    'status' => 'ACTIVE', 'user_id' => $user->id, 'email_verified_at' => now(),
                    'activated_at' => now(), 'activation_expires_at' => null,
                ]);
            } else {
                if (! $account || $account->status !== 'ACTIVE' || ! $account->user_id) {
                    return ['status' => 409, 'message' => 'Status akun sekolah telah berubah.'];
                }
                $user = User::query()->find($account->user_id);
                if (! $user || $user->email !== $account->email) {
                    return ['status' => 409, 'message' => 'Identitas akun sekolah tidak cocok.'];
                }
                $user->password = $password;
                $user->save();
            }
            DB::table('school_auth_tokens')->where('school_id', $school->id)->where('purpose', $purpose)
                ->update(['used_at' => now()]);

            return ['status' => 200, 'message' => 'Kata sandi berhasil disimpan. Silakan masuk.'];
        }, 3);
    }

    private function cancel(array $reservation): void
    {
        DB::transaction(function () use ($reservation): void {
            $account = DB::table('school_auth_accounts')->where('school_id', $reservation['school_id'])->lockForUpdate()->first();
            $operationField = $reservation['flow'] === 'school_recovery' ? 'recovery_operation_id' : 'operation_id';
            $startedField = $reservation['flow'] === 'school_recovery' ? 'recovery_operation_started_at' : 'operation_started_at';
            if (! $account || $account->{$operationField} !== $reservation['operation_id']) {
                return;
            }
            DB::table('school_auth_tokens')->where('school_id', $reservation['school_id'])
                ->where('purpose', $reservation['flow'] === 'school_recovery' ? 'reset' : 'activation')->delete();
            $update = [$operationField => null, $startedField => null];
            if ($reservation['flow'] === 'school_activation') {
                $update += ['status' => $reservation['previous_status'], 'email' => $reservation['previous_email'],
                    'activation_request_id' => null, 'activation_requested_at' => null, 'activation_expires_at' => null];
            }
            DB::table('school_auth_accounts')->where('school_id', $reservation['school_id'])->update($update);
        }, 3);
    }

    private function rateLimited(string $flow, Carbon $retryAt): array
    {
        return ['status' => 429, 'source' => 'school', 'flow' => $flow,
            'message' => 'Permintaan sekolah masih dalam masa tunggu.',
            'retry_at' => $retryAt->toIso8601String(),
            'retry_after' => max(1, (int) ceil(now()->diffInSeconds($retryAt, false)))];
    }
}
