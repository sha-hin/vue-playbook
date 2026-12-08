// Week 5 · Day 7 · Checkpoint: five broken versions of the server-rendered app. Each is shown folded and
// without change marks; its fix, folded, is compared with it. The reports are what the server really
// sends and logs, and the demos are the pages it really renders.

import { edit } from '../app/week1.mjs';
import { DAY33 } from './33-seo.mjs';
import { DAY34 } from './34-build-public-room-pages.mjs';

const LABEL = '$ npm run build -- --mode demo && npm run preview';
const PATHS = ['/rooms', '/rooms/garden-1', '/rooms/garden-2', '/rooms/sea-view-1', '/rooms/sea-view-2', '/rooms/loft'];

const exercise = ({ n, title, report, path, bug, fix, why }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    { path, project: true, aside: true, noDiff: true, collapse: true, ...bug },
    { solution: 'Show the fix', path, project: true, aside: true, against: 'previous', code: fix, after: why },
  ],
});

const SERVER = DAY33.entryServer;
const CLIENT = DAY33.entryClient;
const ROOM = DAY34.roomPage;
const ROOMS = DAY34.roomsPage;

export default {
  description: 'Day 35 of Vue for Laravel developers, the Week 5 checkpoint: five broken versions of the server-rendered app, from data shared between requests to pages that hydrate wrong or never render.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: five broken copies of this week’s app. Find what is wrong in each, fix it, and say why it broke.',
  intro: [
    'Every version below type-checks, lints and passes its tests. Their mistakes only show where this week’s code runs: in what the server sends, in what it logs, or in the browser’s console during hydration. Each report is the server’s real answer, and each demo the pages it really rendered.',
    'For each one: find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    exercise({
      n: 1,
      title: 'A description from another page',
      report: ['The server is asked for a room, then for one that does not exist. The second page has the first one’s description:'],
      path: 'src/entry-server.ts',
      bug: {
        code: edit(SERVER,
          ["  // The page's title and meta tags, collected while it renders. index.html has the charset and the\n  // viewport already: no defaults.\n  const head = createHead({ disableDefaults: true })\n  app.use(head)\n", '  app.use(head)\n'],
          ['export interface RenderedPage {', "// The page's title and meta tags, collected while it renders. index.html has the charset and the\n// viewport already: no defaults.\nconst head = createHead({ disableDefaults: true })\n\nexport interface RenderedPage {"],
        ),
        serve: [{ path: '/rooms/garden-1', show: 'head' }, { path: '/rooms/nope', status: 404, show: 'head' }],
        serveLabel: LABEL,
      },
      fix: SERVER,
      why: [
        'The head was made once, when the module loaded, and every request added its tags to it. A component on the server is never unmounted, so its tags never leave: “Room not found” wins the title, but the description and `og:title` of Garden 1 are still there, from the request before. On a busy server they also pile up for ever.',
        'Like the app, the router and the stores, the head is per request: made inside `render`.',
      ],
    }),
    exercise({
      n: 2,
      title: 'Rooms loaded twice, and drawn twice',
      report: ['Nothing on the server goes wrong. In the browser, the rooms page asks the API for the rooms it already has, and the console complains.'],
      path: 'src/entry-client.ts',
      bug: {
        code: edit(CLIENT, ["\n// The stores start from what they held on the server, so the first render matches the HTML.\nconst state = document.querySelector('#app-state')?.textContent\nif (state !== undefined && state !== null) {\n  pinia.state.value = parse(state) as typeof pinia.state.value\n}\n", ''], ["import { parse } from 'devalue'\n", '']),
        demo: { wrong: true, height: 1000, open: 'rooms/', paths: PATHS, caption: 'Open the demo in a new tab with the console and the network tab open, and reload: a request for /api/rooms, and a hydration mismatch.' },
      },
      fix: CLIENT,
      why: [
        'The server sent its state in `#app-state`, and nothing read it. The browser’s rooms store starts empty, so the first render says “Loading the rooms…” where the HTML has the list: a mismatch, the list thrown away, and the rooms loaded again.',
        'Hydration needs the same state as the server, not only the same components. The state is put into Pinia before anything renders.',
      ],
    }),
    exercise({
      n: 3,
      title: 'A choice that only appears in the browser',
      report: ['Someone wanted the stay picker only where it can work, in the browser. The page works, and the console complains on every room.'],
      path: 'src/pages/RoomPage.vue',
      bug: {
        code: edit(ROOM,
          ["const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))", "const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))\n\n// The picker needs localStorage, so it is only shown in a browser.\nconst inBrowser = typeof window !== 'undefined'"],
          ['    <label class="stay">', '    <label v-if="inBrowser" class="stay">'],
        ),
        demo: { wrong: true, height: 900, open: 'rooms/loft/', paths: PATHS, caption: 'Open the demo in a new tab with the console open: the picker is there, and so is a hydration mismatch.' },
      },
      fix: ROOM,
      why: [
        '`inBrowser` is `false` on the server and `true` in the browser, so the `v-if` goes one way in the HTML and the other in the first render: a whole element where the server sent none. Vue cannot repair that; it draws that part of the page again.',
        'The picker was never the problem: `useSavedNumber` already reads storage after mounting. Something shown only in the browser is shown after mounting too, with a ref set in `onMounted`, never with a check that differs between the two sides.',
      ],
    }),
    exercise({
      n: 4,
      title: 'A rooms page that answers 500',
      report: ['The list was made shorter on small screens. Now the server answers 500 for it:'],
      path: 'src/pages/RoomsPage.vue',
      bug: {
        broken: 'server',
        expect: 'Could not render /rooms: ReferenceError: window is not defined',
        code: edit(ROOMS,
          ["const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))", "const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))\n\n// On a small screen the descriptions take too much room.\nconst compact = window.matchMedia('(max-width: 600px)').matches"],
          ['      <p>{{ room.description }}</p>', '      <p v-if="!compact">{{ room.description }}</p>'],
        ),
        serve: [{ path: '/rooms', status: 500 }],
        serveLabel: LABEL,
      },
      fix: ROOMS,
      why: [
        '`window` does not exist on the server, and the setup that reads it runs there first. It throws, the server entry’s `errorHandler` keeps the error, and the server answers 500 for the one page guests and search engines see. Without that handler, Vue would have logged it and sent the page with an empty `<main>`, with a 200. The type checker accepts `window`: the app’s TypeScript config has the browser’s types, everywhere.',
        'The fix here is to leave the screen size to CSS, a `@media` rule, which needs no JavaScript and no mismatch. When code must know it, it reads it in `onMounted`.',
      ],
    }),
    exercise({
      n: 5,
      title: 'Every room is not found',
      report: ['The room page was made to load like the staff pages, in `onMounted`. In the browser it works. Here is what the server sends for the Loft, and for a room that does not exist:'],
      path: 'src/pages/RoomPage.vue',
      bug: {
        code: edit(ROOM,
          ["import { computed, onMounted, onServerPrefetch, useSSRContext } from 'vue'", "import { computed, onMounted } from 'vue'"],
          ["import type { PageContext } from '../entry-server'\n", ''],
          [ROOM.slice(ROOM.indexOf('// The same list as the rooms page'), ROOM.indexOf('onMounted(() => {')), ''],
        ),
        serve: [{ path: '/rooms/loft', show: 'head' }, { path: '/rooms/nope', show: 'status' }],
        serveLabel: LABEL,
      },
      fix: ROOM,
      why: [
        'Without `onServerPrefetch`, the server renders before any room is loaded: every room page is “Room not found” in its title, and “Loading the room…” in its HTML, with a 200 even for a room that does not exist. A search engine indexes that. The browser loads the rooms and fixes the page, so nobody notices who only looks in a browser.',
        'A server-rendered page is checked by what the server sends: `curl` it, or view its source, not only the page in a browser.',
      ],
    }),
  ],
  next: 'Next week: Laravel. The same app with Inertia, Laravel’s routes and controllers, and its own server rendering.',
};
