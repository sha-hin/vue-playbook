<?php

use App\Http\Controllers\BookingController;
use App\Http\Controllers\BookingStatusController;
use App\Http\Controllers\GuestController;
use App\Http\Controllers\RoomAvailabilityController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'Welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'Dashboard')->name('dashboard');
    // Before the resource, or bookings/{booking} would take "availability" for a booking's id.
    Route::get('bookings/availability', RoomAvailabilityController::class)->name('bookings.availability');
    Route::resource('bookings', BookingController::class)->except('destroy');
    Route::patch('bookings/{booking}/status', [BookingStatusController::class, 'update'])->name('bookings.status');
    Route::get('guests', [GuestController::class, 'index'])->name('guests.index');
    Route::get('guests/{guest}', [GuestController::class, 'show'])->name('guests.show');
});

require __DIR__.'/settings.php';
