// Week 4 · Day 6 · Build day: the occupancy report. A month of every room's nights, computed in a tested
// module, shown in an accessible table, loaded only when visited, and built for production.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY24 } from './24-async-pages-accessible-forms.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const OCCUPANCY = await pretty(js`import { nightsBetween } from './dates'
import type { Booking } from './types'

export interface RoomOccupancy {
  room: string
  /** Nights of the month the room is booked, cancelled bookings left out. */
  nightsBooked: number
  /** What those nights bring in, in cents. */
  revenueCents: number
}

export interface MonthOccupancy {
  /** The month, as YYYY-MM. */
  month: string
  /** How many nights the month has. */
  nights: number
  rooms: RoomOccupancy[]
}

/** The first day of a YYYY-MM month, and the first day of the next one. */
export function monthBounds(month: string): { start: string; end: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  const year = Number(match?.[1])
  const number = Number(match?.[2])
  if (match === null || number < 1 || number > 12) {
    throw new Error(´Not a YYYY-MM month: §{month}´)
  }
  // Date.UTC counts months from 0, so the month's own number is the next month.
  return { start: ´§{month}-01´, end: new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 10) }
}

/**
 * Every room that has bookings, with the nights it is booked in \`month\`. A stay across the end of a
 * month counts in each month for its own nights.
 */
export function occupancyFor(bookings: readonly Booking[], month: string): MonthOccupancy {
  const { start, end } = monthBounds(month)
  const byRoom = new Map<string, RoomOccupancy>()
  for (const booking of bookings) {
    const room = byRoom.get(booking.room) ?? { room: booking.room, nightsBooked: 0, revenueCents: 0 }
    byRoom.set(booking.room, room)
    if (booking.status === 'cancelled') {
      continue
    }
    const from = booking.checkIn > start ? booking.checkIn : start
    const to = booking.checkOut < end ? booking.checkOut : end
    if (from < to) {
      const nights = nightsBetween(from, to)
      room.nightsBooked += nights
      room.revenueCents += nights * booking.nightlyRateCents
    }
  }
  const rooms = [...byRoom.values()].sort((a, b) =>
    a.room.localeCompare(b.room, 'en', { numeric: true }),
  )
  return { month, nights: nightsBetween(start, end), rooms }
}`, 'ts');

const TEST = await pretty(String.raw`import { describe, expect, it } from 'vitest'
import { monthBounds, occupancyFor } from '../occupancy'
import type { Booking } from '../types'

const stay: Booking = {
  id: 1,
  guest: 'Sara Haddad',
  room: 'Room 101',
  checkIn: '2027-01-29',
  checkOut: '2027-02-03',
  nightlyRateCents: 10000,
  status: 'confirmed',
}

describe('monthBounds', () => {
  it('ends on the first day of the next month, across a year', () => {
    expect(monthBounds('2027-12')).toEqual({ start: '2027-12-01', end: '2028-01-01' })
  })

  it('refuses a month that does not exist', () => {
    expect(() => monthBounds('2027-13')).toThrow('Not a YYYY-MM month: 2027-13')
  })
})

describe('occupancyFor', () => {
  it('counts a stay across the end of a month in each month for its own nights', () => {
    expect(occupancyFor([stay], '2027-01').rooms).toEqual([
      { room: 'Room 101', nightsBooked: 3, revenueCents: 30000 },
    ])
    expect(occupancyFor([stay], '2027-02').rooms).toEqual([
      { room: 'Room 101', nightsBooked: 2, revenueCents: 20000 },
    ])
  })

  it('knows how many nights the month has', () => {
    expect(occupancyFor([], '2027-02').nights).toBe(28)
    expect(occupancyFor([], '2028-02').nights).toBe(29)
  })

  it('lists a room with only cancelled bookings, with no nights', () => {
    const cancelled: Booking = { ...stay, room: 'Room 102', status: 'cancelled' }

    expect(occupancyFor([cancelled], '2027-01').rooms).toEqual([
      { room: 'Room 102', nightsBooked: 0, revenueCents: 0 },
    ])
  })

  it('sorts rooms by their number, not their text', () => {
    const rooms = occupancyFor(
      [
        { ...stay, room: 'Room 110' },
        { ...stay, room: 'Room 102' },
      ],
      '2027-01',
    ).rooms.map((room) => room.room)

    expect(rooms).toEqual(['Room 102', 'Room 110'])
  })
})`, 'ts');

const PAGE = await pretty(js`<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatCents } from '../money'
import { occupancyFor } from '../occupancy'
import { useBookingsStore } from '../stores/bookings'

const route = useRoute()
const router = useRouter()
const store = useBookingsStore()
const { items, loaded, error } = storeToRefs(store)

void store.load()

// The twelve months of the sample year. Once the app has real data, these are the months around today.
const MONTHS = Array.from({ length: 12 }, (_, index) => ´2027-§{String(index + 1).padStart(2, '0')}´)
const monthName = new Intl.DateTimeFormat('en-IE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const percent = new Intl.NumberFormat('en-IE', { style: 'percent' })

function nameOf(month: string): string {
  return monthName.format(new Date(´§{month}-01T00:00:00Z´))
}

// The month is in the url, as ?month=2027-03, so a report can be bookmarked and sent.
const month = computed({
  get: () => {
    const value = route.query.month
    return typeof value === 'string' && MONTHS.includes(value) ? value : '2027-01'
  },
  set: (value: string) => {
    void router.replace({ query: { ...route.query, month: value } })
  },
})

const report = computed(() => occupancyFor(items.value, month.value))
const totalNights = computed(() =>
  report.value.rooms.reduce((sum, room) => sum + room.nightsBooked, 0),
)
const totalCents = computed(() =>
  report.value.rooms.reduce((sum, room) => sum + room.revenueCents, 0),
)
const possibleNights = computed(() => report.value.nights * report.value.rooms.length)
</script>

<template>
  <h2>Occupancy</h2>

  <p v-if="!loaded && error === null" class="state">Loading the bookings…</p>
  <p v-else-if="!loaded" class="state" role="alert">The report could not be made: {{ error }}</p>
  <template v-else>
    <p v-if="error !== null" class="state" role="alert">The report may be out of date: {{ error }}</p>
    <label class="month">
      Month
      <select v-model="month">
        <option v-for="value in MONTHS" :key="value" :value="value">{{ nameOf(value) }}</option>
      </select>
    </label>

    <p v-if="report.rooms.length === 0">No bookings yet.</p>
    <table v-else>
      <caption>
        Nights booked in each room in {{ nameOf(month) }}, out of {{ report.nights }}, cancelled
        bookings left out
      </caption>
      <thead>
        <tr>
          <th scope="col">Room</th>
          <th scope="col">Nights</th>
          <th scope="col">Occupancy</th>
          <th scope="col">Revenue</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="room in report.rooms" :key="room.room">
          <th scope="row">{{ room.room }}</th>
          <td>{{ room.nightsBooked }}</td>
          <td>
            <meter min="0" :max="report.nights" :value="room.nightsBooked" aria-hidden="true" />
            {{ percent.format(room.nightsBooked / report.nights) }}
          </td>
          <td>{{ formatCents(room.revenueCents) }}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">All rooms</th>
          <td>{{ totalNights }}</td>
          <td>{{ percent.format(totalNights / possibleNights) }}</td>
          <td>{{ formatCents(totalCents) }}</td>
        </tr>
      </tfoot>
    </table>
  </template>
</template>

<style scoped>
.state {
  padding: 24px 0;
  color: var(--muted);
}

.month {
  display: inline-flex;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 16px;
}

table {
  width: 100%;
  border-collapse: collapse;
}

caption {
  margin-bottom: 8px;
  color: var(--muted);
  text-align: left;
}

th,
td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
  text-align: left;
}

tfoot th,
tfoot td {
  font-weight: 600;
}

meter {
  width: 80px;
  margin-right: 8px;
}
</style>`, 'vue');

const ROUTER = await pretty(edit(DAY24.router,
  ["        {\n          path: 'guests/:name',", "        {\n          path: 'reports/occupancy',\n          name: 'occupancy',\n          meta: { title: 'Occupancy' },\n          component: () => import('../pages/OccupancyPage.vue'),\n        },\n        {\n          path: 'guests/:name',"],
), 'ts');

const LAYOUT = await pretty(edit(DAY24.layout,
  ["    <RouterLink :to=\"{ name: 'guests' }\">Guests</RouterLink>\n", "    <RouterLink :to=\"{ name: 'guests' }\">Guests</RouterLink>\n    <RouterLink :to=\"{ name: 'occupancy' }\">Occupancy</RouterLink>\n"],
), 'vue');

export const DAY27 = { occupancy: OCCUPANCY, test: TEST, page: PAGE, router: ROUTER, layout: LAYOUT };

export default {
  description: 'Day 27 of Vue for Laravel developers, the Week 4 build day: an occupancy report of a year of bookings, computed in a tested module, shown in an accessible table, and built for production.',
  practiceTime: '60–90 min',
  goal: 'An Occupancy page shows, for any month of the year, how many nights each room is booked and what they bring in, with totals, from a module whose tests cover the edges of a month.',
  intro: [
    'No new idea today: a feature built with this week’s tools. The report reads all 2,888 bookings, so it must be quick; it does arithmetic with dates, so it must be tested; it is a table of numbers, so it must read well with a screen reader; and it ships, so it must not grow the first download.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The report must', 'You need'],
            ['Show, for a month, each room’s nights booked, its occupancy and its revenue, with a total row', 'A module of plain functions, and a table with `<caption>`, `<th scope>` and `<tfoot>`'],
            ['Count a stay across the end of a month in each month for its own nights, and leave cancelled bookings out', 'Tests for those edges, written before you trust the numbers, [the test suite](L#25)'],
            ['Keep the month in the url', 'A writable computed on the query, [the list and details pages](L#16)'],
            ['Load its code only when visited, and be reached from the menu', 'A lazy child route, [the protected area](L#17), and the build report to check it'],
            ['Never show an empty table while loading or after a failure', 'The store’s `loaded` and `error`, [shared state](L#18)'],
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
          title: '1. The numbers, in a module of their own',
          text: ['The arithmetic knows nothing of Vue: bookings and a month in, rooms and nights out. That makes it fast to test and easy to trust:'],
          path: 'src/occupancy.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: OCCUPANCY,
          after: [
            'One pass over the bookings with a `Map`, whatever their number. Days written YYYY-MM-DD compare as text in date order, so the overlap of a stay with the month needs no dates at all, only `>` and `<`.',
          ],
        },
        {
          title: '2. Its tests',
          path: 'src/__tests__/occupancy.spec.ts',
          project: true,
          noFormat: true,
          test: true,
          code: TEST,
          after: ['February 2028 has 29 nights. A test with a leap year is cheap; a report wrong once every four years is not.'],
        },
        {
          title: '3. The page',
          path: 'src/pages/OccupancyPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: PAGE,
          after: [
            'The `<caption>` names the table, and each row’s room is a `<th scope="row">`: a screen reader says “Room 112, Occupancy, 74%” instead of “74%”. The `<meter>` is hidden from screen readers, because the percentage next to it says the same.',
            'The report is a `computed` of the store’s list and the month: changing the month recomputes it once, in a few milliseconds for the whole year.',
          ],
        },
        {
          title: '4. The route and the menu',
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
          build: true,
          code: LAYOUT,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and demo-password, open Occupancy, and change the month.' },
          after: ['`OccupancyPage-….js` is a file of its own in the report above: staff who never open the report never download it.'],
        },
      ],
    },
    {
      title: 'Check your version',
      blocks: [
        {
          table: [
            ['Try', 'Expect'],
            ['Open Occupancy, then pick March', 'The url says `?month=2027-03`, and Back goes to the page you came from, not to January'],
            ['Find a stay from 29 January to 3 February', 'Three nights in January’s report, two in February’s'],
            ['Cancel a booking, then open the report', 'Its nights and revenue are gone from its room'],
            ['Read the table with a screen reader, or the browser’s accessibility tree', 'Each number is read with its room and its column'],
            ['`npm run test:unit -- --run`, `npm run type-check` and `npm run lint`', 'Every test passes, nothing to report'],
            ['`npm run build-only`', 'A file of its own for the report'],
          ],
          after: [
            'If your arithmetic lives in the page, move it into a module and test it: the edge of a month is where reports go wrong, and the page is the hardest place to test it.',
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the Week 4 checkpoint. Broken versions of the app, and the tests that should catch them.',
};
