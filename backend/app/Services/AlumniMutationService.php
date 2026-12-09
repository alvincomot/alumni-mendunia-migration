<?php

namespace App\Services;

use App\Models\Alumni;
use App\Models\AuditLog;
use App\Models\Placement;
use App\Models\StatusHistory;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AlumniMutationService
{
    public function create(User $user, array $input): Alumni
    {
        return DB::transaction(function () use ($user, $input): Alumni {
            $schoolId = $this->writableSchoolId($user);
            $alumnus = Alumni::create([
                'school_id' => $schoolId,
                'full_name' => trim($input['full_name']),
                'graduation_year' => (int) $input['graduation_year'],
                'major' => trim($input['major']),
            ]);
            $this->audit($user, $schoolId, 'INSERT', 'alumni', $alumnus->id);

            return $alumnus;
        }, 3);
    }

    public function update(User $user, string $id, array $input): Alumni
    {
        return DB::transaction(function () use ($user, $id, $input): Alumni {
            $schoolId = $this->writableSchoolId($user);
            $alumnus = Alumni::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($alumnus->school_id === $schoolId, 404);
            abort_unless(Carbon::parse($input['expected_updated_at'])->equalTo($alumnus->updated_at), 409, 'Data sudah berubah. Muat ulang.');
            $alumnus->fill([
                'full_name' => trim($input['full_name']),
                'graduation_year' => (int) $input['graduation_year'],
                'major' => trim($input['major']),
            ]);
            if ($alumnus->isDirty()) {
                $alumnus->save();
                $this->audit($user, $schoolId, 'UPDATE', 'alumni', $alumnus->id);
            }

            return $alumnus;
        }, 3);
    }

    public function addPlacement(User $user, string $alumniId, array $input): Placement
    {
        return DB::transaction(function () use ($user, $alumniId, $input): Placement {
            $schoolId = $this->writableSchoolId($user);
            $alumnus = Alumni::query()->whereKey($alumniId)->lockForUpdate()->firstOrFail();
            abort_unless($alumnus->school_id === $schoolId, 404);
            $current = Placement::query()->where('alumni_id', $alumniId)
                ->where('is_current', true)->lockForUpdate()->first();
            if (($current?->id) !== ($input['expected_current_id'] ?? null)
                || ($current && ! in_array($current->status, ['selesai_kontrak', 'batal_berangkat'], true))) {
                abort(409, 'Penempatan telah berubah atau belum selesai. Muat ulang.');
            }
            if ($current) {
                $current->is_current = false;
                $current->save();
            }

            $placement = Placement::create([
                'alumni_id' => $alumniId,
                'destination_country' => $input['destination_country'],
                'placement_secured' => (bool) $input['placement_secured'],
                'placement_provider_name' => trim((string) ($input['placement_provider_name'] ?? '')) ?: null,
                'work_sector' => trim((string) ($input['work_sector'] ?? '')) ?: null,
                'status' => $input['status'],
                'planned_departure' => $input['planned_departure'] ?? null,
                'actual_departure' => $input['actual_departure'] ?? null,
                'employment_start' => $input['employment_start'] ?? null,
                'contract_end_date' => $input['contract_end_date'] ?? null,
                'is_current' => true,
            ]);
            StatusHistory::create([
                'placement_id' => $placement->id,
                'old_status' => null,
                'new_status' => $placement->status,
                'changed_by' => $user->id,
                'note' => null,
            ]);
            $this->audit($user, $schoolId, 'INSERT', 'placements', $placement->id);

            return $placement;
        }, 3);
    }

    public function updatePlacement(User $user, string $id, array $input): Placement
    {
        return DB::transaction(function () use ($user, $id, $input): Placement {
            $schoolId = $this->writableSchoolId($user);
            $placement = Placement::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            $alumnus = Alumni::query()->whereKey($placement->alumni_id)->lockForUpdate()->firstOrFail();
            abort_unless($alumnus->school_id === $schoolId, 404);
            abort_unless($placement->is_current, 409, 'Penempatan bukan penempatan saat ini.');
            abort_unless(Carbon::parse($input['expected_updated_at'])->equalTo($placement->updated_at), 409, 'Penempatan telah berubah. Muat ulang.');

            $secured = (bool) $input['placement_secured'];
            $status = $placement->status;
            $provider = trim((string) ($input['placement_provider_name'] ?? '')) ?: null;
            $sector = trim((string) ($input['work_sector'] ?? '')) ?: null;
            $planned = $input['planned_departure'] ?? null;
            $actual = $input['actual_departure'] ?? null;
            $employment = $input['employment_start'] ?? null;
            $contract = $input['contract_end_date'] ?? null;

            if (! $secured && ($provider || $sector || $planned || in_array($status, ['aktif_bekerja', 'selesai_kontrak'], true))) {
                throw ValidationException::withMessages(['placement_secured' => 'Penempatan yang sudah bekerja tidak boleh dibatalkan melalui edit.']);
            }
            if (! in_array($status, ['persiapan_berangkat', 'batal_berangkat'], true)
                && $planned !== $placement->planned_departure?->format('Y-m-d')) {
                throw ValidationException::withMessages(['planned_departure' => 'Rencana keberangkatan historis tidak dapat diubah setelah keberangkatan.']);
            }
            if (! in_array($status, ['aktif_bekerja', 'selesai_kontrak'], true) && ($actual || $employment)) {
                throw ValidationException::withMessages(['actual_departure' => 'Tanggal aktual hanya untuk status bekerja atau selesai kontrak.']);
            }
            if ($status !== 'selesai_kontrak' && $contract) {
                throw ValidationException::withMessages(['contract_end_date' => 'Tanggal selesai kontrak hanya untuk status selesai kontrak.']);
            }
            if ($status === 'selesai_kontrak' && ! $contract) {
                throw ValidationException::withMessages(['contract_end_date' => 'Tanggal selesai kontrak wajib diisi.']);
            }
            if ($placement->actual_departure && ! $actual) {
                throw ValidationException::withMessages(['actual_departure' => 'Keberangkatan aktual yang tercatat tidak boleh dikosongkan.']);
            }
            if (in_array($status, ['aktif_bekerja', 'selesai_kontrak'], true) && ! $actual) {
                throw ValidationException::withMessages(['actual_departure' => 'Tanggal keberangkatan aktual wajib diisi.']);
            }
            if (($actual && $employment && $employment < $actual)
                || ($contract && $contract < max($actual ?? '', $employment ?? ''))) {
                throw ValidationException::withMessages(['employment_start' => 'Urutan tanggal penempatan tidak valid.']);
            }

            $placement->fill([
                'destination_country' => $input['destination_country'],
                'placement_secured' => $secured,
                'placement_provider_name' => $provider,
                'work_sector' => $sector,
                'planned_departure' => $planned,
                'actual_departure' => $actual,
                'employment_start' => $employment,
                'contract_end_date' => $contract,
            ]);
            if ($placement->isDirty()) {
                $placement->save();
                $this->audit($user, $schoolId, 'UPDATE', 'placements', $placement->id);
            }

            return $placement;
        }, 3);
    }

    private function writableSchoolId(User $user): string
    {
        $profile = DB::table('profiles')->where('user_id', $user->id)->lockForUpdate()->first();
        abort_unless($profile && $profile->role === 'petugas_sekolah' && $profile->is_active && ! $profile->must_change_password, 403);
        $account = DB::table('school_auth_accounts')
            ->join('schools', 'schools.id', '=', 'school_auth_accounts.school_id')
            ->where('school_auth_accounts.school_id', $profile->school_id)
            ->where('school_auth_accounts.user_id', $user->id)
            ->where('school_auth_accounts.status', 'ACTIVE')
            ->where('schools.is_active', true)
            ->exists();
        abort_unless($account, 403);

        return $profile->school_id;
    }

    private function audit(User $user, string $schoolId, string $action, string $entityType, string $entityId): void
    {
        AuditLog::create([
            'actor_id' => $user->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'school_id' => $schoolId,
        ]);
    }
}
