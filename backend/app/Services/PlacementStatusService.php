<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Placement;
use App\Models\StatusHistory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PlacementStatusService
{
    public function change(User $user, string $placementId, array $input): array
    {
        return DB::transaction(function () use ($user, $placementId, $input): array {
            $profile = DB::table('profiles')
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (! $profile || $profile->role !== 'petugas_sekolah' || ! $profile->is_active || $profile->must_change_password) {
                abort(403, 'Akses ditolak.');
            }

            $placement = Placement::query()->with('alumni')
                ->whereKey($placementId)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $placement->alumni || $placement->alumni->school_id !== $profile->school_id) {
                abort(404);
            }

            $schoolAccount = DB::table('school_auth_accounts')
                ->join('schools', 'schools.id', '=', 'school_auth_accounts.school_id')
                ->where('school_auth_accounts.school_id', $profile->school_id)
                ->where('school_auth_accounts.user_id', $user->id)
                ->where('school_auth_accounts.status', 'ACTIVE')
                ->where('schools.is_active', true)
                ->exists();

            if (! $schoolAccount) {
                abort(403, 'Akun sekolah tidak aktif.');
            }

            if (! $placement->is_current || $placement->status !== $input['expected_status']) {
                abort(409, 'Status atau penempatan sudah berubah. Muat ulang data.');
            }

            $allowed = match ($placement->status) {
                'persiapan_berangkat' => ['aktif_bekerja', 'batal_berangkat'],
                'aktif_bekerja' => ['selesai_kontrak'],
                default => [],
            };

            if (! in_array($input['new_status'], $allowed, true)) {
                throw ValidationException::withMessages(['new_status' => 'Perubahan status tidak sesuai alur yang diizinkan.']);
            }

            $actualDeparture = $input['actual_departure'] ?? null;
            $contractEnd = $input['contract_end_date'] ?? null;
            if ($input['new_status'] !== 'aktif_bekerja' && $actualDeparture !== null) {
                throw ValidationException::withMessages(['actual_departure' => 'Tanggal keberangkatan hanya untuk konfirmasi berangkat.']);
            }
            if ($input['new_status'] !== 'selesai_kontrak' && $contractEnd !== null) {
                throw ValidationException::withMessages(['contract_end_date' => 'Tanggal selesai kontrak hanya untuk penyelesaian kontrak.']);
            }
            if ($actualDeparture && $placement->employment_start && $actualDeparture > $placement->employment_start->toDateString()) {
                throw ValidationException::withMessages(['actual_departure' => 'Keberangkatan aktual tidak boleh setelah tanggal mulai bekerja.']);
            }
            if ($contractEnd && (($placement->actual_departure && $contractEnd < $placement->actual_departure->toDateString())
                || ($placement->employment_start && $contractEnd < $placement->employment_start->toDateString()))) {
                throw ValidationException::withMessages(['contract_end_date' => 'Selesai kontrak tidak boleh sebelum keberangkatan aktual atau mulai bekerja.']);
            }

            $previousStatus = $placement->status;
            $placement->status = $input['new_status'];
            if ($actualDeparture) {
                $placement->actual_departure = $actualDeparture;
                $placement->placement_secured = true;
            }
            if ($contractEnd) {
                $placement->contract_end_date = $contractEnd;
            }
            $placement->save();

            StatusHistory::create([
                'placement_id' => $placement->id,
                'old_status' => $previousStatus,
                'new_status' => $placement->status,
                'changed_by' => $user->id,
                'note' => trim((string) ($input['note'] ?? '')) ?: null,
            ]);
            AuditLog::create([
                'actor_id' => $user->id,
                'action' => 'UPDATE',
                'entity_type' => 'placements',
                'entity_id' => $placement->id,
                'school_id' => $profile->school_id,
            ]);

            return [
                'id' => $placement->id,
                'status' => $placement->status,
                'actual_departure' => $placement->actual_departure?->toDateString(),
                'contract_end_date' => $placement->contract_end_date?->toDateString(),
            ];
        }, 3);
    }
}
