// Week 6 · Day 3 · Forms and data loading: a FormRequest, the <Form> component and useForm against
// Laravel validation, partial reloads, merged props with infinite scroll, deferred props and polling.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day38/', import.meta.url);
const file = name => readFileSync(new URL(name, DAY), 'utf8').trimEnd();
const AS = { email: 'test@example.com', password: 'password' };

export default {
  app: 'laravel',
  description: 'Day 38 of Vue for Laravel developers: forms and data loading in Inertia. A FormRequest, the <Form> component and useForm with Laravel validation errors, partial reloads, merged props with infinite scroll, deferred props and polling.',
  practiceTime: '60–90 min',
  goal: 'Bookings can be created and changed through forms that show Laravel’s validation errors, and each page asks the server for no more than it needs: part of the props, a page of the list at a time, slow data after the page, and a count that refreshes on its own.',
  intro: [
    'The [booking form](L#19) of the first app had to do a lot itself: send JSON, read a 422, put each error next to its field, stop a second submit. With Inertia the form is posted to a Laravel route like any HTML form, Laravel validates it, and the errors arrive as a prop. Today the app gets a form for a new booking and one for a change.',
    'Then the pages learn to ask for less. Every visit so far has sent every prop. Inertia can ask for some props only, add a page of bookings to the ones already shown, send a slow prop after the page, and ask for one prop again on a timer.',
  ],
  sections: [
    {
      title: 'A form that Laravel validates',
      blocks: [
        {
          title: '1. One list of rooms',
          text: [
            'A form needs the rooms to choose from, the validation needs them to check the choice, and a new booking needs its room’s rate. One constant on the model holds all three:',
          ],
          path: 'app/Models/Booking.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('Booking.php'),
        },
        {
          path: 'database/factories/BookingFactory.php',
          text: ['The factory uses it instead of its own copy:'],
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingFactory.php'),
        },
        {
          title: '2. The rules',
          text: [
            'One FormRequest serves both forms. The fields are named as the page’s `Booking` type names them, `checkIn` rather than `check_in`, so each error comes back under the name of the field the page shows it next to. `attributes()` gives two of them readable names for the messages.',
            '`after()` runs once the rules pass, and checks what a rule cannot: that the room is free for those nights. `bookingAttributes()` turns the fields into columns and takes the rate from the room, so the price is never something the browser sends.',
          ],
          path: 'app/Http/Requests/BookingRequest.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingRequest.php'),
          after: [
            'The seeder’s random bookings ignore this rule, so a few of them overlap. Editing one of those can fail on dates that look free on its page.',
          ],
        },
        {
          title: '3. Four new actions',
          text: [
            '`create` and `edit` render the forms; `store` and `update` take a valid request, save, and redirect to the booking. `Inertia::flash` sends a value with the next page only. The kit’s `initializeFlashToast()` in `app.ts` shows a `toast` as a notification:',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingController-1.php'),
        },
        {
          path: 'routes/web.php',
          text: ['A resource route names all six actions; `except(\'destroy\')` leaves out the one the app does not have:'],
          project: true,
          lang: 'php',
          run: 'php artisan route:list --path=bookings',
          code: file('web.php'),
        },
      ],
    },
    {
      title: 'The Form component',
      blocks: [
        {
          title: '4. A form for a new booking',
          text: [
            '`<Form>` is an HTML form that Inertia submits. It reads the fields by their `name`, as a browser does, so the inputs need no `v-model`. `store.form()` from Wayfinder gives it the `action` and the `method`. Its slot hands out `errors`, the messages for each field, and `processing`, true while the request is out, which disables the button so a booking cannot be sent twice:',
          ],
          path: 'resources/js/pages/bookings/Create.vue',
          project: true,
          lang: 'vue',
          defer: true,
          code: file('Create.vue'),
        },
        {
          path: 'resources/js/pages/bookings/Index.vue',
          text: ['The list links to it. `Button` with `as-child` gives its styles to the `<Link>` inside it instead of drawing a `<button>`:'],
          project: true,
          lang: 'vue',
          code: file('Index-1.vue'),
          serveAs: AS,
          serve: [
            { path: '/bookings/create', inertia: true, show: 'status' },
            { path: '/bookings', inertia: true, method: 'POST', body: { guest: '', room: 'Attic', checkIn: '2027-03-10', checkOut: '2027-03-08' }, pick: 'props.errors' },
            { path: '/bookings', inertia: true, method: 'POST', body: { guest: 'Nour Saleh', room: 'Loft', checkIn: '2027-01-05', checkOut: '2027-01-08' }, pick: 'flash' },
          ],
          serveLabel: 'The form sent twice: wrong, then right',
          after: [
            'Inertia never sees a 422. A failed validation is what it is for a plain HTML form: Laravel puts the errors in the session and redirects back to the form. The redirected page carries them in its `errors` prop, which Inertia shares with every page, and `<Form>` shows them. The visit keeps the page’s state, so what was typed stays in the fields.',
            'A valid form redirects to the new booking’s page, here `/bookings/307`, with the toast in `flash`.',
          ],
        },
      ],
    },
    {
      title: 'useForm',
      blocks: [
        {
          title: '5. A form that starts from a booking',
          text: [
            '`<Form>` suits a form that starts empty. A form that starts from data, and needs to know what changed, is easier with `useForm`: a reactive object with one field per value, bound with `v-model`, and `errors`, `processing` and `isDirty` beside them. `form.submit(update(booking.id))` sends it with the route’s method, here `PUT`:',
          ],
          path: 'resources/js/pages/bookings/Edit.vue',
          project: true,
          lang: 'vue',
          defer: true,
          code: file('Edit.vue'),
          after: [
            '`isDirty` compares the fields with the values the form started with, so the button stays disabled until something changes.',
          ],
        },
        {
          path: 'resources/js/pages/bookings/Show.vue',
          text: ['A booking’s page links to its form:'],
          project: true,
          lang: 'vue',
          code: file('Show-1.vue'),
          serveAs: AS,
          serve: [
            { path: '/bookings/1/edit', inertia: true, show: 'status' },
            { path: '/bookings/1', inertia: true, method: 'PUT', body: { guest: 'Sara Haddad', room: 'Garden 2', checkIn: '2027-01-23', checkOut: '2027-01-25' }, pick: 'props.errors' },
          ],
          serveLabel: 'Moving a booking onto nights the room is already booked',
          after: [
            'The rules pass, so `after()` runs, finds the booking of 23 January in Garden 2, and adds its error to `checkIn`.',
          ],
        },
      ],
    },
    {
      title: 'Asking for less',
      blocks: [
        {
          title: '6. Partial reloads',
          text: [
            'The status filter needs two props back: the bookings and the status. `only` asks for those; the server leaves the rest out of the answer, and a prop given as a closure, as `pendingBookings` is, is not even computed:',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('Index-2.vue'),
          serveAs: AS,
          serve: [{ path: '/bookings?status=cancelled', inertia: true, only: ['bookings', 'status'], component: 'bookings/Index', trim: 'props.bookings' }],
          serveLabel: 'A partial reload of the list',
          after: [
            '`errors` is always there: Inertia sends it with every answer. The props the answer leaves out keep their values in the page.',
            'A partial reload only works on the same page component; on a visit to another page, `only` is ignored.',
          ],
        },
        {
          title: '7. A page of bookings at a time',
          text: [
            'Three hundred bookings in one prop is a lot to send and to draw, and a real hotel has thousands. The list will come 50 at a time. A paginated resource normally carries links and meta for page buttons; the list needs only the total, so a collection class keeps just that:',
          ],
          path: 'app/Http/Resources/BookingCollection.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingCollection.php'),
        },
        {
          text: [
            '`Inertia::scroll` sends one page of the paginator, and marks the prop to be **merged**: the next page is added to the list the browser already has, instead of replacing it.',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingController-2.php'),
        },
        {
          path: 'resources/js/pages/bookings/Index.vue',
          text: [
            '`<InfiniteScroll>` asks for the next page when the end of the list comes near. `items-element` points it at the rows, inside the table, and `only-next` tells it the list only grows downward. The prop is now the paginated resource, so the type follows: `bookings.data` and the total in `bookings.meta`. A new filter must start the list again, which `reset` does:',
          ],
          project: true,
          lang: 'vue',
          code: file('Index-3.vue'),
          serveAs: AS,
          serve: [{ path: '/bookings?page=2', inertia: true, only: ['bookings'], component: 'bookings/Index', trim: 'props.bookings.data' }],
          serveLabel: 'The second page of the list',
          after: [
            '`mergeProps` tells Inertia to add `bookings.data` to what it has, and `scrollProps` which page comes next. The component updates `?page=` in the address as the user scrolls, so a reload opens on the page that was in view.',
          ],
        },
        {
          title: '8. A prop that comes later',
          text: [
            'A booking’s page could show the room’s next stays. That query has nothing to do with the booking itself, and the page should not wait for it. `Inertia::defer` leaves the prop out of the first answer; once the page is on screen, Inertia asks for it in a partial reload of its own:',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingController-3.php'),
        },
        {
          path: 'resources/js/pages/bookings/Show.vue',
          text: [
            'Until it arrives the prop is `undefined`, so its type is optional. `<Deferred data="roomStays">` shows its `fallback` slot until then:',
          ],
          project: true,
          lang: 'vue',
          code: file('Show-2.vue'),
          serveAs: AS,
          serve: [
            { path: '/bookings/1', show: 'page' },
            { path: '/bookings/1', inertia: true, only: ['roomStays'], component: 'bookings/Show', trim: 'props.roomStays' },
          ],
          serveLabel: 'The page without the prop, then the request for it',
          after: [
            'The first answer has no `roomStays` in its props, and `deferredProps` lists what to ask for next. The second is the request Inertia makes for it.',
          ],
        },
        {
          title: '9. A count that refreshes itself',
          text: [
            'The pending count in the sidebar is new on each visit, but staff leave the list open for a long time. `usePoll` repeats a partial reload on a timer, and `only` keeps it to the one prop:',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('Index-4.vue'),
          serveAs: AS,
          serve: [{ path: '/bookings', inertia: true, only: ['pendingBookings'], component: 'bookings/Index' }],
          serveLabel: 'What each poll asks for',
          after: [
            'Every 30 seconds, each open list costs the server one count query. For a number that must change the moment it does on the server, polling is the wrong tool; that needs a push from the server, such as Laravel Reverb.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, a form posts to a script that validates, keeps the errors and the input in the session, and redirects back:'],
    blocks: [
      {
        path: 'store-booking.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php

session_start();

$errors = [];

if (trim($_POST['guest'] ?? '') === '') {
    $errors['guest'] = 'The guest field is required.';
}

if ($errors !== []) {
    $_SESSION['errors'] = $errors;
    $_SESSION['old'] = $_POST;
    header('Location: /create-booking.php', true, 302);
    exit;
}`,
        after: [
          'Laravel and Inertia keep that shape: post, validate, redirect back with the errors. The difference is in the browser. The form page is not loaded again; Inertia gets the redirected page as JSON, the errors arrive as a prop, and the fields keep what was typed without an `old` value for each one.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Six Inertia pages and one exercise',
    text: [
      'Read [Forms](https://laravel.com/inertia/docs/forms), [Validation](https://laravel.com/inertia/docs/validation), [Partial reloads](https://laravel.com/inertia/docs/partial-reloads), [Infinite scroll](https://laravel.com/inertia/docs/infinite-scroll), [Deferred props](https://laravel.com/inertia/docs/deferred-props) and [Polling](https://laravel.com/inertia/docs/polling) in the Inertia docs.',
      '**Exercise.** On the edit form, under the dates, show how many nights they make, such as “3 nights”, and nothing while a date is empty or the days are the wrong way round.',
    ],
    blocks: [
      {
        solution: true,
        path: 'resources/js/pages/bookings/Edit.vue',
        project: true,
        aside: true,
        lang: 'vue',
        code: file('Edit-nights.vue'),
        after: [
          'The count is a `computed` over the form’s fields, which `useForm` makes reactive. The guard comes first, because `nightsBetween` throws on a day that is not `YYYY-MM-DD`, and an empty date input is `\'\'`.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a change that shows before the server answers, requests that are not visits, and who may do what.',
};
