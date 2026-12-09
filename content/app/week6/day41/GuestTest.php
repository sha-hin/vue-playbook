<?php

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @param  array<string, mixed>  $attributes
 */
function stay(string $guest, string $checkIn, string $checkOut, array $attributes = []): Booking
{
    return Booking::factory()->create([
        'guest' => $guest,
        'room' => 'Loft',
        'check_in' => $checkIn,
        'check_out' => $checkOut,
        'nightly_rate_cents' => 18000,
        'status' => BookingStatus::Confirmed,
        ...$attributes,
    ]);
}

test('guests are sent to the sign-in page', function () {
    $this->get(route('guests.index'))->assertRedirect(route('login'));
});

test('each guest appears once, with their stays and their next one', function () {
    stay('Sara Haddad', '2027-01-14', '2027-01-17');
    stay('Sara Haddad', '2027-01-03', '2027-01-05', ['status' => BookingStatus::Cancelled]);
    stay('Tom Becker', '2027-02-01', '2027-02-02');

    $this->actingAs(User::factory()->create())
        ->get(route('guests.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('guests/Index')
            ->has('guests', 2)
            ->where('guests.0', ['name' => 'Sara Haddad', 'stays' => 2, 'nextStay' => '2027-01-14'])
            ->where('guests.1.name', 'Tom Becker')
        );
});

test('the search matches part of a name', function () {
    stay('Sara Haddad', '2027-01-14', '2027-01-17');
    stay('Tom Becker', '2027-02-01', '2027-02-02');

    $this->actingAs(User::factory()->create())
        ->get(route('guests.index', ['search' => 'beck']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('guests', 1)
            ->where('guests.0.name', 'Tom Becker')
            ->where('search', 'beck')
        );
});

test('a name with no bookings is not a guest', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('guests.show', ['guest' => 'Nobody']))
        ->assertNotFound();
});

test('only a manager sees what a guest has spent, without cancelled stays', function () {
    stay('Sara Haddad', '2027-01-14', '2027-01-17');
    stay('Sara Haddad', '2027-03-01', '2027-03-02', ['status' => BookingStatus::Cancelled]);

    $this->actingAs(User::factory()->create())
        ->get(route('guests.show', ['guest' => 'Sara Haddad']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('guests/Show')
            ->has('bookings', 2)
            ->where('spentCents', null)
        );

    $this->actingAs(User::factory()->manager()->create())
        ->get(route('guests.show', ['guest' => 'Sara Haddad']))
        ->assertInertia(fn (Assert $page) => $page->where('spentCents', 3 * 18000));
});
