<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SchoolAuthAccount extends Model
{
    protected $primaryKey = 'school_id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'school_id', 'user_id', 'status', 'resume_status', 'email', 'email_verified_at',
        'activated_at', 'last_sent_at', 'operation_id', 'operation_started_at',
        'activation_request_id', 'activation_requested_at', 'activation_expires_at',
        'activation_operation_is_new', 'activation_operation_ttl_seconds',
        'activation_password_fingerprint', 'recovery_last_sent_at',
        'recovery_operation_id', 'recovery_operation_started_at', 'recovery_last_operation_id',
    ];

    protected $hidden = [
        'operation_id', 'activation_request_id', 'activation_password_fingerprint',
        'recovery_operation_id', 'recovery_last_operation_id',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime', 'activated_at' => 'datetime',
            'last_sent_at' => 'datetime', 'operation_started_at' => 'datetime',
            'activation_requested_at' => 'datetime', 'activation_expires_at' => 'datetime',
            'activation_operation_is_new' => 'boolean', 'activation_operation_ttl_seconds' => 'integer',
            'recovery_last_sent_at' => 'datetime', 'recovery_operation_started_at' => 'datetime',
        ];
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
