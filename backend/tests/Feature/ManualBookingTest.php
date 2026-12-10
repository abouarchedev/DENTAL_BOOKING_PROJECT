<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use App\Models\WorkingHour;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ManualBookingTest extends TestCase
{
    use RefreshDatabase;

    public function test_availability_preserves_slot_boundaries_across_overlapping_blocks(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-10 08:00', 'Africa/Casablanca'));
        $date = '2026-12-12';
        $service = Service::create([
            'name' => 'Consultation',
            'duration_minutes' => 30,
            'price' => 200,
            'is_active' => true,
        ]);
        $patient = Patient::create(['first_name' => 'Samira', 'last_name' => 'Test', 'phone' => '+212612345678']);
        $hours = WorkingHour::create(['day_of_week' => 6, 'start_time' => '09:00', 'end_time' => '13:00', 'is_closed' => false]);
        $hours->breaks()->create(['start_time' => '10:00', 'end_time' => '10:30']);

        foreach ([
            ['confirmed', '09:30', '10:15'],
            ['cancelled', '11:00', '11:30'],
            ['completed', '11:30', '12:00'],
        ] as [$status, $start, $end]) {
            Appointment::create([
                'reference' => Str::random(32),
                'patient_id' => $patient->id,
                'service_id' => $service->id,
                'start_at' => CarbonImmutable::parse("$date $start", 'Africa/Casablanca')->utc(),
                'end_at' => CarbonImmutable::parse("$date $end", 'Africa/Casablanca')->utc(),
                'duration_minutes' => 30,
                'status' => $status,
                'booking_source' => 'online',
            ]);
        }

        $slots = $this->getJson("/api/available-slots?service_id={$service->id}&date={$date}")
            ->assertOk()
            ->json('slots');

        $this->assertSame(
            ['09:00', '10:30', '10:45', '11:00', '12:00', '12:15', '12:30'],
            array_map(fn (array $slot): string => CarbonImmutable::parse($slot['start_at'])->format('H:i'), $slots),
        );
    }

    public function test_secretary_can_create_a_patient_and_book_an_available_slot_once(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-10 08:00', 'Africa/Casablanca'));
        User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $secretary = User::factory()->create(['role' => 'secretary', 'is_active' => true]);
        $service = Service::create([
            'name' => 'Consultation',
            'duration_minutes' => 30,
            'price' => 200,
            'is_active' => true,
        ]);
        $date = '2026-12-12';
        WorkingHour::create([
            'day_of_week' => 6,
            'start_time' => '09:00',
            'end_time' => '10:00',
            'is_closed' => false,
        ]);
        $this->actingAs($secretary, 'web');

        $patientId = $this->postJson('/api/patients', [
            'first_name' => 'Samira',
            'last_name' => 'Test',
            'phone' => '06 12 34 56 78',
        ])->assertCreated()->json('id');

        $this->getJson('/api/patients?phone=%2B212612345678')
            ->assertOk()
            ->assertJsonPath('data.0.id', $patientId);

        $slotsUrl = "/api/available-slots?service_id={$service->id}&date={$date}";
        $start = $this->getJson($slotsUrl)->assertOk()->json('slots.0.start_at');
        $payload = [
            'patient_id' => $patientId,
            'service_id' => $service->id,
            'start_at' => $start,
            'notes' => 'Réservation par téléphone',
        ];

        $created = $this->postJson('/api/admin/appointments', $payload)
            ->assertCreated()
            ->assertJsonPath('status', 'confirmed')
            ->assertJsonPath('booking_source', 'manual');

        $this->assertDatabaseHas('appointments', [
            'id' => $created->json('id'),
            'created_by' => $secretary->id,
            'notes' => $payload['notes'],
        ]);
        $this->assertDatabaseHas('appointment_status_history', [
            'appointment_id' => $created->json('id'),
            'new_status' => 'confirmed',
            'changed_by' => $secretary->id,
        ]);

        $this->getJson($slotsUrl)->assertOk()->assertJsonMissing(['start_at' => $start]);
        $this->postJson('/api/admin/appointments', $payload)->assertConflict();
        $this->assertDatabaseCount('appointments', 1);
        $this->assertDatabaseCount('appointment_status_history', 1);
    }

    public function test_manual_booking_requires_an_active_secretary(): void
    {
        $this->postJson('/api/admin/appointments')->assertUnauthorized();

        $dentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $this->actingAs($dentist, 'web')->postJson('/api/admin/appointments')->assertForbidden();

        $inactiveSecretary = User::factory()->create(['role' => 'secretary', 'is_active' => false]);
        $this->actingAs($inactiveSecretary, 'web')->postJson('/api/admin/appointments')->assertForbidden();
        $this->assertDatabaseCount('appointments', 0);
    }
}
