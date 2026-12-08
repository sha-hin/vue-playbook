// Week 1 · Day 6 · Build day: the arrivals board, with only what Days 1–5 taught.

import { parts } from './05-search-and-filters.mjs';

const { sfc, IMPORTS, TOTAL, CANCEL, CLEAR, SHOWN_BOTH, SAVED, HEADER_SHOWN, list, filters, SEARCH_INPUT, STATUS_SELECT, CLEAR_BUTTON, STYLE, NO_MATCH } = parts;

const IMPORTS_DAY = IMPORTS('computed, ref, watch', 'Booking, BookingStatus').replace("import { nightsBetween, nightsLabel } from './dates'", "import { addNights, nightsBetween, nightsLabel } from './dates'");

const BOARD_STATE = String.raw`// The board opens on a day of the sample data; once the app has real data, it opens on today.
const day = ref('2027-01-17')

const activeBookings = computed(() =>
  bookings.value.filter((booking) => booking.status !== 'cancelled'),
)
const arrivals = computed(() =>
  activeBookings.value.filter((booking) => booking.checkIn === day.value),
)
const departures = computed(() =>
  activeBookings.value.filter((booking) => booking.checkOut === day.value),
)`;

const MOVE = String.raw`function moveDay(nights: number): void {
  day.value = addNights(day.value, nights)
}`;

const STATE = "const appName = 'Bookings'\nconst bookings = ref(sampleBookings())\nconst search = ref(readSavedSearch())\nconst status = ref<StatusFilter>('all')";

const script = (...extra) => [extra.length ? IMPORTS_DAY : IMPORTS('computed, ref, watch', 'Booking, BookingStatus'), "type StatusFilter = BookingStatus | 'all'", SAVED, STATE, 'watch(search, saveSearch)', SHOWN_BOTH, BOARD_STATE, TOTAL, CANCEL, CLEAR, ...extra].join('\n\n');

const COLUMNS = String.raw`    <div class="columns">
      <div>
        <h3>{{ arrivals.length }} arriving</h3>
        <ul v-if="arrivals.length > 0">
          <li v-for="booking in arrivals" :key="booking.id">
            {{ booking.guest }} · {{ booking.room }}
          </li>
        </ul>
        <p v-else>Nobody arrives.</p>
      </div>
      <div>
        <h3>{{ departures.length }} leaving</h3>
        <ul v-if="departures.length > 0">
          <li v-for="booking in departures" :key="booking.id">
            {{ booking.guest }} · {{ booking.room }}
          </li>
        </ul>
        <p v-else>Nobody leaves.</p>
      </div>
    </div>`;

const BOARD_1 = String.raw`  <section class="board" aria-labelledby="board-title">
    <div class="row">
      <h2 id="board-title">Arrivals and departures</h2>
      <input v-model="day" type="date" aria-label="Day" />
    </div>
${COLUMNS}
  </section>`;

const BOARD_2 = String.raw`  <section class="board" aria-labelledby="board-title">
    <div class="row">
      <h2 id="board-title">Arrivals and departures</h2>
      <div class="day-picker">
        <button type="button" :disabled="day === ''" @click="moveDay(-1)">Previous</button>
        <input v-model="day" type="date" aria-label="Day" />
        <button type="button" :disabled="day === ''" @click="moveDay(1)">Next</button>
      </div>
    </div>
${COLUMNS}
  </section>`;

const BOARD_STYLE = String.raw`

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
}`;

const PICKER_STYLE = String.raw`

.day-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`;

const template = board => `${HEADER_SHOWN}\n\n${board}\n\n${filters('  <form class="filters" role="search" @submit.prevent>', SEARCH_INPUT, STATUS_SELECT, CLEAR_BUTTON)}\n\n${list('shown', NO_MATCH)}`;

// The finished App.vue of Week 1, for the checkpoint.
export const finished = {
  script: () => script(MOVE),
  template: () => template(BOARD_2),
  style: `${STYLE}${BOARD_STYLE}${PICKER_STYLE}`,
  sfc,
};

export default {
  description: 'Day 6 of Vue for Laravel developers, the first build day: an arrivals and departures board for a chosen day, built with v-model, computed, v-for, v-if and :disabled, and nothing else.',
  practiceTime: '60–90 min',
  goal: 'A board at the top of the app: pick a day, and see who arrives and who leaves, with counts, and buttons to step to the day before or after.',
  intro: [
    'Five days, five ideas. Today there is no new one: you build a feature with what you have, the way you will on a real project. Read the brief, build it in your copy of the app, and only then compare with the version below.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The board must', 'You need'],
            ['Show a day, chosen with a date field', '`v-model` on an `<input type="date">`, [the search lesson](L#05)'],
            ['List the guests arriving that day, and those leaving, with guest and room', 'Two `computed` lists and two `v-for`s, [booking details](L#03) and [the bookings list](L#04)'],
            ['Leave cancelled bookings out, and follow a cancellation at once', 'A `computed` built on another one, over the reactive list'],
            ['Show the count of each, and a message when a list is empty', '`v-if` / `v-else`'],
            ['Step to the previous or next day with two buttons', '`addNights` from `dates.ts`, and `@click` with an argument'],
            ['Disable those buttons when the date field is empty', '`:disabled`, a binding like any other'],
          ],
        },
        {
          rule: 'Build it yourself first. The version below is one good answer, not the only one.',
          text: [
            'Things to decide on your own: where the board goes on the page, what a day with nobody arriving says, and what happens when you clear the date field, which sets `day` to an empty string.',
          ],
        },
      ],
    },
    {
      title: 'One way to build it',
      blocks: [
        {
          title: '1. The board',
          text: ['One ref for the day, and three computed lists: the bookings that are not cancelled, and from those, the ones that start and end on the day.'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(script(), template(BOARD_1), `${STYLE}${BOARD_STYLE}`),
          demo: { height: 900, caption: 'Try 2027-01-15, 2027-01-20 and 2027-01-24, then cancel Ahmed Nasser’s booking and look at 2027-01-18.' },
          after: [
            '`arrivals` and `departures` both read `activeBookings`, so the cancelled check is written once. Cancel a booking in the list and it leaves the board at once: the chain of computed values follows `status`.',
            'An `<input type="date">` gives `YYYY-MM-DD` to `v-model`, the same format as the bookings, so comparing the strings is enough.',
          ],
        },
        {
          title: '2. Previous and next',
          text: ['A disabled button deserves a look of its own, in the global styles:'],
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

button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

button:disabled:hover {
  border-color: var(--line);
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}`,
        },
        {
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(script(MOVE), template(BOARD_2), `${STYLE}${BOARD_STYLE}${PICKER_STYLE}`),
          demo: { height: 900, caption: 'Step from 2027-01-17 to 2027-01-24 with Next, then clear the date field: both buttons turn off.' },
          after: [
            '`addNights` throws on anything that is not a `YYYY-MM-DD` day, an empty string included. `:disabled="day === \'\'"` makes sure it is never called with one: a disabled button sends no click. The guard is in the template because the buttons are where the empty day can come from.',
            '`addNights` works in UTC days, so stepping across the end of a month or across a change to summer time lands on the right day.',
          ],
        },
      ],
    },
    {
      title: 'Check your version',
      blocks: [
        {
          table: [
            ['Try', 'Expect'],
            ['2027-01-16', '“Nobody arrives” and “Nobody leaves”: Lina Okafor arrives that day, but her booking is cancelled'],
            ['2027-01-24', 'Jonas Berg leaves; nobody arrives'],
            ['Cancel a booking that arrives on the shown day', 'It leaves the board at once, and the count drops'],
            ['Clear the date field', 'Both lists empty, both buttons disabled, no error in the console'],
            ['`npm run type-check` and `npm run lint`', 'Nothing to report'],
          ],
          after: [
            'If your version differs and passes all five, it is a good version. If it stores the arrivals in a `ref` and updates them in a `watch`, look again at [the computed or watch table](L#05#watch-remember-the-search): that is a value, so it is a `computed`.',
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the Week 1 checkpoint. Five broken versions of this app, and you find out why each one is broken.',
};
