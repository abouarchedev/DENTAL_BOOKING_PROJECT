<?php

use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AvailabilityController;
use App\Http\Controllers\PatientController;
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
Route::get('/available-slots', [AvailabilityController::class, 'index']);

Route::post('/appointments', [AppointmentController::class, 'store'])
    ->middleware('throttle:10,1,public-booking');

Route::post('/appointments/lookup', [AppointmentController::class, 'lookup'])
    ->middleware('throttle:10,1,public-appointment-lookup');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

    Route::post('/appointments/cancellation-request', [AppointmentController::class, 'requestCancellation'])
    ->middleware('throttle:10,1,public-appointment-requests');

Route::post('/appointments/reschedule-request', [AppointmentController::class, 'requestReschedule'])
    ->middleware('throttle:10,1,public-appointment-requests')
    ->name('appointment-requests.reschedule');

Route::middleware('auth:sanctum')->group(function () {
    
    Route::get('/admin/calendar', [DashboardController::class, 'calendar'])
    ->middleware('staff:dentist,secretary');

    Route::get('/admin/waiting-room', [WaitingRoomController::class, 'index'])
    ->middleware('staff:dentist,secretary');

    Route::get('/admin/dashboard', [DashboardController::class, 'index'])
    ->middleware('staff:dentist,secretary');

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
    ->middleware('staff:secretary');

    Route::put('/appointments/{appointment}', [StaffAppointmentController::class, 'update'])
    ->whereNumber('appointment')
    ->middleware('staff:secretary');

    Route::get('/appointments/{appointment}/available-slots', [StaffAppointmentController::class, 'availableSlots'])
        ->whereNumber('appointment')
        ->middleware('staff:secretary');

Route::patch('/appointments/{appointment}/cancel', [StaffAppointmentController::class, 'cancel'])
    ->whereNumber('appointment')
    ->middleware('staff:secretary');
    Route::get('/user', [AuthController::class, 'user'])
        ->middleware('staff:dentist,secretary');
    Route::prefix('admin/appointment-requests')
    ->middleware('staff:secretary')
    ->group(function () {
        Route::get('/', [AppointmentRequestController::class, 'index']);
        Route::patch('/{appointmentRequest}', [AppointmentRequestController::class, 'update']);
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::post('/admin/appointments', [AppointmentController::class, 'storeManual'])
        ->middleware('staff:secretary');

    Route::prefix('patients')->group(function () {
        Route::get('/', [PatientController::class, 'index'])
            ->middleware('staff:dentist,secretary');

        Route::post('/', [PatientController::class, 'store'])
            ->middleware('staff:secretary');

        Route::get('/{patient}', [PatientController::class, 'show'])
            ->middleware('staff:dentist,secretary');

        Route::put('/{patient}', [PatientController::class, 'update'])
            ->middleware('staff:secretary');
    });

    Route::prefix('admin/services')->middleware('staff:dentist')->group(function () {
        Route::get('/', [ServiceController::class, 'adminIndex']);
        Route::post('/', [ServiceController::class, 'store']);
        Route::put('/{service}', [ServiceController::class, 'update']);
        Route::delete('/{service}', [ServiceController::class, 'destroy']);
    });

    Route::prefix('admin/working-hours')->middleware('staff:dentist')->group(function () {
        Route::get('/', [WorkingHourController::class, 'index']);
        Route::put('/', [WorkingHourController::class, 'update']);
    });

    Route::prefix('admin/exceptions')->middleware('staff:dentist')->group(function () {
        Route::get('/', [ScheduleExceptionController::class, 'index']);
        Route::post('/', [ScheduleExceptionController::class, 'store']);
        Route::put('/{scheduleException}', [ScheduleExceptionController::class, 'update']);
        Route::delete('/{scheduleException}', [ScheduleExceptionController::class, 'destroy']);
    });
    Route::get('/appointments', [AppointmentController::class, 'index'])
    ->middleware('staff:dentist,secretary');

Route::get('/appointments/{appointment}', [AppointmentController::class, 'show'])
    ->whereNumber('appointment')
    ->middleware('staff:dentist,secretary');
});
