<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class PlacementMutationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $countries = json_decode(file_get_contents(resource_path('countries.json')), true, 512, JSON_THROW_ON_ERROR);

        return [
            'expected_current_id' => ['nullable', 'uuid'],
            'destination_country' => ['required', Rule::in(array_values($countries))],
            'placement_secured' => ['required', 'boolean'],
            'placement_provider_name' => ['nullable', 'string', 'max:200'],
            'work_sector' => ['nullable', 'string', 'max:150'],
            'status' => ['required', Rule::in(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat'])],
            'planned_departure' => ['nullable', 'date_format:Y-m-d'],
            'actual_departure' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'employment_start' => ['nullable', 'date_format:Y-m-d'],
            'contract_end_date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'confirm_existing_condition' => ['sometimes', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $value = $this->all();
            $status = $value['status'];
            $secured = (bool) $value['placement_secured'];
            if ($status !== 'persiapan_berangkat' && empty($value['confirm_existing_condition'])) {
                $validator->errors()->add('confirm_existing_condition', 'Konfirmasi bahwa status ini sesuai kondisi awal alumni.');
            }
            if ($status !== 'persiapan_berangkat' && ! $secured) {
                $validator->errors()->add('placement_secured', 'Status awal ini harus memiliki penempatan.');
            }
            foreach (['placement_provider_name', 'work_sector', 'planned_departure'] as $field) {
                if (! $secured && ! empty($value[$field])) {
                    $validator->errors()->add($field, 'Kolom ini harus kosong jika belum ada penempatan.');
                }
            }
            if ($status !== 'persiapan_berangkat' && ! empty($value['planned_departure'])) {
                $validator->errors()->add('planned_departure', 'Rencana keberangkatan hanya untuk status persiapan.');
            }
            if (! in_array($status, ['aktif_bekerja', 'selesai_kontrak'], true)
                && (! empty($value['actual_departure']) || ! empty($value['employment_start']))) {
                $validator->errors()->add('actual_departure', 'Tanggal aktual hanya untuk status bekerja atau selesai kontrak.');
            }
            if ($status !== 'selesai_kontrak' && ! empty($value['contract_end_date'])) {
                $validator->errors()->add('contract_end_date', 'Tanggal akhir kontrak hanya untuk status selesai kontrak.');
            }
            if (! empty($value['actual_departure']) && ! empty($value['employment_start'])
                && $value['employment_start'] < $value['actual_departure']) {
                $validator->errors()->add('employment_start', 'Mulai bekerja tidak boleh sebelum keberangkatan aktual.');
            }
            $minContractDate = max($value['actual_departure'] ?? '', $value['employment_start'] ?? '');
            if (! empty($value['contract_end_date']) && $value['contract_end_date'] < $minContractDate) {
                $validator->errors()->add('contract_end_date', 'Selesai kontrak tidak boleh sebelum keberangkatan atau mulai bekerja.');
            }
        }];
    }
}
