// Week 6 · Day 2 · Navigation, shared data and typed routes: <Link> and the router, a page for one
// booking, prefetching, a filter that visits from code, data shared with every page, and Wayfinder.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day37/', import.meta.url);
const file = name => readFileSync(new URL(name, DAY), 'utf8').trimEnd();
const AS = { email: 'test@example.com', password: 'password' };

export default {
  app: 'laravel',
  description: 'Day 37 of Vue for Laravel developers: navigation in an Inertia app. The <Link> component, a page for one booking with route model binding, prefetching, visits from code with router.get, data shared with every page through HandleInertiaRequests, and typed routes with Wayfinder.',
  practiceTime: '45–60 min',
  goal: 'The bookings list is in the sidebar, each booking has its own page, the list filters by status, the sidebar counts pending bookings, and no URL in the Vue code is written by hand.',
  intro: [
    'The bookings page exists, but nothing leads to it. Today the app gets the links: one in the sidebar, one from each booking to a page of its own. Then the parts that make an Inertia app feel quick: links that load before the click, visits made from code, and data that every page brings with it. Last, the URLs themselves stop being strings.',
  ],
  sections: [
    {
      title: 'Links between pages',
      blocks: [
        {
          title: '1. A link in the sidebar',
          text: [
            'The kit’s sidebar draws `mainNavItems`. One more item puts the bookings there:',
          ],
          path: 'resources/js/components/AppSidebar.vue',
          project: true,
          lang: 'vue',
          code: file('AppSidebar-1.vue'),
          after: [
            '`NavMain` draws each item as Inertia’s `<Link>`. A `<Link>` renders a real `<a href>`, so opening it in a new tab or copying its address works as for any link. A plain click is different: Inertia stops the browser from loading a new page, asks for the URL with `X-Inertia: true`, swaps the page component, and adds the URL to the history. The sidebar stays, because the layout is [persistent](L#36).',
          ],
        },
        {
          title: '2. A page for one booking',
          text: [
            'The controller gets a `show` action. With the `Booking $booking` parameter, Laravel finds the booking by the id in the URL and answers 404 when there is none, so the action only ever sees a booking that exists:',
          ],
          path: 'app/Http/Controllers/BookingController.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('BookingController-1.php'),
        },
        {
          path: 'routes/web.php',
          text: ['The route names the parameter `{booking}`, as the action does:'],
          project: true,
          lang: 'php',
          run: 'php artisan route:list --path=bookings',
          code: file('web.php'),
        },
        {
          path: 'resources/js/pages/bookings/Show.vue',
          text: [
            'The page shows one booking. Its breadcrumb names the guest, and `defineOptions` cannot read props, so the page sets its layout’s props with `setLayoutProps` instead. Inertia clears them on the next visit, so they never leak into another page:',
          ],
          project: true,
          lang: 'vue',
          defer: true,
          code: file('Show-1.vue'),
        },
        {
          path: 'resources/js/pages/bookings/Index.vue',
          text: ['In the list, each guest’s name becomes a link to that page:'],
          project: true,
          lang: 'vue',
          code: file('Index-2.vue'),
          serveAs: AS,
          serve: [
            { path: '/bookings/1', inertia: true },
            { path: '/bookings/9999', show: 'status', status: 404 },
          ],
          serveLabel: 'A booking, and one that does not exist',
          after: [
            'The second answer is the 404 that route model binding gives. A link to it would get Laravel’s error page, which is HTML and not an Inertia page, and Inertia shows such an answer in a dialog over the current page. [Error handling](https://laravel.com/inertia/docs/error-handling) in the Inertia docs shows how to render error pages as Inertia pages instead.',
          ],
        },
        {
          title: '3. Loading before the click',
          text: [
            'A link with `prefetch` starts its visit when the pointer has rested on it for 75 milliseconds. If the user then clicks, the page is already there. The answer is kept for 30 seconds, so moving over the same name again asks nothing:',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('Index-3.vue'),
          after: [
            'Each prefetch is a real request to the server, and hovering down a list of three hundred names can send many of them. That is fine for a page as cheap as this one. For a slow page, `prefetch="click"` starts on mouse down instead, and `cacheFor` changes how long an answer is kept.',
          ],
        },
      ],
    },
    {
      title: 'Visits from code',
      blocks: [
        {
          title: '4. A filter with router.get',
          text: [
            'The list gets a status filter, in the query string, so a filtered list can be bookmarked and shared. The controller reads it with `$request->enum()`, which gives `null` for a missing value and for one that is not a status, and sends the status back to the page:',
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
            'A select has no link to follow, so the page makes the visit itself with `router`, the object behind every `<Link>`. `router.get(url, data, options)` sends `data` as the query string:',
          ],
          project: true,
          lang: 'vue',
          code: file('Index-4.vue'),
          serveAs: AS,
          serve: [{ path: '/bookings?status=pending', inertia: true, trim: 'props.bookings' }],
          serveLabel: 'The pending bookings',
          after: [
            '`preserveState: true` keeps the page component alive, with its refs, instead of making a new one: without it, the select would be rebuilt from the props on every change. `preserveScroll: true` keeps the list where it was. `replace: true` replaces the history entry instead of adding one.',
            'The ref starts from the prop, and the page never writes the prop, as a [component’s props](L#08) never are. A reload of `/bookings?status=pending` starts the select on Pending.',
          ],
        },
      ],
    },
    {
      title: 'Data every page has',
      blocks: [
        {
          title: '5. Shared props',
          text: [
            'The kit’s `HandleInertiaRequests` middleware runs on every Inertia request, and what its `share` method returns is added to every page’s props. That is where `name`, `auth` and `sidebarOpen` came from. A count of the pending bookings joins them:',
          ],
          path: 'app/Http/Middleware/HandleInertiaRequests.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('HandleInertiaRequests.php'),
          after: [
            'Shared data is for what every page needs. It is sent with every response, so a large or slow value does not belong here.',
          ],
        },
        {
          path: 'resources/js/types/global.d.ts',
          text: [
            'The kit declares the shared props’ type once, in `global.d.ts`, by adding to Inertia’s `InertiaConfig` interface. `usePage().props` in any component has that type:',
          ],
          project: true,
          defer: true,
          code: file('global.d.ts'),
        },
        {
          path: 'resources/js/types/navigation.ts',
          text: ['A navigation item gets an optional count:'],
          project: true,
          defer: true,
          code: file('navigation.ts'),
        },
        {
          path: 'resources/js/components/NavMain.vue',
          text: ['`NavMain` shows it with the kit’s `SidebarMenuBadge`:'],
          project: true,
          lang: 'vue',
          defer: true,
          code: file('NavMain.vue'),
        },
        {
          path: 'resources/js/components/AppSidebar.vue',
          text: [
            'The sidebar reads the count from `usePage()`. The layout is persistent, so `AppSidebar` is made once; `usePage()` returns a reactive page that every visit updates, and a `computed` list follows it:',
          ],
          project: true,
          lang: 'vue',
          code: file('AppSidebar-2.vue'),
          serveAs: AS,
          serve: [{ path: '/bookings/1', inertia: true }],
          serveLabel: 'A booking, with the shared count',
          after: [
            'The count is new on every visit, because every response carries it. It does not change on its own while the page is open: a booking confirmed by someone else shows up on the next visit.',
          ],
        },
      ],
    },
    {
      title: 'Typed routes with Wayfinder',
      blocks: [
        {
          title: '6. Routes as functions',
          text: [
            'The Vue code still writes `/bookings` and `` `/bookings/${booking.id}` `` by hand. Rename a route in `web.php` and those links break with no error. [Wayfinder](https://github.com/laravel/wayfinder), which the kit includes, reads Laravel’s routes and writes a TypeScript function for each one: `index()` for `bookings.index` and `show()` for `bookings.show`, in `resources/js/routes/bookings`. Each returns the URL and the method, which `<Link>`, `router` and breadcrumbs all accept.',
            'Its Vite plugin writes them again when a route file changes and on every build; the command does the same by hand. The kit’s pages use the forms Wayfinder makes, so the command needs `--with-form`, as the plugin’s `formVariants: true` sets:',
          ],
          path: 'resources/js/pages/bookings/Index.vue',
          project: true,
          lang: 'vue',
          code: file('Index-5.vue'),
          run: 'php artisan wayfinder:generate --with-form',
          after: [
            'The generated folders are in the kit’s `.gitignore`: they are made from the routes, never edited.',
          ],
        },
        {
          path: 'resources/js/components/AppSidebar.vue',
          text: ['The sidebar item:'],
          project: true,
          lang: 'vue',
          defer: true,
          code: file('AppSidebar-3.vue'),
        },
        {
          title: '7. A missing parameter is a type error',
          text: [
            '`show()` takes the booking, as an id or as an object with an `id`. Leave it out, and vue-tsc stops the build:',
          ],
          path: 'resources/js/pages/bookings/Show.vue',
          project: true,
          lang: 'vue',
          broken: 'types',
          expect: 'TS2554',
          code: file('Show-broken.vue'),
        },
        {
          path: 'resources/js/pages/bookings/Show.vue',
          text: ['With the booking’s id, as Laravel’s `route(\'bookings.show\', $booking)` would take it:'],
          project: true,
          lang: 'vue',
          code: file('Show-2.vue'),
          after: [
            'A renamed route, a removed one or a new required parameter now fails the same way, in every file that uses it.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, a link is an `<a>` and every click loads a whole page; a count shown on every page is computed in a file every page includes:'],
    blocks: [
      {
        path: 'header.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php

$pending = (int) $db->query("SELECT COUNT(*) FROM bookings WHERE status = 'pending'")->fetchColumn();
?>
<nav>
    <a href="/bookings.php">Bookings <span class="badge"><?= $pending ?></span></a>
</nav>`,
        after: [
          'The same three ideas, with one difference each. `<Link>` is still an `<a>`, but a click fetches only the page’s JSON and keeps the header. Shared data is still computed on every request, but in one middleware instead of an included file. And the URL comes from the route’s name, as `route()` gives it in Laravel, with TypeScript checking every use.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Four Inertia pages, the Wayfinder readme and one exercise',
    text: [
      'Read [Links](https://laravel.com/inertia/docs/links), [Manual visits](https://laravel.com/inertia/docs/manual-visits), [Prefetching](https://laravel.com/inertia/docs/prefetching) and [Shared data](https://laravel.com/inertia/docs/shared-data) in the Inertia docs, and the [Wayfinder readme](https://github.com/laravel/wayfinder).',
      '**Exercise.** On a booking’s page, next to “Back to the bookings”, add a link to the list filtered by that booking’s status, such as “Every pending booking”. Build its URL with Wayfinder, not by hand.',
    ],
    blocks: [
      {
        solution: true,
        path: 'resources/js/pages/bookings/Show.vue',
        project: true,
        aside: true,
        lang: 'vue',
        code: file('Show-3.vue'),
        after: [
          '`index({ query: { status: booking.status } })` writes the query string. The filter from today reads it, so the list opens filtered and its select starts on that status.',
        ],
      },
    ],
  },
  next: 'Tomorrow: forms with Laravel validation, and props that load later or only when asked for.',
};
