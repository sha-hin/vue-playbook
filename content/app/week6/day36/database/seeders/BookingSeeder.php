<?php

namespace Database\Seeders;

use App\Enums\BookingStatus;
use App\Models\Booking;
use Illuminate\Database\Seeder;

class BookingSeeder extends Seeder
{
    /**
     * The six bookings the app started with, then three hundred from February on.
     */
    public function run(): void
    {
        $bookings = [
            ['Sara Haddad', 'Garden 2', '2027-01-14', '2027-01-17', 9500, BookingStatus::Confirmed],
            ['Tom Becker', 'Sea View 1', '2027-01-15', '2027-01-22', 14500, BookingStatus::Pending],
            ['Lina Okafor', 'Garden 1', '2027-01-16', '2027-01-18', 9500, BookingStatus::Cancelled],
            ['Ahmed Nasser', 'Loft', '2027-01-18', '2027-01-21', 18000, BookingStatus::Confirmed],
            ['Maria Rossi', 'Sea View 2', '2027-01-20', '2027-01-27', 14500, BookingStatus::Confirmed],
            ['Jonas Berg', 'Garden 2', '2027-01-23', '2027-01-24', 9500, BookingStatus::Pending],
        ];

        foreach ($bookings as [$guest, $room, $checkIn, $checkOut, $rate, $status]) {
            Booking::create([
                'guest' => $guest,
                'room' => $room,
                'check_in' => $checkIn,
                'check_out' => $checkOut,
                'nightly_rate_cents' => $rate,
                'status' => $status,
            ]);
        }

        // The same random bookings on every seed, so a page looks the same after migrate:fresh --seed.
        fake()->seed(2027);
        Booking::factory()->count(300)->create();
    }
}
