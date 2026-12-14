<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'reference',
    'patient_id',
    'service_id',
    'created_by',
    'dentist_id',
    'start_at',
    'end_at',
    'duration_minutes',
    'status',
    'booking_source',
    'notes',
])]
class Appointment extends Model
{
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if ($user->role === 'dentist') {
            $query->where('dentist_id', $user->id);
        }
    }

    public function dentist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dentist_id');
    }

    protected function casts(): array
    {
        return [
            'start_at' => 'immutable_datetime',
            'end_at' => 'immutable_datetime',
            'duration_minutes' => 'integer',
            'checked_in_at' => 'immutable_datetime',
'consultation_started_at' => 'immutable_datetime',
'consultation_ended_at' => 'immutable_datetime',
        ];
    }
    
    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
    public function statusHistory(): HasMany
{
    return $this->hasMany(AppointmentStatusHistory::class);
}
    public function changeRequests(): HasMany
{
    return $this->hasMany(AppointmentRequest::class);
}
}
