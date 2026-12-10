<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Services\AppointmentChangeService;

use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Models\AppointmentRequest;


class AppointmentRequestController extends Controller
{
    public function index(): JsonResponse
    {
        $requests = AppointmentRequest::query()
            ->where('status', 'pending')
            ->with([
                'appointment:id,reference,patient_id,service_id,start_at,status',
                'appointment.patient:id,first_name,last_name',
                'appointment.service:id,name',
            ])
            ->orderBy('id')
            ->paginate(20);

        return response()->json($requests);
    }

    public function update(
        Request $request,
        AppointmentRequest $appointmentRequest,
        BookingService $booking,
        AppointmentChangeService $changes,
    ): JsonResponse {
        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'start_at' => ['nullable', 'prohibited_unless:decision,approved', 'date_format:Y-m-d\TH:i:sP'],
        ]);

        $staffId = $request->user()->id;

        $resolved = DB::transaction(function () use (
            $appointmentRequest, $booking, $changes, $data, $staffId
        ): AppointmentRequest {
            $booking->lockSchedule();

            $appointment = Appointment::query()
                ->lockForUpdate()
                ->findOrFail($appointmentRequest->appointment_id);

            $change = $appointment->changeRequests()
                ->lockForUpdate()
                ->findOrFail($appointmentRequest->id);

            abort_unless($change->status === 'pending', 409, 'Cette demande a déjà été traitée.');

            if ($data['decision'] === 'approved') {
    if ($change->type === 'cancellation') {
        $changes->cancel($appointment, $staffId, 'Demande d’annulation approuvée.');
    } else {
        $start = isset($data['start_at'])
            ? CarbonImmutable::parse($data['start_at'])
            : $change->requested_start_at;

        if ($start === null) {
            throw ValidationException::withMessages([
                'start_at' => 'Choisissez un nouveau créneau.',
            ]);
        }

        $changes->reschedule($appointment, $start, $staffId);
    }
}

            $change->update([
                'status' => $data['decision'],
                'resolved_by' => $staffId,
                'resolved_at' => now('UTC'),
            ]);

            return $change;
        }, 3);

        return response()->json($resolved);
    }

    
}