<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomAvailabilityController extends Controller
{
    /**
     * Whether a room is free from one day to another, as JSON for a form to check while it is filled
     * in. `except` leaves out the booking being changed. The form's own validation still decides.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'room' => ['required', 'string', Rule::in(array_keys(Booking::RATES))],
            'checkIn' => ['required', 'date_format:Y-m-d'],
            'checkOut' => ['required', 'date_format:Y-m-d', 'after:checkIn'],
            'except' => ['nullable', 'integer'],
        ]);

        $overlapping = Booking::overlapping(
            $request->string('room')->toString(),
            $request->string('checkIn')->toString(),
            $request->string('checkOut')->toString(),
        );

        if ($request->filled('except')) {
            $overlapping->whereKeyNot($request->integer('except'));
        }

        return response()->json(['available' => ! $overlapping->exists()]);
    }
}
