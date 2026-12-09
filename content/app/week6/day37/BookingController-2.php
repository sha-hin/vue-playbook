<?php

namespace App\Http\Controllers;

use App\Enums\BookingStatus;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    /**
     * The list of bookings, in the order guests arrive, of one status when the query string names one.
     * A status that is not one of the enum's values shows every booking, as no status does.
     */
    public function index(Request $request): Response
    {
        $status = $request->enum('status', BookingStatus::class);
        $bookings = Booking::query()->orderBy('check_in')->orderBy('id');

        if ($status !== null) {
            $bookings->where('status', $status);
        }

        return Inertia::render('bookings/Index', [
            'bookings' => BookingResource::collection($bookings->get())->resolve(),
            'status' => $status?->value,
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
