<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Service;
use App\Models\User;
use App\Models\WorkingHour;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class BookingConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    protected function beforeRefreshingDatabase(): void
    {
        if (config('database.default') !== 'mysql' || getenv('DENTAL_CONCURRENCY_TEST') !== '1') {
            $this->markTestSkipped('Requires the opt-in disposable MySQL integration database.');
        }

        $this->assertTrue(app()->environment('testing'));
        $this->assertContains(DB::connection()->getDatabaseName(), ['dental_testing', 'dental_rebuild_tests']);
    }

    public function test_two_database_connections_cannot_reserve_the_same_slot(): void
    {
        User::factory()->create(['role' => 'dentist', 'is_active' => true]);
        $service = Service::create(['name' => 'Consultation Démo', 'duration_minutes' => 30, 'price' => 200, 'is_active' => true]);
        $start = CarbonImmutable::now('Africa/Casablanca')->addDays(2)->setTime(9, 0);
        WorkingHour::create([
            'day_of_week' => $start->dayOfWeekIso,
            'start_time' => '09:00',
            'end_time' => '10:00',
            'is_closed' => false,
        ]);

        $command = [PHP_BINARY, base_path('tests/Fixtures/book-slot.php'), (string) $service->id, $start->toIso8601String()];
        $workers = [new Process($command, base_path()), new Process($command, base_path())];

        try {
            DB::transaction(function () use ($workers): void {
                app(BookingService::class)->lockSchedule();
                foreach ($workers as $worker) {
                    $worker->start();
                }
                foreach ($workers as $worker) {
                    $this->assertTrue($worker->waitUntil(fn ($type, $output) => str_contains($output, 'ready')));
                    $this->assertTrue($worker->isRunning());
                }
            });

            $statuses = [];
            foreach ($workers as $worker) {
                $this->assertSame(0, $worker->wait(), $worker->getErrorOutput());
                $statuses[] = (int) trim(str_replace('ready', '', $worker->getOutput()));
            }
            sort($statuses);
            $this->assertSame([201, 409], $statuses);
            $this->assertSame(1, Appointment::count());
        } finally {
            foreach ($workers as $worker) {
                $worker->stop();
            }
        }
    }
}
