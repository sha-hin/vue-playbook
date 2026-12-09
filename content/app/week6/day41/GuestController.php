<?php

namespace App\Http\Controllers;

use App\Enums\BookingStatus;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Guests are not records of their own: a guest is the name on their bookings. Two guests with the same
 * name are one guest here, which is the limit of that choice.
 */
class GuestController extends Controller
{
    /**
     * Every guest, by name, with how many stays they have and when the next one begins. The search
     * matches any part of the name.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $today = now()->toDateString();

        $guests = Booking::query()
            ->selectRaw('guest, count(*) as stays')
            ->selectRaw('min(case when check_in >= ? and status != ? then date(check_in) end) as next_stay', [$today, BookingStatus::Cancelled->value])
            ->when($search !== '', fn ($query) => $query->where('guest', 'like', '%'.$search.'%'))
            ->groupBy('guest')
            ->orderBy('guest')
            ->toBase()
            ->get()
            ->map(fn (object $row): array => [
                'name' => (string) $row->guest,
                'stays' => (int) $row->stays,
                'nextStay' => $row->next_stay === null ? null : (string) $row->next_stay,
            ]);

        return Inertia::render('guests/Index', [
            'guests' => $guests,
            'search' => $search,
        ]);
    }

    /**
     * One guest's bookings, newest stay first; a name with no bookings is a 404. What they have spent
     * counts the stays that are not cancelled, and only a manager receives it.
     */
    public function show(string $guest): Response
    {
        $bookings = Booking::query()->where('guest', $guest)->orderByDesc('check_in')->get();

        abort_if($bookings->isEmpty(), 404);

        return Inertia::render('guests/Show', [
            'name' => $guest,
            'bookings' => BookingResource::collection($bookings)->resolve(),
            'spentCents' => Gate::allows('viewRevenue', Booking::class)
                ? $bookings
                    ->where('status', '!=', BookingStatus::Cancelled)
                    ->sum(fn (Booking $booking): int => (int) $booking->check_in->diffInDays($booking->check_out) * $booking->nightly_rate_cents)
                : null,
        ]);
    }
}
