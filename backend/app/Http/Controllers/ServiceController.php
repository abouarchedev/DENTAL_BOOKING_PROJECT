<?php

namespace App\Http\Controllers;

use App\Models\Service;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\ServiceRequest;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class ServiceController extends Controller
{
    public function index(): JsonResponse
    {
        $services = Service::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'category', 'description', 'duration_minutes', 'price']);

        return response()->json($services);
    }

    public function adminIndex(): JsonResponse
    {
        $services = Service::query()
            ->orderBy('name')
            ->get(['id', 'name', 'category', 'description', 'duration_minutes', 'price', 'is_active']);

        return response()->json($services);
    }
    public function store(ServiceRequest $request): JsonResponse
{
    $service = Service::create(
        $request->validated() + ['is_active' => true],
    );

    return response()->json($service, 201);
}

public function update(ServiceRequest $request, Service $service, BookingService $booking): JsonResponse
{
    $updated = DB::transaction(function () use ($request, $service, $booking): Service {
        $booking->lockSchedule();
        $locked = Service::query()->lockForUpdate()->findOrFail($service->id);
        $locked->update($request->validated());

        return $locked;
    }, 3);

    return response()->json($updated);
}

public function destroy(Service $service, BookingService $booking): Response
{
    DB::transaction(function () use ($service, $booking): void {
        $booking->lockSchedule();
        Service::query()->whereKey($service->id)->update(['is_active' => false]);
    }, 3);

    return response()->noContent();
}
}
