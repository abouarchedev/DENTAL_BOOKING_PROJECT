<?php

namespace App\Http\Controllers;

use App\Http\Resources\AppointmentResource;
use App\Services\AppointmentChangeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Database\Eloquent\Builder;

class PatientAppointmentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $patient = $request->user()->patient()->firstOrFail();

        return AppointmentResource::collection(
            $patient->appointments()
                ->with(['service:id,name', 'dentist:id,name'])
                ->withExists([
                    'changeRequests as has_pending_change' => fn (Builder $query) => $query->where('status', 'pending'),
                ])
                ->latest('start_at')
                ->paginate(20),
        );
    }

    public function requestChange(Request $request, int $appointment, AppointmentChangeService $changes): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['cancellation', 'reschedule'])],
            'requested_start_at' => ['exclude_unless:type,reschedule', 'required', 'date_format:Y-m-d\TH:i:sP'],
        ]);
        $patient = $request->user()->patient()->firstOrFail();

        return response()->json($changes->submitRequest(
            fn () => $patient->appointments()->lockForUpdate()->find($appointment),
            $data['type'],
            $data,
        ), 201);
    }
}
