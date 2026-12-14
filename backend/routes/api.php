<?php

use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AvailabilityController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\PatientAppointmentController;
use App\Http\Controllers\PasswordController;
use App\Http\Controllers\StaffAccountController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ScheduleExceptionController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\WorkingHourController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AppointmentRequestController;
use App\Http\Controllers\StaffAppointmentController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\WaitingRoomController;
use App\Http\Controllers\DashboardController;


Route::get('/services', [ServiceController::class, 'index']);
Route::get('/dentists', function () {
    return response()->json(
        \App\Models\User::where('role', 'dentist')->where('is_active', true)
            ->orderBy('name')->orderBy('id')->get(['id', 'name']),
    );
})->middleware('throttle:60,1,public-dentists');
Route::get('/clinic/opening-hours', function () {
    return response()->json(
        \App\Models\WorkingHour::query()->orderBy('day_of_week')
            ->get(['day_of_week', 'start_time', 'end_time', 'is_closed']),
    );
})->middleware('throttle:60,1,public-opening-hours');
Route::get('/available-slots', [AvailabilityController::class, 'index']);

Route::post('/appointments', [AppointmentController::class, 'store'])
    ->middleware('throttle:10,1,public-booking');

Route::post('/appointments/lookup', [AppointmentController::class, 'lookup'])
    ->middleware('throttle:10,1,public-appointment-lookup');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

Route::post('/register', [AuthController::class, 'register'])
    ->middleware(['guest:web', 'throttle:5,1,patient-registration']);
Route::post('/forgot-password', [PasswordController::class, 'sendLink'])
    ->middleware('throttle:5,1,password-email');
Route::post('/reset-password', [PasswordController::class, 'reset'])
    ->middleware('throttle:5,1,password-reset');

    Route::post('/appointments/cancellation-request', [AppointmentController::class, 'requestCancellation'])
    ->middleware('throttle:10,1,public-appointment-requests');

Route::post('/appointments/reschedule-request', [AppointmentController::class, 'requestReschedule'])
    ->middleware('throttle:10,1,public-appointment-requests')
    ->name('appointment-requests.reschedule');

Route::middleware(['auth:sanctum', 'cache.headers:private;no_store'])->group(function () {
    Route::prefix('admin/users')->middleware('staff:admin')->group(function () {
        Route::get('/', [StaffAccountController::class, 'index']);
        Route::patch('/{user}', [StaffAccountController::class, 'update'])->whereNumber('user');
    });
    
    Route::get('/admin/calendar', [DashboardController::class, 'calendar'])
    ->middleware('staff:dentist,secretary,admin');

    Route::get('/admin/waiting-room', [WaitingRoomController::class, 'index'])
    ->middleware('staff:dentist,secretary,admin');

    Route::get('/admin/dashboard', [DashboardController::class, 'index'])
    ->middleware('staff:dentist,secretary,admin');

    Route::prefix('appointments/{appointment}')
    ->whereNumber('appointment')
    ->middleware('staff:dentist')
    ->group(function () {
        Route::patch('/start', [ConsultationController::class, 'start']);
        Route::patch('/complete', [ConsultationController::class, 'complete']);
        Route::patch('/no-show', [ConsultationController::class, 'noShow']);
    });

    Route::patch('/appointments/{appointment}/check-in', [StaffAppointmentController::class, 'checkIn'])
    ->whereNumber('appointment')
    ->middleware('staff:secretary,admin');

    Route::put('/appointments/{appointment}', [StaffAppointmentController::class, 'update'])
    ->whereNumber('appointment')
    ->middleware('staff:secretary,admin');

    Route::get('/appointments/{appointment}/available-slots', [StaffAppointmentController::class, 'availableSlots'])
        ->whereNumber('appointment')
        ->middleware('staff:secretary,admin');

Route::patch('/appointments/{appointment}/cancel', [StaffAppointmentController::class, 'cancel'])
    ->whereNumber('appointment')
    ->middleware('staff:secretary,admin');
    Route::get('/user', [AuthController::class, 'user']);
    Route::patch('/me/profile', [ProfileController::class, 'update']);
    Route::put('/me/password', [ProfileController::class, 'password'])->middleware('throttle:5,1,password-change');
    Route::get('/me/appointments', [PatientAppointmentController::class, 'index'])
        ->middleware('staff:patient');
    Route::post('/me/appointments/{appointment}/change-requests', [PatientAppointmentController::class, 'requestChange'])
        ->whereNumber('appointment')
        ->middleware(['staff:patient', 'throttle:10,1,patient-appointment-requests']);
    Route::prefix('admin/appointment-requests')
    ->middleware('staff:secretary,admin')
    ->group(function () {
        Route::get('/', [AppointmentRequestController::class, 'index']);
        Route::patch('/{appointmentRequest}', [AppointmentRequestController::class, 'update']);
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::post('/admin/appointments', [AppointmentController::class, 'storeManual'])
        ->middleware('staff:secretary,admin');

    Route::prefix('patients')->group(function () {
        Route::get('/', [PatientController::class, 'index'])
            ->middleware('staff:dentist,secretary,admin');

        Route::post('/', [PatientController::class, 'store'])
            ->middleware('staff:secretary,admin');

        Route::get('/{patient}', [PatientController::class, 'show'])
            ->middleware('staff:dentist,secretary,admin');

        Route::put('/{patient}', [PatientController::class, 'update'])
            ->middleware('staff:secretary,admin');
    });

    Route::prefix('admin/services')->middleware('staff:dentist,admin')->group(function () {
        Route::get('/', [ServiceController::class, 'adminIndex']);
        Route::post('/', [ServiceController::class, 'store']);
        Route::put('/{service}', [ServiceController::class, 'update']);
        Route::delete('/{service}', [ServiceController::class, 'destroy']);
    });

    Route::prefix('admin/working-hours')->middleware('staff:dentist,admin')->group(function () {
        Route::get('/', [WorkingHourController::class, 'index']);
        Route::put('/', [WorkingHourController::class, 'update']);
    });

    Route::prefix('admin/exceptions')->middleware('staff:dentist,admin')->group(function () {
        Route::get('/', [ScheduleExceptionController::class, 'index']);
        Route::post('/', [ScheduleExceptionController::class, 'store']);
        Route::put('/{scheduleException}', [ScheduleExceptionController::class, 'update']);
        Route::delete('/{scheduleException}', [ScheduleExceptionController::class, 'destroy']);
    });
    Route::get('/appointments', [AppointmentController::class, 'index'])
    ->middleware('staff:dentist,secretary,admin');

Route::get('/appointments/{appointment}', [AppointmentController::class, 'show'])
    ->whereNumber('appointment')
    ->middleware('staff:dentist,secretary,admin');
});
