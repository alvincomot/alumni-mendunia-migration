<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ChangePlacementStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'expected_status' => ['required', Rule::in(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'])],
            'new_status' => ['required', Rule::in(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'])],
            'note' => ['nullable', 'string', 'max:500'],
            'actual_departure' => ['required_if:new_status,aktif_bekerja', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'contract_end_date' => ['required_if:new_status,selesai_kontrak', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
        ];
    }

    public function messages(): array
    {
        return [
            'actual_departure.required_if' => 'Tanggal keberangkatan wajib diisi.',
            'contract_end_date.required_if' => 'Tanggal selesai kontrak wajib diisi.',
        ];
    }
}
