<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    public function __construct(
        private readonly AvailabilityService $availability,
    ) {}

    public function bookOnline(array $data, ?Patient $accountPatient = null): Appointment
    {
        return $this->book(
            $data,
            fn (): Patient => $accountPatient ?? $this->resolveOnlinePatient($data),
        );
    }

    public function bookManual(array $data, User $staff): Appointment
    {
        return $this->book(
            $data,
            fn (): Patient => Patient::findOrFail($data['patient_id']),
            $staff,
        );
    }

    private function book(array $data, Closure $resolvePatient, ?User $staff = null): Appointment
    {
        $start = CarbonImmutable::parse($data['start_at'])
            ->setTimezone('Africa/Casablanca');

        return DB::transaction(function () use ($data, $start, $resolvePatient, $staff): Appointment {
            $this->lockSchedule();

            $dentist = User::query()
                ->where('role', 'dentist')
                ->where('is_active', true)
                ->when(isset($data['dentist_id']), fn ($query) => $query->whereKey($data['dentist_id']))
                ->orderBy('id')
                ->first(['id']);
            abort_if($dentist === null, 409, 'Aucun dentiste disponible pour cette réservation.');

            $service = Service::query()
                ->where('is_active', true)
                ->findOrFail($data['service_id']);

            $slots = $this->availability->forDate($start->toDateString(), $service);
            $slot = collect($slots)->firstWhere('start_at', $start->toIso8601String());

            abort_if($slot === null, 409, 'Ce créneau n’est plus disponible.');

            $patient = $resolvePatient();

            $appointment = Appointment::create([
                'reference' => Str::random(32),
                'patient_id' => $patient->id,
                'service_id' => $service->id,
                'dentist_id' => $dentist->id,
                'created_by' => $staff?->id,
                'start_at' => $start->utc(),
                'end_at' => CarbonImmutable::parse($slot['end_at'])->utc(),
                'duration_minutes' => $service->duration_minutes,
                'status' => 'confirmed',
                'booking_source' => $staff === null ? 'online' : 'manual',
                'notes' => $staff === null ? null : ($data['notes'] ?? null),
            ]);

            $appointment->statusHistory()->create([
                'new_status' => 'confirmed',
                'changed_by' => $staff?->id,
            ]);

            return $appointment;
        }, 3);
    }

    private function resolveOnlinePatient(array $data): Patient
    {
        $matches = Patient::query()
            ->whereNull('user_id')
            ->where('phone', $data['phone'])
            ->where('first_name', $data['first_name'])
            ->where('last_name', $data['last_name'])
            ->limit(2)
            ->get();

        if ($matches->count() === 1) {
            return $matches->first();
        }

        return Patient::create([
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'phone' => $data['phone'],
            'email' => $data['email'] ?? null,
        ]);
    }
    public function lockSchedule(): void
{
    $dentist = User::query()
        ->where('role', 'dentist')
        ->orderBy('id')
        ->lockForUpdate()
        ->first(['id']);

    abort_if($dentist === null, 503, 'La réservation est temporairement indisponible.');
}
}
