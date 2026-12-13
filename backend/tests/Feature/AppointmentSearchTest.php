<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_filters_all_appointments_before_pagination(): void
    {
        $staff = User::factory()->create(['role' => 'secretary', 'is_active' => true]);
        $service = Service::create(['name' => 'Consultation', 'duration_minutes' => 30, 'price' => 200, 'is_active' => true]);
        $other = Patient::create(['first_name' => 'Other', 'last_name' => 'Patient', 'phone' => '+212655432100']);
        $match = Patient::create(['first_name' => 'Salma', 'last_name' => 'Patient', 'phone' => '+212655432109']);

        foreach (range(1, 21) as $index) {
            Appointment::create([
                'reference' => str_pad((string) $index, 32, '0', STR_PAD_LEFT),
                'patient_id' => $index === 21 ? $match->id : $other->id,
                'service_id' => $service->id,
                'start_at' => $index === 21 ? '2026-12-13 10:00:00' : '2026-12-12 10:00:00',
                'end_at' => $index === 21 ? '2026-12-13 10:30:00' : '2026-12-12 10:30:00',
                'duration_minutes' => 30,
                'status' => 'confirmed',
                'booking_source' => 'manual',
            ]);
        }

        $this->actingAs($staff, 'web');
        $this->getJson('/api/appointments')->assertOk()->assertJsonCount(20, 'data')
            ->assertJsonMissing(['first_name' => 'Salma']);
        $this->getJson('/api/appointments?search=Salma%20Patient')->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.patient.id', $match->id);
        $this->getJson('/api/appointments?search=06%2055%2043%2021%2009')->assertOk()
            ->assertJsonPath('data.0.patient.id', $match->id);
        $this->getJson('/api/appointments?search=Salma&date=2026-12-12')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson('/api/appointments?search=%25')->assertOk()->assertJsonPath('meta.total', 0);
    }
}
