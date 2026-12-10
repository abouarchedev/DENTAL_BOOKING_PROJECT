<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Service;
use App\Models\User;
use App\Models\WorkingHour;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppointmentChangesTest extends TestCase
{
    use RefreshDatabase;

    private const DATE = '2026-12-12';
    private const PHONE = '+212655432109';
    private User $dentist;
    private User $secretary;
    private Service $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(CarbonImmutable::parse('2026-12-10 08:00', 'Africa/Casablanca'));
        $this->dentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $this->secretary = User::factory()->create(['role' => 'secretary', 'is_active' => true]);
        $this->service = Service::create([
            'name' => 'Consultation', 'duration_minutes' => 30, 'price' => 200, 'is_active' => true,
        ]);
        WorkingHour::create([
            'day_of_week' => 6, 'start_time' => '09:00', 'end_time' => '13:00', 'is_closed' => false,
        ]);
    }

    public function test_secretary_can_move_an_appointment_without_changing_its_duration(): void
    {
        $appointment = $this->bookAt('09:30');
        $this->bookAt('10:00');
        $this->service->update(['duration_minutes' => 60, 'is_active' => false]);
        $slotsUrl = "/api/appointments/{$appointment->id}/available-slots?date=".self::DATE;

        $this->getJson($slotsUrl)->assertUnauthorized();
        $this->actingAs($this->dentist, 'web')->getJson($slotsUrl)->assertForbidden();
        $this->putJson("/api/appointments/{$appointment->id}", ['start_at' => $this->time('09:15')])->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->actingAs($this->secretary, 'web');
        $this->getJson($slotsUrl)->assertOk()
            ->assertJsonFragment(['start_at' => $this->time('09:15'), 'end_at' => $this->time('09:45')])
            ->assertJsonMissing(['start_at' => $this->time('09:30')])
            ->assertJsonMissing(['start_at' => $this->time('10:00')]);
        $this->putJson("/api/appointments/{$appointment->id}", ['start_at' => $this->time('10:00')])->assertConflict();
        $this->putJson("/api/appointments/{$appointment->id}", ['start_at' => $this->time('09:15')])
            ->assertOk()->assertJsonPath('data.start_at', $this->time('09:15'))->assertJsonPath('data.duration_minutes', 30);
        $this->assertDatabaseHas('appointment_status_history', [
            'appointment_id' => $appointment->id, 'changed_by' => $this->secretary->id, 'new_status' => 'confirmed',
        ]);
    }

    public function test_secretary_can_select_an_alternative_slot_for_a_pending_request(): void
    {
        $appointment = $this->bookAt('09:00');
        $this->bookAt('10:00');
        $this->postJson('/api/appointments/reschedule-request', [
            'reference' => $appointment->reference, 'phone' => self::PHONE, 'requested_start_at' => $this->time('10:00'),
        ])->assertCreated();
        $change = $appointment->changeRequests()->firstOrFail();
        $endpoint = "/api/admin/appointment-requests/{$change->id}";

        $this->actingAs($this->dentist, 'web')->getJson('/api/admin/appointment-requests')->assertForbidden();
        $this->patchJson($endpoint, ['decision' => 'approved'])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->secretary, 'web')->getJson('/api/admin/appointment-requests')->assertOk()
            ->assertJsonPath('data.0.id', $change->id);
        $this->putJson("/api/appointments/{$appointment->id}", ['start_at' => $this->time('10:30')])->assertConflict();
        $this->patchJson($endpoint, ['decision' => 'approved'])->assertConflict();
        $this->assertSame('pending', $change->fresh()->status);
        $this->patchJson($endpoint, ['decision' => 'approved', 'start_at' => $this->time('10:30')])
            ->assertOk()->assertJsonPath('status', 'approved');
        $this->assertTrue($appointment->fresh()->start_at->eq(CarbonImmutable::parse($this->time('10:30'))));
        $this->patchJson($endpoint, ['decision' => 'rejected'])->assertConflict();
        $this->getJson('/api/admin/appointment-requests')->assertOk()->assertJsonPath('total', 0);
    }

    public function test_rejecting_cancellation_keeps_the_appointment_and_approval_releases_the_slot(): void
    {
        $appointment = $this->bookAt('09:30');
        $payload = ['reference' => $appointment->reference, 'phone' => self::PHONE];
        $this->postJson('/api/appointments/cancellation-request', $payload)->assertCreated();
        $this->actingAs($this->secretary, 'web');
        $rejected = $appointment->changeRequests()->sole();
        $this->patchJson("/api/admin/appointment-requests/{$rejected->id}", ['decision' => 'rejected'])
            ->assertOk()->assertJsonPath('status', 'rejected');
        $this->assertSame('confirmed', $appointment->fresh()->status);

        $this->postJson('/api/appointments/cancellation-request', $payload)->assertCreated();
        $approved = $appointment->changeRequests()->where('status', 'pending')->sole();
        $this->patchJson("/api/admin/appointment-requests/{$approved->id}", ['decision' => 'approved'])
            ->assertOk()->assertJsonPath('status', 'approved');
        $this->assertSame('cancelled', $appointment->fresh()->status);
        $this->getJson('/api/available-slots?service_id='.$this->service->id.'&date='.self::DATE)
            ->assertOk()->assertJsonFragment(['start_at' => $this->time('09:30')]);
    }

    private function bookAt(string $time): Appointment
    {
        $reference = $this->postJson('/api/appointments', [
            'service_id' => $this->service->id,
            'first_name' => 'Patient',
            'last_name' => 'Test',
            'phone' => self::PHONE,
            'start_at' => $this->time($time),
        ])->assertCreated()->json('reference');

        return Appointment::where('reference', $reference)->sole();
    }

    private function time(string $time): string
    {
        return CarbonImmutable::parse(self::DATE." $time", 'Africa/Casablanca')->toIso8601String();
    }
}
