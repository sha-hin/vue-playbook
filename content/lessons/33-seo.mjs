// Week 5 · Day 5 · SEO for the public pages: @unhead/vue on both sides, titles from the routes, a page's
// own title and meta tags with useSeoMeta, staff pages kept out of search engines, and where Nuxt fits.

import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../app/week5/day33/${name}`, import.meta.url), 'utf8').replace(/\n$/, '');

const PACKAGE_JSON = read('package.json');
const ENTRY_SERVER = read('entry-server.ts');
const ENTRY_CLIENT = read('entry-client.ts');
const APP_VUE = read('App.vue');
const ROUTER = read('router.ts');
const INDEX_HTML = read('index.html');
const LAYOUT = read('PublicLayout.vue');
const PAGE = read('RoomsPage.vue');

export const DAY33 = { pkg: PACKAGE_JSON, entryServer: ENTRY_SERVER, entryClient: ENTRY_CLIENT, app: APP_VUE, router: ROUTER, indexHtml: INDEX_HTML, publicLayout: LAYOUT, roomsPage: PAGE };

export default {
  description: 'Day 33 of Vue for Laravel developers: SEO for the public pages. A title and meta tags for every page with @unhead/vue, rendered on the server, the staff area kept out of search engines, and where Nuxt fits.',
  practiceTime: '45–60 min',
  goal: 'Every page has a title of its own, the public pages arrive with their title, description and link-preview tags in the HTML, and the staff pages ask search engines to stay out.',
  intro: [
    'A search engine and a link preview read a page’s `<head>`: its title, its description, a few tags for previews. The rooms page has the rooms in its HTML now, but its head still says “Bookings”, the same for every page, set by JavaScript after the page has loaded. Today each page gets its own head, written by the page itself and rendered on the server.',
  ],
  sections: [
    {
      title: 'A head for every page',
      blocks: [
        {
          title: '1. What a head needs',
          table: [
            ['Tag', 'Read by'],
            ['`<title>`', 'The browser’s tab and history, screen readers, and search results, as the link'],
            ['`<meta name="description">`', 'Search results, as the text under the link'],
            ['`<meta property="og:title">`, `og:description`, `og:type`', 'Link previews in chat and social apps (the Open Graph tags)'],
            ['`<meta name="robots" content="noindex">`', 'Search engines: leave this page out of the results'],
          ],
          after: [
            'In the browser, `document.title = …` is enough, as the router has done so far. On the server there is no `document`; the tags must be collected while the page renders and written into the HTML. **unhead** does both: components declare their head, and it writes the tags on the server and keeps them up to date in the browser. Nuxt uses it for the same job.',
          ],
        },
        {
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install @unhead/vue',
        },
        {
          path: 'package.json',
          project: true,
          lang: 'json',
          defer: true,
          code: PACKAGE_JSON,
        },
        {
          title: '2. A head on each side',
          text: [
            'Like the stores, the head is made for each request on the server. `createHead` from `@unhead/vue/server` collects the tags; after the render, `renderSSRHead` writes them as HTML, which goes into the page’s head with the state:',
          ],
          path: 'src/entry-server.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ENTRY_SERVER,
          after: [
            'A page the browser draws gets a plain title and the robots tag from the server, so even the empty staff shell is named and kept out of search results.',
          ],
        },
        {
          text: ['In the browser, `createHead` from `@unhead/vue/client` takes over the tags the server wrote and changes them as the pages change:'],
          path: 'src/entry-client.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ENTRY_CLIENT,
        },
        {
          text: ['The title is now the head’s job, on every page, so `index.html` no longer has one of its own:'],
          path: 'index.html',
          project: true,
          lang: 'html',
          defer: true,
          code: INDEX_HTML,
        },
      ],
    },
    {
      title: 'Titles',
      blocks: [
        {
          title: '3. useHead',
          text: [
            '`useHead({ … })` in a component adds to the page’s head while the component is on the page. A value can be a function: unhead calls it again when what it reads changes. `App.vue` gives every page the title from its route, and keeps search engines out of every page that is not public:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: APP_VUE,
          after: ['`titleTemplate` wraps whatever title the page ends up with: “Guests · Bookings”.'],
        },
        {
          text: ['The router’s `afterEach` that set `document.title` goes:'],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
        },
        {
          title: '4. A title template for the public pages',
          text: ['The public pages carry the name guests know. A component deeper in the page wins over `App.vue`, so the public layout sets its own template:'],
          path: 'src/layouts/PublicLayout.vue',
          project: true,
          defer: true,
          code: LAYOUT,
        },
        {
          title: '5. useSeoMeta',
          text: [
            '`useSeoMeta` is `useHead` for the meta tags search engines and previews read, with one typed key for each: `description`, `ogTitle`, `ogDescription`, `ogType`. A typo in a key is a type error, where a hand-written `<meta property="og:titel">` would silently do nothing:',
          ],
          path: 'src/pages/RoomsPage.vue',
          project: true,
          noFormat: true,
          serve: ['/rooms', '/'],
          serveLabel: '$ npm run build -- --mode demo && npm run preview',
          code: PAGE,
          demo: { height: 1000, open: 'rooms/', paths: ['/rooms'], caption: 'Open the demo in a new tab and look at the page source: the title, the description and the Open Graph tags are in the HTML.' },
          after: [
            'The rooms page in the report arrives with its title, description and Open Graph tags; the staff shell with its plain title and the robots tag. The rooms route lost its `meta.title`: the page sets its own title now.',
          ],
        },
      ],
    },
    {
      title: 'Where Nuxt fits',
      blocks: [
        {
          title: '6. What this week built by hand',
          text: [
            '**Nuxt** is a framework on top of Vue that does all of this week for you, and is how most Vue apps that need server rendering are built. Each part of this week has its Nuxt counterpart:',
          ],
          table: [
            ['Built here', 'In Nuxt'],
            ['`server.ts`, `entry-server.ts`, `entry-client.ts`', 'Built in: server rendering is on by default'],
            ['A router made for each request, from a list of routes', 'Routes from the files in `pages/`, made for each request'],
            ['`onServerPrefetch`, a store, the state sent with devalue', '`useFetch` and `useAsyncData`: data loaded on the server and sent with the page'],
            ['`meta.serverRendered` on the public routes', '`routeRules`: rendered on the server, prerendered at build, or drawn in the browser, per route'],
            ['@unhead/vue, set up on both sides', '`useHead` and `useSeoMeta`, available everywhere'],
            ['The mock API and its handlers', 'Server routes in `server/`, the app’s own API next to it'],
          ],
          after: [
            'Nuxt is worth it for an app whose public side is most of it. For this app, a dashboard with a few public pages, the hand-built version is small, and knowing it is what makes Nuxt make sense: every Nuxt feature in that table is one of this week’s problems, solved for you. The next week takes another route again: Laravel renders the pages, with Inertia.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In a PHP template, the head is written with the page:'],
    blocks: [
      {
        path: 'rooms.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<head>
    <title>Our rooms · Rooms to stay</title>
    <meta name="description" content="<?= htmlspecialchars($description) ?>">
    <meta property="og:title" content="Our rooms">
</head>`,
        after: [
          'The same tags. The difference is who knows them: in PHP the layout writes the head, and a page passes its title up to it, often through a variable set before the layout is included. With unhead, any component on the page adds to the head, and the deepest one wins, on the server and later in the browser.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [useHead()](https://unhead.unjs.io/docs/vue/head/api/composables/use-head) and [useSeoMeta()](https://unhead.unjs.io/docs/vue/head/api/composables/use-seo-meta) in the unhead documentation.',
      '**Exercise.** The sign-in page has the title “Sign in · Bookings” from its route. Give the not-found page a title that says which address was not found, “No page at /something · Bookings”, from the page itself.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/pages/NotFoundPage.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: `<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

useHead({ title: () => \`No page at \${route.path}\` })
</script>

<template>
  <h2>Page not found</h2>
  <p>
    There is no page at this address.
    <RouterLink :to="{ name: 'bookings' }">See the bookings</RouterLink>.
  </p>
</template>`,
        after: ['The page’s own `useHead` wins over the title of its route, and the function keeps it right when the address changes.'],
      },
    ],
  },
  next: 'Tomorrow is a build day: a page for every room, rendered on the server with its own title, and hydrated without a single mismatch.',
};
