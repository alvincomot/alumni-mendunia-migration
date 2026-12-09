<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ActiveStudentMutationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $countries = json_decode(file_get_contents(resource_path('countries.json')), true, 512, JSON_THROW_ON_ERROR);

        return [
            'full_name' => ['required', 'string', 'max:150', 'not_regex:/^\s*$/u'],
            'skill_concentration' => ['required', 'string', 'max:150', 'not_regex:/^\s*$/u'],
            'grade' => ['required', 'integer', 'between:10,13'],
            'kjp_status' => ['required', 'boolean'],
            'data_year' => ['required', 'integer', 'between:2000,2100'],
            'parent_consent' => [$this->isMethod('POST') ? 'accepted' : 'sometimes', 'boolean'],
            'training_status' => ['required', Rule::in(['belum_pelatihan', 'aktif_pelatihan', 'selesai_pelatihan'])],
            'provider_name' => ['required', 'string', 'max:200', 'not_regex:/^\s*$/u'],
            'placement_status' => ['required', Rule::in(['belum', 'sudah'])],
            'placement_country' => ['required_if:placement_status,sudah', 'nullable', Rule::in(array_values($countries))],
            'placement_date' => ['required_if:placement_status,sudah', 'nullable', 'date_format:Y-m-d'],
            'expected_updated_at' => [$this->isMethod('POST') ? 'prohibited' : 'required', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'parent_consent.accepted' => 'Persetujuan orang tua/wali wajib dikonfirmasi.',
            'placement_country.required_if' => 'Negara penempatan wajib dipilih.',
            'placement_date.required_if' => 'Tanggal penempatan wajib diisi.',
        ];
    }
}
