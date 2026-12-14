<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAppointmentRequest;
use App\Services\BookingService;
use App\Services\AppointmentChangeService;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\StoreManualAppointmentRequest;
use App\Http\Requests\LookupAppointmentRequest;
use App\Models\Appointment;
use App\Http\Requests\SubmitAppointmentChangeRequest;
use Carbon\CarbonImmutable;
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
        $user = $request->user();
        $patient = $user?->role === 'patient' && $user->is_active
            ? $user->patient()->firstOrFail()
            : null;
        $appointment = $booking->bookOnline($request->validated(), $patient);
        $appointment->load('dentist:id,name');

        return response()->json([
            'reference' => $appointment->reference,
            'status' => $appointment->status,
            'dentist' => $appointment->dentist->only(['id', 'name']),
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
    public function requestCancellation(SubmitAppointmentChangeRequest $request, AppointmentChangeService $changes): JsonResponse
    {
        return $this->submitChangeRequest($request->validated(), 'cancellation', $changes);
    }

    public function requestReschedule(SubmitAppointmentChangeRequest $request, AppointmentChangeService $changes): JsonResponse
    {
        return $this->submitChangeRequest($request->validated(), 'reschedule', $changes);
    }

    private function submitChangeRequest(array $data, string $type, AppointmentChangeService $changes): JsonResponse
    {
        $headers = ['Cache-Control' => 'private, no-store'];

        try {
            $result = $changes->submitRequest(
                fn () => $this->findPublicAppointment($data, lock: true),
                $type,
                $data,
            );
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $exception) {
            return response()->json(['message' => $exception->getMessage()], $exception->getStatusCode(), $headers);
        }

        return response()->json($result, 201, $headers);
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
        ->visibleTo($request->user())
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

public function show(Request $request, Appointment $appointment): AppointmentResource
{
    abort_unless(Appointment::visibleTo($request->user())->whereKey($appointment->id)->exists(), 404);
    $appointment->load([
        'patient:id,first_name,last_name,phone',
        'service:id,name',
        'statusHistory' => fn ($query) => $query->orderBy('id'),
    ]);

    return new AppointmentResource($appointment);
}
}
