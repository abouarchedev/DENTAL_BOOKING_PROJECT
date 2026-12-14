<?php

namespace App\Http\Controllers;

use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{   public function calendar(Request $request): JsonResponse
{
    $filters = $request->validate([
        'view' => ['sometimes', 'required', 'in:day,week'],
        'date' => ['sometimes', 'required', 'date_format:Y-m-d'],
    ]);

    $timezone = 'Africa/Casablanca';
    $view = $filters['view'] ?? 'day';
    $date = $filters['date'] ?? CarbonImmutable::now($timezone)->toDateString();
    $day = CarbonImmutable::parse($date, $timezone)->startOfDay();

    $start = $view === 'week'
        ? $day->startOfWeek(CarbonImmutable::MONDAY)
        : $day;

    $end = $start->addDays($view === 'week' ? 7 : 1);

    $appointmentsByDate = Appointment::query()
        ->visibleTo($request->user())
        ->where('start_at', '>=', $start->utc()->toDateTimeString())
        ->where('start_at', '<', $end->utc()->toDateTimeString())
        ->with(['patient:id,first_name,last_name,phone', 'service:id,name'])
        ->orderBy('start_at')
        ->orderBy('id')
        ->get()
        ->groupBy(fn (Appointment $appointment): string =>
            $appointment->start_at->setTimezone($timezone)->toDateString()
        );

    $days = [];

    for ($current = $start; $current->lt($end); $current = $current->addDay()) {
        $key = $current->toDateString();

        $days[] = [
            'date' => $key,
            'appointments' => AppointmentResource::collection(
                $appointmentsByDate->get($key, collect()),
            )->resolve($request),
        ];
    }

    return response()->json([
        'view' => $view,
        'start_date' => $start->toDateString(),
        'end_date' => $end->subDay()->toDateString(),
        'days' => $days,
    ]);
}
    public function index(Request $request): JsonResponse
    {
        $now = CarbonImmutable::now('Africa/Casablanca');
        $today = $now->startOfDay();
        $tomorrow = $today->addDay();

        $todayQuery = Appointment::query()
            ->visibleTo($request->user())
            ->where('start_at', '>=', $today->utc()->toDateTimeString())
            ->where('start_at', '<', $tomorrow->utc()->toDateTimeString());

        $counts = (clone $todayQuery)
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $relations = ['patient:id,first_name,last_name,phone', 'service:id,name'];

        $todayAppointments = (clone $todayQuery)
            ->with($relations)
            ->orderBy('start_at')
            ->orderBy('id')
            ->get();

        $upcoming = Appointment::query()
            ->visibleTo($request->user())
            ->where('status', 'confirmed')
            ->where('start_at', '>=', $now->utc()->toDateTimeString())
            ->with($relations)
            ->orderBy('start_at')
            ->orderBy('id')
            ->limit(5)
            ->get();

        $patientQuery = Patient::query();
        if ($request->user()->role === 'dentist') {
            $patientQuery->whereHas('appointments', fn ($appointments) => $appointments->visibleTo($request->user()));
        }
        $recentPatients = (clone $patientQuery)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get(['id', 'first_name', 'last_name', 'created_at']);

        return response()->json([
            'date' => $today->toDateString(),
            'stats' => [
                'appointments_today' => (int) $counts->sum(),
                'confirmed_today' => (int) ($counts['confirmed'] ?? 0),
                'completed_today' => (int) ($counts['completed'] ?? 0),
                'cancelled_today' => (int) ($counts['cancelled'] ?? 0),
                'no_show_today' => (int) ($counts['no_show'] ?? 0),
                'total_patients' => $patientQuery->count(),
                'total_dentists' => User::where('role', 'dentist')->where('is_active', true)->count(),
            ],
            'week_activity' => $this->weekActivity($today, $request->user()),
            'today_appointments' => AppointmentResource::collection($todayAppointments)->resolve($request),
            'upcoming_appointments' => AppointmentResource::collection($upcoming)->resolve($request),
            'recent_patients' => $recentPatients,
        ]);
    }

    private function weekActivity(CarbonImmutable $today, User $user): array
    {
        $start = $today->startOfWeek(CarbonImmutable::MONDAY);
        $end = $start->addDays(7);
        $query = Appointment::query()
            ->visibleTo($user)
            ->where('start_at', '>=', $start->utc()->toDateTimeString())
            ->where('start_at', '<', $end->utc()->toDateTimeString());

        $dates = [];
        for ($day = 0; $day < 7; $day++) {
            $date = $start->addDays($day);
            $dates[$day] = $date->toDateString();
            $query->selectRaw("COUNT(CASE WHEN start_at >= ? AND start_at < ? THEN 1 END) AS day_{$day}", [
                $date->utc()->toDateTimeString(),
                $date->addDay()->utc()->toDateTimeString(),
            ]);
        }

        $counts = $query->toBase()->first();

        $activity = [];
        foreach ($dates as $day => $date) {
            $activity[] = ['date' => $date, 'total' => (int) $counts->{"day_{$day}"}];
        }

        return $activity;
    }
}
