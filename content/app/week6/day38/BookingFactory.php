<?php

namespace Database\Factories;

use App\Enums\BookingStatus;
use App\Models\Booking;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $room = fake()->randomElement(array_keys(Booking::RATES));
        $checkIn = Carbon::parse('2027-02-01')->addDays(fake()->numberBetween(0, 333));

        return [
            'guest' => fake()->name(),
            'room' => $room,
            'check_in' => $checkIn,
            'check_out' => $checkIn->copy()->addDays(fake()->numberBetween(1, 7)),
            'nightly_rate_cents' => Booking::RATES[$room],
            'status' => fake()->randomElement([
                BookingStatus::Confirmed,
                BookingStatus::Confirmed,
                BookingStatus::Confirmed,
                BookingStatus::Pending,
                BookingStatus::Cancelled,
            ]),
        ];
    }
}
