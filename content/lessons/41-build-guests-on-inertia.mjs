// Week 6 · Day 6 · Build day: the guests pages again, on Laravel and Inertia. A controller with a
// grouped query, a search with partial reloads, a policy for what only managers see, and tests.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day41/', import.meta.url);
const file = name => readFileSync(new URL(name, DAY), 'utf8').trimEnd();
const STAFF = { email: 'staff@example.com', password: 'password' };

export default {
  app: 'laravel',
  description: 'Day 41 of Vue for Laravel developers, the Week 6 build day: the guests list and a guest’s page, built on Laravel and Inertia with a controller, a search with partial reloads, a policy and Pest tests, in place of an API, a router and a store.',
  practiceTime: '60–90 min',
  goal: 'A guests list with a search, a page for each guest with their bookings, what they have spent shown to managers only, a link in the sidebar, and tests for all of it.',
  intro: [
    'In Week 3 the [guests pages](L#20) took a store, an API module and two routes. Today the same feature is built the way this week has taught: a controller sends each page what it shows, and the pages only draw it. No new idea; each part of the brief is one of this week’s tools.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The guests pages must', 'You need'],
            ['List every guest once, by name, with their number of stays and the day of their next one that is not cancelled', 'A grouped query in a controller, and `Inertia::render`, [the app on Laravel](L#36)'],
            ['Filter the list by part of a name as the user types, without reloading the page or the sidebar', '`router.get` with `only`, `preserveState` and `replace`, [partial reloads](L#38)'],
            ['Have a page per guest with their bookings, linked from the list, and answer 404 for a name with no bookings', 'A route parameter, Wayfinder, `setLayoutProps`, [typed routes](L#37)'],
            ['Show what a guest has spent to managers only', 'A policy method and a prop that is `null` for everyone else, [permissions](L#39)'],
            ['Be in the sidebar, and be covered by tests', '`AppSidebar`, Pest and `assertInertia`, [tests](L#40)'],
          ],
          after: [
            'A guest is the name on their bookings: there is no guests table. Keep that choice, and know its limit: two people with the same name are one guest.',
          ],
        },
        {
          rule: 'Build it yourself first. The version below is one good answer, not the only one.',
        },
      ],
    },
    {
      title: 'One way to build it',
      blocks: [
        {
          title: '1. The policy',
          text: ['One more ability, about bookings in general rather than one booking:'],
          path: 'app/Policies/BookingPolicy.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingPolicy.php'),
        },
        {
          title: '2. The controller',
          text: [
            'The list is one query grouped by name, so a guest with ten stays is one row. `toBase()` returns plain rows instead of `Booking` models, which these rows are not, and `map` gives each the shape the page’s type has. The guest’s page asks the policy with `Gate::allows(\'viewRevenue\', Booking::class)`: the class, since the question is not about one booking.',
          ],
          path: 'app/Http/Controllers/GuestController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('GuestController.php'),
          after: [
            'The spend is computed from the bookings already loaded, in PHP. That is fine for the stays of one guest; a report over every guest would sum in the database instead.',
          ],
        },
        {
          title: '3. The routes',
          path: 'routes/web.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('web.php'),
        },
        {
          title: '4. The list',
          text: [
            'The search is a ref that starts from the prop. `watchDebounced` waits for a pause in the typing, then asks for the two props the search changes:',
          ],
          path: 'resources/js/pages/guests/Index.vue',
          project: true,
          lang: 'vue',
          defer: true,
          code: file('GuestsIndex.vue'),
        },
        {
          title: '5. A guest’s page',
          text: [
            '`show({ guest: guest.name })` puts the name in the URL, encoded, so a name with spaces or accents is safe. The spend is shown only when the prop is not `null`: the page does not decide who may see it, the server already did.',
          ],
          path: 'resources/js/pages/guests/Show.vue',
          project: true,
          lang: 'vue',
          defer: true,
          code: file('GuestsShow.vue'),
        },
        {
          title: '6. The sidebar',
          path: 'resources/js/components/AppSidebar.vue',
          project: true,
          lang: 'vue',
          code: file('AppSidebar.vue'),
          serveAs: STAFF,
          serve: [
            { path: '/guests?search=haddad', inertia: true, only: ['guests', 'search'], component: 'guests/Index' },
            { path: '/guests/Sara%20Haddad', inertia: true, pick: 'props.spentCents' },
            { path: '/guests/Nobody', show: 'status', status: 404 },
          ],
          serveLabel: 'The search, a guest’s page as staff, and a name with no bookings',
        },
        {
          title: '7. The tests',
          text: [
            'Each line of the brief is a test. The helper makes a stay with only the fields that matter to the test, so each one reads as what it checks:',
          ],
          path: 'tests/Feature/GuestTest.php',
          project: true,
          lang: 'php',
          test: true,
          code: file('GuestTest.php'),
        },
      ],
    },
    {
      title: 'Check your version',
      blocks: [
        {
          table: [
            ['Try', 'Expect'],
            ['Open the guests list as the test user', 'Each name once, with the number of stays and the day of the next stay that is not cancelled'],
            ['Type part of a name, with the network tab open', 'One request after you stop typing, with `X-Inertia-Partial-Data: guests,search`; the sidebar stays as it was'],
            ['Search, then press Back', 'The page before the guests list, not the list with fewer letters'],
            ['Open a guest’s page as `staff@example.com`, and look at the page object', '`spentCents` is `null` in what the server sent, not only hidden'],
            ['`curl -i` `/guests/Nobody` with a signed-in session', '404'],
            ['`composer ci:check`', 'Pint, PHPStan, `vp check`, vue-tsc and every test pass'],
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the checkpoint. Broken versions of the app to fix, and when to pick Inertia, an API with a separate app, or Blade.',
};
