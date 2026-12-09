<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class School extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $fillable = ['npsn', 'name', 'city', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'created_at' => 'datetime'];
    }

    public function profiles(): HasMany
    {
        return $this->hasMany(Profile::class);
    }

    public function alumni(): HasMany
    {
        return $this->hasMany(Alumni::class);
    }

    public function activeStudents(): HasMany
    {
        return $this->hasMany(ActiveStudent::class);
    }

    public function authAccount(): HasOne
    {
        return $this->hasOne(SchoolAuthAccount::class);
    }
}
