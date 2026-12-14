<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WaitingRoomController extends Controller
{
    private const TIMEZONE = 'Africa/Casablanca';

    public function index(Request $request): JsonResponse
    {
        $now = CarbonImmutable::now(self::TIMEZONE);
        $startOfDay = $now->startOfDay();
        $endOfDay = $startOfDay->addDay();

        $present = Appointment::query()
            ->visibleTo($request->user())
            ->where('status', 'confirmed')
            ->whereNotNull('checked_in_at')
            ->whereNull('consultation_ended_at')
            ->where(function (Builder $query) use ($startOfDay, $endOfDay): void {
                $query->whereNotNull('consultation_started_at')
                    ->orWhere(function (Builder $waiting) use ($startOfDay, $endOfDay): void {
                        $waiting->whereNull('consultation_started_at')
                            ->where('checked_in_at', '>=', $startOfDay->utc()->toDateTimeString())
                            ->where('checked_in_at', '<', $endOfDay->utc()->toDateTimeString());
                    });
            })
            ->with(['patient:id,first_name,last_name', 'service:id,name'])
            ->orderBy('start_at')
            ->orderBy('checked_in_at')
            ->orderBy('id')
            ->get();

        $active = $present->first(
            fn (Appointment $appointment): bool => $appointment->consultation_started_at !== null,
        );

        $remainingMinutes = 0;
        $consultation = null;

        if ($active !== null) {
            $expectedEnd = $active->consultation_started_at->addMinutes($active->duration_minutes);
            $secondsLeft = $expectedEnd->getTimestamp() - $now->getTimestamp();
            $remainingMinutes = $secondsLeft > 0 ? (int) ceil($secondsLeft / 60) : null;

            $consultation = $this->summarize($active) + [
                'estimated_remaining_minutes' => $remainingMinutes,
            ];
        }

        $waiting = [];
        $estimatedWait = $remainingMinutes;

        foreach ($present as $appointment) {
            if ($appointment->consultation_started_at !== null) {
                continue;
            }

            $waiting[] = $this->summarize($appointment) + [
                'position' => count($waiting) + 1,
                'estimated_wait_minutes' => $estimatedWait,
            ];

            if ($estimatedWait !== null) {
                $estimatedWait += $appointment->duration_minutes;
            }
        }

        return response()->json([
            'date' => $now->toDateString(),
            'in_consultation' => $consultation,
            'waiting' => $waiting,
        ])->header('Cache-Control', 'private, no-store');
    }

    private function summarize(Appointment $appointment): array
    {
        return [
            'id' => $appointment->id,
            'patient' => $appointment->patient->only(['id', 'first_name', 'last_name']),
            'service' => $appointment->service->only(['id', 'name']),
            'duration_minutes' => $appointment->duration_minutes,
            'start_at' => $appointment->start_at
                ->setTimezone(self::TIMEZONE)->toIso8601String(),
            'checked_in_at' => $appointment->checked_in_at
                ->setTimezone(self::TIMEZONE)->toIso8601String(),
            'consultation_started_at' => $appointment->consultation_started_at
                ?->setTimezone(self::TIMEZONE)->toIso8601String(),
        ];
    }
}
