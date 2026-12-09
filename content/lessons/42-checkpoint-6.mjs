// Week 6 · Day 7 · Checkpoint: five broken versions of the Laravel app, each caught by one of the
// kit's tools, and when to pick Inertia, an API with a separate app, or Blade.

import { readFileSync } from 'node:fs';
import { edit } from '../app/week1.mjs';

const read = path => readFileSync(new URL(`../app/week6/${path}`, import.meta.url), 'utf8').trimEnd();

const BOOKINGS = read('day39/BookingController.php');
const STATUS = read('day39/BookingStatusController.php');
const BOOKING = read('day39/Booking.php');
const REQUEST = read('day39/BookingRequest.php');
const INDEX = read('day38/Index-4.vue');

const exercise = ({ n, title, report, path, lang, bug, fix, why }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    { path, lang, project: true, aside: true, noDiff: true, collapse: true, ...bug },
    { solution: 'Show the fix', path, lang, project: true, aside: true, against: 'previous', code: fix, after: why },
  ],
});

export default {
  app: 'laravel',
  description: 'Day 42 of Vue for Laravel developers, the Week 6 checkpoint: five broken versions of the Laravel and Inertia app, each caught by Pest, PHPStan or vue-tsc, and when to pick Inertia, an API with a separate front end, or Blade.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: five broken copies of this week’s app, each stopped by one of the kit’s checks. Find the mistake, fix it, and say why it broke. Then the choice this course ends on: which architecture fits which app.',
  intro: [
    'Each version below has one mistake, and one of the tools that `composer ci:check` runs catches it. The report under each is that tool’s real output. Three of the mistakes are invisible in the browser for most clicks; that is why the tests exist.',
    'For each one: find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    exercise({
      n: 1,
      title: 'A booking with no id',
      report: ['Every booking’s page stays empty, with an error in the console. The test of that page fails:'],
      path: 'app/Http/Controllers/BookingController.php',
      lang: 'php',
      bug: {
        code: edit(BOOKINGS, ["            'booking' => (new BookingResource($booking))->resolve(),\n            // What", "            'booking' => new BookingResource($booking),\n            // What"]),
        broken: 'test',
        expect: 'a booking\'s page sends the room\'s next stays after the page',
      },
      fix: BOOKINGS,
      why: [
        'A resource given to Inertia as it is becomes what it would be as an API response: `{ "data": { … } }`. The page reads `booking.guest` and gets `undefined`, and vue-tsc cannot see it, because the page’s type is a promise the server does not keep. `resolve()` gives the plain array.',
        'The props are the contract between the two sides; a test that checks them is the only check that spans both.',
      ],
    }),
    exercise({
      n: 2,
      title: 'Staff who can confirm',
      report: ['Staff never see the Confirm button. The tests say they can confirm anyway:'],
      path: 'app/Http/Controllers/BookingStatusController.php',
      lang: 'php',
      bug: {
        code: edit(STATUS, ["        Gate::authorize('changeStatus', $booking);\n\n", ''], ['use Illuminate\\Support\\Facades\\Gate;\n', '']),
        broken: 'test',
        expect: 'staff may not confirm a booking',
      },
      fix: STATUS,
      why: [
        'The page hides the button because the policy says no, but the action never asks the policy. Anyone signed in can send the request with curl or the browser’s console.',
        'Hiding is for the user, authorizing is for safety: every action that changes data checks the policy itself.',
      ],
    }),
    exercise({
      n: 3,
      title: 'A room that is never free the day a guest leaves',
      report: ['A guest leaves Garden 2 on the 17th; a new booking from the 17th is refused:'],
      path: 'app/Models/Booking.php',
      lang: 'php',
      bug: {
        code: edit(BOOKING,
          ["            ->whereDate('check_in', '<', $checkOut)\n            ->whereDate('check_out', '>', $checkIn);", "            ->where('check_in', '<', $checkOut)\n            ->where('check_out', '>', $checkIn);"],
        ),
        broken: 'test',
        expect: 'a stay may begin on the day another one ends',
      },
      fix: BOOKING,
      why: [
        'The `date` cast stores a day as `2027-01-17 00:00:00`. Compared with the string `2027-01-17`, it is greater, because it is longer, so a stay that ends on the 17th looks like it overlaps one that starts that day. `whereDate` compares the day alone.',
        'Without the test that a stay may begin on the day another ends, this goes live: the edge is the case to test.',
      ],
    }),
    exercise({
      n: 4,
      title: 'A shorter overlap check',
      report: ['The check that a booking does not count against itself is one line now. PHPStan stops it before any test runs:'],
      path: 'app/Http/Requests/BookingRequest.php',
      lang: 'php',
      bug: {
        code: edit(REQUEST, ["                $current = $this->route('booking');\n\n                if ($current instanceof Booking) {\n                    $overlapping->whereKeyNot($current->getKey());\n                }\n", "                $overlapping->whereKeyNot($this->route('booking')?->getKey());\n"]),
        broken: 'phpstan',
        expect: 'Call to an undefined method (object|string)::getKey()',
      },
      fix: REQUEST,
      why: [
        '`$this->route(\'booking\')` is whatever the route gave: a `Booking` on the update route, `null` on the store route, a string on a route without model binding. On a new booking it is `null`, so the query gets `id != NULL`, which in SQL matches no row: the check finds no overlap, ever, and every double booking is accepted. Nothing fails; only the rooms are booked twice.',
        'The kit runs PHPStan at level 7, with Larastan for Laravel’s types: it is the type check of the PHP side, as vue-tsc is of the Vue side. The `instanceof` is what tells both PHPStan and the reader which case is handled.',
      ],
    }),
    exercise({
      n: 5,
      title: 'A count from before the pages',
      report: ['The list’s caption still counts the bookings it was sent. vue-tsc refuses it:'],
      path: 'resources/js/pages/bookings/Index.vue',
      lang: 'vue',
      bug: {
        code: edit(INDEX, ['{{ bookings.meta.total }}', '{{ bookings.length }}']),
        broken: 'types',
        expect: 'TS2339',
      },
      fix: INDEX,
      why: [
        'Since the list became a scroll prop, `bookings` is one page and its meta, not an array. The type changed with it, so the old caption no longer compiles. Had the type stayed `Booking[]`, nothing would have failed, and the page would have broken at run time.',
        'Change the prop’s type in the same commit as the controller, and let vue-tsc find every place that used the old shape.',
      ],
    }),
    {
      title: 'Which architecture, when',
      blocks: [
        {
          text: [
            'The course has built the same app twice: a Vue app on its own that talked to an API, and a Laravel app with Inertia. Both work. They suit different teams and different products:',
          ],
        },
        {
          table: [
            ['', 'Inertia', 'An API and a separate Vue app', 'Blade'],
            ['Routing and auth', 'Laravel’s, unchanged', 'Laravel for the API, Vue Router and tokens or cookies in the app', 'Laravel’s, unchanged'],
            ['Where data is shaped', 'Controllers and resources, sent as props', 'API resources, fetched by the app', 'Controllers, passed to views'],
            ['Interactive screens', 'Full Vue', 'Full Vue', 'Server-rendered HTML, with Livewire or small scripts for the interactive parts'],
            ['Other clients', 'None: the props are for these pages', 'A mobile app or partners can use the same API', 'None'],
            ['Fits', 'One team, one product, screens that are mostly an app', 'Several clients, or separate front-end and back-end teams', 'Content and forms with a little interaction'],
          ],
          after: [
            'Pick Inertia when Laravel already owns the routes and the users, and the pages need Vue: it removes the API, the client router and the client-side copy of the data. Pick a separate app when something other than these pages needs the data. Pick Blade when the pages are documents more than screens.',
            'The choice is not forever. An app on Inertia can add an API next to its pages for a mobile client; the controllers and policies stay the same.',
          ],
        },
      ],
    },
  ],
  next: 'This is the end of the course. The app is yours: keep the tests passing as it grows.',
};
