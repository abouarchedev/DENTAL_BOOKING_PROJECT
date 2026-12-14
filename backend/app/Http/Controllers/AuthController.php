<?php

namespace App\Http\Controllers;

use App\Http\Requests\RegisterPatientRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterPatientRequest $request): JsonResponse
    {
        abort_unless($request->hasSession(), 400, 'Session requise.');
        $data = $request->validated();

        try {
            $user = DB::transaction(function () use ($data): User {
                $user = new User([
                    'name' => $data['first_name'].' '.$data['last_name'],
                    'email' => $data['email'],
                    'password' => $data['password'],
                ]);
                $user->role = 'patient';
                $user->is_active = true;
                $user->save();

                $user->patient()->create([
                    'first_name' => $data['first_name'],
                    'last_name' => $data['last_name'],
                    'phone' => $data['phone'],
                    'email' => $data['email'],
                ]);

                return $user;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'Cette adresse est déjà utilisée.']);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return $this->user($request)->setStatusCode(201);
    }

    public function login(Request $request): JsonResponse
    {
        abort_unless($request->hasSession(), 400, 'Session requise.');

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $credentials['is_active'] = true;

        if (! Auth::guard('web')->attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => 'Identifiants invalides.',
            ]);
        }

        $request->session()->regenerate();

        return $this->user($request);
    }

    public function user(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->is_active, 403);

        return response()->json(
            $user->only(['id', 'name', 'email', 'role', 'is_active']),
            headers: ['Cache-Control' => 'private, no-store'],
        );
    }

    public function logout(Request $request): Response
    {
        abort_unless($request->hasSession(), 400, 'Session requise.');

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
