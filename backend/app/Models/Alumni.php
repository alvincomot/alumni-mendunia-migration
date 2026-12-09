<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Alumni extends Model
{
    use HasUuids;

    protected $table = 'alumni';

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $fillable = ['school_id', 'full_name', 'graduation_year', 'major'];

    protected function casts(): array
    {
        return ['graduation_year' => 'integer'];
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function placements(): HasMany
    {
        return $this->hasMany(Placement::class);
    }
}
