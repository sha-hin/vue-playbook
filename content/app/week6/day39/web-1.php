<?php

use App\Http\Controllers\BookingController;
use App\Http\Controllers\BookingStatusController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'Welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'Dashboard')->name('dashboard');
    Route::resource('bookings', BookingController::class)->except('destroy');
    Route::patch('bookings/{booking}/status', [BookingStatusController::class, 'update'])->name('bookings.status');
});

require __DIR__.'/settings.php';
