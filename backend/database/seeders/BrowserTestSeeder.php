<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\WorkingHour;
use Illuminate\Database\Seeder;
use RuntimeException;

class BrowserTestSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('testing') || config('database.default') !== 'sqlite') {
            throw new RuntimeException('Browser fixtures require an isolated SQLite test database.');
        }

        $this->call(DentalCareSeeder::class);

        for ($day = 1; $day <= 7; $day++) {
            WorkingHour::create([
                'day_of_week' => $day,
                'start_time' => '09:00',
                'end_time' => '17:00',
                'is_closed' => false,
            ]);
        }

        foreach (['dentist' => 'Dentiste Démo', 'secretary' => 'Accueil Démo', 'admin' => 'Admin Démo'] as $role => $name) {
            User::factory()->create([
                'name' => $name,
                'email' => $role.'@example.test',
                'password' => getenv('DENTAL_E2E_PASSWORD') ?: throw new RuntimeException('Missing fixture password.'),
                'role' => $role,
                'is_active' => true,
            ]);
        }
    }
}
