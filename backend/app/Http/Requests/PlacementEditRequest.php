<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PlacementEditRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $countries = json_decode(file_get_contents(resource_path('countries.json')), true, 512, JSON_THROW_ON_ERROR);

        return [
            'expected_updated_at' => ['required', 'date'],
            'destination_country' => ['required', Rule::in(array_values($countries))],
            'placement_secured' => ['required', 'boolean'],
            'placement_provider_name' => ['nullable', 'string', 'max:200'],
            'work_sector' => ['nullable', 'string', 'max:150'],
            'planned_departure' => ['nullable', 'date_format:Y-m-d'],
            'actual_departure' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'employment_start' => ['nullable', 'date_format:Y-m-d'],
            'contract_end_date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'status' => ['prohibited'],
            'alumni_id' => ['prohibited'],
        ];
    }
}
