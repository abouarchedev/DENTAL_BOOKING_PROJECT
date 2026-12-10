<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['exception_date', 'start_time', 'end_time', 'is_closed', 'reason'])]
class ScheduleException extends Model
{
    protected function casts(): array
    {
        return [
            'exception_date' => 'date:Y-m-d',
            'is_closed' => 'boolean',
        ];
    }
}