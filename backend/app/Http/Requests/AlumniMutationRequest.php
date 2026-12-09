<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AlumniMutationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'max:150', 'not_regex:/^\s*$/u'],
            'graduation_year' => ['required', 'integer', 'between:1990,2100'],
            'major' => ['required', 'string', 'max:150', 'not_regex:/^\s*$/u'],
            'expected_updated_at' => [$this->isMethod('POST') ? 'prohibited' : 'required', 'date'],
        ];
    }
}
