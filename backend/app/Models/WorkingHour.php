<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Services\AvailabilityService;
use App\Services\BookingService;


#[Fillable(['day_of_week', 'start_time', 'end_time', 'is_closed'])]
class WorkingHour extends Model
{
    protected function casts(): array
    {
        return [
            'day_of_week' => 'integer',
            'is_closed' => 'boolean',
        ];
    }
    public function breaks(): HasMany
{
    return $this->hasMany(ScheduleBreak::class);
}
}