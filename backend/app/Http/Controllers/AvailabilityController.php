<?php

namespace App\Http\Controllers;

use App\Models\Service;
use App\Models\User;
use App\Services\AvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AvailabilityController extends Controller
{
    public function index(Request $request, AvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'service_id' => ['required', 'integer', 'min:1'],
            'dentist_id' => ['nullable', 'integer', 'min:1'],
        ]);
        if (isset($data['dentist_id'])) {
            User::where('role', 'dentist')->where('is_active', true)->findOrFail($data['dentist_id']);
        }

        $service = Service::query()
            ->where('is_active', true)
            ->findOrFail($data['service_id']);

        return response()->json([
            'date' => $data['date'],
            'service_id' => $service->id,
            'slots' => $availability->forDate($data['date'], $service),
        ]);
    }
}
