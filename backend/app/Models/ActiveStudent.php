<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ActiveStudent extends Model
{
    use HasUuids;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $fillable = [
        'school_id', 'full_name', 'skill_concentration', 'grade', 'kjp_status',
        'parent_consent', 'parent_consent_at', 'parent_consent_by', 'training_status',
        'provider_name', 'placement_status', 'placement_country', 'placement_date',
        'data_year', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'grade' => 'integer', 'data_year' => 'integer', 'kjp_status' => 'boolean',
            'parent_consent' => 'boolean', 'parent_consent_at' => 'datetime',
            'placement_date' => 'date:Y-m-d',
        ];
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(ActiveStudentHistory::class, 'student_id');
    }
}
