<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StatusHistory extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $fillable = ['placement_id', 'old_status', 'new_status', 'changed_by', 'note'];

    protected function casts(): array
    {
        return ['changed_at' => 'datetime'];
    }

    public function placement(): BelongsTo
    {
        return $this->belongsTo(Placement::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(Profile::class, 'changed_by', 'user_id');
    }
}
