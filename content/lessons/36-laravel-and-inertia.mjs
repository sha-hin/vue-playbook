// Week 6 · Day 1 · The app on Laravel with Inertia: the Laravel Vue starter kit, how Inertia answers a
// first visit and the visits after it, the bookings in the database, a controller that renders a page,
// and the starter kit's persistent layout.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day36/', import.meta.url);
const KIT = new URL('../../build/fixtures/laravel/', import.meta.url);
const file = path => readFileSync(new URL(path, DAY), 'utf8').trimEnd();
const kit = path => readFileSync(new URL(path, KIT), 'utf8').trimEnd();

export default {
  app: 'laravel',
  description: 'Day 36 of Vue for Laravel developers: the bookings app on Laravel with Inertia v3. The Laravel Vue starter kit, how Inertia answers a first visit and the visits after it, a controller that renders a Vue page with typed props, and persistent layouts.',
  practiceTime: '45–60 min',
  goal: 'The bookings list runs on Laravel: the bookings come from the database, a controller hands them to a Vue page, and you know what Inertia sends on each visit.',
  intro: [
    'Until now the app has been a Vue app on its own, talking to a mock API. This week it moves into a Laravel app. The Vue side stays what you know: components, props, `computed`, TypeScript. What goes away is the part in between: the API client, the loading states, the router and the stores that kept a copy of the server’s data.',
    '[Inertia](https://inertiajs.com) is what replaces them. A Laravel controller picks a Vue page and hands it props, as it would hand a view its variables. Inertia carries the props to the browser, and the page shows them. Today the bookings list makes that trip.',
  ],
  sections: [
    {
      title: 'A Laravel app with Vue in it',
      blocks: [
        {
          title: '1. One command',
          text: [
            'The [Laravel installer](https://laravel.com/docs/installation) makes a new app from the official **Vue starter kit**: Laravel 13, Inertia v3, Vue 3 and TypeScript, with sign-in, registration and settings pages already built. The flags answer its questions: the Vue kit, Pest for tests, SQLite for the database, npm for the packages, and no Laravel Boost.',
          ],
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'composer global require laravel/installer\nlaravel new bookings --vue --pest --database=sqlite --npm --no-boost',
          output: String.raw` ✔ Creating Laravel application...
 ✔ Composer Lint
 ✔ Generate Wayfinder Resources
 ✔ Running database migrations...
 ✔ Setting up Pest...
 ✔ Fixing test code style...
 ✔ Setting up frontend dependencies with npm...

 ┌ Application ready ───────────────────────────────────────────┐
 │ You can start your local development using:                  │
 │                                                              │
 │ 1. cd bookings                                               │
 │ 2. composer run dev                                          │
 │                                                              │
 │ New to Laravel? Check out our documentation.                 │
 │                                                              │
 │ Build something amazing!                                     │
 └──────────────────────────────────────────────────────────────┘`,
          after: [
            '`composer run dev` starts the Laravel server, the queue, the log viewer and Vite together. The app is on `http://localhost:8000`; register an account there to see the dashboard.',
          ],
        },
        {
          title: '2. Where the Vue code lives',
          text: ['Everything on the Vue side is under `resources/js`:'],
          table: [
            ['Folder or file', 'What it holds'],
            ['`app.ts`', 'The browser entry: starts Inertia, which starts Vue'],
            ['`pages/`', 'One component per page. A controller names a page by its path in this folder: `bookings/Index` is `pages/bookings/Index.vue`'],
            ['`layouts/`', 'The frames around the pages: the sidebar layout, the sign-in layout, the settings layout'],
            ['`components/`', 'The kit’s own components, and in `components/ui/` the [shadcn-vue](https://www.shadcn-vue.com) ones: buttons, badges, dialogs, built on [Reka UI](https://reka-ui.com)'],
            ['`composables/`, `lib/`, `types/`', 'What the names say, as in the app so far'],
          ],
          after: [
            'The tools change a little. `npm run check` runs [Vite+](https://viteplus.dev)’s `vp check`, which formats with Oxfmt and lints with Oxlint in one go, in place of Prettier and ESLint. `npm run types:check` is `vue-tsc`, as before. On the PHP side the kit has Pint, PHPStan and Pest, and `composer ci:check` runs all of them.',
            'The kit writes TypeScript and Vue with 4 spaces and semicolons. Every file from now on follows it.',
          ],
        },
      ],
    },
    {
      title: 'How Inertia works',
      blocks: [
        {
          title: '3. The browser entry',
          text: [
            '`createInertiaApp` replaces `createApp(App).mount(\'#app\')`. It finds the page the server names, mounts it, and from then on swaps pages when the user follows a link. The `layout` option picks a layout from the page’s name:',
          ],
          path: 'resources/js/app.ts',
          project: true,
          defer: true,
          code: kit('resources/js/app.ts'),
          after: [
            'There is no list of pages and no router. Inertia’s Vite plugin (`@inertiajs/vite` in `vite.config.ts`) finds them in `pages/`, and loads each one only when it is first needed, as the [lazy routes](L#17) did.',
          ],
        },
        {
          title: '4. Two kinds of visit',
          text: [
            'Inertia answers the same URL in two ways.',
            '- **The first visit**, when someone types the address or reloads: Laravel sends a whole HTML page, with the page’s name and props written into it as JSON. `app.ts` reads that JSON and renders the page.',
            '- **Every visit after it**, when the user follows a link: Inertia asks for the URL with an `X-Inertia: true` header, and Laravel sends only the JSON. Inertia swaps the page component and keeps everything around it.',
            'The JSON is the **page object**: the page’s name (`component`), its `props`, the `url`, and a `version` of the built assets, so the browser can tell when a deploy has changed them. Both answers come from one controller action; the controller never has to know which kind of visit it is. You will see both at the end of today, for the bookings page.',
          ],
        },
      ],
    },
    {
      title: 'The bookings in the database',
      blocks: [
        {
          title: '5. The table',
          text: [
            'The same fields as the [Booking type](L#03), as columns. Money is a whole number of cents, as it has been all along; the dates are days, with no time.',
          ],
          path: 'database/migrations/2026_12_09_000000_create_bookings_table.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('database/migrations/2026_12_09_000000_create_bookings_table.php'),
        },
        {
          title: '6. The status as an enum',
          text: ['A backed enum gives the three statuses a type in PHP, as the union type `BookingStatus` does in TypeScript:'],
          path: 'app/Enums/BookingStatus.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('app/Enums/BookingStatus.php'),
        },
        {
          title: '7. The model',
          text: [
            'The casts turn the two dates into Carbon instances and the status into the enum when a booking is read. The `@property` lines tell PHPStan the type of each column, which it has no other way to know.',
          ],
          path: 'app/Models/Booking.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('app/Models/Booking.php'),
        },
        {
          title: '8. A factory and a seeder',
          text: ['The factory makes random bookings for tests and for the seeder:'],
          path: 'database/factories/BookingFactory.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('database/factories/BookingFactory.php'),
        },
        {
          path: 'database/seeders/BookingSeeder.php',
          text: ['The seeder writes the six bookings the app has shown since its first week, then three hundred more, so the list is as long as a real one. Seeding Faker makes the random ones the same on every run:'],
          project: true,
          lang: 'php',
          defer: true,
          code: file('database/seeders/BookingSeeder.php'),
        },
        {
          path: 'database/seeders/DatabaseSeeder.php',
          text: ['The kit’s seeder already makes a user, `test@example.com` with the password `password`. It calls the new one after it:'],
          project: true,
          lang: 'php',
          run: 'php artisan migrate:fresh --seed',
          code: file('database/seeders/DatabaseSeeder.php'),
        },
      ],
    },
    {
      title: 'From the controller to the page',
      blocks: [
        {
          title: '9. The shape the page receives',
          text: [
            'A model turned into JSON as it is would send `check_in`, `nightly_rate_cents` and the timestamps. An API resource picks the fields and their names: camelCase, as the page’s `Booking` type has them, and the dates as plain `YYYY-MM-DD` days.',
          ],
          path: 'app/Http/Resources/BookingResource.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('app/Http/Resources/BookingResource.php'),
          after: [
            'Every prop a controller passes ends up in the page’s HTML or JSON, where anyone signed in can read it. A resource is also what keeps out the columns the page has no business seeing.',
          ],
        },
        {
          title: '10. Inertia::render',
          text: [
            '`Inertia::render` takes the page’s name and its props. It returns a response like `view()` does:',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('app/Http/Controllers/BookingController.php'),
          after: [
            '`resolve()` turns the collection into a plain array of bookings. Without it, Inertia sends the collection as an API response would: wrapped in `{ "data": [...] }`, which is not the `Booking[]` the page expects.',
          ],
        },
        {
          path: 'routes/web.php',
          text: ['The route goes in the kit’s group for signed-in, verified users, next to the dashboard:'],
          project: true,
          lang: 'php',
          run: 'php artisan route:list --path=bookings',
          code: file('routes/web.php'),
        },
        {
          title: '11. The page’s types',
          text: ['The `Booking` type, now in its own file in the kit’s `types/` folder:'],
          path: 'resources/js/types/booking.ts',
          project: true,
          defer: true,
          code: file('resources/js/types/booking.ts'),
        },
        {
          path: 'resources/js/types/index.ts',
          text: ['The kit’s `types/index.ts` exports every file in the folder; one line adds the new one:'],
          project: true,
          defer: true,
          code: file('resources/js/types/index.ts'),
        },
        {
          title: '12. The helpers it needs',
          text: [
            'The [date helpers](L#03) and the [money formatter](L#22) come along as they were, in the kit’s style and in `lib/`, which the `@/` alias points into. Only the two date functions the page uses are kept:',
          ],
          path: 'resources/js/lib/dates.ts',
          project: true,
          defer: true,
          code: file('resources/js/lib/dates.ts'),
        },
        {
          path: 'resources/js/lib/money.ts',
          project: true,
          defer: true,
          code: file('resources/js/lib/money.ts'),
        },
        {
          title: '13. The page',
          text: [
            'An Inertia page is a component whose props come from the controller. `defineProps` declares them as for any component: the type is the contract with `BookingResource`, and vue-tsc holds the page to it. `<Head>` from Inertia sets the document’s title.',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('resources/js/pages/bookings/Index-plain.vue'),
          serveAs: { email: 'test@example.com', password: 'password' },
          serve: [
            { path: '/', show: 'page' },
            { path: '/bookings', inertia: true, trim: 'props.bookings' },
          ],
          serveLabel: 'The two kinds of visit, signed in as the test user',
          after: [
            'Compare it with the [list that fetched from the API](L#15). There is no fetch, no loading state, no error state and no `onMounted`: the bookings are in the props before the page is created. A failed query is a server error, which Laravel reports and turns into an error page, as for any other request.',
            'The first answer is a first visit to `/`: the page object sits in the HTML, in a `<script>` element that `app.ts` reads. The second is a visit to `/bookings` that follows a link, as JSON. Besides the page’s own `bookings` it carries `errors`, `name`, `auth` and `sidebarOpen`, which go with every page, and `sharedProps` names them. That is shared data: `errors` comes from Inertia and holds validation errors, the others from the kit, and it has a lesson of its own [next](L#37).',
            'The props are not checked in the browser. If the resource and the type ever disagree, nothing fails at run time, so keep the two side by side when one changes. [Wayfinder](L#37) generates part of this for you.',
          ],
        },
      ],
    },
    {
      title: 'Persistent layouts',
      blocks: [
        {
          title: '14. A layout that stays',
          text: [
            'The page has no layout in its template, yet it appears inside the sidebar. `app.ts` wraps every page that is not the welcome page, a sign-in page or a settings page in `AppLayout`.',
            'That layout is **persistent**: when the user goes from one page to another, Inertia keeps the layout’s component instance and swaps only the page inside it. The sidebar keeps its state, open or closed, its scroll position and anything typed in it. A layout put in each page’s template would be destroyed and made again on every visit.',
            'A page passes props to its layout with `defineOptions({ layout: … })`. `AppLayout` takes `breadcrumbs`, shown in the header:',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('resources/js/pages/bookings/Index.vue'),
          after: [
            '`defineOptions` sets the component’s options from `<script setup>`. It runs once, when the component is defined, so it can hold only constants: no props and no refs. A breadcrumb that depends on the data would use `setLayoutProps`, which takes values that change.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, a page script gets the data and includes a template that prints it:'],
    blocks: [
      {
        path: 'bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php

$bookings = $db->query('SELECT * FROM bookings ORDER BY check_in, id')->fetchAll(PDO::FETCH_ASSOC);

require 'layout-top.php';
require 'bookings-table.php';
require 'layout-bottom.php';`,
        after: [
          'Inertia keeps that shape: the server gets the data and names the template. Two things change. The template is a Vue component, which runs in the browser and receives the data as JSON instead of PHP variables. And after the first page, the browser asks only for the data, so the layout around the page is never sent or drawn again.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Three Inertia pages and one exercise',
    text: [
      'Read [How it works](https://laravel.com/inertia/docs/how-it-works), [Pages](https://laravel.com/inertia/docs/pages) and [Layouts](https://laravel.com/inertia/docs/layouts) in the Inertia docs.',
      '**Exercise.** When there are no bookings, the page shows an empty table. Show a paragraph, “No bookings yet.”, in its place.',
    ],
    blocks: [
      {
        solution: true,
        path: 'resources/js/pages/bookings/Index.vue',
        project: true,
        aside: true,
        lang: 'vue',
        code: file('resources/js/pages/bookings/Index-empty.vue'),
      },
    ],
  },
  next: 'Tomorrow: links between pages, data every page shares, and typed routes with Wayfinder.',
};
