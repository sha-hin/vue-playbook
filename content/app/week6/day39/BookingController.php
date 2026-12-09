<?php

namespace App\Http\Controllers;

use App\Enums\BookingStatus;
use App\Http\Requests\BookingRequest;
use App\Http\Resources\BookingCollection;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    /**
     * The list of bookings, in the order guests arrive, of one status when the query string names one.
     * A status that is not one of the enum's values shows every booking, as no status does. The list
     * comes 50 bookings at a time, and the page asks for the next 50 as it scrolls.
     */
    public function index(Request $request): Response
    {
        $status = $request->enum('status', BookingStatus::class);
        $bookings = Booking::query()->orderBy('check_in')->orderBy('id');

        if ($status !== null) {
            $bookings->where('status', $status);
        }

        return Inertia::render('bookings/Index', [
            'bookings' => Inertia::scroll(fn () => new BookingCollection($bookings->paginate(50))),
            'status' => $status?->value,
        ]);
    }

    /**
     * The form for a new booking.
     */
    public function create(): Response
    {
        return Inertia::render('bookings/Create', [
            'rooms' => array_keys(Booking::RATES),
        ]);
    }

    /**
     * A new booking waits for a decision, so it starts as pending.
     */
    public function store(BookingRequest $request): RedirectResponse
    {
        $booking = Booking::create([
            ...$request->bookingAttributes(),
            'status' => BookingStatus::Pending,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Booking for {$booking->guest} created."]);

        return to_route('bookings.show', $booking);
    }

    /**
     * One booking, found by its id in the URL; a missing one is a 404. With it, the room's next five
     * stays that are not cancelled.
     */
    public function show(Booking $booking): Response
    {
        return Inertia::render('bookings/Show', [
            'booking' => (new BookingResource($booking))->resolve(),
            // What the signed-in user may do here, so the page shows only the buttons that will work.
            'can' => [
                'changeStatus' => Gate::allows('changeStatus', $booking),
            ],
            // Sent in a second request, after the page is on screen: the page does not wait for it.
            'roomStays' => Inertia::defer(fn (): array => BookingResource::collection(
                Booking::query()
                    ->where('room', $booking->room)
                    ->where('check_in', '>=', $booking->check_out)
                    ->where('status', '!=', BookingStatus::Cancelled)
                    ->orderBy('check_in')
                    ->limit(5)
                    ->get(),
            )->resolve()),
        ]);
    }

    /**
     * The form for a change to a booking.
     */
    public function edit(Booking $booking): Response
    {
        return Inertia::render('bookings/Edit', [
            'booking' => (new BookingResource($booking))->resolve(),
            'rooms' => array_keys(Booking::RATES),
        ]);
    }

    /**
     * A change to the guest, the room or the days; a new room brings its own rate.
     */
    public function update(BookingRequest $request, Booking $booking): RedirectResponse
    {
        $booking->update($request->bookingAttributes());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Booking updated.']);

        return to_route('bookings.show', $booking);
    }
}
