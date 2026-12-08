// Week 3 · Day 2 · The list and details pages: Vue Router, routes and RouterView, the bookings list as a
// page, a details page with a route param passed as a typed prop, RouterLink, a catch-all route, and
// the filters kept in the query string with writable computed values.

import { sfc, edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { HEADER_DAY11 } from './11-focus-and-theme.mjs';
import { WEEK2 } from './13-build-booking-drawer.mjs';
import { DAY15 } from './15-bookings-from-an-api.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const PACKAGE_JSON = String.raw`{
  "name": "bookings",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "run-p type-check \"build-only {@}\" --",
    "preview": "vite preview",
    "build-only": "vite build",
    "type-check": "vue-tsc --build",
    "lint": "run-s \"lint:*\"",
    "lint:oxlint": "oxlint . --fix",
    "lint:eslint": "eslint . --fix --cache",
    "format": "prettier --write --experimental-cli src/"
  },
  "dependencies": {
    "vue": "^3.5.42",
    "vue-router": "^5.6.1"
  },
  "devDependencies": {
    "@tsconfig/node24": "^24.0.5",
    "@types/node": "^24.13.4",
    "@vitejs/plugin-vue": "^6.0.8",
    "@vue/eslint-config-typescript": "^14.9.0",
    "@vue/tsconfig": "^0.9.1",
    "eslint": "^10.10.0",
    "eslint-config-prettier": "^10.1.8",
    "eslint-plugin-oxlint": "~1.82.0",
    "eslint-plugin-vue": "~10.11.0",
    "jiti": "^2.7.0",
    "msw": "^3.0.10",
    "npm-run-all2": "^9.0.3",
    "oxlint": "~1.82.0",
    "prettier": "3.9.6",
    "typescript": "~6.0.0",
    "vite": "^8.2.2",
    "vite-plugin-vue-devtools": "^8.2.1",
    "vue-eslint-parser": "^10.4.1",
    "vue-tsc": "^3.3.11"
  },
  "engines": {
    "node": "^22.18.0 || >=24.12.0"
  },
  "msw": {
    "workerDirectory": [
      "public"
    ]
  }
}`;

// ── GET /api/bookings/:id ──
const HANDLERS = await pretty(edit(DAY15.handlers, ['  http.patch<{ id: string }>', js`  http.get<{ id: string }>('/api/bookings/:id', async ({ params }) => {
    await delay(LATENCY_MS)
    const booking = bookings.get(Number(params.id))
    if (booking === undefined) {
      return HttpResponse.json({ message: ´Booking §{params.id} does not exist.´ }, { status: 404 })
    }
    return HttpResponse.json(booking)
  }),

  http.patch<{ id: string }>`]), 'ts');

// ── The status filter check, shared by the page and the url ──
const PARSE = await pretty(edit(DAY15.parse,
  ["import type { Booking, BookingStatus } from '../types'", "import type { Booking, BookingStatus, StatusFilter } from '../types'"],
  ['function isBooking(value: unknown): value is Booking {', 'export function isStatusFilter(value: unknown): value is StatusFilter {\n  return value === \'all\' || isBookingStatus(value)\n}\n\nfunction isBooking(value: unknown): value is Booking {'],
), 'ts');

// ── BookingDetails: the drawer's content, without the drawer ──
const DETAILS = await pretty(js`<script setup lang="ts">
import { computed } from 'vue'
import { nightsBetween, nightsLabel } from '../dates'
import { formatCents } from '../money'
import type { Booking } from '../types'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{
  booking: Booking
}>()

const nights = computed(() => nightsBetween(props.booking.checkIn, props.booking.checkOut))
const totalCents = computed(() => nights.value * props.booking.nightlyRateCents)
</script>

<template>
  <section class="details" aria-labelledby="details-title">
    <div class="row">
      <h2 id="details-title">{{ booking.guest }}</h2>
      <StatusBadge :status="booking.status" />
    </div>
    <dl>
      <dt>Booking</dt>
      <dd>#{{ booking.id }}</dd>
      <dt>Room</dt>
      <dd>{{ booking.room }}</dd>
      <dt>Arrives</dt>
      <dd>
        <time :datetime="booking.checkIn">{{ booking.checkIn }}</time>
      </dd>
      <dt>Leaves</dt>
      <dd>
        <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
      </dd>
      <dt>Stay</dt>
      <dd>{{ nightsLabel(nights) }} at {{ formatCents(booking.nightlyRateCents) }} a night</dd>
      <dt>Total</dt>
      <dd>{{ booking.status === 'cancelled' ? 'Nothing to pay' : formatCents(totalCents) }}</dd>
    </dl>
  </section>
</template>

<style scoped>
.details {
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 22px;
}

dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;
  margin: 20px 0 0;
}

dt {
  color: var(--muted);
}

dd {
  margin: 0;
}
</style>`, 'vue');

// ── The pages ──
const BOOKING_PAGE = await pretty(js`<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { errorMessage, request } from '../api'
import BaseModal from '../components/BaseModal.vue'
import BookingDetails from '../components/BookingDetails.vue'
import { useFetch } from '../composables/useFetch'
import { parseBooking } from '../data/bookings'
import type { BookingStatus } from '../types'

const props = defineProps<{
  id: number
}>()

const { data: booking, error, loading } = useFetch(() => ´/bookings/§{props.id}´, parseBooking)

// A change the API refused, shown under the details until the next change.
const actionError = ref<string | null>(null)
const confirming = ref(false)

async function setStatus(next: BookingStatus): Promise<void> {
  actionError.value = null
  try {
    booking.value = await request(´/bookings/§{props.id}´, parseBooking, {
      method: 'PATCH',
      body: { status: next },
    })
  } catch (caught) {
    actionError.value = ´The booking was not changed: §{errorMessage(caught)}´
    console.error(´Could not change booking §{props.id}:´, caught)
  }
}

function confirmCancel(): void {
  confirming.value = false
  void setStatus('cancelled')
}
</script>

<template>
  <p class="back"><RouterLink :to="{ name: 'bookings' }">← All bookings</RouterLink></p>

  <p v-if="loading" class="state">Loading the booking…</p>
  <p v-else-if="error !== null" class="state" role="alert">{{ error }}</p>
  <template v-else-if="booking">
    <BookingDetails :booking="booking" />
    <p v-if="actionError !== null" class="action-error" role="alert">{{ actionError }}</p>
    <div class="actions">
      <button v-if="booking.status === 'pending'" type="button" @click="setStatus('confirmed')">
        Deposit received
      </button>
      <button
        v-if="booking.status !== 'cancelled'"
        type="button"
        class="danger"
        @click="confirming = true"
      >
        Cancel booking
      </button>
    </div>
  </template>

  <BaseModal v-if="confirming && booking" @close="confirming = false">
    <template #title>Cancel this booking?</template>
    <p>{{ booking.guest }} · {{ booking.room }} · {{ booking.checkIn }} to {{ booking.checkOut }}</p>
    <template #footer>
      <button type="button" @click="confirming = false">Keep it</button>
      <button type="button" class="danger" @click="confirmCancel">Cancel booking</button>
    </template>
  </BaseModal>
</template>

<style scoped>
.back {
  margin: 0 0 16px;
}

.state {
  padding: 24px 0;
  color: var(--muted);
}

.action-error {
  margin: 16px 0 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecea;
  color: #a12a21;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.danger {
  border-color: #c2352b;
  color: #c2352b;
}
</style>`, 'vue');

const NOT_FOUND = await pretty(String.raw`<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <h2>Page not found</h2>
  <p>There is no page at this address. <RouterLink :to="{ name: 'bookings' }">See the bookings</RouterLink>.</p>
</template>`, 'vue');

const BOOKINGS_SCRIPT = (filters) => js`import { computed, ref } from 'vue'
import { RouterLink${filters ? ', useRoute, useRouter' : ''} } from 'vue-router'
import { errorMessage, request } from '../api'
import BaseModal from '../components/BaseModal.vue'
import BookingCard from '../components/BookingCard.vue'
import BookingsTable from '../components/BookingsTable.vue'
import DayPicker from '../components/DayPicker.vue'
import StatusBadge from '../components/StatusBadge.vue'
import StatusSelect from '../components/StatusSelect.vue'
import { useDebounce } from '../composables/useDebounce'
import { useFetch } from '../composables/useFetch'
import { ${filters ? 'isStatusFilter, ' : ''}parseBooking, parseBookings } from '../data/bookings'
import type { BookingStatus, StatusFilter } from '../types'

const { data, error, loading } = useFetch('/bookings', parseBookings)
const bookings = computed(() => data.value ?? [])
${filters ? `
const route = useRoute()
const router = useRouter()

// The search and the status filter live in the url, as ?q=sea&status=pending: a filtered list can be
// bookmarked, sent to someone, and reached again with the Back button.
const search = computed({
  get: () => (typeof route.query.q === 'string' ? route.query.q : ''),
  set: (value: string) => {
    void router.replace({ query: { ...route.query, q: value === '' ? undefined : value } })
  },
})
const status = computed<StatusFilter>({
  get: () => (isStatusFilter(route.query.status) ? route.query.status : 'all'),
  set: (value) => {
    void router.replace({ query: { ...route.query, status: value === 'all' ? undefined : value } })
  },
})` : `const search = ref('')
const status = ref<StatusFilter>('all')`}
const debouncedSearch = useDebounce(search, 250)

const view = ref<'cards' | 'table'>('cards')

const shown = computed(() => {
  const words = debouncedSearch.value.toLowerCase()
  return bookings.value.filter(
    (booking) =>
      (status.value === 'all' || booking.status === status.value) &&
      (booking.guest.toLowerCase().includes(words) || booking.room.toLowerCase().includes(words)),
  )
})

// The board opens on a day of the sample data; once the app has real data, it opens on today.
const day = ref('2027-01-17')

const activeBookings = computed(() =>
  bookings.value.filter((booking) => booking.status !== 'cancelled'),
)
const arrivals = computed(() =>
  activeBookings.value.filter((booking) => booking.checkIn === day.value),
)
const departures = computed(() =>
  activeBookings.value.filter((booking) => booking.checkOut === day.value),
)

// A change the API refused, shown above the list until the next change.
const actionError = ref<string | null>(null)

async function setStatus(id: number, next: BookingStatus): Promise<void> {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot change booking §{id}: it is not in the list.´)
    return
  }
  actionError.value = null
  try {
    const saved = await request(´/bookings/§{id}´, parseBooking, {
      method: 'PATCH',
      body: { status: next },
    })
    booking.status = saved.status
  } catch (caught) {
    actionError.value = ´Booking §{id} was not changed: §{errorMessage(caught)}´
    console.error(´Could not change booking §{id}:´, caught)
  }
}

function clearFilters(): void {
  search.value = ''
  status.value = 'all'
}

// The booking waiting for a yes or a no before it is cancelled; null while no question is open.
const confirmingId = ref<number | null>(null)
const confirming = computed(() =>
  bookings.value.find((booking) => booking.id === confirmingId.value),
)

function askToCancel(id: number): void {
  confirmingId.value = id
}

function confirmCancel(): void {
  if (confirmingId.value !== null) {
    void setStatus(confirmingId.value, 'cancelled')
  }
  confirmingId.value = null
}`;

const T = DAY15.app.template;
const BOOKINGS_TEMPLATE = edit(T,
  ['  <AppHeader :shown="shown.length" :total="bookings.length" />\n\n', ''],
  ['  <template v-else>\n', '  <template v-else>\n    <p class="summary">{{ shown.length }} of {{ bookings.length }} bookings</p>\n\n'],
  ['        <button type="button" @click="openDetails(booking.id)">Details</button>', "        <RouterLink :to=\"{ name: 'booking', params: { id: booking.id } }\">Details</RouterLink>"],
  ['        <BookingCard :booking="booking" @cancel="askToCancel" @details="openDetails" />', '        <BookingCard :booking="booking" @cancel="askToCancel" />'],
  [T.slice(T.indexOf('\n\n  <BookingDrawer'), T.indexOf('\n\n  <BaseModal')), ''],
);
const STYLE = String.raw`p {
  margin: 0;
  color: var(--muted);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.filters input {
  flex: 1 1 12rem;
  min-width: 0;
}

.bookings {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.board {
  margin-bottom: 24px;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

.columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 12px;
}

h3 {
  margin: 0 0 4px;
  font-size: 16px;
}

.columns ul {
  margin: 0;
  padding-left: 18px;
}

.danger {
  border-color: #c2352b;
  color: #c2352b;
}

.view {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

.view [aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
}

.state {
  padding: 24px 0;
}

.action-error {
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecea;
  color: #a12a21;
}`;
const BOOKINGS_STYLE = edit(STYLE,
  ['p {\n  margin: 0;\n  color: var(--muted);\n}', 'p {\n  margin: 0;\n  color: var(--muted);\n}\n\n.summary {\n  margin-bottom: 12px;\n}'],
);
const BOOKINGS_PAGE_1 = await pretty(sfc(BOOKINGS_SCRIPT(false), BOOKINGS_TEMPLATE, BOOKINGS_STYLE), 'vue');
const BOOKINGS_PAGE_2 = await pretty(sfc(BOOKINGS_SCRIPT(true), BOOKINGS_TEMPLATE, BOOKINGS_STYLE), 'vue');

// ── BookingCard: a link instead of an event ──
const C = WEEK2.card;
const CARD = await pretty(sfc(
  edit(C.script,
    ["import { computed } from 'vue'\n", "import { computed } from 'vue'\nimport { RouterLink } from 'vue-router'\n"],
    ['const emit = defineEmits<{\n  cancel: [id: number]\n  details: [id: number]\n}>()', 'const emit = defineEmits<{\n  cancel: [id: number]\n}>()'],
  ),
  edit(C.template, ['      <button type="button" @click="emit(\'details\', booking.id)">Details</button>', "      <RouterLink :to=\"{ name: 'booking', params: { id: booking.id } }\">Details</RouterLink>"]),
  edit(C.style, ['.actions {\n  display: flex;\n  gap: 8px;\n  margin-top: 12px;\n}', '.actions {\n  display: flex;\n  align-items: baseline;\n  gap: 12px;\n  margin-top: 12px;\n}']),
), 'vue');

// ── The router ──
const ROUTER = await pretty(String.raw`import { createRouter, createWebHistory } from 'vue-router'
import BookingPage from '../pages/BookingPage.vue'
import BookingsPage from '../pages/BookingsPage.vue'
import NotFoundPage from '../pages/NotFoundPage.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'bookings', component: BookingsPage },
    {
      path: '/bookings/:id(\\d+)',
      name: 'booking',
      component: BookingPage,
      props: (route) => ({ id: Number(route.params.id) }),
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
  ],
})`, 'ts');

const MAIN = edit(DAY15.main,
  ["import App from './App.vue'\n", "import App from './App.vue'\nimport { router } from './router'\n"],
  ['createApp(App).mount(\'#app\')', "createApp(App).use(router).mount('#app')"],
);

// ── App.vue: the frame every page sits in ──
const APP = await pretty(String.raw`<script setup lang="ts">
import { provide, readonly, ref, watch } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import { themeKey } from './theme'
import type { Theme } from './theme'

const theme = ref<Theme>('light')

provide(themeKey, {
  theme: readonly(theme),
  toggle: () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  },
})

// The theme lives on <html>, where main.css reads it: the page outside the app follows too.
watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
  },
  { immediate: true },
)
</script>

<template>
  <AppHeader />
  <RouterView />
</template>`, 'vue');

const HEADER = await pretty(String.raw`<script setup lang="ts">
import { RouterLink } from 'vue-router'
import ThemeToggle from './ThemeToggle.vue'
</script>

<template>
  <header>
    <h1><RouterLink :to="{ name: 'bookings' }">Bookings</RouterLink></h1>
    <ThemeToggle />
  </header>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
  padding-bottom: 8px;
}

h1 {
  margin: 0 auto 0 0;
  font-size: 28px;
}

h1 a {
  color: inherit;
  text-decoration: none;
}
</style>`, 'vue');


export const DAY16 = { pkg: PACKAGE_JSON, router: ROUTER, main: MAIN, app: APP, header: HEADER, card: CARD, bookingsPage: BOOKINGS_PAGE_2, bookingPage: BOOKING_PAGE, details: DETAILS, handlers: HANDLERS, parse: PARSE, notFound: NOT_FOUND, script: BOOKINGS_SCRIPT(true), template: BOOKINGS_TEMPLATE, style: BOOKINGS_STYLE };

export default {
  description: 'Day 16 of Vue for Laravel developers: Vue Router. Routes and RouterView, a details page with its own url and a typed route param, RouterLink, a catch-all route, and the filters kept in the query string.',
  practiceTime: '45–60 min',
  goal: 'The app gets urls: the list at `/`, every booking at `/bookings/1042`, a page for addresses that do not exist, and the filters in the url, so a filtered list can be bookmarked and shared.',
  intro: [
    'Until now the app is one screen. The drawer shows a booking, but you cannot send anyone a link to it, and Back leaves the app. **Vue Router** maps urls to components: the address bar decides what the page shows, and moving between pages happens in the browser, with no page load.',
  ],
  sections: [
    {
      title: 'Install it',
      blocks: [
        {
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install vue-router',
        },
        {
          text: ['A dependency this time, not a dev dependency: the router ships with the app and runs in the browser.'],
          path: 'package.json',
          project: true,
          lang: 'json',
          code: PACKAGE_JSON,
        },
      ],
    },
    {
      title: 'Pages',
      blocks: [
        {
          title: '1. The list becomes a page',
          text: [
            'A **page** is a component the router shows for a url. Pages go in `src/pages/`, components used inside them stay in `src/components/`. Everything `App.vue` did for the list moves into `BookingsPage`, unchanged but for the header, which stays in `App.vue`, and a line with the counts:',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BOOKINGS_PAGE_1,
          after: [
            'The search is back to a plain ref for now; it moves into the url at the end of today. The drawer is gone: a booking gets a page of its own instead, which can be linked to.',
          ],
        },
        {
          title: '2. The details, as a component',
          text: ['The drawer’s content was good; only the drawer goes. Its details become a component a page can show:'],
          path: 'src/components/BookingDetails.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: DETAILS,
        },
        {
          title: '3. One booking from the API',
          text: ['The details page loads one booking, so the mock API answers `GET /api/bookings/:id`, as in the exercise of [bookings from an API](L#15):'],
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
        },
        {
          title: '4. The details page',
          path: 'src/pages/BookingPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BOOKING_PAGE,
          after: [
            'The page takes the booking’s id as a **prop**, a number. It does not know about urls: the router will turn `/bookings/1042` into `id: 1042`. A component that only takes props can be used anywhere, and tested without a router.',
            '`useFetch(() => ´/bookings/§{props.id}´, …)` passes a getter, so going from one booking to another loads the new one: the getter reads `props.id`, and `useFetch` runs again when it changes. After a change, the page keeps the booking the API sent back, the server’s version.'.replaceAll('´', '`').replaceAll('§{', '${'),
          ],
        },
        {
          title: '5. Not found',
          path: 'src/pages/NotFoundPage.vue',
          project: true,
          defer: true,
          code: NOT_FOUND,
        },
      ],
    },
    {
      title: 'The router',
      blocks: [
        {
          title: '6. Routes',
          text: ['A route is a path, a name and the component to show. The router is created once, in its own module:'],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
          after: [
            '`:id` is a **param**: `/bookings/1042` matches, with `params.id` set to `\'1042\'`. `(\\d+)` lets only digits match, so `/bookings/abc` falls through to the last route. `props` turns the param into the page’s typed `id` prop.',
            '`/:pathMatch(.*)*` matches anything, so it must come last: routes are tried in order. `createWebHistory` gives real paths like `/bookings/1042`; `import.meta.env.BASE_URL` keeps them right when the app is not served from the root of its domain.',
          ],
        },
        {
          title: '7. Using it',
          text: ['`app.use(router)` installs it in the app:'],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: MAIN,
        },
        {
          title: '8. RouterView',
          text: ['`App.vue` keeps only what every page shares: the theme and the header. `<RouterView />` is the spot where the router puts the page for the current url:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: APP,
        },
        {
          title: '9. RouterLink',
          text: ['Links inside the app use `<RouterLink>`, not `<a href>`. It renders a real `<a>`, but a click changes the page without loading anything. The header’s title becomes a link home, and loses the counts, which belong to the list:'],
          path: 'src/components/AppHeader.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: HEADER,
        },
        {
          text: ['And the card’s Details button becomes a link to the booking’s page. A link, because it goes somewhere; a button does something:'],
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          remove: ['src/components/BookingDrawer.vue'],
          code: CARD,
          demo: { height: 1500, caption: 'Open a booking’s details, then use your browser’s Back button. Try “Deposit received” on a pending booking, then go back to the list.' },
          after: [
            '`:to="{ name: \'booking\', params: { id: booking.id } }"` names the route instead of writing the path. Change the path in the router one day, and every link follows. `BookingDrawer.vue` is deleted.',
            'Notice what happens after a change on the details page: go back, and the list loads again from the API, with the change. Each page loads its own copy of the bookings. That is fine for now, and it is what shared state with Pinia fixes later this week.',
          ],
        },
      ],
    },
    {
      title: 'The filters in the url',
      blocks: [
        {
          title: '10. The status filter check',
          text: ['A status in the url is a string anyone can type, so it is checked like data from the API:'],
          path: 'src/data/bookings.ts',
          project: true,
          noFormat: true,
          code: PARSE,
        },
        {
          title: '11. Writable computed values',
          text: [
            'The search and the status filter move into the query string, `?q=sea&status=pending`. The page reads them from `useRoute()`, the current route, and changes them with `router.replace`. To keep `v-model` working, each becomes a **writable computed**: `get` reads the url, `set` writes it.',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          code: BOOKINGS_PAGE_2,
          demo: { height: 1500, caption: 'Open the demo in a new tab with the link above it, search for “sea” and choose Pending, then watch the address bar and reload the page: the filters stay.' },
          after: [
            '`router.replace` changes the url without adding a history entry, so each key typed does not become a step for Back. Leaving a value `undefined` drops it from the url, so a cleared search leaves a clean address.',
            'The url is now the one place the filters live. The saved search in `localStorage` is gone: a link carries the filters to anyone, which storage never could.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In PHP the server reads the url, picks a script or a controller, and sends a whole new page. A route table in plain PHP:'],
    blocks: [
      {
        path: 'index.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($path === '/') {
    require 'bookings.php';
} elseif (preg_match('#^/bookings/(\d+)$#', $path, $matches)) {
    $id = (int) $matches[1];
    require 'booking.php';
} else {
    http_response_code(404);
    require 'not-found.php';
}`,
        after: [
          'The same three routes, the same digit check, the same catch-all. The difference: Vue Router runs in the browser, so going from the list to a booking downloads no HTML. It does mean the server must answer every one of these paths with `index.html`, or a reload of `/bookings/1042` gets a 404 from the server; [deploying the SPA](L#26) sets that up.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Getting Started](https://router.vuejs.org/guide/), [Dynamic Route Matching](https://router.vuejs.org/guide/essentials/dynamic-matching) and [Passing Props to Route Components](https://router.vuejs.org/guide/essentials/passing-props) in the Vue Router guide.',
      '**Exercise.** Put the view, cards or table, in the url too, as `?view=table`, so a table view can be shared. Anything else in the url means cards.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/pages/BookingsPage.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(edit(BOOKINGS_PAGE_2, ["const view = ref<'cards' | 'table'>('cards')", String.raw`const view = computed<'cards' | 'table'>({
  get: () => (route.query.view === 'table' ? 'table' : 'cards'),
  set: (value) => {
    void router.replace({ query: { ...route.query, view: value === 'table' ? 'table' : undefined } })
  },
})`]), 'vue'),
        after: [
          'The template does not change: `view = \'table\'` in a click handler now calls the setter. Cards are the default, so they leave the url clean, like a cleared search.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a layout shared by the pages, pages that load only when they are visited, and an area only signed-in staff can reach.',
};
