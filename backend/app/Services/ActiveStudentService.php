<?php

namespace App\Services;

use App\Models\ActiveStudent;
use App\Models\ActiveStudentHistory;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ActiveStudentService
{
    private const HISTORY_FIELDS = ['training_status', 'provider_name', 'placement_status', 'placement_country', 'placement_date'];

    public function create(User $user, array $input): ActiveStudent
    {
        return DB::transaction(function () use ($user, $input): ActiveStudent {
            $schoolId = $this->writableSchoolId($user);
            $attributes = $this->attributes($input);
            $student = ActiveStudent::create($attributes + [
                'school_id' => $schoolId,
                'parent_consent' => true,
                'parent_consent_at' => now(),
                'parent_consent_by' => $user->id,
                'created_by' => $user->id,
                'updated_by' => $user->id,
            ]);

            foreach (self::HISTORY_FIELDS as $field) {
                $value = $student->getRawOriginal($field);
                if ($value !== null) {
                    $this->history($student, $user, $field, null, (string) $value);
                }
            }
            $this->audit($student, $user, 'INSERT');

            return $student;
        }, 3);
    }

    public function update(User $user, string $id, array $input): ActiveStudent
    {
        return DB::transaction(function () use ($user, $id, $input): ActiveStudent {
            $schoolId = $this->writableSchoolId($user);
            $student = ActiveStudent::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            if ($student->school_id !== $schoolId) {
                abort(404);
            }
            $this->assertVersion($student, $input['expected_updated_at']);
            if ($student->data_year !== (int) $input['data_year']) {
                throw ValidationException::withMessages(['data_year' => 'Tahun pertama pendataan tidak dapat diubah.']);
            }
            if (array_key_exists('parent_consent', $input) && ! $input['parent_consent']) {
                throw ValidationException::withMessages(['parent_consent' => 'Persetujuan wali tidak dapat diubah.']);
            }

            $before = [];
            foreach (self::HISTORY_FIELDS as $field) {
                $before[$field] = $student->getRawOriginal($field);
            }
            $student->fill($this->attributes($input));
            $student->updated_by = $user->id;
            if (! $student->isDirty()) {
                return $student;
            }
            $student->save();

            foreach (self::HISTORY_FIELDS as $field) {
                $after = $student->getRawOriginal($field);
                if ($before[$field] !== $after) {
                    $this->history($student, $user, $field, $before[$field], $after);
                }
            }
            $this->audit($student, $user, 'UPDATE');

            return $student;
        }, 3);
    }

    public function finishTraining(User $user, string $id, string $expectedUpdatedAt): ActiveStudent
    {
        return DB::transaction(function () use ($user, $id, $expectedUpdatedAt): ActiveStudent {
            $schoolId = $this->writableSchoolId($user);
            $student = ActiveStudent::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            if ($student->school_id !== $schoolId) {
                abort(404);
            }
            $this->assertVersion($student, $expectedUpdatedAt);
            if ($student->training_status !== 'aktif_pelatihan') {
                throw ValidationException::withMessages(['training_status' => 'Hanya pelatihan aktif yang dapat diselesaikan.']);
            }

            $student->training_status = 'selesai_pelatihan';
            $student->updated_by = $user->id;
            $student->save();
            $this->history($student, $user, 'training_status', 'aktif_pelatihan', 'selesai_pelatihan');
            $this->audit($student, $user, 'UPDATE');

            return $student;
        }, 3);
    }

    public function delete(User $user, string $id, string $expectedUpdatedAt): void
    {
        DB::transaction(function () use ($user, $id, $expectedUpdatedAt): void {
            $schoolId = $this->writableSchoolId($user);
            $student = ActiveStudent::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            abort_unless($student->school_id === $schoolId, 404);
            $this->assertVersion($student, $expectedUpdatedAt);
            $student->delete();
            $this->audit($student, $user, 'DELETE');
        }, 3);
    }

    private function writableSchoolId(User $user): string
    {
        $profile = DB::table('profiles')->where('user_id', $user->id)->lockForUpdate()->first();
        if (! $profile || $profile->role !== 'petugas_sekolah' || ! $profile->is_active || $profile->must_change_password || ! $profile->school_id) {
            abort(403, 'Akses ditolak.');
        }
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

    private function attributes(array $input): array
    {
        $secured = $input['placement_status'] === 'sudah';
        if (! $secured && (! empty($input['placement_country']) || ! empty($input['placement_date']))) {
            throw ValidationException::withMessages(['placement_status' => 'Negara dan tanggal penempatan harus kosong jika belum ada penempatan.']);
        }

        return [
            'full_name' => trim($input['full_name']),
            'skill_concentration' => trim($input['skill_concentration']),
            'grade' => (int) $input['grade'],
            'kjp_status' => (bool) $input['kjp_status'],
            'data_year' => (int) $input['data_year'],
            'training_status' => $input['training_status'],
            'provider_name' => trim($input['provider_name']),
            'placement_status' => $input['placement_status'],
            'placement_country' => $secured ? $input['placement_country'] : null,
            'placement_date' => $secured ? $input['placement_date'] : null,
        ];
    }

    private function assertVersion(ActiveStudent $student, string $expected): void
    {
        if (! Carbon::parse($expected)->equalTo($student->updated_at)) {
            abort(409, 'Data sudah berubah. Muat ulang sebelum mengedit kembali.');
        }
    }

    private function history(ActiveStudent $student, User $user, string $field, ?string $before, ?string $after): void
    {
        ActiveStudentHistory::create([
            'student_id' => $student->id,
            'school_id' => $student->school_id,
            'change_type' => $field,
            'old_value' => $before,
            'new_value' => $after,
            'changed_by' => $user->id,
        ]);
    }

    private function audit(ActiveStudent $student, User $user, string $action): void
    {
        AuditLog::create([
            'actor_id' => $user->id,
            'action' => $action,
            'entity_type' => 'active_students',
            'entity_id' => $student->id,
            'school_id' => $student->school_id,
        ]);
    }
}
