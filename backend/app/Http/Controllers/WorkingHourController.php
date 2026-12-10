<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveWorkingHourRequest;
use App\Models\WorkingHour;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class WorkingHourController extends Controller
{
    public function index(): JsonResponse
    {
        $workingHours = WorkingHour::query()
            ->with('breaks')
            ->orderBy('day_of_week')
            ->get();

        return response()->json($workingHours);
    }

    public function update(
        SaveWorkingHourRequest $request,
        BookingService $booking,
        AvailabilityService $availability,
    ): JsonResponse {
        $data = $request->validated();

        $workingHour = DB::transaction(function () use ($data, $booking, $availability): WorkingHour {
            $booking->lockSchedule();

            WorkingHour::upsert(
                [[
                    'day_of_week' => $data['day_of_week'],
                    'start_time' => $data['start_time'] ?? null,
                    'end_time' => $data['end_time'] ?? null,
                    'is_closed' => $data['is_closed'],
                ]],
                ['day_of_week'],
                ['start_time', 'end_time', 'is_closed'],
            );

            $day = WorkingHour::query()
                ->where('day_of_week', $data['day_of_week'])
                ->firstOrFail();

            $day->breaks()->delete();
            $day->breaks()->createMany($data['breaks']);

            $availability->assertPlanningCompatible(dayOfWeek: (int) $data['day_of_week']);

            return $day->load('breaks');
        }, 3);

        return response()->json($workingHour);
    }
}