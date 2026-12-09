// Week 6 · Day 4 · Optimistic updates and permissions: roles on users, a policy, a status change that
// shows before the server answers, and a JSON request made with useHttp.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day39/', import.meta.url);
const file = name => readFileSync(new URL(name, DAY), 'utf8').trimEnd();
const MANAGER = { email: 'test@example.com', password: 'password' };
const STAFF = { email: 'staff@example.com', password: 'password' };

export default {
  app: 'laravel',
  description: 'Day 39 of Vue for Laravel developers: optimistic updates and permissions with Inertia v3. Roles on users, a Laravel policy, permissions sent to the page, a status change that shows before the server answers and rolls back if it fails, and a JSON request with useHttp.',
  practiceTime: '45–60 min',
  goal: 'Managers confirm and cancel bookings, and the page changes as they click; staff never see those buttons and the server refuses them anyway; the edit form warns about a taken room while the dates are being picked.',
  intro: [
    'Until now every signed-in user could do everything. A hotel has staff who take bookings and managers who decide on them. Today the decision gets its own action, Laravel decides who may take it, and the page shows only what the user may do.',
    'Two more things come with it. A confirm button should not wait for the server to show its effect, and Inertia v3 can apply a change at once and undo it if the server refuses. And some requests are not visits at all: a check that a room is free returns JSON and leaves the page where it is.',
  ],
  sections: [
    {
      title: 'Who may do what',
      blocks: [
        {
          title: '1. A role on each user',
          text: ['Two roles, as a backed enum:'],
          path: 'app/Enums/UserRole.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('UserRole.php'),
        },
        {
          path: 'database/migrations/2026_12_12_000000_add_role_to_users_table.php',
          text: ['A column on the kit’s `users` table, `staff` unless set otherwise, so a user who registers is staff:'],
          project: true,
          lang: 'php',
          defer: true,
          code: file('2026_12_12_000000_add_role_to_users_table.php'),
        },
        {
          path: 'app/Models/User.php',
          text: [
            'The kit’s model casts it to the enum. `role` stays out of `#[Fillable]`: the registration form fills the model from the request, and a user must not be able to send `role=manager`.',
          ],
          project: true,
          lang: 'php',
          defer: true,
          code: file('User.php'),
        },
        {
          path: 'database/seeders/DatabaseSeeder.php',
          text: ['The test user becomes a manager, with `forceFill` because the field is not fillable, and a second user is staff:'],
          project: true,
          lang: 'php',
          defer: true,
          code: file('DatabaseSeeder.php'),
        },
        {
          title: '2. A policy',
          text: [
            'A policy holds the rules for one model. Laravel finds `BookingPolicy` for `Booking` by its name; each method answers one question for a user and a booking:',
          ],
          path: 'app/Policies/BookingPolicy.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingPolicy.php'),
        },
      ],
    },
    {
      title: 'A decision on a booking',
      blocks: [
        {
          title: '3. Its own action',
          text: [
            'Confirming is not editing: it has its own rule and its own transitions, so it gets its own controller. `Gate::authorize` answers 403 when the policy says no. The `match` allows only the changes that make sense, and an impossible one is a validation error on `status`. `back()` returns to the page the request came from:',
          ],
          path: 'app/Http/Controllers/BookingStatusController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingStatusController.php'),
        },
        {
          path: 'routes/web.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('web-1.php'),
        },
        {
          title: '4. Permissions on the page',
          text: [
            'The page must know what the user may do, to hide the buttons that would fail. The controller asks the policy and sends the answer as a prop. It is the server’s answer, so the page never repeats the rule:',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          code: file('BookingController.php'),
          serveAs: STAFF,
          serve: [
            { path: '/bookings/2', inertia: true, pick: 'props.can' },
            { path: '/bookings/2/status', inertia: true, method: 'PATCH', body: { status: 'confirmed' }, show: 'status', status: 403 },
          ],
          serveLabel: 'A staff user, and the request the page will not offer',
          after: [
            'Hiding a button is for the user’s sake, not for safety: anyone can send the request with curl. Signed in as staff, the page gets `false`, and the request itself is refused by the policy.',
          ],
        },
        {
          title: '5. Optimistic updates',
          text: [
            '`router.patch` sends the decision. The `optimistic` option is a function of the current props that returns the props as they will be once the server agrees. Inertia applies them at once, so the badge and the sidebar’s count change on the click. When the answer comes, its props replace them; if the request fails, Inertia puts back the props it had before.',
          ],
          path: 'resources/js/pages/bookings/Show.vue',
          project: true,
          lang: 'vue',
          code: file('Show.vue'),
          serveAs: MANAGER,
          serve: [
            { path: '/bookings/2', inertia: true, pick: 'props.can' },
            { path: '/bookings/2/status', inertia: true, method: 'PATCH', body: { status: 'confirmed' }, pick: 'props.booking' },
          ],
          serveLabel: 'A manager confirms a pending booking',
          after: [
            'The guess must be right almost always, or the page will flicker back. Here it is: the server only refuses a manager for an impossible change, and the page offers only the possible ones.',
            'When a request fails with an error page, such as a 403, Inertia shows that page in a dialog and puts the old props back.',
          ],
        },
      ],
    },
    {
      title: 'Requests that are not visits',
      blocks: [
        {
          title: '6. One overlap query',
          text: [
            'The edit form should warn about a taken room while the dates are being picked, not only on save. That needs the overlap query in two places, so it moves onto the model:',
          ],
          path: 'app/Models/Booking.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('Booking.php'),
        },
        {
          path: 'app/Http/Requests/BookingRequest.php',
          text: ['The form’s rule uses it:'],
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingRequest.php'),
        },
        {
          title: '7. A JSON endpoint',
          text: [
            'The check answers JSON, as an API would. It validates its query like any request; for a request that asks for JSON, a failed validation is a 422 with the errors, not a redirect:',
          ],
          path: 'app/Http/Controllers/RoomAvailabilityController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('RoomAvailabilityController.php'),
        },
        {
          path: 'routes/web.php',
          project: true,
          lang: 'php',
          run: 'php artisan route:list --path=bookings',
          code: file('web-2.php'),
        },
        {
          title: '8. useHttp',
          text: [
            '`router` and `useForm` make visits: their answer is a page. `useHttp` makes a plain request and gives back the JSON, with `processing`, `errors` and `response` like a form has. A 422 fills its `errors`; a network error or any other failed status rejects the promise.',
            'The form watches the room and the days with `watchDebounced` from VueUse, which the kit includes, so the check runs once the user stops changing them:',
          ],
          path: 'resources/js/pages/bookings/Edit.vue',
          project: true,
          lang: 'vue',
          code: file('Edit.vue'),
          serveAs: MANAGER,
          serve: [
            { path: '/bookings/availability?room=Garden%202&checkIn=2027-01-23&checkOut=2027-01-25&except=1' },
            { path: '/bookings/availability?room=Garden%202&checkIn=2027-01-24&checkOut=2027-01-26&except=1' },
          ],
          serveLabel: 'Two checks for Garden 2',
          after: [
            'The first range shares the night of 23 January with Jonas Berg’s stay; the second starts on the day he leaves. The check is only a warning: saving runs the same query in `BookingRequest`, so a room taken between the check and the save is still caught.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, a permission is a check at the top of the script that does the work, and the page that shows the button repeats it:'],
    blocks: [
      {
        path: 'confirm-booking.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php

session_start();

if (($_SESSION['role'] ?? null) !== 'manager') {
    http_response_code(403);
    exit('Only a manager may confirm a booking.');
}

$db->prepare("UPDATE bookings SET status = 'confirmed' WHERE id = ? AND status = 'pending'")
    ->execute([(int) $_POST['id']]);

header('Location: /booking.php?id=' . (int) $_POST['id'], true, 303);`,
        after: [
          'Laravel moves the check into a policy, so the action and the page ask the same method instead of repeating the rule. The optimistic update has no plain PHP counterpart: a form post shows nothing until the next page arrives.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Three docs pages and one exercise',
    text: [
      'Read [Optimistic updates](https://laravel.com/inertia/docs/optimistic-updates) and [HTTP requests](https://laravel.com/inertia/docs/http-requests) in the Inertia docs, and [Authorization](https://laravel.com/docs/authorization) in the Laravel docs, up to “Authorizing Actions Using Policies”.',
      '**Exercise.** A cancelled booking cannot be confirmed again, so cancelling should ask first. Put the cancel button behind the kit’s `Dialog`: “Keep booking” closes it, and only its own “Cancel booking” sends the request.',
    ],
    blocks: [
      {
        solution: true,
        path: 'resources/js/pages/bookings/Show.vue',
        project: true,
        aside: true,
        lang: 'vue',
        code: file('Show-dialog.vue'),
      },
    ],
  },
  next: 'Tomorrow: the pages rendered on the server, tests through the whole stack, and the deploy.',
};
