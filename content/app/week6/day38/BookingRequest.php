<?php

namespace App\Http\Requests;

use App\Enums\BookingStatus;
use App\Models\Booking;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * The booking form, for a new booking and for a change to one. Its fields are named as the page's
 * Booking type names them, so an error comes back under the name of the field that caused it.
 */
class BookingRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'guest' => ['required', 'string', 'max:120'],
            'room' => ['required', 'string', Rule::in(array_keys(Booking::RATES))],
            'checkIn' => ['required', 'date_format:Y-m-d'],
            'checkOut' => ['required', 'date_format:Y-m-d', 'after:checkIn'],
        ];
    }

    /**
     * Once the fields are valid, the room must be free: no booking that is not cancelled may share a
     * night with this one. A booking being changed does not count against itself.
     *
     * @return array<int, Closure(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $overlapping = Booking::query()
                    ->where('room', $this->string('room')->toString())
                    ->where('status', '!=', BookingStatus::Cancelled)
                    ->whereDate('check_in', '<', $this->string('checkOut')->toString())
                    ->whereDate('check_out', '>', $this->string('checkIn')->toString());

                $current = $this->route('booking');

                if ($current instanceof Booking) {
                    $overlapping->whereKeyNot($current->getKey());
                }

                if ($overlapping->exists()) {
                    $validator->errors()->add('checkIn', 'The room is already booked for some of these nights.');
                }
            },
        ];
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'checkIn' => 'arrival day',
            'checkOut' => 'departure day',
        ];
    }

    /**
     * The validated fields as the bookings table names them, with the room's nightly rate.
     *
     * @return array{guest: string, room: string, check_in: string, check_out: string, nightly_rate_cents: int}
     */
    public function bookingAttributes(): array
    {
        $room = $this->string('room')->toString();

        return [
            'guest' => $this->string('guest')->toString(),
            'room' => $room,
            'check_in' => $this->string('checkIn')->toString(),
            'check_out' => $this->string('checkOut')->toString(),
            'nightly_rate_cents' => Booking::RATES[$room],
        ];
    }
}
