<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookingResource;
use App\Models\Booking;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    /**
     * The list of bookings, in the order guests arrive.
     */
    public function index(): Response
    {
        return Inertia::render('bookings/Index', [
            'bookings' => BookingResource::collection(
                Booking::query()->orderBy('check_in')->orderBy('id')->get(),
            )->resolve(),
        ]);
    }

    /**
     * One booking, found by its id in the URL; a missing one is a 404.
     */
    public function show(Booking $booking): Response
    {
        return Inertia::render('bookings/Show', [
            'booking' => (new BookingResource($booking))->resolve(),
        ]);
    }
}
