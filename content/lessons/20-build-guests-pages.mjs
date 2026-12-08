// Week 3 · Day 6 · Build day: guest pages. A list of every guest with a search kept in the url, and a
// page per guest with their bookings, built from routes, nested pages, a store getter and the table.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY18 } from './18-shared-state.mjs';
import { DAY19 } from './19-booking-form.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const TYPES = await pretty(`${DAY19.types}

/** One guest, as the bookings show them: their name, and what they booked that was not cancelled. */
export interface GuestSummary {
  name: string
  stays: number
  nights: number
}`, 'ts');

const STORE = await pretty(edit(DAY19.store,
  ["import { ref } from 'vue'\nimport { errorMessage, request } from '../api'\n", "import { computed, ref } from 'vue'\nimport { errorMessage, request } from '../api'\n"],
  ["import { parseBooking, parseBookings } from '../data/bookings'\n", "import { parseBooking, parseBookings } from '../data/bookings'\nimport { nightsBetween } from '../dates'\n"],
  ["import type { Booking, BookingInput, BookingStatus } from '../types'", "import type { Booking, BookingInput, BookingStatus, GuestSummary } from '../types'"],
  ['  const error = ref<string | null>(null)\n', js`  const error = ref<string | null>(null)

  // Every guest once, by name, from A to Z. A guest is known only by the name on their bookings.
  const guests = computed<GuestSummary[]>(() => {
    const byName = new Map<string, GuestSummary>()
    for (const booking of items.value) {
      const guest = byName.get(booking.guest) ?? { name: booking.guest, stays: 0, nights: 0 }
      if (booking.status !== 'cancelled') {
        guest.stays += 1
        guest.nights += nightsBetween(booking.checkIn, booking.checkOut)
      }
      byName.set(booking.guest, guest)
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
  })
`],
  ['return { items, loaded, loading, error, load,', 'return { items, loaded, loading, error, guests, load,'],
), 'ts');

const ROUTER = await pretty(edit(DAY19.router,
  ["          component: () => import('../pages/EditBookingPage.vue'),\n          props: (route) => ({ id: Number(route.params.id) }),\n        },\n", "          component: () => import('../pages/EditBookingPage.vue'),\n          props: (route) => ({ id: Number(route.params.id) }),\n        },\n        { path: 'guests', name: 'guests', component: () => import('../pages/GuestsPage.vue') },\n        {\n          path: 'guests/:name',\n          name: 'guest',\n          component: () => import('../pages/GuestPage.vue'),\n          props: true,\n        },\n"],
), 'ts');

const LAYOUT = await pretty(edit(DAY18.layout,
  ["    <RouterLink :to=\"{ name: 'bookings' }\">Bookings</RouterLink>\n", "    <RouterLink :to=\"{ name: 'bookings' }\">Bookings</RouterLink>\n    <RouterLink :to=\"{ name: 'guests' }\">Guests</RouterLink>\n"],
), 'vue');

const STATE_STYLE = `.back {
  margin: 0 0 16px;
}

.state {
  padding: 24px 0;
  color: var(--muted);
}`;

const GUESTS = await pretty(js`<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { nightsLabel } from '../dates'
import { useBookingsStore } from '../stores/bookings'

const route = useRoute()
const router = useRouter()
const store = useBookingsStore()
const { guests, loaded, error } = storeToRefs(store)

void store.load()

const search = computed({
  get: () => (typeof route.query.q === 'string' ? route.query.q : ''),
  set: (value: string) => {
    void router.replace({ query: { ...route.query, q: value === '' ? undefined : value } })
  },
})

const shown = computed(() => {
  const words = search.value.trim().toLowerCase()
  return guests.value.filter((guest) => guest.name.toLowerCase().includes(words))
})

function staysLabel(stays: number): string {
  return stays === 1 ? '1 stay' : ´§{stays} stays´
}
</script>

<template>
  <h2>Guests</h2>

  <p v-if="!loaded && error === null" class="state">Loading the guests…</p>
  <p v-else-if="!loaded" class="state" role="alert">The guests could not be loaded: {{ error }}</p>
  <template v-else>
    <p v-if="error !== null" class="state" role="alert">The list may be out of date: {{ error }}</p>
    <form role="search" @submit.prevent>
      <input v-model="search" type="search" placeholder="Guest’s name" aria-label="Search guests" />
    </form>

    <p v-if="guests.length === 0">No guests yet.</p>
    <p v-else-if="shown.length === 0">No guest matches the search.</p>
    <ul v-else class="guests">
      <li v-for="guest in shown" :key="guest.name">
        <RouterLink :to="{ name: 'guest', params: { name: guest.name } }">{{ guest.name }}</RouterLink>
        <span>{{ staysLabel(guest.stays) }} · {{ nightsLabel(guest.nights) }}</span>
      </li>
    </ul>
  </template>
</template>

<style scoped>
§STATE_STYLE

form {
  margin-bottom: 16px;
}

.guests {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.guests li {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

.guests span {
  color: var(--muted);
}
</style>`.replace('§STATE_STYLE', STATE_STYLE), 'vue');

const GUEST = await pretty(js`<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BookingsTable from '../components/BookingsTable.vue'
import { nightsBetween, nightsLabel } from '../dates'
import { formatCents } from '../money'
import { useBookingsStore } from '../stores/bookings'

const props = defineProps<{
  name: string
}>()

const store = useBookingsStore()
const { items, loaded, error } = storeToRefs(store)

void store.load()

const bookings = computed(() => items.value.filter((booking) => booking.guest === props.name))
const kept = computed(() => bookings.value.filter((booking) => booking.status !== 'cancelled'))
const nights = computed(() =>
  kept.value.reduce((sum, booking) => sum + nightsBetween(booking.checkIn, booking.checkOut), 0),
)
const totalCents = computed(() =>
  kept.value.reduce(
    (sum, booking) =>
      sum + nightsBetween(booking.checkIn, booking.checkOut) * booking.nightlyRateCents,
    0,
  ),
)
</script>

<template>
  <p class="back"><RouterLink :to="{ name: 'guests' }">← All guests</RouterLink></p>
  <h2>{{ name }}</h2>

  <p v-if="!loaded && error === null" class="state">Loading the bookings…</p>
  <p v-else-if="!loaded" class="state" role="alert">
    The bookings could not be loaded: {{ error }}
  </p>
  <p v-else-if="bookings.length === 0" class="state">
    No booking has a guest called {{ name }}.
    <RouterLink :to="{ name: 'guests' }">See every guest</RouterLink>.
  </p>
  <template v-else>
    <p class="totals">
      {{ nightsLabel(nights) }} booked, {{ formatCents(totalCents) }} in all, cancelled bookings left out.
    </p>
    <BookingsTable :bookings="bookings">
      <template #actions="{ booking }">
        <RouterLink :to="{ name: 'booking', params: { id: booking.id } }">Details</RouterLink>
      </template>
    </BookingsTable>
  </template>
</template>

<style scoped>
§STATE_STYLE

.totals {
  margin: 0 0 16px;
}
</style>`.replace('§STATE_STYLE', STATE_STYLE), 'vue');

export const DAY20 = { types: TYPES, store: STORE, router: ROUTER, layout: LAYOUT, guests: GUESTS, guest: GUEST };

export default {
  description: 'Day 20 of Vue for Laravel developers, the Week 3 build day: guest pages, a searchable list and a page per guest, built from nested routes, a route param, a Pinia getter and the bookings table.',
  practiceTime: '60–90 min',
  goal: 'A Guests page in the menu lists every guest with their stays and nights, searchable from the url, and each guest has a page with their bookings and what they spent.',
  intro: [
    'No new idea today: a feature built with this week’s tools. Read the brief, build it in your copy of the app, and then compare with the version below. One decision is yours: where the list of guests comes from. The API has no guests endpoint, and the pages must not each work it out from the bookings on their own.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The guest pages must', 'You need'],
            ['Be reached from a Guests link in the menu, for signed-in staff only', 'Two child routes of the layout, loaded when visited, [the protected area](L#17)'],
            ['List every guest once, from A to Z, with their stays and nights, cancelled bookings left out', 'A getter in the bookings store, [shared state](L#18)'],
            ['Search guests by name, with the search kept in the url', 'A writable computed on the query, [the list and details pages](L#16)'],
            ['Give each guest a page with their bookings, the nights booked and the total', 'A route param as a prop, and `BookingsTable` with its actions slot, [the modal and table](L#10)'],
            ['Never show an empty list while loading or after a failure, and say so for an unknown guest', 'The store’s `loaded` and `error`, [shared state](L#18)'],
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
          title: '1. A type for a guest',
          path: 'src/types.ts',
          project: true,
          noFormat: true,
          code: TYPES,
        },
        {
          title: '2. The guests, as a getter',
          text: ['Both pages need the bookings grouped by guest, and the bookings store already has the list. The grouping is a getter, computed once for every page that reads it:'],
          path: 'src/stores/bookings.ts',
          project: true,
          noFormat: true,
          code: STORE,
          after: [
            'A guest whose only booking was cancelled is still listed, with no stays: the hotel still knows them. When the API gets a guests endpoint one day, only this getter changes.',
          ],
        },
        {
          title: '3. The list page',
          path: 'src/pages/GuestsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: GUESTS,
          after: ['The name is the `:key`: in this app, two guests with one name are one guest. That is the limit of a name as an id, and a reason real systems give guests ids.'],
        },
        {
          title: '4. The guest page',
          path: 'src/pages/GuestPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: GUEST,
          after: [
            '`props: true` in the route passes the params as they are, as strings, and a name is a string: no conversion is needed, unlike the booking’s id. RouterLink encodes the name in the url, `/guests/Sara%20Haddad`, and the router decodes it.',
          ],
        },
        {
          title: '5. Routes and the menu',
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
        },
        {
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT,
          demo: { height: 1100, caption: 'Sign in with staff@example.com and demo-password, open Guests, search, and open a guest. Cancel one of their bookings from its page, then come back.' },
        },
      ],
    },
    {
      title: 'Check your version',
      blocks: [
        {
          table: [
            ['Try', 'Expect'],
            ['Open Guests, then reload the page', 'The guests show without “No guests yet” in between; the Guests link is marked'],
            ['Search for a name, open a guest, press Back', 'The search is still there'],
            ['Cancel a guest’s booking, then open their page', 'The nights and the total leave it out; the table still shows it as cancelled'],
            ['Change the url to `/guests/Nobody`', 'A message that no booking has that guest, with a link to the list'],
            ['Sign out, then open `/guests`', 'The sign-in page, which brings you back to the guests after signing in'],
            ['`npm run type-check` and `npm run lint`', 'Nothing to report'],
          ],
          after: [
            'If each of your pages groups the bookings itself, move the grouping into the store now: the next page that needs the guests should not have to write it a third time.',
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the Week 3 checkpoint. Five broken versions of the routed, signed-in app.',
};
