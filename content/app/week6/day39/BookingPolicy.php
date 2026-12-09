<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

/**
 * Who may do what with a booking. Every signed-in user may see, create and change bookings; only a
 * manager may decide on one.
 */
class BookingPolicy
{
    /**
     * Confirm or cancel a booking.
     */
    public function changeStatus(User $user, Booking $booking): bool
    {
        return $user->isManager();
    }
}
