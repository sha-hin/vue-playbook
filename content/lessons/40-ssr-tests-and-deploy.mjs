// Week 6 · Day 5 · SSR, tests and the final deploy: Inertia's SSR server, feature tests with
// assertInertia, asset versioning, and a deploy script.

import { readFileSync } from 'node:fs';

const DAY = new URL('../app/week6/day40/', import.meta.url);
const KIT = new URL('../../build/fixtures/laravel/', import.meta.url);
const file = name => readFileSync(new URL(name, DAY), 'utf8').trimEnd();
const kit = path => readFileSync(new URL(path, KIT), 'utf8').trimEnd();
const AS = { email: 'test@example.com', password: 'password' };

export default {
  app: 'laravel',
  description: 'Day 40 of Vue for Laravel developers: server-side rendering with Inertia’s SSR server, Pest feature tests with assertInertia for pages, forms, deferred props and policies, Vitest through Vite+, asset versioning, and a deploy script.',
  practiceTime: '45–60 min',
  goal: 'The first visit to any page arrives as rendered HTML, the bookings features have tests that go through Laravel and Inertia, and a deploy is one script that leaves open tabs working.',
  intro: [
    'The app works. Today is about the parts that make it ready to run for real: pages that arrive rendered, tests for what the last four lessons built, and the steps of a deploy, including what happens to a browser tab that is open while the new version goes out.',
  ],
  sections: [
    {
      title: 'Rendered on the server',
      blocks: [
        {
          title: '1. SSR in the kit',
          text: [
            '[Server-side rendering](L#29) works the same way with Inertia, and the kit has it set up. In development, the Vite plugin renders first visits itself. In production, a small Node.js process, the **SSR server**, renders each first visit: Laravel sends it the page object and puts the HTML it gets back into the page. `config/inertia.php` says where that server listens:',
          ],
          path: 'config/inertia.php',
          project: true,
          lang: 'php',
          code: kit('config/inertia.php'),
          serveAs: AS,
          serveSsr: true,
          serve: [{ path: '/bookings/1', grep: '<title[^>]*>[^<]*</title>|<h1[^>]*>[^<]*</h1>|<p[^>]*>Loading…</p>' }],
          serveLabel: 'After npm run build:ssr and php artisan inertia:start-ssr',
          after: [
            '`npm run build:ssr` builds the client and a server bundle into `bootstrap/ssr`; `php artisan inertia:start-ssr` starts the server on port 13714. The first visit now has the title and the page in its HTML, and the deferred prop’s fallback, since the server renders the page before that prop exists.',
            'When the SSR server is down, Laravel sends the page without the HTML and the browser renders it, as before. The page still works, only its first paint is later; `php artisan inertia:check-ssr` tells you whether the server is up.',
            'The rules of [hydration](L#31) apply unchanged: code that needs `window` goes in `onMounted`. The kit’s own code follows them; `useCurrentUrl` checks for `window` before it reads it.',
          ],
        },
      ],
    },
    {
      title: 'Tests through the whole stack',
      blocks: [
        {
          title: '2. A manager in tests',
          text: ['A factory state makes a manager in one call:'],
          path: 'database/factories/UserFactory.php',
          project: true,
          lang: 'php',
          defer: true,
          code: file('UserFactory.php'),
        },
        {
          title: '3. assertInertia',
          text: [
            'A feature test sends a request through Laravel, middleware and all, as the kit’s own tests do. `assertInertia` checks the Inertia page in the answer: `component` for the page’s name, `has` for a prop and its size, `where` for a value, `missing` for a prop that must not be there. `loadDeferredProps` makes the request Inertia makes for deferred props, and checks its answer.',
            'Validation, redirects and policies are plain Laravel, so they are tested as in any Laravel app: `assertSessionHasErrors`, `assertRedirect`, `assertForbidden`.',
          ],
          path: 'tests/Feature/BookingTest.php',
          project: true,
          lang: 'php',
          test: true,
          code: file('BookingTest.php'),
          after: [
            'These tests check what each page receives, not how it draws it. That is the line between the two sides: the props are the contract, Pest holds the server to it, and vue-tsc holds the pages to their types.',
          ],
        },
        {
          title: '4. Tests on the Vue side',
          text: [
            'The kit has no JavaScript tests. Vite+ includes Vitest, as `vp test`, so the [tests of the first app](L#25) carry over with no new package. Vitest needs to know where the tests are, or it also runs the ones in `node_modules`:',
          ],
          path: 'vite.config.ts',
          project: true,
          defer: true,
          code: file('vite.config.ts'),
        },
        {
          path: 'package.json',
          text: ['A script to run them once, as CI does:'],
          project: true,
          lang: 'json',
          defer: true,
          code: file('package.json'),
        },
        {
          path: 'composer.json',
          text: ['And `composer ci:check` runs them with everything else:'],
          project: true,
          lang: 'json',
          defer: true,
          code: file('composer.json'),
        },
        {
          path: 'resources/js/lib/dates.test.ts',
          text: [
            'The functions in `lib/` are where the page’s arithmetic lives, so they are what to test here. The test imports from `vite-plus/test`, the same API as `vitest`:',
          ],
          project: true,
          run: 'npm run test:unit',
          code: file('dates.test.ts'),
          after: [
            'A page component could be tested too, by mounting it with props as a controller would send them. The props are already checked by Pest and the types by vue-tsc, so the tests that pay for themselves on this side are those of the logic in `lib/` and composables.',
          ],
        },
      ],
    },
    {
      title: 'The deploy',
      blocks: [
        {
          title: '5. A tab opened before the deploy',
          text: [
            'A staff member leaves the list open, and a new version is deployed. Their next click asks for JSON with the old version’s scripts still loaded. Inertia sends the **asset version** with every visit, the `version` in the page object, and the kit’s `HandleInertiaRequests` computes it from the build’s `manifest.json`, so every build has a new one.',
            'When the versions differ, Laravel answers 409 with an `X-Inertia-Location` header, and Inertia loads that URL as a full page, with the new scripts:',
          ],
          path: 'deploy.sh',
          project: true,
          lang: 'shell',
          code: file('deploy.sh'),
          serveAs: AS,
          serve: [{ path: '/bookings', inertia: true, version: 'a-version-from-before-the-deploy', show: 'conflict', status: 409 }],
          serveLabel: 'A visit from a tab with the old scripts',
          after: [
            'The script runs on the server, from the app’s folder, once the new code is there. `set -euo pipefail` stops it at the first failing step, so a broken build never goes live behind an `up`. `php artisan inertia:start-ssr` runs under a process manager, such as Supervisor, which starts it again when `inertia:stop-ssr` stops it.',
            'Building on the server needs Node.js there. A build in CI that ships `public/build` and `bootstrap/ssr` with the code does not, and the script then skips `npm ci` and `npm run build:ssr`.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, a test of a page is a request and a search in its HTML:'],
    blocks: [
      {
        path: 'BookingPageTest.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php

$html = file_get_contents('http://localhost:8000/booking.php?id=1');

assert(str_contains($html, '<h1>Sara Haddad</h1>'));`,
        after: [
          'An Inertia test checks data, not markup: the page’s name and its props, which are what the server is responsible for. The HTML they become is the Vue side’s job, with its own types and tests.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Three docs pages and one exercise',
    text: [
      'Read [Server-side rendering](https://laravel.com/inertia/docs/server-side-rendering), [Testing](https://laravel.com/inertia/docs/testing) and [Asset versioning](https://laravel.com/inertia/docs/asset-versioning) in the Inertia docs.',
      '**Exercise.** Add a test that a booking’s edit page sends the booking and the five rooms, and that a guest cannot see it.',
    ],
    blocks: [
      {
        solution: true,
        path: 'tests/Feature/BookingTest.php',
        project: true,
        aside: true,
        lang: 'php',
        test: true,
        code: file('BookingTest-edit.php'),
      },
    ],
  },
  next: 'Tomorrow: a build day, the guests pages again, this time on Laravel and Inertia.',
};
