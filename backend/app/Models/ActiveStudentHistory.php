<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActiveStudentHistory extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $fillable = ['student_id', 'school_id', 'change_type', 'old_value', 'new_value', 'changed_by'];

    protected function casts(): array
    {
        return ['changed_at' => 'datetime'];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(ActiveStudent::class, 'student_id');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(Profile::class, 'changed_by', 'user_id');
    }
}
