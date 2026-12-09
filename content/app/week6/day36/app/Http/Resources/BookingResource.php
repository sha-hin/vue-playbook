<?php

namespace App\Http\Resources;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A booking as the pages see it: the fields of the Booking type in resources/js/types/booking.ts.
 *
 * @mixin Booking
 */
class BookingResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'guest' => $this->guest,
            'room' => $this->room,
            'checkIn' => $this->check_in->toDateString(),
            'checkOut' => $this->check_out->toDateString(),
            'nightlyRateCents' => $this->nightly_rate_cents,
            'status' => $this->status->value,
        ];
    }
}
