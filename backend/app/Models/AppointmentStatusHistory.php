<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;


#[Fillable(['appointment_id', 'old_status', 'new_status', 'changed_by', 'note'])]
class AppointmentStatusHistory extends Model
{
    protected $table = 'appointment_status_history';

    public const UPDATED_AT = null;

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
    