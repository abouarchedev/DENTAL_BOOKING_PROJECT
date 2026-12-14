<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ConsultationWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $dentist;
    private User $secretary;
    private Service $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse('2026-12-10 10:00', 'Africa/Casablanca'));
        $this->dentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $this->secretary = User::factory()->create(['role' => 'secretary', 'is_active' => true]);
        $this->service = Service::create(['name' => 'Consultation', 'duration_minutes' => 30, 'price' => 200, 'is_active' => true]);
    }

    public function test_check_in_start_and_finish_update_the_estimated_queue(): void
    {
        $first = $this->appointmentAt('2026-12-10 10:00', 30);
        $second = $this->appointmentAt('2026-12-10 10:30', 20);
        $third = $this->appointmentAt('2026-12-10 10:50', 30);
        $queue = '/api/admin/waiting-room';

        $this->getJson($queue)->assertUnauthorized();
        $this->actingAs($this->secretary, 'web');
        foreach ([$first, $second, $third] as $appointment) {
            $this->patchJson("/api/appointments/{$appointment->id}/check-in")->assertOk();
        }
        $this->patchJson("/api/appointments/{$first->id}/start")->assertForbidden();
        $this->getJson($queue)->assertOk()->assertJsonPath('waiting.0.estimated_wait_minutes', 0)
            ->assertJsonPath('waiting.2.estimated_wait_minutes', 50);

        $this->app['auth']->forgetGuards();
        $this->actingAs($this->dentist, 'web');
        $this->patchJson("/api/appointments/{$first->id}/complete")->assertConflict();
        $this->patchJson("/api/appointments/{$first->id}/start")->assertOk();
        $this->patchJson("/api/appointments/{$second->id}/start")->assertConflict();
        $this->travel(10)->minutes();
        $this->getJson($queue)->assertOk()
            ->assertJsonPath('in_consultation.id', $first->id)
            ->assertJsonPath('in_consultation.estimated_remaining_minutes', 20)
            ->assertJsonPath('waiting.0.estimated_wait_minutes', 20)
            ->assertJsonPath('waiting.1.estimated_wait_minutes', 40);

        $this->travel(21)->minutes();
        $this->getJson($queue)->assertOk()->assertJsonPath('waiting.0.estimated_wait_minutes', null);
        $this->patchJson("/api/appointments/{$first->id}/complete")->assertOk()->assertJsonPath('data.status', 'completed');
        $this->getJson($queue)->assertOk()->assertJsonPath('in_consultation', null)
            ->assertJsonPath('waiting.0.id', $second->id)->assertJsonPath('waiting.1.estimated_wait_minutes', 20);
        $this->assertDatabaseHas('appointment_status_history', [
            'appointment_id' => $first->id, 'new_status' => 'completed', 'changed_by' => $this->dentist->id,
        ]);
    }

    public function test_only_due_unchecked_appointments_can_be_marked_absent_and_old_arrivals_cannot_start(): void
    {
        $past = $this->appointmentAt('2026-12-10 09:00', 30);
        $future = $this->appointmentAt('2026-12-10 12:00', 30);
        $oldArrival = $this->appointmentAt('2026-12-09 16:00', 30);
        $oldArrival->checked_in_at = $oldArrival->start_at;
        $oldArrival->save();
        $this->actingAs($this->dentist, 'web');

        $this->patchJson("/api/appointments/{$future->id}/no-show")->assertConflict();
        $this->patchJson("/api/appointments/{$oldArrival->id}/no-show")->assertConflict();
        $this->patchJson("/api/appointments/{$oldArrival->id}/start")->assertConflict();
        $this->patchJson("/api/appointments/{$past->id}/no-show")->assertOk()->assertJsonPath('data.status', 'no_show');
        $this->assertDatabaseHas('appointment_status_history', [
            'appointment_id' => $past->id, 'new_status' => 'no_show', 'changed_by' => $this->dentist->id,
        ]);
    }

    public function test_dentists_cannot_read_or_change_each_others_appointments(): void
    {
        $mine = $this->appointmentAt('2026-12-10 09:00', 30);
        $unrelated = $this->appointmentAt('2026-12-10 09:30', 30);
        $otherDentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $unrelated->update(['dentist_id' => $otherDentist->id]);

        $this->actingAs($this->dentist, 'web');
        $this->getJson('/api/appointments')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id);
        $this->getJson("/api/appointments/{$unrelated->id}")->assertNotFound();
        $this->getJson("/api/patients/{$unrelated->patient_id}")->assertNotFound();
        $this->patchJson("/api/appointments/{$unrelated->id}/no-show")->assertNotFound();
        $this->getJson('/api/admin/dashboard')->assertOk()->assertJsonPath('stats.total_patients', 1);
    }

    private function appointmentAt(string $dateTime, int $duration): Appointment
    {
        $start = CarbonImmutable::parse($dateTime, 'Africa/Casablanca')->utc();
        $patient = Patient::create(['first_name' => 'Patient', 'last_name' => 'Test', 'phone' => '+212655432109']);
        return Appointment::create([
            'reference' => Str::random(32),
            'patient_id' => $patient->id,
            'service_id' => $this->service->id,
            'dentist_id' => $this->dentist->id,
            'start_at' => $start,
            'end_at' => $start->addMinutes($duration),
            'duration_minutes' => $duration,
            'status' => 'confirmed',
            'booking_source' => 'online',
        ]);
    }
}
