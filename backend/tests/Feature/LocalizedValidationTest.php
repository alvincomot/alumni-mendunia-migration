<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class LocalizedValidationTest extends TestCase
{
    public function test_common_api_errors_are_returned_in_indonesian(): void
    {
        $this->getJson('/api/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Sesi Anda telah berakhir. Silakan masuk kembali.');

        $this->getJson('/api/halaman-tidak-tersedia')
            ->assertNotFound()
            ->assertJsonPath('message', 'Data yang diminta tidak ditemukan.');
    }

    public function test_api_validation_uses_indonesian_field_names_and_messages(): void
    {
        $this->postJson('/api/auth/schools/resolve', [])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Kolom NPSN wajib diisi.')
            ->assertJsonPath('errors.npsn.0', 'Kolom NPSN wajib diisi.');
    }

    public function test_date_limits_use_contextual_indonesian_messages(): void
    {
        $validator = Validator::make([
            'actual_departure' => now()->addDay()->toDateString(),
            'contract_end_date' => now()->addDay()->toDateString(),
        ], [
            'actual_departure' => ['before_or_equal:today'],
            'contract_end_date' => ['before_or_equal:today'],
        ]);

        $this->assertSame(
            'Tanggal keberangkatan aktual tidak boleh melewati hari ini.',
            $validator->errors()->first('actual_departure'),
        );
        $this->assertSame(
            'Tanggal selesai kontrak tidak boleh melewati hari ini.',
            $validator->errors()->first('contract_end_date'),
        );
    }

    public function test_validation_summary_is_fully_localized(): void
    {
        $validator = Validator::make([], [
            'mode' => ['required'],
            'identity' => ['required'],
        ]);

        $exception = new ValidationException($validator);

        $this->assertSame(
            'Kolom jenis akun wajib diisi. (dan 1 kesalahan lainnya)',
            $exception->getMessage(),
        );
    }
}
