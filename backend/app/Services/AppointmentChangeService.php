<?php

namespace App\Services;

use App\Models\Appointment;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AppointmentChangeService
{
    public function __construct(
        private readonly AvailabilityService $availability,
    ) {}

    public function submitRequest(Closure $lockedAppointment, string $type, array $data): array
    {
        $requestedStart = isset($data['requested_start_at'])
            ? CarbonImmutable::parse($data['requested_start_at'])->utc()
            : null;

        return DB::transaction(function () use ($lockedAppointment, $type, $requestedStart, $data): array {
            $appointment = $lockedAppointment();
            abort_if($appointment === null, 404, 'Rendez-vous introuvable.');

            $now = CarbonImmutable::now('UTC');
            abort_if(
                $appointment->status !== 'confirmed' || $appointment->start_at->lte($now)
                    || $appointment->checked_in_at !== null || $appointment->consultation_started_at !== null,
                409,
                'Ce rendez-vous ne peut plus faire l’objet d’une demande.',
            );

            if ($requestedStart?->lte($now)) {
                throw ValidationException::withMessages([
                    'requested_start_at' => 'La date proposée doit être dans le futur.',
                ]);
            }

            abort_if(
                $appointment->changeRequests()->where('status', 'pending')->exists(),
                409,
                'Une demande est déjà en cours pour ce rendez-vous.',
            );

            return $appointment->changeRequests()->create([
                'type' => $type,
                'status' => 'pending',
                'requested_start_at' => $requestedStart,
                'reason' => $data['reason'] ?? null,
            ])->only(['type', 'status']);
        }, 3);
    }

    public function cancel(Appointment $appointment, int $staffId, string $note): void
    {
        $this->ensureChangeable($appointment);

        abort_if(
            $appointment->consultation_started_at !== null,
            409,
            'La consultation a déjà commencé.',
        );

        $appointment->update(['status' => 'cancelled']);

        $appointment->statusHistory()->create([
            'old_status' => 'confirmed',
            'new_status' => 'cancelled',
            'changed_by' => $staffId,
            'note' => $note,
        ]);
    }

    public function reschedule(
        Appointment $appointment,
        CarbonImmutable $start,
        int $staffId,
    ): void {
        $this->ensureChangeable($appointment);

        abort_if(
            $appointment->checked_in_at !== null,
            409,
            'Le patient est déjà arrivé pour ce rendez-vous.',
        );

        $start = $start->setTimezone('Africa/Casablanca');

        if ($start->eq($appointment->start_at)) {
            throw ValidationException::withMessages([
                'start_at' => 'Choisissez un créneau différent du créneau actuel.',
            ]);
        }

        $slots = $this->availability->forDate(
            $start->toDateString(),
            $appointment->service,
            $appointment,
        );

        $slot = collect($slots)->firstWhere('start_at', $start->toIso8601String());

        abort_if($slot === null, 409, 'Ce créneau n’est plus disponible.');

        $previousStart = $appointment->start_at
            ->setTimezone('Africa/Casablanca')->toIso8601String();

        $appointment->update([
            'start_at' => $start->utc(),
            'end_at' => CarbonImmutable::parse($slot['end_at'])->utc(),
        ]);

        $appointment->statusHistory()->create([
            'old_status' => 'confirmed',
            'new_status' => 'confirmed',
            'changed_by' => $staffId,
            'note' => 'Rendez-vous déplacé de '.$previousStart.' à '.$slot['start_at'].'.',
        ]);
    }

    private function ensureChangeable(Appointment $appointment): void
    {
        abort_if(
            $appointment->status !== 'confirmed' || $appointment->start_at->lte(now('UTC')),
            409,
            'Ce rendez-vous ne peut plus être modifié.',
        );
    }
}
