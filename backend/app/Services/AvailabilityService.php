<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\ScheduleException;
use App\Models\Service;
use App\Models\WorkingHour;
use Carbon\CarbonImmutable;

class AvailabilityService
{
    private const TIMEZONE = 'Africa/Casablanca';

    private const SLOT_STEP_MINUTES = 15;

    public function forDate(string $date, Service $service, ?Appointment $moving = null): array
    {
        $duration = $moving?->duration_minutes ?? $service->duration_minutes;
        $day = CarbonImmutable::parse($date, self::TIMEZONE)->startOfDay();
        $now = CarbonImmutable::now('UTC');

        if ($day->lt($now->setTimezone(self::TIMEZONE)->startOfDay())) {
            return [];
        }

        $schedule = $this->scheduleForDay($day);

        if ($schedule === null) {
            return [];
        }

        [$opensAt, $closesAt, $breaks] = $schedule;

        $blocked = Appointment::query()
            ->whereIn('status', ['confirmed', 'completed'])
            ->where('start_at', '<', $closesAt->toDateTimeString())
            ->where('end_at', '>', $opensAt->toDateTimeString())
            ->when($moving !== null, fn ($query) => $query->where('id', '!=', $moving->id))
            ->get(['start_at', 'end_at'])
            ->map(fn (Appointment $appointment): array => [
                $appointment->start_at,
                $appointment->end_at,
            ])
            ->concat($breaks)
            ->sortBy(fn (array $interval): int => $interval[0]->getTimestamp())
            ->values()
            ->all();

        $slots = [];
        $nextBlock = 0;

        for ($start = $opensAt; $start->lt($closesAt); $start = $start->addMinutes(self::SLOT_STEP_MINUTES)) {
            $end = $start->addMinutes($duration);

            if ($end->gt($closesAt)) {
                break;
            }

            if ($start->lte($now)) {
                continue;
            }
            while (isset($blocked[$nextBlock]) && $blocked[$nextBlock][1]->lte($start)) {
                $nextBlock++;
            }
            if (isset($blocked[$nextBlock]) && $blocked[$nextBlock][0]->lt($end)) {
                continue;
            }

            $slots[] = [
                'start_at' => $start->setTimezone(self::TIMEZONE)->toIso8601String(),
                'end_at' => $end->setTimezone(self::TIMEZONE)->toIso8601String(),
            ];
        }

        return $slots;
    }

    public function assertPlanningCompatible(?string $date = null, ?int $dayOfWeek = null): void
    {
        $query = Appointment::query()
            ->where('status', 'confirmed')
            ->where('end_at', '>', CarbonImmutable::now('UTC')->toDateTimeString());

        if ($date !== null) {
            $day = CarbonImmutable::parse($date, self::TIMEZONE)->startOfDay();

            $query->where('start_at', '>=', $day->utc()->toDateTimeString())
                ->where('start_at', '<', $day->addDay()->utc()->toDateTimeString());
        }

        $schedules = [];

        foreach ($query->lazyById() as $appointment) {
            $day = $appointment->start_at->setTimezone(self::TIMEZONE)->startOfDay();

            if ($dayOfWeek !== null && $day->dayOfWeekIso !== $dayOfWeek) {
                continue;
            }

            $key = $day->toDateString();

            if (! array_key_exists($key, $schedules)) {
                $schedules[$key] = $this->scheduleForDay($day);
            }

            $schedule = $schedules[$key];

            abort_if(
                $schedule === null,
                409,
                'Le planning entre en conflit avec un rendez-vous confirmé.',
            );

            [$opensAt, $closesAt, $breaks] = $schedule;

            abort_if(
                $appointment->start_at->lt($opensAt) || $appointment->end_at->gt($closesAt),
                409,
                'Le planning entre en conflit avec un rendez-vous confirmé.',
            );

            foreach ($breaks as [$breakStart, $breakEnd]) {
                abort_if(
                    $breakStart->lt($appointment->end_at) && $breakEnd->gt($appointment->start_at),
                    409,
                    'Une pause entre en conflit avec un rendez-vous confirmé.',
                );
            }
        }
    }

    private function scheduleForDay(CarbonImmutable $day): ?array
    {
        $weekly = WorkingHour::query()
            ->with('breaks')
            ->where('day_of_week', $day->dayOfWeekIso)
            ->first();

        $exception = ScheduleException::query()
            ->where('exception_date', $day->toDateString())
            ->first();

        $hours = $exception ?? $weekly;

        if ($hours === null || $hours->is_closed || $hours->start_time === null || $hours->end_time === null) {
            return null;
        }

        $breaks = [];

        foreach ($weekly?->breaks ?? [] as $break) {
            $breaks[] = [
                $day->setTimeFromTimeString($break->start_time)->utc(),
                $day->setTimeFromTimeString($break->end_time)->utc(),
            ];
        }

        return [
            $day->setTimeFromTimeString($hours->start_time)->utc(),
            $day->setTimeFromTimeString($hours->end_time)->utc(),
            $breaks,
        ];
    }
}
