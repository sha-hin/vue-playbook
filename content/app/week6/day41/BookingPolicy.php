<?php

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

/**
 * Who may do what with a booking. Every signed-in user may see, create and change bookings; only a
 * manager may decide on one, or see what guests have spent.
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

    /**
     * See how much a guest has spent over all their stays.
     */
    public function viewRevenue(User $user): bool
    {
        return $user->isManager();
    }
}
