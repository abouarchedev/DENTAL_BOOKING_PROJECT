<?php

namespace App\Http\Controllers;

use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Services\AppointmentChangeService;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class StaffAppointmentController extends Controller
{
    public function availableSlots(Request $request, Appointment $appointment, AvailabilityService $availability): JsonResponse
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d']]);

        abort_if(
            $appointment->status !== 'confirmed'
                || $appointment->start_at->lte(now('UTC'))
                || $appointment->checked_in_at !== null,
            409,
            'Ce rendez-vous ne peut plus être déplacé.',
        );

        $slots = array_values(array_filter(
            $availability->forDate($data['date'], $appointment->service, $appointment),
            fn (array $slot): bool => ! CarbonImmutable::parse($slot['start_at'])->eq($appointment->start_at),
        ));

        return response()->json(['slots' => $slots])->header('Cache-Control', 'private, no-store');
    }

    public function checkIn(Appointment $appointment): AppointmentResource
{
    $updated = DB::transaction(function () use ($appointment): Appointment {
        $locked = Appointment::query()
            ->lockForUpdate()
            ->findOrFail($appointment->id);

        abort_unless($locked->status === 'confirmed', 409, 'Ce rendez-vous n’est pas confirmé.');

        $now = CarbonImmutable::now('UTC');

        abort_unless(
            $locked->start_at->setTimezone('Africa/Casablanca')->toDateString()
                === $now->setTimezone('Africa/Casablanca')->toDateString(),
            409,
            'L’arrivée doit être enregistrée le jour du rendez-vous.',
        );

        if ($locked->checked_in_at === null) {
            $locked->checked_in_at = $now;
            $locked->save();
        }

        return $locked;
    }, 3);

    return new AppointmentResource($updated->load([
        'patient:id,first_name,last_name,phone',
        'service:id,name',
    ]));
}

    public function __construct(
        private readonly BookingService $booking,
        private readonly AppointmentChangeService $changes,
    ) {}

    public function update(Request $request, Appointment $appointment): AppointmentResource
    {
        $data = $request->validate([
            'start_at' => ['required', 'date_format:Y-m-d\TH:i:sP'],
        ]);

        $start = CarbonImmutable::parse($data['start_at']);
        $staffId = $request->user()->id;

        return $this->apply(
            $appointment,
            fn (Appointment $locked) => $this->changes->reschedule($locked, $start, $staffId),
        );
    }

    public function cancel(Request $request, Appointment $appointment): AppointmentResource
    {
        $staffId = $request->user()->id;

        return $this->apply(
            $appointment,
            fn (Appointment $locked) => $this->changes->cancel(
                $locked,
                $staffId,
                'Annulation directe par le secrétariat.',
            ),
        );
    }

    private function apply(Appointment $appointment, Closure $operation): AppointmentResource
    {
        $updated = DB::transaction(function () use ($appointment, $operation): Appointment {
            $this->booking->lockSchedule();

            $locked = Appointment::query()->lockForUpdate()->findOrFail($appointment->id);

            abort_if(
                $locked->changeRequests()->where('status', 'pending')->exists(),
                409,
                'Traitez d’abord la demande en cours pour ce rendez-vous.',
            );

            $operation($locked);

            return $locked;
        }, 3);

        return new AppointmentResource($updated->load([
            'patient:id,first_name,last_name,phone',
            'service:id,name',
            'statusHistory' => fn ($query) => $query->orderBy('id'),
        ]));
    }
}
