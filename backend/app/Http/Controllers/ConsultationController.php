<?php

namespace App\Http\Controllers;

use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ConsultationController extends Controller
{
    public function __construct(
        private readonly BookingService $booking,
    ) {}

    public function start(Request $request, Appointment $appointment): AppointmentResource
    {
        $dentistId = $request->user()->id;

        return $this->apply($appointment, $dentistId, function (Appointment $locked) use ($dentistId): void {
            abort_if($locked->checked_in_at === null, 409, 'Le patient n’est pas encore arrivé.');

            if ($locked->consultation_started_at !== null) {
                return;
            }

            $now = CarbonImmutable::now('UTC');
            abort_unless(
                $locked->checked_in_at->setTimezone('Africa/Casablanca')->isSameDay($now->setTimezone('Africa/Casablanca')),
                409,
                'Seules les arrivées du jour peuvent démarrer une consultation.',
            );

            $inProgress = Appointment::query()
                ->where('status', 'confirmed')
                ->whereNotNull('consultation_started_at')
                ->whereNull('consultation_ended_at')
                ->exists();

            abort_if($inProgress, 409, 'Une consultation est déjà en cours.');

            $locked->consultation_started_at = $now;
            $locked->save();

            $locked->statusHistory()->create([
                'old_status' => 'confirmed',
                'new_status' => 'confirmed',
                'changed_by' => $dentistId,
                'note' => 'Consultation démarrée.',
            ]);
        });
    }

    public function complete(Request $request, Appointment $appointment): AppointmentResource
    {
        $dentistId = $request->user()->id;

        return $this->apply($appointment, $dentistId, function (Appointment $locked) use ($dentistId): void {
            abort_if(
                $locked->consultation_started_at === null,
                409,
                'La consultation n’a pas encore commencé.',
            );

            $locked->consultation_ended_at = CarbonImmutable::now('UTC');
            $locked->status = 'completed';
            $locked->save();

            $locked->statusHistory()->create([
                'old_status' => 'confirmed',
                'new_status' => 'completed',
                'changed_by' => $dentistId,
                'note' => 'Consultation terminée.',
            ]);
        });
    }

    public function noShow(Request $request, Appointment $appointment): AppointmentResource
    {
        $dentistId = $request->user()->id;

        return $this->apply($appointment, $dentistId, function (Appointment $locked) use ($dentistId): void {
            abort_if(
                $locked->checked_in_at !== null || $locked->start_at->gt(CarbonImmutable::now('UTC')),
                409,
                'Le rendez-vous ne peut pas être marqué comme absent.',
            );

            $locked->update(['status' => 'no_show']);

            $locked->statusHistory()->create([
                'old_status' => 'confirmed',
                'new_status' => 'no_show',
                'changed_by' => $dentistId,
                'note' => 'Patient absent.',
            ]);
        });
    }

    private function apply(Appointment $appointment, int $dentistId, Closure $operation): AppointmentResource
    {
        $updated = DB::transaction(function () use ($appointment, $dentistId, $operation): Appointment {
            $this->booking->lockSchedule();

            $locked = Appointment::query()->where('dentist_id', $dentistId)->lockForUpdate()->findOrFail($appointment->id);

            abort_unless($locked->status === 'confirmed', 409, 'Ce rendez-vous n’est pas confirmé.');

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
