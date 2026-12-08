// Week 1 · Day 5 · Search and filters: events with arguments, v-model on an input and a select, a
// filtered computed list, a form and .prevent, key modifiers, and watch to remember the search.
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

const IMPORTS = (vue, types = 'Booking') => String.raw`import { ${vue} } from 'vue'
import { sampleBookings } from './data/bookings'
import { nightsBetween, nightsLabel } from './dates'
import { formatCents } from './money'
import type { ${types} } from './types'`;

const TOTAL = String.raw`function totalCents(booking: Booking): number {
  return nightsBetween(booking.checkIn, booking.checkOut) * booking.nightlyRateCents
}`;

const CANCEL = String.raw`function cancel(booking: Booking): void {
  booking.status = 'cancelled'
}`;

const SHOWN_SEARCH = String.raw`const shown = computed(() => {
  const words = search.value.toLowerCase()
  return bookings.value.filter(
    (booking) =>
      booking.guest.toLowerCase().includes(words) || booking.room.toLowerCase().includes(words),
  )
})`;

const SHOWN_BOTH = String.raw`const shown = computed(() => {
  const words = search.value.toLowerCase()
  return bookings.value.filter(
    (booking) =>
      (status.value === 'all' || booking.status === status.value) &&
      (booking.guest.toLowerCase().includes(words) || booking.room.toLowerCase().includes(words)),
  )
})`;

const SAVED = String.raw`const SEARCH_KEY = 'bookings.search'

// The search is remembered in this browser. Storage can be unavailable or full (a private window,
// blocked site data, a sandboxed frame): then the app works as before and only forgets the search.
function readSavedSearch(): string {
  try {
    return localStorage.getItem(SEARCH_KEY) ?? ''
  } catch (error) {
    console.warn('Could not read the saved search:', error)
    return ''
  }
}

function saveSearch(value: string): void {
  try {
    localStorage.setItem(SEARCH_KEY, value)
  } catch (error) {
    console.warn('Could not save the search:', error)
  }
}`;

const HEADER_ALL = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ bookings.length }} bookings</p>
  </header>`;

const HEADER_SHOWN = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ shown.length }} of {{ bookings.length }} bookings</p>
  </header>`;

const ITEM = String.raw`      <div class="row">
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

const ITEM_CANCEL = String.raw`${ITEM}
      <div v-if="booking.status !== 'cancelled'" class="actions">
        <button type="button" @click="cancel(booking)">Cancel booking</button>
      </div>`;

const list = (source, empty) => String.raw`  <p v-if="${source}.length === 0">${empty}</p>
  <ul v-else class="bookings">
    <li
      v-for="booking in ${source}"
      :key="booking.id"
      class="booking"
      :class="{ cancelled: booking.status === 'cancelled' }"
    >
${ITEM_CANCEL}
    </li>
  </ul>`;

const SEARCH_INPUT = String.raw`    <input v-model.trim="search" type="search" placeholder="Guest or room" aria-label="Search" />`;
const CLEAR_BUTTON = String.raw`    <button v-if="search !== '' || status !== 'all'" type="button" @click="clearFilters">
      Clear
    </button>`;
const CLEAR = String.raw`function clearFilters(): void {
  search.value = ''
  status.value = 'all'
}`;
const STATUS_SELECT = String.raw`    <select v-model="status" aria-label="Status">
      <option value="all">All statuses</option>
      <option value="confirmed">Confirmed</option>
      <option value="pending">Pending</option>
      <option value="cancelled">Cancelled</option>
    </select>`;

const filters = (open, ...controls) => `${open}\n${controls.join('\n')}\n  </${open.trim().startsWith('<form') ? 'form' : 'div'}>`;

const STYLE = String.raw`header {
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

.booking {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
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
}

.note {
  margin-top: 8px;
  color: #8a5a00;
  font-size: 14px;
}

.actions {
  margin-top: 12px;
}`;

const NO_MATCH = 'No bookings match the search.';

// The pieces of the finished App.vue, for the build day and the checkpoint.
export const parts = { sfc, IMPORTS, TOTAL, CANCEL, CLEAR, SHOWN_BOTH, SAVED, HEADER_SHOWN, list, filters, SEARCH_INPUT, STATUS_SELECT, CLEAR_BUTTON, STYLE, NO_MATCH };

export default {
  description: 'Day 5 of Vue for Laravel developers: click handlers with arguments, v-model on inputs and selects, a filtered list with computed, form submits with .prevent, key modifiers, and watch to save the search in localStorage.',
  practiceTime: '45–60 min',
  goal: 'The list becomes a tool: cancel a booking with one click, search by guest or room, filter by status, and find your last search still there when you come back.',
  intro: [
    'Until now the app talked and the user watched. Today it listens: clicks with data, text typed into a search box, a choice from a list. Three tools do all of it: event handlers, `v-model`, and `watch` for the one thing that must happen as a side effect.',
  ],
  sections: [
    {
      title: 'Inputs need a style too',
      blocks: [
        {
          path: 'src/assets/main.css',
          project: true,
          code: String.raw`:root {
  --ink: #1d2733;
  --muted: #5d6b7a;
  --line: #d9e0e7;
  --paper: #f5f7f9;
  --card: #ffffff;
  --accent: #1f7a55;
  color: var(--ink);
  background: var(--paper);
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

body {
  margin: 0;
}

#app {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
}

button,
input,
select {
  font: inherit;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
}

button {
  cursor: pointer;
}

button:hover {
  border-color: var(--accent);
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}`,
          after: ['`:focus-visible` draws a clear outline around whatever the keyboard is on, so someone using Tab can see where they are.'],
        },
      ],
    },
    {
      title: 'Events',
      blocks: [
        {
          title: '1. A click with an argument',
          text: [
            'Cancelling changes a booking, so the list has to be reactive now: `ref(sampleBookings())`. A `ref` holding an array watches the array and every object in it, at every depth, like `reactive()` does.',
            'The button calls `cancel` with the booking of its row:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('ref'), "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())", TOTAL, CANCEL].join('\n\n'),
            `${HEADER_ALL}\n\n${list('bookings', 'No bookings yet.')}`,
            STYLE,
          ),
          demo: { height: 700 },
          after: [
            '`@click` is short for `v-on:click`, and it takes either a function’s name (`@click="cancel"`, called with the click event) or an expression run on each click (`@click="cancel(booking)"`). Use the expression form whenever the handler needs data from the template, such as the row’s booking.',
            'Inside the `v-for`, `booking` is the reactive object from the list, not a copy: setting its `status` changes the list, and the row redraws as cancelled.',
          ],
        },
      ],
    },
    {
      title: 'v-model: two-way binding',
      blocks: [
        {
          title: '2. A search box',
          text: [
            '`v-model` binds a form field to a ref both ways: the field shows the ref’s value, and typing writes to the ref. The list to show becomes a `computed` that filters the bookings by the search, exactly what [the bookings list](L#04#v-if-show-parts-on-a-condition) asked for instead of `v-if` next to `v-for`.',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref'), "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref('')", SHOWN_SEARCH, TOTAL, CANCEL].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <div class="filters">', SEARCH_INPUT)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { height: 760, caption: 'Type “sea” or “garden”, or a name that is not there.' },
          after: [
            '`.trim` is a **modifier**: it trims the text before writing it to `search`, so a stray space does not hide every booking. The search ignores case by lowering both sides.',
            'The empty state from yesterday finally has a job: it now depends on `shown`, the filtered list.',
          ],
        },
      ],
    },
    {
      title: 'A form, and .prevent',
      blocks: [
        {
          title: '3. Press Enter',
          text: [
            'A search box belongs in a `<form role="search">`: screen readers announce it as a search, and on a phone the keyboard’s action key becomes “Search”. Wrap the field in one:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref'), "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref('')", SHOWN_SEARCH, TOTAL, CANCEL].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search">', SEARCH_INPUT)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { wrong: true, height: 760, caption: 'Cancel a booking, type a search, then press Enter: the page reloads and starts over.' },
          after: [
            'Pressing Enter in a form submits it, and what a browser does with a submit, unless told otherwise, is load the page again. Every bit of state is lost: the search, the cancelled booking, everything.',
          ],
        },
        {
          title: '4. @submit.prevent',
          text: ['The `.prevent` modifier calls `event.preventDefault()` for you, so the browser does not do its default:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref'), "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref('')", SHOWN_SEARCH, TOTAL, CANCEL].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { height: 760 },
          after: [
            'There is nothing to do on submit, so `@submit.prevent` has no handler at all: the search already updates as you type. With a handler it reads `@submit.prevent="send"`. Every `<form>` in a Vue app needs one or the other, or a submit throws away the page.',
          ],
        },
      ],
    },
    {
      title: 'A select, typed',
      blocks: [
        {
          title: '5. Filter by status',
          text: ['`v-model` works the same on a `<select>`: the ref holds the `value` of the chosen option. The filter is a status or `\'all\'`, and its type says exactly that:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref', 'Booking, BookingStatus'), "type StatusFilter = BookingStatus | 'all'", "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref('')\nconst status = ref<StatusFilter>('all')", SHOWN_BOTH, TOTAL, CANCEL].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT, STATUS_SELECT)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { height: 760 },
          after: [
            '`StatusFilter` is a union built from another union: the three statuses plus `\'all\'`. A local `type` like this one lives in the component that needs it; it moves to `types.ts` the day a second file uses it.',
            'The `computed` now reads two refs. Change either and the list follows; cancel a booking while filtering by “Confirmed” and it leaves the list at once, because the computed also read that booking’s `status`.',
          ],
        },
      ],
    },
    {
      title: 'watch: remember the search',
      blocks: [
        {
          title: '6. Save on every change',
          text: [
            'Saving the search to `localStorage` is not a value to show: it is a **side effect**, something to do when a value changes. That is what `watch` is for: `watch(source, callback)` calls the callback with the new value every time the source changes.',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref, watch', 'Booking, BookingStatus'), "type StatusFilter = BookingStatus | 'all'", SAVED, "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref(readSavedSearch())\nconst status = ref<StatusFilter>('all')", 'watch(search, saveSearch)', SHOWN_BOTH, TOTAL, CANCEL].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT, STATUS_SELECT)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { height: 760, caption: 'Type a search, then open the app in a new tab: the search is still there.' },
          after: [
            '`search` starts from what was saved, and `watch(search, saveSearch)` saves every change after that. `saveSearch` takes the new value as its first argument, which is exactly what `watch` passes.',
            '`localStorage` can throw: in a private window, with site data blocked, or when it is full. Both functions catch that, log it, and carry on, so a missing feature never breaks the page, and the console still says why it is missing.',
          ],
        },
        {
          title: 'computed or watch?',
          table: [
            ['', '`computed`', '`watch`'],
            ['Gives you', 'A value, worked out from other values', 'A place to run code when a value changes'],
            ['Use it for', 'Filtered lists, totals, labels', 'Saving, logging, calling an API, anything outside the component'],
            ['Return value', 'The point of it', 'None'],
          ],
          after: [
            'Most of the time you want `computed`. Reach for `watch` only when the answer to “what should happen when this changes?” is an action, not a value. Never use a `watch` to copy one ref into another: that is a `computed`.',
          ],
        },
      ],
    },
    {
      title: 'Modifiers, and clearing the filters',
      blocks: [
        {
          title: '7. A Clear button',
          text: ['One last piece: a button that resets both filters, shown only while one of them is set.'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(
            [IMPORTS('computed, ref, watch', 'Booking, BookingStatus'), "type StatusFilter = BookingStatus | 'all'", SAVED, "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref(readSavedSearch())\nconst status = ref<StatusFilter>('all')", 'watch(search, saveSearch)', SHOWN_BOTH, TOTAL, CANCEL, CLEAR].join('\n\n'),
            `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT, STATUS_SELECT, CLEAR_BUTTON)}\n\n${list('shown', NO_MATCH)}`,
            STYLE,
          ),
          demo: { height: 760 },
          after: [
            '`type="button"` matters inside a form: a `<button>` without a type is a submit button, so clicking Clear would also submit the form. Here `.prevent` would save the page, but the habit is worth having: every button that is not meant to submit says `type="button"`.',
            '`clearFilters` writes both refs; the list follows, and the `watch` saves the empty search. In a search field, the Escape key already clears the text in most browsers, and `v-model` follows that too.',
          ],
        },
        {
          title: 'The modifiers you will use',
          table: [
            ['Modifier', 'On', 'Does'],
            ['`.prevent`', 'Any event', 'Calls `event.preventDefault()`: no page reload on submit, no navigation on a link'],
            ['`.stop`', 'Any event', 'Calls `event.stopPropagation()`: the event does not reach the elements around this one'],
            ['`.once`', 'Any event', 'The handler runs the first time only'],
            ['`.enter`, `.esc`, `.tab`…', 'Key events', 'Runs only for that key: `@keydown.enter="send"`'],
            ['`.trim`', '`v-model`', 'Trims the text before writing it'],
            ['`.number`', '`v-model`', 'Converts the text to a number when it can'],
          ],
          after: [
            'That is everything Week 1 teaches: one component, with reactive state, values worked out from it, a list, conditions, events and a side effect. It is also close to 200 lines long, styles included, and that is Week 2’s problem.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In a PHP app, a search is a form that goes to the server, and the server answers with a new page:'],
    blocks: [
      {
        path: 'bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$search = trim((string) ($_GET['search'] ?? ''));

$shown = array_filter(
    $bookings,
    fn (Booking $booking): bool => str_contains(strtolower($booking->guest), strtolower($search)),
);`,
        after: [
          'The filter itself is the same idea as the `computed`. What changes is the round trip: in PHP every keystroke would need a request, so the search waits for the submit; in Vue the filter runs in the browser as you type, and the submit is the thing you prevent.',
          '`watch` has no PHP counterpart, because a PHP request has no “later”: it reads the input, answers, and ends. The closest idea is an event listener in a framework, code that runs when something happens rather than when it is called.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, steps 5 and 10, two guide pages, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do steps 5 (Form Bindings) and 10 (Watchers). Then read [Event Handling](https://vuejs.org/guide/essentials/event-handling) and [Form Input Bindings](https://vuejs.org/guide/essentials/forms) in the guide, and the first part of [Watchers](https://vuejs.org/guide/essentials/watchers).',
      '**Exercise.** Add a “Sort by” select with two choices, arrival day and guest name, and sort the shown bookings by it. Do not sort `bookings` itself: sort a copy, in the computed.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: sfc(
          [IMPORTS('computed, ref, watch', 'Booking, BookingStatus'), "type StatusFilter = BookingStatus | 'all'\ntype SortBy = 'checkIn' | 'guest'", SAVED, "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref(readSavedSearch())\nconst status = ref<StatusFilter>('all')\nconst sortBy = ref<SortBy>('checkIn')", 'watch(search, saveSearch)', SHOWN_BOTH.replace('const shown = computed', 'const matching = computed'), String.raw`const shown = computed(() =>
  [...matching.value].sort((a, b) => a[sortBy.value].localeCompare(b[sortBy.value])),
)`, TOTAL, CANCEL, CLEAR].join('\n\n'),
          `${HEADER_SHOWN}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT, STATUS_SELECT, String.raw`    <select v-model="sortBy" aria-label="Sort by">
      <option value="checkIn">By arrival</option>
      <option value="guest">By guest</option>
    </select>`, CLEAR_BUTTON)}\n\n${list('shown', NO_MATCH)}`,
          STYLE,
        ),
        after: [
          '`[...matching.value]` copies the array before sorting: `sort` changes the array it is called on, and changing reactive state inside a `computed` is a bug ESLint’s Vue rules look for. Both sort keys are strings, and `YYYY-MM-DD` days sort correctly as text, so one `localeCompare` covers both.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a feature you build alone, with only what this week taught: the arrivals board.',
};
