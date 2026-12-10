<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScheduleExceptionRequest;
use App\Models\ScheduleException;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ScheduleExceptionController extends Controller
{
    public function index(): JsonResponse
    {
        $exceptions = ScheduleException::query()
            ->orderBy('exception_date')
            ->get();

        return response()->json($exceptions);
    }

    public function store(
        StoreScheduleExceptionRequest $request,
        BookingService $booking,
        AvailabilityService $availability,
    ): JsonResponse {
        $data = $request->validated();

        try {
            $exception = DB::transaction(function () use ($data, $booking, $availability): ScheduleException {
                $booking->lockSchedule();

                $exception = ScheduleException::create($data);

                $availability->assertPlanningCompatible(date: $data['exception_date']);

                return $exception->refresh();
            }, 3);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'exception_date' => 'Une exception existe déjà pour cette date.',
            ]);
        }

        return response()->json($exception, 201);
    }

    public function update(
        StoreScheduleExceptionRequest $request,
        ScheduleException $scheduleException,
        BookingService $booking,
        AvailabilityService $availability,
    ): JsonResponse {
        $data = $request->validated();
        try {
            $exception = DB::transaction(function () use ($scheduleException, $data, $booking, $availability): ScheduleException {
                $booking->lockSchedule();
                $locked = ScheduleException::query()->lockForUpdate()->findOrFail($scheduleException->id);
                $previousDate = $locked->exception_date->toDateString();
                $locked->update($data + ['start_time' => null, 'end_time' => null, 'reason' => null]);
                $availability->assertPlanningCompatible(date: $data['exception_date']);
                if ($previousDate !== $data['exception_date']) {
                    $availability->assertPlanningCompatible(date: $previousDate);
                }

                return $locked->refresh();
            }, 3);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['exception_date' => 'Une exception existe déjà pour cette date.']);
        }

        return response()->json($exception);
    }

    public function destroy(
        ScheduleException $scheduleException,
        BookingService $booking,
        AvailabilityService $availability,
    ): Response {
        DB::transaction(function () use ($scheduleException, $booking, $availability): void {
            $booking->lockSchedule();

            $locked = ScheduleException::query()->lockForUpdate()->findOrFail($scheduleException->id);
            $date = $locked->exception_date->toDateString();
            $locked->delete();

            $availability->assertPlanningCompatible(date: $date);
        }, 3);

        return response()->noContent();
    }
}
