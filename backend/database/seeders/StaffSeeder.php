<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class StaffSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local')) {
            throw new RuntimeException('StaffSeeder is for local development only.');
        }

        $accounts = [
            'dentist' => ['Dentiste', 'dentist@example.test'],
            'secretary' => ['Secrétaire', 'secretary@example.test'],
        ];

        foreach ($accounts as $role => [$name, $email]) {
            if (User::where('email', $email)->exists()) {
                continue;
            }

            $password = $this->command->secret("Mot de passe pour {$email}");

            if (! is_string($password) || strlen($password) < 12) {
                throw new RuntimeException('Utilisez au moins 12 caractères.');
            }

            User::firstOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'password' => $password,
                    'role' => $role,
                    'is_active' => true,
                ],
            );
        }
    }
}