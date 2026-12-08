// Week 4 · Day 2 · Thousands of bookings, smoothly: a year of generated bookings, drawing only what is
// seen, shallowRef, v-memo, KeepAlive for the list page, and an async component read in the build report.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY19 } from './19-booking-form.mjs';
import { DAY20 } from './20-build-guests-pages.mjs';
import { DAY22 } from './22-no-silent-failures.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// ── A year of bookings ──
const SEED_HANDMADE = `    {
      id: 1042,
      guest: 'Sara Haddad',
      room: 'Garden 2',
      checkIn: '2027-01-14',
      checkOut: '2027-01-17',
      nightlyRateCents: 9500,
      status: 'confirmed',
    },
    {
      id: 1043,
      guest: 'Tom Becker',
      room: 'Sea View 1',
      checkIn: '2027-01-15',
      checkOut: '2027-01-22',
      nightlyRateCents: 14500,
      status: 'pending',
    },
    {
      id: 1044,
      guest: 'Lina Okafor',
      room: 'Garden 1',
      checkIn: '2027-01-16',
      checkOut: '2027-01-18',
      nightlyRateCents: 9500,
      status: 'cancelled',
    },
    {
      id: 1045,
      guest: 'Ahmed Nasser',
      room: 'Loft',
      checkIn: '2027-01-18',
      checkOut: '2027-01-21',
      nightlyRateCents: 18000,
      status: 'confirmed',
    },
    {
      id: 1046,
      guest: 'Maria Rossi',
      room: 'Sea View 2',
      checkIn: '2027-01-20',
      checkOut: '2027-01-27',
      nightlyRateCents: 14500,
      status: 'confirmed',
    },
    {
      id: 1047,
      guest: 'Jonas Berg',
      room: 'Garden 2',
      checkIn: '2027-01-23',
      checkOut: '2027-01-24',
      nightlyRateCents: 9500,
      status: 'pending',
    },`;
const SEED = await pretty(js`import { addNights } from '../dates'
import type { Booking, BookingStatus } from '../types'

const FIRST_NAMES = ['Amira', 'Ben', 'Chloe', 'Daniel', 'Elif', 'Farah', 'George', 'Hana', 'Ivan', 'Julia']
const LAST_NAMES = ['Adams', 'Brandt', 'Costa', 'Dubois', 'Eriksen', 'Fischer', 'Hassan', 'Jensen', 'Novak', 'Santos']
// Two bookings in three confirmed, one in six pending, one in six cancelled.
const STATUSES: readonly BookingStatus[] = ['confirmed', 'confirmed', 'confirmed', 'confirmed', 'pending', 'cancelled']

// Numbers that look random but are the same on every load, from a fixed seed (the mulberry32
// generator). Math.random() would give a different hotel on every reload.
function numbersFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(items: readonly T[], next: () => number): T {
  const item = items[Math.floor(next() * items.length)]
  if (item === undefined) {
    throw new Error('Cannot pick from an empty list.')
  }
  return item
}

// A year of bookings for 40 more rooms, Room 101 to Room 220: one stay after another in each room.
function yearOfBookings(): Booking[] {
  const next = numbersFrom(2027)
  const bookings: Booking[] = []
  let id = 2000
  for (let floor = 1; floor <= 2; floor += 1) {
    for (let number = 1; number <= 20; number += 1) {
      const room = ´Room §{floor}§{String(number).padStart(2, '0')}´
      const nightlyRateCents = (80 + Math.floor(next() * 9) * 10) * 100
      let day = addNights('2027-01-01', Math.floor(next() * 4))
      while (day < '2027-12-24') {
        const nights = 1 + Math.floor(next() * 7)
        bookings.push({
          id,
          guest: ´§{pick(FIRST_NAMES, next)} §{pick(LAST_NAMES, next)}´,
          room,
          checkIn: day,
          checkOut: addNights(day, nights),
          nightlyRateCents,
          status: pick(STATUSES, next),
        })
        id += 1
        day = addNights(day, nights + Math.floor(next() * 3))
      }
    }
  }
  return bookings
}

// The mock API's starting data. A function, not a shared array: every call gets fresh objects.
export function seedBookings(): Booking[] {
  return [
__HANDMADE__
    ...yearOfBookings(),
  ]
}`.replace('__HANDMADE__', SEED_HANDMADE), 'ts');

// ── The list page, step by step ──
const P0 = DAY19.listPage;
const P1 = await pretty(edit(P0,
  ["import { computed, ref } from 'vue'", "import { computed, ref, watch } from 'vue'"],
  ['const view = ref<\'cards\' | \'table\'>(\'cards\')\n', `const view = ref<'cards' | 'table'>('cards')

// The page draws the first bookings that match, and more on request: a few thousand cards would take
// the browser seconds to draw, for a list nobody reads to the end.
const PAGE_SIZE = 50
const limit = ref(PAGE_SIZE)
`],
  ['// The board opens on', `const visible = computed(() => shown.value.slice(0, limit.value))

// A new search starts from the top again.
watch([debouncedSearch, status], () => {
  limit.value = PAGE_SIZE
})

// The board opens on`],
  ['    <BookingsTable v-else-if="view === \'table\'" :bookings="shown">', '    <BookingsTable v-else-if="view === \'table\'" :bookings="visible">'],
  ['      <li v-for="booking in shown" :key="booking.id">', '      <li v-for="booking in visible" :key="booking.id">'],
  ['        <BookingCard :booking="booking" @cancel="askToCancel" />\n      </li>\n    </ul>\n', `        <BookingCard :booking="booking" @cancel="askToCancel" />
      </li>
    </ul>
    <button
      v-if="visible.length < shown.length"
      type="button"
      class="more"
      @click="limit += PAGE_SIZE"
    >
      Show {{ Math.min(PAGE_SIZE, shown.length - visible.length) }} more
    </button>
`],
  ['<style scoped>\n', '<style scoped>\n.more {\n  margin-top: 16px;\n}\n\n'],
), 'vue');

const P2 = await pretty(edit(P1,
  ['      <li v-for="booking in visible" :key="booking.id">', '      <li v-for="booking in visible" :key="booking.id" v-memo="[booking]">'],
), 'vue');

const P3 = await pretty(edit(P2,
  ["import { computed, ref, watch } from 'vue'", "import { computed, onActivated, ref, watch } from 'vue'"],
  ['// Every visit asks for the list again; the list the store already holds shows meanwhile.\nvoid store.load()\n', '// Every visit asks for the list again, the first one and each return to the page; the list the store\n// already holds shows meanwhile.\nonActivated(() => {\n  void store.load()\n})\n'],
  ['const router = useRouter()\n', `const router = useRouter()

// The page stays alive while another page is shown, and it still sees the route change then. So it keeps
// its own copy of the query, which follows the url only while the list is the page on screen.
const query = ref(route.query)
watch(
  () => route.query,
  (value) => {
    if (route.name === 'bookings') {
      query.value = value
    }
  },
)
`],
  ["  get: () => (typeof route.query.q === 'string' ? route.query.q : ''),", "  get: () => (typeof query.value.q === 'string' ? query.value.q : ''),"],
  ["  get: () => (isStatusFilter(route.query.status) ? route.query.status : 'all'),", "  get: () => (isStatusFilter(query.value.status) ? query.value.status : 'all'),"],
), 'vue');

const P4 = await pretty(edit(P3,
  ["import { computed, onActivated, ref, watch } from 'vue'", "import { computed, defineAsyncComponent, onActivated, ref, watch } from 'vue'"],
  ["import BookingsTable from '../components/BookingsTable.vue'\n", ''],
  ["import type { BookingStatus, StatusFilter } from '../types'\n", "import type { BookingStatus, StatusFilter } from '../types'\n\n// Most visits never open the table view: its code is downloaded the first time it is shown.\nconst BookingsTable = defineAsyncComponent(() => import('../components/BookingsTable.vue'))\n"],
), 'vue');

// ── shallowRef in the store ──
const STORE = await pretty(edit(DAY20.store,
  ["import { computed, ref } from 'vue'", "import { computed, ref, shallowRef } from 'vue'"],
  ['  const items = ref<Booking[]>([])\n', '  // A shallow ref: only a new list is a change. The store never changes a booking in place; it puts a\n  // new booking, or a new list, in its place.\n  const items = shallowRef<Booking[]>([])\n'],
  ['    if (loaded.value) {\n      items.value.push(saved)\n    }', '    if (loaded.value) {\n      items.value = [...items.value, saved]\n    }'],
  ['  function replace(saved: Booking): void {\n    const index = items.value.findIndex((booking) => booking.id === saved.id)\n    if (index !== -1) {\n      items.value[index] = saved\n    }\n  }', '  function replace(saved: Booking): void {\n    items.value = items.value.map((booking) => (booking.id === saved.id ? saved : booking))\n  }'],
), 'ts');

// ── KeepAlive ──
const BOUNDARY = await pretty(edit(DAY22.boundary,
  ["import { onErrorCaptured, ref } from 'vue'", "import { onErrorCaptured, ref, watch } from 'vue'"],
  ['const failed = ref(false)\n', `const props = defineProps<{
  /** A new value clears a failure, so the content is tried again: the page's path, for instance. */
  resetKey: string
}>()

const failed = ref(false)

watch(
  () => props.resetKey,
  () => {
    failed.value = false
  },
)
`],
), 'vue');

const LAYOUT = await pretty(edit(DAY22.layout,
  ['    <ErrorBoundary :key="route.path">\n      <RouterView />\n    </ErrorBoundary>', '    <ErrorBoundary :reset-key="route.path">\n      <RouterView v-slot="{ Component }">\n        <KeepAlive include="BookingsPage">\n          <component :is="Component" />\n        </KeepAlive>\n      </RouterView>\n    </ErrorBoundary>'],
), 'vue');

export const DAY23 = { seed: SEED, listPage: P4, store: STORE, boundary: BOUNDARY, layout: LAYOUT };

export default {
  description: 'Day 23 of Vue for Laravel developers: thousands of bookings, smoothly. Drawing only what is seen, shallowRef, v-memo, KeepAlive for the list page, and an async component in the build report.',
  practiceTime: '45–60 min',
  goal: 'The app handles a year of bookings: the list draws what staff look at, changes to one booking redraw one card, and going to a booking and back is instant.',
  intro: [
    'Six bookings never made the app slow. A hotel has thousands. Today the mock API gets a year of them, and the app gets the tools to stay quick: draw less, track less, redraw less, keep what was drawn, and download less.',
  ],
  sections: [
    {
      title: 'A year of bookings',
      blocks: [
        {
          title: '1. The mock API gets 2,882 more',
          text: ['The six bookings stay, and 40 rooms get a booking after another for all of 2027:'],
          path: 'src/mocks/seed.ts',
          project: true,
          noFormat: true,
          code: SEED,
          after: [
            'Open the app with this, and the list page draws a card for every booking: 2,888 components, each with its badge and buttons. Typing in the search redraws them all after every pause. It works, slowly.',
          ],
        },
      ],
    },
    {
      title: 'Draw less',
      blocks: [
        {
          title: '2. The first 50, then more',
          text: [
            'Nobody reads 2,888 cards. The page draws the first 50 that match, and a button draws 50 more. The search still runs over every booking: filtering an array is fast, drawing is what costs.',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          code: P1,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and demo-password. The page opens at once, with 50 cards; search for “Room 112” to see the search covers them all.' },
          after: [
            'A new search goes back to 50. `Math` is one of the few globals a template may use.',
          ],
        },
      ],
    },
    {
      title: 'Track less',
      blocks: [
        {
          title: '3. shallowRef',
          text: [
            '`ref([...])` makes the array and every object in it reactive: Vue wraps each booking in a proxy, so that `booking.status = …` would redraw what shows it. With 2,888 bookings that is 2,888 proxies, built on every load.',
            'The store never changes a booking in place: it replaces it with what the API sent back. `shallowRef` tracks only `.value` itself. Setting a new array is a change; changing something inside it is not, so the store builds a new array each time:',
          ],
          path: 'src/stores/bookings.ts',
          project: true,
          noFormat: true,
          code: STORE,
          after: [
            '`items.value.push(saved)` would now change the array and redraw nothing. With `shallowRef`, a new value is the only way to make a change, and the code says so where the ref is made.',
          ],
        },
      ],
    },
    {
      title: 'Redraw less',
      blocks: [
        {
          title: '4. v-memo',
          text: [
            'When anything the page shows changes, the page draws again, and Vue compares every card with its last version. `v-memo="[booking]"` tells Vue that this card only needs drawing again when `booking` is another object. With `shallowRef`, a booking is a new object exactly when it changed.',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          code: P2,
          after: [
            'Opening the cancel question or picking another day on the board used to compare all 50 cards; now they are skipped. A wrong `v-memo` is a stale card: everything the card shows must come from what is in the list.',
          ],
        },
      ],
    },
    {
      title: 'Keep what was drawn',
      blocks: [
        {
          title: '5. A boundary that does not need a key',
          text: [
            'Going to a booking and back builds the list page again. `<KeepAlive>` can keep it instead, but it must stay in place for that: the error boundary’s `key` would throw it away with every new path. The boundary takes a `resetKey` prop instead, and clears its failure when it changes:',
          ],
          path: 'src/components/ErrorBoundary.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BOUNDARY,
        },
        {
          title: '6. A page that stays alive',
          text: [
            'A page kept alive is built once. Its setup does not run on the next visit; `onActivated` runs each time the page comes back, the first time included, so the list is loaded there. And while another page is shown, the kept page still sees `route` change, so it keeps its own copy of the query:',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: P3,
          after: [
            'Without that copy, opening a booking empties the search for the kept page, and coming back shows the whole list for the 250 ms of the debounce.',
          ],
        },
        {
          title: '7. KeepAlive',
          text: [
            '`<RouterView v-slot="{ Component }">` hands over the page to show instead of showing it, so it can be wrapped. `<KeepAlive include="BookingsPage">` keeps the list page, and only that one: a `<script setup>` component is named after its file.',
          ],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT,
          demo: { height: 1500, caption: 'Sign in, click “Show 50 more” twice and search for “Room 1”, open a booking, then go back: the 150 cards and the search are there at once.' },
          after: [
            'The details page is not kept: it should show the booking as it is now, every time.',
          ],
        },
      ],
    },
    {
      title: 'Download less',
      blocks: [
        {
          title: '8. An async component',
          text: [
            'The table view is opened now and then, yet its code is in the list page’s file. `defineAsyncComponent(() => import(…))` makes a component that downloads its code the first time it is drawn, the way a [lazy route](L#17) does for a page:',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          build: true,
          code: P4,
          after: [
            '`BookingsTable-….js` and its CSS are files of their own now. The build report is the place to check this kind of change: each file and its size, before and after gzip, which is about what the browser downloads.',
            'If the download fails, the component throws, and the page’s [error boundary](L#22) shows its message.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In PHP the same list would not send thousands of rows to the page either; it would ask the database for one page of them:'],
    blocks: [
      {
        path: 'bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$page = max(1, (int) ($_GET['page'] ?? 1));
$statement = $pdo->prepare('SELECT * FROM bookings ORDER BY check_in LIMIT 50 OFFSET :offset');
$statement->bindValue(':offset', ($page - 1) * 50, PDO::PARAM_INT);
$statement->execute();`,
        after: [
          'Here the browser holds the whole year and draws 50 at a time, because the search must cover every booking and the mock API has no search of its own. That holds for thousands of rows. For a hundred thousand, the server would search and page, as in PHP, and the store would hold one page.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Three guide pages and one exercise',
    text: [
      'Read [Performance](https://vuejs.org/guide/best-practices/performance), [KeepAlive](https://vuejs.org/guide/built-ins/keep-alive) and [Async Components](https://vuejs.org/guide/components/async) in the Vue guide.',
      '**Exercise.** The guests page draws every guest, a few hundred of them now. Give it the same first 50 and a “Show more” button.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/pages/GuestsPage.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(edit(DAY20.guests,
          ["import { computed } from 'vue'", "import { computed, ref, watch } from 'vue'"],
          ['function staysLabel', `const PAGE_SIZE = 50
const limit = ref(PAGE_SIZE)
const visible = computed(() => shown.value.slice(0, limit.value))

watch(search, () => {
  limit.value = PAGE_SIZE
})

function staysLabel`],
          ['      <li v-for="guest in shown" :key="guest.name">', '      <li v-for="guest in visible" :key="guest.name">'],
          ['    </ul>\n', `    </ul>
    <button
      v-if="visible.length < shown.length"
      type="button"
      class="more"
      @click="limit += PAGE_SIZE"
    >
      Show {{ Math.min(PAGE_SIZE, shown.length - visible.length) }} more
    </button>
`],
          ['<style scoped>\n', '<style scoped>\n.more {\n  margin-top: 16px;\n}\n\n'],
        ), 'vue'),
        after: ['The same three parts as the list: a limit, the visible slice, and a watcher that starts again from the top when the search changes.'],
      },
    ],
  },
  next: 'Tomorrow: pages that wait for their data before they show, focus that follows the page, and forms everyone can use.',
};
