<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SchoolPasswordReissue extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $keyType = 'string';

    protected $fillable = ['user_id', 'request_id', 'actor_id'];

    protected function casts(): array
    {
        return ['started_at' => 'datetime'];
    }
}
