// Week 5 · Day 4 · Router and store on the server: rooms from the API, a rooms store loaded with
// onServerPrefetch, the mock API on the server, the store's state sent to the browser with devalue, and
// a status code from the page through useSSRContext.

import { readFileSync } from 'node:fs';
import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';

const read = (name) => readFileSync(new URL(`../app/week5/day32/${name}`, import.meta.url), 'utf8').replace(/\n$/, '');

const SEED = read('seed.ts');
const PARSE = read('rooms.ts');
const HANDLERS = read('handlers.ts');
const NODE = read('node.ts');
const API = read('api.ts');
const STORE = read('roomsStore.ts');
const PAGE = read('RoomsPage.vue');
const ENTRY_SERVER = read('entry-server.ts');
const ENTRY_CLIENT = read('entry-client.ts');
const SERVER = read('server.ts');
const PACKAGE_JSON = read('package.json');

// The page before it sets a status: it only waits for its rooms.
const PAGE_PREFETCH = await pretty(edit(PAGE,
  ["import { onMounted, onServerPrefetch, useSSRContext } from 'vue'", "import { onMounted, onServerPrefetch } from 'vue'"],
  ["import type { PageContext } from '../entry-server'\n", ''],
  [PAGE.slice(PAGE.indexOf('const page = import.meta.env.SSR'), PAGE.indexOf('onMounted(() => {')), 'onServerPrefetch(() => store.load())\n'],
), 'vue');

// The server entry before it sends the state and the status.
const ENTRY_SERVER_FIRST = await pretty(edit(ENTRY_SERVER,
  ["import { stringify } from 'devalue'\n", ''],
  [ENTRY_SERVER.slice(ENTRY_SERVER.indexOf('/** What a page tells the server'), ENTRY_SERVER.indexOf('export interface RenderedPage')), ''],
  ["  /** Tags for the page's <head>: here, the state of its stores. */\n  head: string\n  status: number\n", ''],
  ["    return { html: null, head: '', status: 200 }", '    return { html: null }'],
  ['  const { app, router, pinia } = createApp', '  const { app, router } = createApp'],
  [ENTRY_SERVER.slice(ENTRY_SERVER.indexOf('  const context: PageContext = {}'), ENTRY_SERVER.lastIndexOf('}')), '  return { html: await renderToString(app) }\n'],
), 'ts');

export const DAY32 = { seed: SEED, parse: PARSE, handlers: HANDLERS, node: NODE, api: API, store: STORE, roomsPage: PAGE, entryServer: ENTRY_SERVER, entryClient: ENTRY_CLIENT, server: SERVER, pkg: PACKAGE_JSON };

export default {
  description: 'Day 32 of Vue for Laravel developers: router and store on the server. Rooms from the API loaded with onServerPrefetch, the store’s state sent to the browser safely, and an HTTP status set by the page.',
  practiceTime: '60–75 min',
  goal: 'The rooms page loads its rooms from the API on the server, sends them to the browser inside the page so nothing is loaded twice, and answers 503 when the API is down.',
  intro: [
    'The rooms are a list in the app’s code. Real rooms live behind the API, like the bookings, and a page rendered on the server has to wait for them: the server must not send a page that says “Loading”. Once it has them, the browser needs them too, to hydrate the same page. Today: data on the server, and its trip to the browser.',
  ],
  sections: [
    {
      title: 'Rooms from the API',
      blocks: [
        {
          title: '1. The mock API serves the rooms',
          text: ['The rooms move from the app into the mock API’s data, behind a public route with no token:'],
          path: 'src/mocks/seed.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: SEED,
        },
        {
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
          after: [
            '`*/api/rooms` matches at any address. The other routes are only called by the browser, where a path is relative to the page; this one is also called by the server, which asks a full address such as `http://localhost:5173/api/rooms`.',
          ],
        },
        {
          text: ['`src/data/rooms.ts` stops holding the rooms and checks them instead, as for the bookings:'],
          path: 'src/data/rooms.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: PARSE,
        },
        {
          title: '2. A store for the rooms',
          path: 'src/stores/rooms.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: STORE,
          after: ['`load` does nothing when the rooms are already there. That is what makes the next step work: on a page the server rendered, they will be.'],
        },
      ],
    },
    {
      title: 'Waiting on the server',
      blocks: [
        {
          title: '3. onServerPrefetch',
          text: [
            '`renderToString` renders once, without waiting for anything a component starts. `onServerPrefetch` gives it something to wait for: a function returning a promise, which the server awaits before it renders that component. It only runs on the server. In the browser, `onMounted` loads the rooms, for when the page was not rendered on the server:',
          ],
          path: 'src/pages/RoomsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: PAGE_PREFETCH,
        },
        {
          title: '4. Where the server reaches the API',
          text: [
            'In the browser, `/api/rooms` is relative to the page. The server has no page: it needs a full address. `api.ts` gets an **origin** to put in front, empty in the browser:',
          ],
          path: 'src/api.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: API,
        },
        {
          text: ['The mock API runs on the server too, with MSW’s Node.js version, so the server’s requests get the same answers as the browser’s:'],
          path: 'src/mocks/node.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: NODE,
        },
        {
          text: ['The server entry starts it, and takes the origin from the server:'],
          path: 'src/entry-server.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ENTRY_SERVER_FIRST,
          after: [
            'The origin is the same for every request, so a module variable is right for it. What differs between requests, the app, its router and its stores, is made in `render`, every time.',
          ],
        },
      ],
    },
    {
      title: 'The state goes with the page',
      blocks: [
        {
          title: '5. Why the state must travel',
          text: [
            'The server rendered the rooms; the browser’s stores start empty. Without more, the browser would render “Loading the rooms…” over the server’s list, a mismatch, and load the rooms a second time. The server sends what its stores hold with the page, and the browser starts from it.',
            '`pinia.state.value` is the state of every store, as one object. It cannot go into the page as plain `JSON.stringify`: a room description containing `</script>` would end the script tag, and the rest would run as HTML. **devalue** writes it with every `<` escaped, and keeps values JSON cannot, such as dates:',
          ],
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install devalue',
        },
        {
          path: 'package.json',
          project: true,
          lang: 'json',
          defer: true,
          code: PACKAGE_JSON,
        },
        {
          title: '6. A status for the page',
          text: [
            'The server sends 200 for every page, including a rooms page whose rooms failed to load. A cache or a search engine would keep that page. `useSSRContext()` gives a component the object passed to `renderToString`; the page puts a status in it, and the server sends it. It exists only on the server, so the page asks for it only there:',
          ],
          path: 'src/pages/RoomsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: PAGE,
        },
        {
          title: '7. The server entry sends both',
          path: 'src/entry-server.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ENTRY_SERVER,
          after: [
            'The state goes in a `<script type="application/json">`: data the browser does not run, only reads.',
            'An error thrown in a component, in its setup or its render, does not make `renderToString` fail: Vue logs it and renders the rest. Without the `errorHandler`, the server would send a page with a hole in it, with a 200. With it, the render throws, and the server answers 500 and logs the error.',
          ],
        },
        {
          path: 'server.ts',
          project: true,
          defer: true,
          code: SERVER,
        },
        {
          title: '8. The browser starts from it',
          text: ['Right after making the app, before anything renders, the client entry puts the server’s state into Pinia:'],
          path: 'src/entry-client.ts',
          project: true,
          noFormat: true,
          serve: ['/rooms'],
          serveLabel: '$ npm run build -- --mode demo && npm run preview',
          code: ENTRY_CLIENT,
          demo: { height: 1000, open: 'rooms/', paths: ['/rooms'], caption: 'Open the demo in a new tab with the network tab of the developer tools open: the page arrives with its rooms, and no request for /api/rooms follows.' },
          after: [
            'The page in the report has its rooms in `#app`, and the same rooms in `#app-state`, as devalue writes them: a list of values that point at each other by position. The browser’s rooms store starts loaded, `load` returns at once, and hydration finds the HTML it would have drawn.',
          ],
        },
      ],
    },
    {
      title: 'One app per request',
      blocks: [
        {
          title: '9. What a shared store would do',
          text: ['It is tempting to make Pinia once, at the top of `app.ts`, as the client did before this week:'],
          path: 'src/app.ts (wrong on a server)',
          lang: 'ts',
          fragment: true,
          code: String.raw`// One Pinia for every request the server handles.
const pinia = createPinia()

export function createApp(history: RouterHistory, hydrate: boolean): BookingsApp {
  const app = hydrate ? createSSRApp(App) : createBrowserApp(App)
  app.use(pinia)
  // …
}`,
          after: [
            'In the browser that is one visitor, so one store is right. On the server it is every visitor of the site at once: one request’s data stays in the store for the next, and two requests rendering at the same moment share it. Today it would be rooms, the same for everyone. With anything personal, a guest’s booking or a staff member’s name, it would be one person’s data in another’s page. The rule has no exception: anything with state is made inside `createApp`.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A PHP page fetches its data before it writes any HTML:'],
    blocks: [
      {
        path: 'rooms.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$rooms = json_decode(file_get_contents('https://api.example.com/rooms'), true);

if ($rooms === null) {
    http_response_code(503);
}
?>
<script type="application/json" id="app-state"><?= json_encode($rooms, JSON_HEX_TAG) ?></script>`,
        after: [
          '`JSON_HEX_TAG` does what devalue does for `<`. The rest is the same idea: load, then render, and say what happened in the status. What PHP never needs is the trip to the browser: its page is done once sent. Here the same components run again in the browser, and they must start where the server left off.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Server Side Rendering (SSR)](https://pinia.vuejs.org/ssr/) in the Pinia guide, and the [Cross-Request State Pollution](https://vuejs.org/guide/scaling-up/ssr#cross-request-state-pollution) part of the Vue SSR guide.',
      '**Exercise.** The rooms store loads the rooms once per app. On the server that is once per request, which is right; in the browser it is once per visit. Make sure a failed load on the server is tried again in the browser: test the store, with the API mocked, starting from a state where `loaded` is false and `error` is set.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/__tests__/rooms.spec.ts',
        project: true,
        aside: true,
        noFormat: true,
        test: true,
        code: await pretty(String.raw`import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { request } from '../api'
import { useRoomsStore } from '../stores/rooms'
import type { Room } from '../types'

vi.mock('../api', { spy: true })

const loft: Room = {
  slug: 'loft',
  name: 'Loft',
  sleeps: 4,
  nightlyRateCents: 18000,
  description: 'The top floor.',
}

describe('the rooms store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(request).mockReset()
  })

  it('loads again in the browser when the server could not', async () => {
    const store = useRoomsStore()
    // The state the server sent: the rooms failed to load there.
    store.$patch({ loaded: false, error: 'The server is down.' })
    vi.mocked(request).mockResolvedValueOnce([loft])

    await store.load()

    expect(store.rooms).toEqual([loft])
    expect(store.error).toBeNull()
  })

  it('does not load what the server already sent', async () => {
    const store = useRoomsStore()
    store.$patch({ rooms: [loft], loaded: true })

    await store.load()

    expect(request).not.toHaveBeenCalled()
  })
})`, 'ts'),
        after: ['`$patch` sets a store’s state from outside, as the client entry does with what the server sent. The second case guards the other half: what the server loaded is never loaded again.'],
      },
    ],
  },
  next: 'Tomorrow: a title and meta tags for every public page, and where Nuxt fits.',
};
