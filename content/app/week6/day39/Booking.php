<?php

namespace App\Models;

use App\Enums\BookingStatus;
use Database\Factories\BookingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $guest
 * @property string $room
 * @property Carbon $check_in
 * @property Carbon $check_out
 * @property int $nightly_rate_cents
 * @property BookingStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['guest', 'room', 'check_in', 'check_out', 'nightly_rate_cents', 'status'])]
class Booking extends Model
{
    /** @use HasFactory<BookingFactory> */
    use HasFactory;

    /**
     * The rooms, each with the price of one night in cents. A new booking takes its room's rate.
     *
     * @var array<string, int>
     */
    public const RATES = [
        'Garden 1' => 9500,
        'Garden 2' => 9500,
        'Sea View 1' => 14500,
        'Sea View 2' => 14500,
        'Loft' => 18000,
    ];

    /**
     * The bookings that are not cancelled and share a night with a stay in the room from one day to
     * another. A stay that ends on the day another begins shares no night with it.
     *
     * @return Builder<self>
     */
    public static function overlapping(string $room, string $checkIn, string $checkOut): Builder
    {
        return self::query()
            ->where('room', $room)
            ->where('status', '!=', BookingStatus::Cancelled)
            ->whereDate('check_in', '<', $checkOut)
            ->whereDate('check_out', '>', $checkIn);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'check_in' => 'date',
            'check_out' => 'date',
            'status' => BookingStatus::class,
        ];
    }
}
