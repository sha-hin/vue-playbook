// Week 5 · Day 2 · The Vite SSR build: public room pages, a router made for each app, one app factory
// with a client and a server entry, an Express server that renders with Vite in development and from
// the build in production.

import { readFileSync } from 'node:fs';
import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY20 } from './20-build-guests-pages.mjs';
import { DAY22 } from './22-no-silent-failures.mjs';
import { DAY25 } from './25-test-suite.mjs';
import { DAY26 } from './26-deploy-the-spa.mjs';
import { DAY27 } from './27-build-occupancy-report.mjs';
import { DAY29 } from './29-server-rendered-pages.mjs';

const read = (name) => readFileSync(new URL(`../app/week5/${name}`, import.meta.url), 'utf8').replace(/\n$/, '');

// ── Rooms for the public pages ──
const TYPES = await pretty(`${DAY20.types}

/** A room as the public pages show it to guests. */
export interface Room {
  /** The room's part of its url, such as sea-view-1. */
  slug: string
  name: string
  sleeps: number
  /** The price of one night, in cents. */
  nightlyRateCents: number
  description: string
}`, 'ts');

const ROOMS = read('rooms.ts');
const PUBLIC_LAYOUT = read('PublicLayout.vue');
const ROOMS_PAGE = await pretty(read('RoomsPage.vue'), 'vue');

// ── A router for each app ──
const R = DAY27.router;
const ROUTER = await pretty(edit(R,
  ["import { createRouter, createWebHistory } from 'vue-router'\n", "import { createRouter } from 'vue-router'\nimport type { Router, RouteRecordRaw, RouterHistory } from 'vue-router'\n"],
  ['    title?: string\n  }', '    title?: string\n    /** The server renders this route and every route nested in it; the browser hydrates it. */\n    serverRendered?: boolean\n  }'],
  ['export const router = createRouter({\n  history: createWebHistory(import.meta.env.BASE_URL),\n  routes: [', "const routes: RouteRecordRaw[] = [\n  {\n    path: '/rooms',\n    component: () => import('../layouts/PublicLayout.vue'),\n    meta: { serverRendered: true },\n    children: [\n      {\n        path: '',\n        name: 'rooms',\n        meta: { title: 'Our rooms' },\n        component: () => import('../pages/RoomsPage.vue'),\n      },\n    ],\n  },"],
  ['  ],\n})\n\n// Before every navigation', "]\n\n/** The app's router, with the history of where it runs: the browser's, or one in memory on the server. */\nexport function createAppRouter(history: RouterHistory): Router {\n  const router = createRouter({ history, routes })\n\n// Before every navigation"],
  ['router.beforeEach((to) => {\n  const session = useSessionStore()\n  if (to.meta.requiresAuth === true && !session.signedIn) {', 'router.beforeEach((to) => {\n  if (to.meta.requiresAuth === true && !useSessionStore().signedIn) {'],
  ['router.afterEach((to) => {\n  document.title', "router.afterEach((to) => {\n  // The server has no document: the title of a page it renders comes later this week.\n  if (import.meta.env.SSR) {\n    return\n  }\n  document.title"],
) + '\n\n  return router\n}', 'ts');

// ── Two entries ──
const APP_FACTORY = read('app.ts');
const ENTRY_SERVER = read('entry-server.ts');

const ENTRY_CLIENT = await pretty(edit(DAY26.main,
  ["import { createPinia } from 'pinia'\nimport { createApp } from 'vue'\n", "import { createWebHistory } from 'vue-router'\n"],
  ["import App from './App.vue'\n", "import { createApp } from './app'\n"],
  ["import { router } from './router'\n", ''],
  ["const app = createApp(App)\nconst pinia = createPinia()\napp.use(pinia)\n", `const container = document.querySelector('#app')
if (container === null) {
  throw new Error('index.html has no element with the id app.')
}
// A page the server rendered has its HTML in #app already: the app hydrates it. Any other page, such as
// the staff area, is drawn here, as before.
const { app, router, pinia } = createApp(
  createWebHistory(import.meta.env.BASE_URL),
  container.hasChildNodes(),
)
`],
  ["app.use(router)\napp.mount('#app')", "// The first page is matched, and its code loaded, before the app is mounted: hydration needs the page\n// the server rendered.\nawait router.isReady()\napp.mount(container)"],
), 'ts');

const APP_VUE = await pretty(edit(DAY22.app,
  ["import { provide, readonly, ref, watch } from 'vue'", "import { onMounted, provide, readonly, ref, watch } from 'vue'"],
  [`// The theme lives on <html>, where main.css reads it: the page outside the app follows too.
watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
  },
  { immediate: true },
)`, `// The theme lives on <html>, where main.css reads it: the page outside the app follows too. Only the
// browser has a page, so it is set once the app is mounted, and on every change after that.
onMounted(() => {
  document.documentElement.dataset.theme = theme.value
})
watch(theme, (value) => {
  document.documentElement.dataset.theme = value
})`],
), 'vue');

const INDEX_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bookings</title>
    <!--app-head-->
  </head>
  <body>
    <div id="app"><!--app-html--></div>
    <script type="module" src="/src/entry-client.ts"></script>
  </body>
</html>`;

// ── The server ──
const SERVER = read('server.ts');
const TSCONFIG_NODE = edit(DAY29.tsconfigNode, ['    "scripts/**/*"\n', '    "scripts/**/*",\n    "server.ts"\n']);
const PACKAGE_JSON = edit(DAY25.pkg,
  ['    "dev": "vite",\n', '    "dev": "node server.ts",\n'],
  ['    "build": "run-p type-check \\"build-only {@}\\" --",\n', '    "build": "run-p type-check \\"build-only -- {@}\\" --",\n'],
  ['    "preview": "vite preview",\n', '    "preview": "cross-env NODE_ENV=production node server.ts",\n'],
  ['    "build-only": "vite build",\n', '    "build-only": "run-s \\"build:client -- {@}\\" \\"build:server -- {@}\\" --",\n    "build:client": "vite build --outDir dist/client",\n    "build:server": "vite build --ssr src/entry-server.ts --outDir dist/server",\n'],
  ['  "dependencies": {\n', '  "dependencies": {\n    "compression": "^1.8.1",\n    "express": "^5.2.1",\n'],
  ['    "pinia": "^4.1.0",\n', '    "pinia": "^4.1.0",\n    "sirv": "^3.0.2",\n'],
  ['    "@tsconfig/node24": "^24.0.5",\n', '    "@tsconfig/node24": "^24.0.5",\n    "@types/compression": "^1.8.1",\n    "@types/express": "^5.0.6",\n'],
  ['    "@vue/tsconfig": "^0.9.1",\n', '    "@vue/tsconfig": "^0.9.1",\n    "cross-env": "^10.1.0",\n'],
);

export const DAY30 = { types: TYPES, rooms: ROOMS, publicLayout: PUBLIC_LAYOUT, roomsPage: ROOMS_PAGE, router: ROUTER, appFactory: APP_FACTORY, entryServer: ENTRY_SERVER, entryClient: ENTRY_CLIENT, app: APP_VUE, indexHtml: INDEX_HTML, server: SERVER, tsconfigNode: TSCONFIG_NODE, pkg: PACKAGE_JSON };

export default {
  description: 'Day 30 of Vue for Laravel developers: the Vite SSR build. Public room pages, a router and an app made for each request, a client and a server entry, and an Express server for development and production.',
  practiceTime: '60–75 min',
  goal: 'The app has its first public page, the list of rooms, sent by a server as finished HTML and hydrated in the browser, while the staff area goes on as before.',
  intro: [
    'The [script that rendered rooms](L#29) had no build: one file, a template as a string. The real app has `.vue` files, TypeScript, CSS and a router, which only Vite understands. Vite can build an app for a server too. Today the app gets the files that takes: an entry for each side, and a small server that asks Vite for the HTML of each page.',
  ],
  sections: [
    {
      title: 'A public page',
      blocks: [
        {
          title: '1. Rooms for guests',
          text: ['The public pages show rooms, not bookings. A room gets a type, and for now its data is a list in the app; it comes from the API later this week:'],
          path: 'src/types.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: TYPES,
        },
        {
          path: 'src/data/rooms.ts',
          project: true,
          defer: true,
          code: ROOMS,
        },
        {
          title: '2. A layout and a page',
          text: ['Guests do not see the staff menu. The public pages get a layout of their own, and the first of them lists the rooms:'],
          path: 'src/layouts/PublicLayout.vue',
          project: true,
          defer: true,
          code: PUBLIC_LAYOUT,
        },
        {
          path: 'src/pages/RoomsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: ROOMS_PAGE,
        },
      ],
    },
    {
      title: 'An app for each request',
      blocks: [
        {
          title: '3. A router made on demand',
          text: [
            'A server renders many pages at once, one for each request, and each needs its own app, router and stores: one guest’s page must never see another’s. So the router becomes a function that makes one, given its **history**. In the browser that is `createWebHistory`, the address bar; on the server, `createMemoryHistory`, a history that lives in memory.',
          ],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
          after: [
            '`/rooms` is marked `serverRendered`. The guard now asks for the session store only for a page that needs a session: on the server, a store that reads `localStorage` is a store that fails. The title waits until a lesson of its own: the server has no `document`.',
          ],
        },
        {
          title: '4. One function makes the app',
          text: ['`app.ts` makes the whole app: the root component, Pinia and the router. Both sides call it, the server once per request:'],
          path: 'src/app.ts',
          project: true,
          defer: true,
          code: APP_FACTORY,
          after: ['`createSSRApp` when the page came from the server, to hydrate it; `createApp`, the plain one, for a page the browser draws from nothing.'],
        },
      ],
    },
    {
      title: 'Two entries',
      blocks: [
        {
          title: '5. The server entry',
          text: ['The **server entry** is the code the server runs for a request: make an app, go to the page asked for, wait for the router, render.'],
          path: 'src/entry-server.ts',
          project: true,
          defer: true,
          code: ENTRY_SERVER,
          after: [
            '`router.resolve(url)` finds the route without going there. The staff pages are not rendered here, before any of their code runs: they need a session only the browser has, and they are never shown to a search engine.',
          ],
        },
        {
          title: '6. The client entry',
          text: [
            '`main.ts` becomes the **client entry**, `entry-client.ts`: the code that runs in the browser, as `main.ts` did. The mock API, the error handlers and the reload after a deploy stay; making the app moves to `app.ts`:',
          ],
          path: 'src/entry-client.ts',
          project: true,
          noFormat: true,
          defer: true,
          remove: ['src/main.ts'],
          code: ENTRY_CLIENT,
          after: [
            '`container.hasChildNodes()` is how the browser knows what it got: a page from the server has HTML in `#app`, a staff page has none. `await router.isReady()` before mounting matters for hydration: the app must start on the same page the server rendered, with its code loaded.',
          ],
        },
        {
          title: '7. Two places in the template',
          text: ['`index.html` gets two placeholders, for the server to fill: one for tags in the head, one for the page. And it loads the client entry:'],
          path: 'index.html',
          project: true,
          lang: 'html',
          defer: true,
          code: INDEX_HTML,
        },
        {
          title: '8. Browser code in a shared component',
          text: [
            '`App.vue` now runs on the server too, for every public page, and its theme code reaches for `document.documentElement` as soon as it runs. The server has no document: the render would throw. Set in `onMounted`, it only runs in the browser:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: APP_VUE,
        },
      ],
    },
    {
      title: 'The server',
      blocks: [
        {
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install express compression sirv\nnpm install -D @types/express @types/compression cross-env',
        },
        {
          title: '9. Scripts for both builds',
          text: [
            '`npm run dev` and `npm run preview` now start the server. `build-only` makes two builds: `dist/client`, the files the browser downloads, as before; and `dist/server`, the server entry bundled for Node.js with `--ssr`. `{@}` hands both of them what follows `--`, so `npm run build -- --mode demo` builds both in the demo mode. The `--` before each `{@}`, in `build` too, makes npm pass `--mode` on to Vite instead of reading it as an npm setting, which the scaffold’s `build` did:',
          ],
          path: 'package.json',
          project: true,
          lang: 'json',
          defer: true,
          code: PACKAGE_JSON,
        },
        {
          path: 'tsconfig.node.json',
          project: true,
          lang: 'json',
          defer: true,
          code: TSCONFIG_NODE,
        },
        {
          title: '10. server.ts',
          text: [
            'The server follows Vite’s own SSR template, written in TypeScript for Node.js to run directly. In development, Vite runs inside it, in middleware mode: it compiles files on request, and `vite.ssrLoadModule` loads the server entry from the source, so a change shows on the next reload. In production, it sends the files of `dist/client` and renders with the built entry.',
          ],
          path: 'server.ts',
          project: true,
          serve: ['/rooms', '/'],
          serveLabel: '$ npm run build -- --mode demo && npm run preview',
          code: SERVER,
          demo: { height: 900, open: 'rooms/', paths: ['/rooms'], caption: 'This page was rendered by the server: open it in a new tab and look at its source, the content is there. The staff area at the root of the demo is drawn in the browser, as before.' },
          after: [
            'The two answers above: `/rooms` arrives with the rooms in its HTML; `/`, the staff area, arrives with an empty `#app`, as every page did before. A failed render answers 500 with a short message, and logs the error with its stack for whoever runs the server.',
            'A static host cannot run this server, so the demos on this site are made another way: the checker that builds them starts the server once, saves the pages it renders as files, and the host sends those. That is static generation, built from the same server render.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A plain PHP site has one entry, its `index.php`, run for every request:'],
    blocks: [
      {
        path: 'index.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$rooms = require 'rooms.php';
require 'templates/layout.php';`,
        after: [
          'PHP gets a fresh start for every request for free: its variables die with the request. Here the server is one Node.js process that serves every request, and its modules live as long as it does. That is why the app is a function that makes a new one each time: anything created at the top of a module would be shared by every guest at once.',
        ],
      },
    ],
  },
  practice: {
    summary: 'One guide page and one exercise',
    text: [
      'Read [Server-Side Rendering](https://vite.dev/guide/ssr) in the Vite guide.',
      '**Exercise.** A link from the staff menu to the public rooms page, so staff can see what guests see.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/layouts/DashboardLayout.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(edit(DAY27.layout, ["    <RouterLink :to=\"{ name: 'occupancy' }\">Occupancy</RouterLink>\n", "    <RouterLink :to=\"{ name: 'occupancy' }\">Occupancy</RouterLink>\n    <RouterLink :to=\"{ name: 'rooms' }\">Public rooms page</RouterLink>\n"]), 'vue'),
        after: ['A RouterLink between the staff area and a server-rendered page changes the page in the browser, with no request for HTML: only a first visit, a reload or a link from outside asks the server.'],
      },
    ],
  },
  next: 'Tomorrow: hydration, the mismatches that break it, and the code that must only run in the browser.',
};
