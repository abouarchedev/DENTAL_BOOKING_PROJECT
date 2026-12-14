<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:255']]);
        $user = $request->user();
        abort_unless($user->is_active, 403);
        $user->update($data);

        return response()->json($user->only(['id', 'name', 'email', 'role', 'is_active']));
    }

    public function password(Request $request): Response
    {
        abort_unless($request->user()->is_active, 403);
        abort_unless($request->hasSession(), 400, 'Session requise.');
        $data = $request->validate([
            'current_password' => ['required', 'current_password:web'],
            'password' => ['required', 'confirmed', 'different:current_password', Password::min(12), 'max:72'],
        ]);

        $user = $request->user();
        $user->password = $data['password'];
        $user->save();
        Auth::guard('web')->logoutOtherDevices($data['password']);
        $request->session()->regenerate();

        return response()->noContent();
    }
}
