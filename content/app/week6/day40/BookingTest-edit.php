<?php

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @param  array<string, mixed>  $attributes
 */
function booking(array $attributes = []): Booking
{
    return Booking::factory()->create([
        'room' => 'Garden 2',
        'check_in' => '2027-01-14',
        'check_out' => '2027-01-17',
        'status' => BookingStatus::Pending,
        ...$attributes,
    ]);
}

test('guests are sent to the sign-in page', function () {
    $this->get(route('bookings.index'))->assertRedirect(route('login'));
});

test('the list sends the first page of bookings, in the order guests arrive', function () {
    $later = booking(['check_in' => '2027-02-01', 'check_out' => '2027-02-03']);
    $first = booking();

    $this->actingAs(User::factory()->create())
        ->get(route('bookings.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('bookings/Index')
            ->has('bookings.data', 2)
            ->where('bookings.data.0.id', $first->id)
            ->where('bookings.data.1.id', $later->id)
            ->where('bookings.meta.total', 2)
            ->where('status', null)
        );
});

test('the list shows one status when the query string names it', function () {
    booking(['status' => BookingStatus::Confirmed]);
    $pending = booking(['room' => 'Loft']);

    $this->actingAs(User::factory()->create())
        ->get(route('bookings.index', ['status' => 'pending']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('bookings.data', 1)
            ->where('bookings.data.0.id', $pending->id)
            ->where('status', 'pending')
        );
});

test('a new booking is pending and takes its room\'s rate', function () {
    $response = $this->actingAs(User::factory()->create())->post(route('bookings.store'), [
        'guest' => 'Nour Saleh',
        'room' => 'Loft',
        'checkIn' => '2027-03-10',
        'checkOut' => '2027-03-13',
    ]);

    $booking = Booking::sole();
    $response->assertRedirect(route('bookings.show', $booking));
    expect($booking->status)->toBe(BookingStatus::Pending)
        ->and($booking->nightly_rate_cents)->toBe(Booking::RATES['Loft']);
});

test('a booking cannot share a night with another in the same room', function () {
    booking();

    $this->actingAs(User::factory()->create())
        ->from(route('bookings.create'))
        ->post(route('bookings.store'), [
            'guest' => 'Nour Saleh',
            'room' => 'Garden 2',
            'checkIn' => '2027-01-16',
            'checkOut' => '2027-01-18',
        ])
        ->assertRedirect(route('bookings.create'))
        ->assertSessionHasErrors('checkIn');

    expect(Booking::count())->toBe(1);
});

test('a stay may begin on the day another one ends', function () {
    booking();

    $this->actingAs(User::factory()->create())
        ->post(route('bookings.store'), [
            'guest' => 'Nour Saleh',
            'room' => 'Garden 2',
            'checkIn' => '2027-01-17',
            'checkOut' => '2027-01-18',
        ])
        ->assertSessionHasNoErrors();

    expect(Booking::count())->toBe(2);
});

test('a booking\'s page sends the room\'s next stays after the page', function () {
    $booking = booking();
    $next = booking(['check_in' => '2027-01-20', 'check_out' => '2027-01-22']);

    $this->actingAs(User::factory()->create())
        ->get(route('bookings.show', $booking))
        ->assertInertia(fn (Assert $page) => $page
            ->component('bookings/Show')
            ->where('booking.id', $booking->id)
            ->missing('roomStays')
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->has('roomStays', 1)
                ->where('roomStays.0.id', $next->id)
            )
        );
});

test('staff may not confirm a booking', function () {
    $booking = booking();

    $this->actingAs(User::factory()->create())
        ->patch(route('bookings.status', $booking), ['status' => 'confirmed'])
        ->assertForbidden();

    expect($booking->refresh()->status)->toBe(BookingStatus::Pending);
});

test('a manager confirms a pending booking', function () {
    $booking = booking();

    $this->actingAs(User::factory()->manager()->create())
        ->patch(route('bookings.status', $booking), ['status' => 'confirmed'])
        ->assertSessionHasNoErrors();

    expect($booking->refresh()->status)->toBe(BookingStatus::Confirmed);
});

test('a cancelled booking stays cancelled', function () {
    $booking = booking(['status' => BookingStatus::Cancelled]);

    $this->actingAs(User::factory()->manager()->create())
        ->patch(route('bookings.status', $booking), ['status' => 'confirmed'])
        ->assertSessionHasErrors('status');

    expect($booking->refresh()->status)->toBe(BookingStatus::Cancelled);
});

test('the edit page sends the booking and the rooms', function () {
    $booking = booking();

    $this->actingAs(User::factory()->create())
        ->get(route('bookings.edit', $booking))
        ->assertInertia(fn (Assert $page) => $page
            ->component('bookings/Edit')
            ->where('booking.id', $booking->id)
            ->where('rooms', array_keys(Booking::RATES))
        );
});

test('guests cannot open the edit page', function () {
    $this->get(route('bookings.edit', booking()))->assertRedirect(route('login'));
});
