<?php

use Illuminate\Foundation\Inspiring;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;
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
