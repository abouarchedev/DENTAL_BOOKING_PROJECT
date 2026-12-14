<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffAccountController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'role' => ['sometimes', 'required', Rule::in(['admin', 'dentist', 'secretary', 'patient'])],
            'search' => ['sometimes', 'required', 'string', 'max:100'],
        ]);

        $query = User::query()
            ->select(['id', 'name', 'email', 'role', 'is_active'])
            ->orderBy('name')
            ->orderBy('id');
        if (isset($filters['role'])) {
            $query->where('role', $filters['role']);
        }
        if (isset($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($query) => $query->whereLike('name', "%{$search}%")->orWhereLike('email', "%{$search}%"));
        }

        return response()->json($query->paginate(20));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        abort_if($user->role === 'admin', 403);
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $user->is_active = $data['is_active'];
        $user->save();

        return response()->json($user->only(['id', 'name', 'email', 'role', 'is_active']));
    }
}
