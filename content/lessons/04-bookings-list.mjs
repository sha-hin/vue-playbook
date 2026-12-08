// Week 1 · Day 4 · The bookings list: a literal union type for the status, sample data, v-for and
// :key, v-bind on attributes, :class, v-if / v-else, v-if next to v-for, and v-show.
//
// App.vue is put together from the pieces below (see 03-booking-details.mjs); check.mjs checks every
// version with Prettier.

const sfc = (script, template, style) => `<script setup lang="ts">
${script}
</script>

<template>
${template}
</template>

<style scoped>
${style}
</style>`;

const DAY3_SCRIPT = String.raw`import { computed, reactive, ref } from 'vue'
import { addNights, nightsBetween, nightsLabel } from './dates'
import { formatCents } from './money'
import type { Booking } from './types'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const totalRooms = 6
const roomsFree = ref(4)
const lastCheckIn = ref<string | null>(null)

function checkInGuest(): void {
  if (roomsFree.value === 0) {
    return
  }
  roomsFree.value--
  lastCheckIn.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function checkOutGuest(): void {
  if (roomsFree.value === totalRooms) {
    return
  }
  roomsFree.value++
}

const booking: Booking = reactive({
  id: 1042,
  guest: 'Sara Haddad',
  room: 'Garden 2',
  checkIn: '2027-01-14',
  checkOut: '2027-01-17',
  nightlyRateCents: 9500,
  status: 'confirmed',
})

const nights = computed(() => nightsBetween(booking.checkIn, booking.checkOut))
const totalCents = computed(() => nights.value * booking.nightlyRateCents)

function extendStay(): void {
  booking.checkOut = addNights(booking.checkOut, 1)
}

function shortenStay(): void {
  if (nights.value <= 1) {
    return
  }
  booking.checkOut = addNights(booking.checkOut, -1)
}`;

const DAY3_TEMPLATE = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} of {{ totalRooms }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
    <button type="button" @click="checkOutGuest">Check a guest out</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>

  <article class="booking">
    <h2>{{ booking.guest }}</h2>
    <p>{{ booking.room }} · {{ booking.checkIn }} to {{ booking.checkOut }}</p>
    <p>{{ nightsLabel(nights) }} · {{ formatCents(totalCents) }}</p>
    <div class="actions">
      <button type="button" @click="shortenStay">One night less</button>
      <button type="button" @click="extendStay">One night more</button>
    </div>
  </article>`;

const DAY3_STYLE = String.raw`header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 8px;
  font-size: 28px;
}

p {
  margin: 0;
  color: var(--muted);
}

.rooms {
  display: flex;
  align-items: center;
  gap: 12px;
}

.last {
  margin-top: 8px;
  font-size: 14px;
}

.booking {
  margin-top: 24px;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

.actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}`;

const LIST_SCRIPT = String.raw`import { sampleBookings } from './data/bookings'
import { nightsBetween, nightsLabel } from './dates'
import { formatCents } from './money'
import type { Booking } from './types'

const appName = 'Bookings'
const bookings = sampleBookings()

function totalCents(booking: Booking): number {
  return nightsBetween(booking.checkIn, booking.checkOut) * booking.nightlyRateCents
}`;

const HEADER = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ bookings.length }} bookings</p>
  </header>`;

const STYLE_LIST = String.raw`header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 8px;
  font-size: 28px;
}

p {
  margin: 0;
  color: var(--muted);
}

.bookings {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.booking {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

h2 {
  margin: 0 0 4px;
  font-size: 20px;
}`;

const STYLE_STATUS = String.raw`${STYLE_LIST}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.status {
  padding: 2px 8px;
  border-radius: 999px;
  background: #e2f4ec;
  color: var(--accent);
  font-size: 13px;
}

.status.pending {
  background: #fff4dc;
  color: #8a5a00;
}

.status.cancelled {
  background: #eef0f3;
  color: var(--muted);
}

.booking.cancelled h2 {
  color: var(--muted);
  text-decoration: line-through;
}`;

const ITEM_PLAIN = String.raw`      <h2>{{ booking.guest }}</h2>
      <p>{{ booking.room }} · {{ booking.checkIn }} to {{ booking.checkOut }}</p>
      <p>
        {{ nightsLabel(nightsBetween(booking.checkIn, booking.checkOut)) }} ·
        {{ formatCents(totalCents(booking)) }}
      </p>`;

const ITEM_TIME = String.raw`      <h2>{{ booking.guest }}</h2>
      <p>
        {{ booking.room }} · <time :datetime="booking.checkIn">{{ booking.checkIn }}</time> to
        <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
      </p>
      <p>
        {{ nightsLabel(nightsBetween(booking.checkIn, booking.checkOut)) }} ·
        {{ formatCents(totalCents(booking)) }}
      </p>`;

const ITEM_STATUS = String.raw`      <div class="row">
        <h2>{{ booking.guest }}</h2>
        <span class="status" :class="booking.status">{{ booking.status }}</span>
      </div>
      <p>
        {{ booking.room }} · <time :datetime="booking.checkIn">{{ booking.checkIn }}</time> to
        <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
      </p>
      <p>
        {{ nightsLabel(nightsBetween(booking.checkIn, booking.checkOut)) }} ·
        {{ formatCents(totalCents(booking)) }}
      </p>`;

const ITEM_IF = String.raw`      <div class="row">
        <h2>{{ booking.guest }}</h2>
        <span class="status" :class="booking.status">{{ booking.status }}</span>
      </div>
      <p>
        {{ booking.room }} · <time :datetime="booking.checkIn">{{ booking.checkIn }}</time> to
        <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
      </p>
      <p v-if="booking.status === 'cancelled'">Cancelled: nothing to pay</p>
      <p v-else>
        {{ nightsLabel(nightsBetween(booking.checkIn, booking.checkOut)) }} ·
        {{ formatCents(totalCents(booking)) }}
      </p>
      <p v-if="booking.status === 'pending'" class="note">Waiting for the deposit</p>`;

const STYLE_IF = String.raw`${STYLE_STATUS}

.note {
  margin-top: 8px;
  color: #8a5a00;
  font-size: 14px;
}`;

const list = (item, li = '    <li v-for="booking in bookings" :key="booking.id" class="booking">') => `  <ul class="bookings">
${li}
${item}
    </li>
  </ul>`;

const LI_CLASS = String.raw`    <li
      v-for="booking in bookings"
      :key="booking.id"
      class="booking"
      :class="{ cancelled: booking.status === 'cancelled' }"
    >`;

export default {
  description: 'Day 4 of Vue for Laravel developers: a union type for the booking status, rendering the bookings with v-for and :key, binding attributes and classes with v-bind, and showing parts with v-if, v-else and v-show.',
  practiceTime: '45 min',
  goal: 'The single booking card becomes the bookings list: every booking with its guest, room, dates, nights and price, a coloured status badge, and a different line for cancelled and pending bookings.',
  intro: [
    'Real data comes in lists. Today the app shows all its bookings, and the template learns its two most used directives: `v-for` to repeat a piece of HTML for each item, and `v-if` to show a piece only when a condition holds.',
  ],
  sections: [
    {
      title: 'A status for every booking',
      blocks: [
        {
          title: '1. A union of exact strings',
          text: ['A booking is confirmed, pending or cancelled, and never anything else. TypeScript can say exactly that: a union of **literal types**, the three strings themselves.'],
          path: 'src/types.ts',
          project: true,
          broken: 'types',
          keep: true,
          expect: 'TS2741',
          code: String.raw`export type BookingStatus = 'confirmed' | 'pending' | 'cancelled'

export interface Booking {
  id: number
  guest: string
  room: string
  /** The day the guest arrives, as YYYY-MM-DD. */
  checkIn: string
  /** The day the guest leaves, as YYYY-MM-DD. */
  checkOut: string
  /** The price of one night, in cents. */
  nightlyRateCents: number
  status: BookingStatus
}`,
          after: [
            '`type` gives a name to any type, here a union. The error is in `App.vue`, not in this file: the booking written there yesterday has no status. Change the interface, and the type checker lists every place that has to follow.',
          ],
        },
        {
          title: '2. Only the three values',
          text: ['Give yesterday’s booking a status, and make a typo while doing it:'],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          noFormat: true,
          expect: 'TS2322',
          code: sfc(DAY3_SCRIPT.replace("status: 'confirmed'", "status: 'canceled'"), DAY3_TEMPLATE, DAY3_STYLE),
          after: [
            'British and American spelling, the classic. A plain `string` field would accept `\'canceled\'`, and every check for `\'cancelled\'` would quietly miss that booking. The union makes the typo an error, and TypeScript even suggests the right spelling; your editor also offers the three values as you type.',
          ],
        },
        {
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(DAY3_SCRIPT, DAY3_TEMPLATE, DAY3_STYLE),
          after: ['With `\'confirmed\'`, the app type-checks again. It is the last time the single card appears: the list takes its place.'],
        },
      ],
    },
    {
      title: 'Sample data',
      blocks: [
        {
          title: '3. A few bookings',
          text: ['Until the app has an API, in Week 3, the bookings come from a module of sample data:'],
          path: 'src/data/bookings.ts',
          project: true,
          code: String.raw`import type { Booking } from '../types'

// Sample data until the app has an API. A function, not a shared array: every caller gets its own
// copy, so changing one booking never changes another caller's data.
export function sampleBookings(): Booking[] {
  return [
    {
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
    },
  ]
}`,
          after: [
            '`Booking[]` is an array of bookings. Because the return type is written, every object in it is checked against the interface: a missing field or a wrong status is an error in this file.',
          ],
        },
      ],
    },
    {
      title: 'v-for: one item per booking',
      blocks: [
        {
          title: '4. Repeat an element',
          text: [
            '`v-for="booking in bookings"` renders the element once for each item, with `booking` set to that item inside it. The single card and the rooms counter go: the list replaces the first, and the second has done its job of teaching `ref`.',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'lint',
          expect: 'vue/require-v-for-key',
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_PLAIN, '    <li v-for="booking in bookings" class="booking">')}`, STYLE_LIST),
          after: [
            'vue-tsc is happy: `booking` is a `Booking` inside the loop, and every field is checked. ESLint is not, and its Vue rules are right.',
          ],
        },
        {
          title: '5. :key',
          text: ['Give every item a key that identifies it:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_PLAIN)}`, STYLE_LIST),
          demo: true,
          after: [
            'When the list changes, Vue compares the old items with the new ones to touch as little of the page as it can. The key is how it tells which old item is which new one. Without it, Vue matches them by position, and a removed or reordered booking can leave another booking’s state, such as a typed text or an open panel, in the wrong row.',
            'Use the record’s id. Never use the position in the list (`v-for="(booking, index) in bookings" :key="index"`): it is the same as no key at all.',
            'The template calls `nightsBetween`, `nightsLabel` and `totalCents` once per row. A `computed` belongs to a whole component and cannot be made per item; Week 2 gives each row its own component, and each component its own computed values.',
          ],
        },
      ],
    },
    {
      title: 'v-bind: values in attributes',
      blocks: [
        {
          title: '6. :attribute="expression"',
          text: [
            '`{{ }}` only works between tags. To put a value in an attribute, prefix the attribute with `:`, short for `v-bind:`, and its value becomes an expression. A `<time>` element tells browsers and screen readers that its text is a date:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_TIME)}`, STYLE_LIST),
          after: [
            '`:datetime="booking.checkIn"` sets the attribute to the value of `booking.checkIn`. Without the colon, `datetime="booking.checkIn"` would set it to those fifteen characters. `:key` from step 5 is a binding too.',
          ],
        },
        {
          title: '7. :class',
          text: ['`class` is the attribute you bind most, and Vue gives it two extras: a binding is **added** to a plain `class` on the same element, and it accepts an object whose keys are class names, each kept or dropped by its value.'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_STATUS, LI_CLASS)}`, STYLE_STATUS),
          demo: { height: 600 },
          after: [
            'The badge uses a string: `class="status" :class="booking.status"` renders `class="status pending"` for a pending booking. The row uses an object: `{ cancelled: booking.status === \'cancelled\' }` adds `cancelled` only when the condition is true. Each status’s colour lives in CSS, where it belongs.',
          ],
        },
      ],
    },
    {
      title: 'v-if: show parts on a condition',
      blocks: [
        {
          title: '8. v-if and v-else',
          text: ['A cancelled booking has nothing to pay, and a pending one waits for its deposit. `v-if` renders an element only when its expression is true; `v-else`, right after it, renders when it is not.'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_IF, LI_CLASS)}`, STYLE_IF),
          demo: { height: 640 },
          after: [
            '`v-else` must come straight after the element with `v-if` (`v-else-if="…"` can sit between them). When the condition is false, the element is not hidden: it is not in the page at all.',
          ],
        },
        {
          title: '9. v-if on the same element as v-for',
          text: ['Hiding the cancelled bookings looks like one more `v-if`, on the `<li>`:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2339',
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_IF, String.raw`    <li
      v-for="booking in bookings"
      v-if="booking.status !== 'cancelled'"
      :key="booking.id"
      class="booking"
    >`)}`, STYLE_IF),
          after: [
            'On the same element, `v-if` is evaluated **before** `v-for`, so `booking` does not exist yet when the condition runs. The fix is not to change the order: filter the list in the script and loop over the result, and Vue renders only what is left. Tomorrow’s filters do exactly that, with a `computed`.',
          ],
        },
        {
          title: '10. An empty list',
          text: ['A list can be empty, and an empty page looks broken. `v-if` on the list and `v-else` on a message:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(LIST_SCRIPT, `${HEADER}\n\n${list(ITEM_IF, LI_CLASS).replace('  <ul class="bookings">', '  <p v-if="bookings.length === 0">No bookings yet.</p>\n  <ul v-else class="bookings">')}`, STYLE_IF),
          demo: { height: 640 },
          after: [
            'With the sample data the message never shows; from tomorrow, when a search can match nothing, it will.',
          ],
        },
        {
          title: 'v-show',
          table: [
            ['', '`v-if`', '`v-show`'],
            ['When false', 'The element is not rendered at all', 'Rendered, hidden with `display: none`'],
            ['Switching', 'Creates or destroys the element', 'Only changes a style'],
            ['`v-else`', 'Yes', 'No'],
            ['Use it for', 'Most cases, and content that is rarely shown', 'Something toggled often, such as a panel opened and closed many times'],
          ],
        },
      ],
    },
  ],
  php: {
    text: ['`v-for` and `v-if` are a template’s `foreach` and `if`, written as attributes on the element they repeat or guard:'],
    blocks: [
      {
        path: 'bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<ul class="bookings">
    <?php foreach ($bookings as $booking): ?>
        <li class="booking">
            <h2><?= htmlspecialchars($booking->guest) ?></h2>
            <?php if ($booking->status === BookingStatus::Pending): ?>
                <p class="note">Waiting for the deposit</p>
            <?php endif ?>
        </li>
    <?php endforeach ?>
</ul>`,
        after: [
          'A literal union plays the part of a PHP backed enum: a closed set of values the type checker knows. The difference: the union’s values are plain strings at run time, so the data needs no conversion on its way in from JSON, and there is no `BookingStatus::from()` to call.',
          'And `:key` has no PHP counterpart: PHP prints the list once, while Vue updates it in place, and needs to know which row is which to do that.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, steps 3, 6 and 7, two guide pages, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do steps 3 (Attribute Bindings), 6 (Conditional Rendering) and 7 (List Rendering). Then read [List Rendering](https://vuejs.org/guide/essentials/list) and [Class and Style Bindings](https://vuejs.org/guide/essentials/class-and-style) in the guide.',
      '**Exercise.** In the header, next to the number of bookings, show how many are pending, as in “6 bookings · 2 pending”, and show the pending part only when there is at least one.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: sfc(
          `${LIST_SCRIPT}\n\nconst pendingCount = bookings.filter((booking) => booking.status === 'pending').length`,
          `${HEADER.replace('    <p>{{ bookings.length }} bookings</p>', '    <p>\n      {{ bookings.length }} bookings\n      <span v-if="pendingCount > 0">· {{ pendingCount }} pending</span>\n    </p>')}\n\n${list(ITEM_IF, LI_CLASS).replace('  <ul class="bookings">', '  <p v-if="bookings.length === 0">No bookings yet.</p>\n  <ul v-else class="bookings">')}`,
          STYLE_IF,
        ),
        after: [
          '`pendingCount` is a plain value, worked out once: today’s list never changes. Tomorrow bookings can be cancelled, and then it has to become a `computed`.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the list starts listening. Search, filter by status, cancel a booking, and remember the search.',
};
