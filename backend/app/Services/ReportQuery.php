<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ReportQuery
{
    public function filters(Request $request): array
    {
        return $request->validate([
            'q' => ['sometimes', 'string', 'max:100'],
            'school' => ['sometimes', 'uuid'],
            'year' => ['sometimes', 'integer', 'between:1990,2100'],
            'country' => ['sometimes', 'string', 'max:100'],
            'status' => ['sometimes', Rule::in(['persiapan_berangkat', 'aktif_bekerja', 'selesai_kontrak', 'batal_berangkat', 'unplaced'])],
            'sector' => ['sometimes', 'string', 'max:150'],
            'sort' => ['sometimes', Rule::in(['name', 'name_desc', 'year', 'year_desc'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);
    }

    public function build(array $filters): Builder
    {
        $query = DB::table('alumni as alumnus')
            ->join('schools as school', 'school.id', '=', 'alumnus.school_id')
            ->leftJoin('placements as placement', function ($join): void {
                $join->on('placement.alumni_id', '=', 'alumnus.id')->where('placement.is_current', true);
            })
            ->select('alumnus.id', 'alumnus.full_name', 'alumnus.graduation_year', 'alumnus.major',
                'school.id as school_id', 'school.name as school_name', 'placement.destination_country',
                'placement.status', 'placement.placement_secured', 'placement.placement_provider_name',
                'placement.work_sector', 'placement.company_name', 'placement.planned_departure',
                'placement.actual_departure', 'placement.employment_start', 'placement.contract_end_date');

        if (isset($filters['q']) && trim($filters['q']) !== '') {
            $query->where('alumnus.full_name', 'like', '%'.addcslashes(trim($filters['q']), '%_\\').'%');
        }
        foreach (['school' => 'alumnus.school_id', 'year' => 'alumnus.graduation_year',
            'country' => 'placement.destination_country', 'sector' => 'placement.work_sector'] as $filter => $column) {
            if (isset($filters[$filter]) && $filters[$filter] !== '') {
                $query->where($column, $filters[$filter]);
            }
        }
        if (($filters['status'] ?? '') === 'unplaced') {
            $query->where(function ($builder): void {
                $builder->whereNull('placement.placement_secured')->orWhere('placement.placement_secured', false);
            });
        } elseif (! empty($filters['status'])) {
            $query->where('placement.status', $filters['status']);
        }

        return match ($filters['sort'] ?? 'name') {
            'name_desc' => $query->orderByDesc('alumnus.full_name')->orderBy('alumnus.id'),
            'year' => $query->orderBy('alumnus.graduation_year')->orderBy('alumnus.id'),
            'year_desc' => $query->orderByDesc('alumnus.graduation_year')->orderBy('alumnus.id'),
            default => $query->orderBy('alumnus.full_name')->orderBy('alumnus.id'),
        };
    }
}
