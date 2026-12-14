<?php

use Illuminate\Foundation\Inspiring;
use App\Models\User;
use App\Models\Appointment;
use App\Services\BookingService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('dental:create-admin {email} {name}', function (): int {
    $password = $this->secret('Mot de passe (12 caractères minimum)');
    $data = Validator::make([
        'email' => Str::lower(trim($this->argument('email'))),
        'name' => $this->argument('name'),
        'password' => $password,
    ], [
        'email' => ['required', 'email', 'max:255', 'unique:users,email'],
        'name' => ['required', 'string', 'max:255'],
        'password' => ['required', Password::min(12), 'max:72'],
    ])->validate();

    $user = new User($data);
    $user->role = 'admin';
    $user->is_active = true;
    $user->save();
    $this->info('Compte administrateur créé.');

    return 0;
})->purpose('Provision an administrator from a trusted server shell');

Artisan::command('dental:assign-legacy-appointment {appointment} {dentist}', function (BookingService $booking): int {
    DB::transaction(function () use ($booking): void {
        $booking->lockSchedule();
        $dentist = User::where('role', 'dentist')->where('is_active', true)->findOrFail($this->argument('dentist'));
        $appointment = Appointment::whereNull('dentist_id')->lockForUpdate()->findOrFail($this->argument('appointment'));
        $appointment->dentist()->associate($dentist);
        $appointment->save();
    }, 3);

    $this->info('Dentiste associé au rendez-vous.');

    return 0;
})->purpose('Assign a verified dentist to an unassigned legacy appointment');
