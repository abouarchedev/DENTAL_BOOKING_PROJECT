<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['working_hour_id', 'start_time', 'end_time'])]
class ScheduleBreak extends Model
{
    protected $table = 'breaks';

    public function workingHour(): BelongsTo
    {
        return $this->belongsTo(WorkingHour::class);
    }
}