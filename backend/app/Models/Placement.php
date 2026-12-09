<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Placement extends Model
{
    use HasUuids;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $fillable = [
        'alumni_id', 'destination_country', 'work_sector', 'company_name', 'status',
        'planned_departure', 'actual_departure', 'employment_start', 'contract_end_date',
        'is_current', 'placement_secured', 'placement_provider_name',
    ];

    protected function casts(): array
    {
        return [
            'planned_departure' => 'date:Y-m-d', 'actual_departure' => 'date:Y-m-d',
            'employment_start' => 'date:Y-m-d', 'contract_end_date' => 'date:Y-m-d',
            'is_current' => 'boolean', 'placement_secured' => 'boolean',
        ];
    }

    public function alumni(): BelongsTo
    {
        return $this->belongsTo(Alumni::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(StatusHistory::class);
    }
}
