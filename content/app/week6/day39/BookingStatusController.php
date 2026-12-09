<?php

namespace App\Http\Controllers;

use App\Enums\BookingStatus;
use App\Models\Booking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class BookingStatusController extends Controller
{
    /**
     * Confirm or cancel a booking. A pending booking can become either; a confirmed one can only be
     * cancelled; a cancelled one stays cancelled.
     */
    public function update(Request $request, Booking $booking): RedirectResponse
    {
        Gate::authorize('changeStatus', $booking);

        $request->validate([
            'status' => ['required', Rule::enum(BookingStatus::class)->only([BookingStatus::Confirmed, BookingStatus::Cancelled])],
        ]);
        $status = $request->enum('status', BookingStatus::class);

        $allowed = match ($booking->status) {
            BookingStatus::Pending => true,
            BookingStatus::Confirmed => $status === BookingStatus::Cancelled,
            BookingStatus::Cancelled => false,
        };

        if (! $allowed) {
            throw ValidationException::withMessages([
                'status' => "A {$booking->status->value} booking cannot become {$status?->value}.",
            ]);
        }

        $booking->update(['status' => $status]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Booking {$booking->status->value}."]);

        return back();
    }
}
