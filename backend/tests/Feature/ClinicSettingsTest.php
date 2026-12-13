<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\ScheduleException;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClinicSettingsTest extends TestCase
{
    use RefreshDatabase;

    private const SATURDAY = '2026-12-12';
    private User $dentist;
    private User $secretary;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse('2026-12-10 08:00', 'Africa/Casablanca'));
        $this->dentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $this->secretary = User::factory()->create(['role' => 'secretary', 'is_active' => true]);
    }

    public function test_only_dentist_can_change_catalogue_or_schedule_and_inactive_services_are_hidden(): void
    {
        $exception = ScheduleException::create(['exception_date' => '2026-12-13', 'is_closed' => true]);
        $this->actingAs($this->secretary, 'web');
        $this->postJson('/api/admin/services')->assertForbidden();
        $this->putJson('/api/admin/working-hours')->assertForbidden();
        $this->postJson('/api/admin/exceptions')->assertForbidden();
        $this->putJson("/api/admin/exceptions/{$exception->id}")->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->actingAs($this->dentist, 'web');
        $service = $this->createService();
        $this->putJson('/api/admin/working-hours', $this->hours())->assertOk();
        $appointment = $this->book($service, '09:00');

        $this->putJson("/api/admin/services/{$service}", [
            'name' => 'Consultation longue', 'duration_minutes' => 45, 'price' => 280.5, 'is_active' => false,
        ])->assertOk()->assertJsonPath('price', '280.50');
        $this->getJson('/api/services')->assertOk()->assertExactJson([]);
        $this->getJson($this->slotsUrl($service))->assertNotFound();
        $this->assertSame(30, $appointment->fresh()->duration_minutes);

        $this->putJson("/api/admin/services/{$service}", [
            'name' => 'Consultation longue', 'duration_minutes' => 45, 'price' => 280.5, 'is_active' => true,
        ])->assertOk();
        $this->getJson($this->slotsUrl($service))->assertOk()
            ->assertJsonFragment(['start_at' => $this->time('09:30'), 'end_at' => $this->time('10:15')]);
    }

    public function test_weekly_breaks_change_availability_and_conflicting_save_rolls_back(): void
    {
        $this->actingAs($this->dentist, 'web');
        $service = $this->createService();
        $pause = ['start_time' => '11:00:00', 'end_time' => '11:30:00'];
        $this->putJson('/api/admin/working-hours', $this->hours([$pause]))->assertOk();
        $this->getJson($this->slotsUrl($service))->assertOk()->assertJsonMissing(['start_at' => $this->time('11:00')]);
        $this->book($service, '10:00');
        $this->putJson('/api/admin/working-hours', $this->hours([
            ['start_time' => '10:15:00', 'end_time' => '10:45:00'],
        ]))->assertConflict();
        $this->getJson('/api/admin/working-hours')->assertOk()->assertJsonPath('0.breaks.0.start_time', $pause['start_time']);
        $this->getJson($this->slotsUrl($service))->assertOk()->assertJsonMissing(['start_at' => $this->time('11:00')]);
    }

    public function test_removing_a_service_keeps_existing_appointments(): void
    {
        $this->actingAs($this->dentist, 'web');
        $service = $this->createService();
        $url = "/api/admin/services/{$service}";
        $this->putJson('/api/admin/working-hours', $this->hours())->assertOk();
        $appointment = $this->book($service, '09:00');

        $this->app['auth']->forgetGuards();
        $this->actingAs($this->secretary, 'web');
        $this->deleteJson($url)->assertForbidden();
        $this->getJson('/api/services')->assertJsonPath('0.id', $service);

        $this->app['auth']->forgetGuards();
        $this->actingAs($this->dentist, 'web');
        $this->deleteJson($url)->assertNoContent();
        $this->getJson('/api/services')->assertExactJson([]);
        $this->getJson('/api/admin/services')->assertJsonPath('0.is_active', false);
        $this->assertDatabaseHas('appointments', ['id' => $appointment->id, 'service_id' => $service, 'status' => 'confirmed']);
    }

    public function test_dashboard_counts_the_casablanca_week_including_empty_days(): void
    {
        $this->actingAs($this->dentist, 'web');
        $service = $this->createService();
        $this->putJson('/api/admin/working-hours', $this->hours())->assertOk();
        $appointment = $this->book($service, '09:00');
        $nextWeek = $appointment->replicate(['reference']);
        $nextWeek->reference = 'outside-dashboard-week';
        $nextWeek->start_at = $appointment->start_at->addWeek();
        $nextWeek->end_at = $appointment->end_at->addWeek();
        $nextWeek->save();

        $this->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('stats.appointments_today', 0)
            ->assertJsonCount(7, 'week_activity')
            ->assertJsonPath('week_activity.0', ['date' => '2026-12-07', 'total' => 0])
            ->assertJsonPath('week_activity.5', ['date' => self::SATURDAY, 'total' => 1])
            ->assertJsonPath('week_activity.6', ['date' => '2026-12-13', 'total' => 0]);
    }

    public function test_exception_edits_validate_both_dates_and_keep_confirmed_bookings(): void
    {
        $this->actingAs($this->dentist, 'web');
        $service = $this->createService();
        $this->putJson('/api/admin/working-hours', $this->hours())->assertOk();
        $exception = $this->postJson('/api/admin/exceptions', [
            'exception_date' => self::SATURDAY, 'is_closed' => true, 'reason' => 'Fermeture',
        ])->assertCreated()->json('id');
        $this->getJson($this->slotsUrl($service))->assertOk()->assertJsonPath('slots', []);

        $specialHours = ['is_closed' => false, 'start_time' => '08:00:00', 'end_time' => '12:00:00'];
        $url = "/api/admin/exceptions/{$exception}";
        $this->putJson($url, ['exception_date' => self::SATURDAY] + $specialHours)
            ->assertOk()->assertJsonPath('reason', null);
        $this->getJson($this->slotsUrl($service))->assertOk()->assertJsonPath('slots.0.start_at', $this->time('08:00'));
        $appointment = $this->book($service, '08:00');

        $this->putJson($url, ['exception_date' => '2026-12-13'] + $specialHours)->assertConflict();
        $this->deleteJson($url)->assertConflict();
        $this->assertDatabaseHas('schedule_exceptions', ['id' => $exception, 'exception_date' => self::SATURDAY]);
        $appointment->update(['status' => 'cancelled']);
        $this->deleteJson($url)->assertNoContent();
        $this->getJson($this->slotsUrl($service))->assertOk()->assertJsonPath('slots.0.start_at', $this->time('09:00'));
    }

    private function createService(): int
    {
        return $this->postJson('/api/admin/services', [
            'name' => 'Consultation', 'duration_minutes' => 30, 'price' => 200,
        ])->assertCreated()->json('id');
    }

    private function hours(array $breaks = []): array
    {
        return ['day_of_week' => 6, 'is_closed' => false, 'start_time' => '09:00:00', 'end_time' => '13:00:00', 'breaks' => $breaks];
    }

    private function book(int $service, string $time): Appointment
    {
        $reference = $this->postJson('/api/appointments', [
            'service_id' => $service, 'first_name' => 'Patient', 'last_name' => 'Test',
            'phone' => '+212655432109', 'start_at' => $this->time($time),
        ])->assertCreated()->json('reference');

        return Appointment::where('reference', $reference)->sole();
    }

    private function slotsUrl(int $service): string
    {
        return "/api/available-slots?service_id={$service}&date=".self::SATURDAY;
    }

    private function time(string $time): string
    {
        return CarbonImmutable::parse(self::SATURDAY." $time", 'Africa/Casablanca')->toIso8601String();
    }
}
