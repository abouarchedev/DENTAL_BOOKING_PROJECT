<?php

namespace App\Http\Controllers;

use App\Http\Requests\PatientRequest;
use App\Models\Patient;
use App\Support\PhoneNumber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $phone = $request->query('phone');

        if (is_string($phone)) {
            $request->merge(['phone' => PhoneNumber::normalize($phone)]);
        }

        $filters = $request->validate([
            'phone' => ['sometimes', 'required', 'string', PhoneNumber::RULE],
        ]);

        $query = Patient::query()->orderByDesc('id');
        if ($request->user()->role === 'dentist') {
            $query->whereHas('appointments', fn ($appointments) => $appointments->visibleTo($request->user()));
        }

        if (isset($filters['phone'])) {
            $query->where('phone', $filters['phone']);
        }

        return response()->json($query->paginate(20));
    }

    public function store(PatientRequest $request): JsonResponse
    {
        $patient = Patient::create($request->validated());

        return response()->json($patient, 201);
    }

    public function show(Request $request, Patient $patient): JsonResponse
    {
        if ($request->user()->role === 'dentist') {
            abort_unless($patient->appointments()->visibleTo($request->user())->exists(), 404);
        }

        return response()->json($patient);
    }

    public function update(PatientRequest $request, Patient $patient): JsonResponse
    {
        $patient->update($request->validated());

        return response()->json($patient);
    }
}
