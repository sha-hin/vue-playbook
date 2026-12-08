// Week 5 · Day 6 · Build day: a public page for every room, rendered on the server with its own title
// and status, sharing the rooms store with the list, and hydrated without a mismatch.

import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../app/week5/day34/${name}`, import.meta.url), 'utf8').replace(/\n$/, '');

const ROOM_PAGE = read('RoomPage.vue');
const ROOMS_PAGE = read('RoomsPage.vue');
const ROUTER = read('router.ts');

export const DAY34 = { roomPage: ROOM_PAGE, roomsPage: ROOMS_PAGE, router: ROUTER };

const PATHS = ['/rooms', '/rooms/garden-1', '/rooms/garden-2', '/rooms/sea-view-1', '/rooms/sea-view-2', '/rooms/loft'];

export default {
  description: 'Day 34 of Vue for Laravel developers, the Week 5 build day: a public page for every room, rendered on the server with its own title and status, and hydrated without a single mismatch.',
  practiceTime: '60–90 min',
  goal: 'Every room has a public page at /rooms/<slug>, linked from the list, arriving with its content, title and description in the HTML, answering 404 for a room that does not exist, and hydrating cleanly.',
  intro: [
    'No new idea today: a feature built with this week’s tools. Each part of the brief is one of them, and each has a way to go wrong that only shows on the server or in the console: a page that says “Loading” to a search engine, a 200 for a room that does not exist, a price that differs between the server and the browser.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The room pages must', 'You need'],
            ['Live at `/rooms/<slug>`, rendered on the server, and be linked from the list', 'A child route under `/rooms`, which is marked `serverRendered`, [the Vite SSR build](L#30)'],
            ['Arrive with the room in the HTML, and not load it again in the browser', '`onServerPrefetch`, the rooms store and its state sent with the page, [router and store on the server](L#32)'],
            ['Answer 404 for a room that does not exist, and 503 when the rooms cannot be loaded', '`useSSRContext()` and the page’s status, [router and store on the server](L#32)'],
            ['Have the room’s name as the title and its description as the meta description', '`useSeoMeta` with values that follow the room, [SEO for the public pages](L#33)'],
            ['Show the price of the stay the guest picked on the list, without a hydration mismatch', '`useSavedNumber` with the same key, [hydration](L#31)'],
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
          title: '1. The room page',
          text: ['The page takes its slug as a prop and finds its room in the rooms store, the same list the rooms page loads:'],
          path: 'src/pages/RoomPage.vue',
          project: true,
          defer: true,
          code: ROOM_PAGE,
          after: [
            'A guest who comes from the list already has the rooms: the page shows at once, with no request. A guest who opens the link directly gets the page from the server, with the rooms in its state.',
            'The values given to `useSeoMeta` are functions, so the title follows the room. A room that does not exist still gets a title, “Room not found”, and its 404 tells search engines to drop the address.',
          ],
        },
        {
          title: '2. The route',
          path: 'src/router/index.ts',
          project: true,
          defer: true,
          code: ROUTER,
          after: ['A child of `/rooms`, so it inherits `serverRendered`. The slug is a string, so `props: true` is enough.'],
        },
        {
          title: '3. Links from the list',
          path: 'src/pages/RoomsPage.vue',
          project: true,
          serve: ['/rooms/loft'],
          serveLabel: '$ npm run build -- --mode demo && npm run preview',
          code: ROOMS_PAGE,
          demo: { height: 1000, open: 'rooms/', paths: PATHS, caption: 'Pick a stay, open a room, and reload it with the console open: the room arrives with its title and the price of your stay, and the console says nothing.' },
          after: ['The room page in the report has its title, its description and the room in the HTML, and the rooms in its state.'],
        },
      ],
    },
    {
      title: 'Check your version',
      blocks: [
        {
          table: [
            ['Try', 'Expect'],
            ['`curl -i` a room’s address on the preview server', '200, with the room’s name in `<title>` and in an `<h1>`'],
            ['`curl -i` the address of a room that does not exist', '404, with “Room not found” in the title and the page'],
            ['Open a room from the list with the network tab open', 'No request for `/api/rooms`'],
            ['Pick 3 nights on the list, open a room, and reload it, with the console open', 'The price for 3 nights, and no hydration warning'],
            ['View the source of a room page in the browser', 'The room is in `#app`, and the rooms are in `#app-state`'],
            ['`npm run test:unit -- --run`, `npm run type-check` and `npm run lint`', 'Every test passes, nothing to report'],
          ],
          after: [
            'If your page loads its room in `onMounted` only, open it directly and look at the HTML: the server sent “Loading the room…”. That is what a search engine indexes.',
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the Week 5 checkpoint. Broken versions of the server-rendered app: data shared between requests, and hydration that goes wrong.',
};
