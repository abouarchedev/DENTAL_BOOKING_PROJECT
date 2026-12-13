<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\StoreManualAppointmentRequest;
use App\Http\Requests\LookupAppointmentRequest;
use App\Models\Appointment;
use App\Http\Requests\SubmitAppointmentChangeRequest;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Http\Resources\AppointmentResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use App\Support\PhoneNumber;


class AppointmentController extends Controller
{
    public function store(
        StoreAppointmentRequest $request,
        BookingService $booking,
    ): JsonResponse {
        $appointment = $booking->bookOnline($request->validated());

        return response()->json([
            'reference' => $appointment->reference,
            'status' => $appointment->status,
            'start_at' => $appointment->start_at
                ->setTimezone('Africa/Casablanca')->toIso8601String(),
            'end_at' => $appointment->end_at
                ->setTimezone('Africa/Casablanca')->toIso8601String(),
        ], 201);
    }
    public function storeManual(
    StoreManualAppointmentRequest $request,
    BookingService $booking,
): JsonResponse {
    $appointment = $booking->bookManual($request->validated(), $request->user());

    return response()->json([
        'id' => $appointment->id,
        'reference' => $appointment->reference,
        'patient_id' => $appointment->patient_id,
        'status' => $appointment->status,
        'booking_source' => $appointment->booking_source,
        'start_at' => $appointment->start_at
            ->setTimezone('Africa/Casablanca')->toIso8601String(),
        'end_at' => $appointment->end_at
            ->setTimezone('Africa/Casablanca')->toIso8601String(),
    ], 201);
}
    public function lookup(LookupAppointmentRequest $request): JsonResponse
{
    $data = $request->validated();
    $headers = ['Cache-Control' => 'private, no-store'];

    $appointment = $this->findPublicAppointment($data);

if ($appointment === null) {
    return response()->json([
        'message' => 'Rendez-vous introuvable.',
    ], 404, $headers);
}

$appointment->load('service:id,name');

    return response()->json([
        'reference' => $appointment->reference,
        'status' => $appointment->status,
        'service' => $appointment->service->name,
        'start_at' => $appointment->start_at
            ->setTimezone('Africa/Casablanca')->toIso8601String(),
        'end_at' => $appointment->end_at
            ->setTimezone('Africa/Casablanca')->toIso8601String(),
    ], 200, $headers);
}
    public function requestCancellation(SubmitAppointmentChangeRequest $request): JsonResponse
{
    return $this->submitChangeRequest($request->validated(), 'cancellation');
}

public function requestReschedule(SubmitAppointmentChangeRequest $request): JsonResponse
{
    return $this->submitChangeRequest($request->validated(), 'reschedule');
}

private function submitChangeRequest(array $data, string $type): JsonResponse
{
    $requestedStart = isset($data['requested_start_at'])
        ? CarbonImmutable::parse($data['requested_start_at'])->utc()
        : null;

    return DB::transaction(function () use ($data, $type, $requestedStart): JsonResponse {
        $appointment = $this->findPublicAppointment($data, lock: true);
        $headers = ['Cache-Control' => 'private, no-store'];

        if ($appointment === null) {
            return response()->json([
                'message' => 'Rendez-vous introuvable.',
            ], 404, $headers);
        }

        $now = CarbonImmutable::now('UTC');

        if ($appointment->status !== 'confirmed' || $appointment->start_at->lte($now)) {
            return response()->json([
                'message' => 'Ce rendez-vous ne peut plus faire l’objet d’une demande.',
            ], 409, $headers);
        }

        if ($requestedStart?->lte($now)) {
            throw ValidationException::withMessages([
                'requested_start_at' => 'La date proposée doit être dans le futur.',
            ]);
        }

        if ($appointment->changeRequests()->where('status', 'pending')->exists()) {
            return response()->json([
                'message' => 'Une demande est déjà en cours pour ce rendez-vous.',
            ], 409, $headers);
        }

        $changeRequest = $appointment->changeRequests()->create([
            'type' => $type,
            'status' => 'pending',
            'requested_start_at' => $requestedStart,
            'reason' => $data['reason'] ?? null,
        ]);

        return response()->json([
            'type' => $changeRequest->type,
            'status' => $changeRequest->status,
        ], 201, $headers);
    }, 3);
}

private function findPublicAppointment(array $data, bool $lock = false): ?Appointment
{
    $query = Appointment::query()
        ->where('reference', $data['reference'])
        ->whereHas('patient', fn ($query) => $query->where('phone', $data['phone']));

    if ($lock) {
        $query->lockForUpdate();
    }

    $appointment = $query->first();

    if ($appointment === null || ! hash_equals($appointment->reference, $data['reference'])) {
        return null;
    }

    return $appointment;
}
    public function index(Request $request): AnonymousResourceCollection
{
    $filters = $request->validate([
        'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
        'status' => ['sometimes', 'required', 'in:confirmed,cancelled,completed,no_show'],
        'search' => ['sometimes', 'required', 'string', 'max:100'],
    ]);

    $query = Appointment::query()
        ->with(['patient:id,first_name,last_name,phone', 'service:id,name'])
        ->orderBy('start_at')
        ->orderBy('id');

    if (isset($filters['date'])) {
        $day = CarbonImmutable::parse($filters['date'], 'Africa/Casablanca')->startOfDay();

        $query->where('start_at', '>=', $day->utc()->toDateTimeString())
            ->where('start_at', '<', $day->addDay()->utc()->toDateTimeString());
    }

    if (isset($filters['status'])) {
        $query->where('status', $filters['status']);
    }

    if (isset($filters['search'])) {
        $search = $filters['search'];
        $pattern = static fn (string $text): string => '%'.strtr($text, ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
        $terms = preg_split('/\s+/u', $search, -1, PREG_SPLIT_NO_EMPTY);

        $query->where(function ($matches) use ($search, $terms, $pattern): void {
            $matches->whereHas('patient', function ($patient) use ($search, $terms, $pattern): void {
                $patient->where(function ($name) use ($terms, $pattern): void {
                    foreach ($terms as $term) {
                        $name->where(fn ($part) => $part
                            ->whereRaw("first_name LIKE ? ESCAPE '!'", [$pattern($term)])
                            ->orWhereRaw("last_name LIKE ? ESCAPE '!'", [$pattern($term)]));
                    }
                })->orWhereRaw("phone LIKE ? ESCAPE '!'", [$pattern($search)]);
                $normalized = PhoneNumber::normalize($search);
                if ($normalized !== $search && str_starts_with($normalized, '+')) {
                    $patient->orWhere('phone', $normalized);
                }
            })->orWhereHas('service', fn ($service) => $service->whereRaw("name LIKE ? ESCAPE '!'", [$pattern($search)]));
        });
    }

    return AppointmentResource::collection(
        $query->paginate(20)->appends($filters),
    );
}

public function show(Appointment $appointment): AppointmentResource
{
    $appointment->load([
        'patient:id,first_name,last_name,phone',
        'service:id,name',
        'statusHistory' => fn ($query) => $query->orderBy('id'),
    ]);

    return new AppointmentResource($appointment);
}
}
