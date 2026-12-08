// Week 2 · Day 2 · Card actions and a date picker: typed emits, a wrong payload, defineModel for a
// component that works with v-model, what v-model on a component stands for, and a typed select.

import { sfc, edit } from '../app/week1.mjs';
import { APP, FILES } from './08-booking-card.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const { cardParts } = FILES;

// ── BookingCard with its own cancel button ──
const CARD_SCRIPT = edit(cardParts.script,
  ['const props = defineProps<{\n  booking: Booking\n}>()', 'const props = defineProps<{\n  booking: Booking\n}>()\n\nconst emit = defineEmits<{\n  cancel: [id: number]\n}>()'],
);
const CARD_BUTTON = String.raw`    <div v-if="booking.status !== 'cancelled'" class="actions">
      <button type="button" @click="emit('cancel', booking.id)">Cancel booking</button>
    </div>`;
const CARD_TEMPLATE = edit(cardParts.template, ['    <p v-if="booking.status === \'pending\'" class="note">Waiting for the deposit</p>', `    <p v-if="booking.status === 'pending'" class="note">Waiting for the deposit</p>\n${CARD_BUTTON}`]);
const CARD_STYLE = `${cardParts.style}\n\n.actions {\n  margin-top: 12px;\n}`;
const CARD = sfc(CARD_SCRIPT, CARD_TEMPLATE, CARD_STYLE);

// ── App.vue ──
const CANCEL_OLD = "function cancel(booking: Booking): void {\n  booking.status = 'cancelled'\n}";
const CANCEL_NEW = js`function cancel(id: number): void {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot cancel booking §{id}: it is not in the list.´)
    return
  }
  booking.status = 'cancelled'
}`;
const ITEM_OLD = String.raw`    <li v-for="booking in shown" :key="booking.id">
      <BookingCard :booking="booking" />
      <div v-if="booking.status !== 'cancelled'" class="actions">
        <button type="button" @click="cancel(booking)">Cancel booking</button>
      </div>
    </li>`;
const ITEM_NEW = String.raw`    <li v-for="booking in shown" :key="booking.id">
      <BookingCard :booking="booking" @cancel="cancel" />
    </li>`;

const APP1_SCRIPT = edit(APP.script, [CANCEL_OLD, CANCEL_NEW], ["import type { Booking, BookingStatus } from './types'", "import type { BookingStatus } from './types'"]);
const APP1_TEMPLATE = edit(APP.template, [ITEM_OLD, ITEM_NEW]);
const APP1_STYLE = edit(APP.style, ['\n\n.actions {\n  margin-top: 8px;\n}', '']);

// ── DayPicker ──
const PICKER = String.raw`<script setup lang="ts">
import { addNights } from '../dates'

const day = defineModel<string>({ required: true })

function move(nights: number): void {
  if (day.value === '') {
    return
  }
  day.value = addNights(day.value, nights)
}
</script>

<template>
  <div class="day-picker">
    <button type="button" :disabled="day === ''" @click="move(-1)">Previous</button>
    <input v-model="day" type="date" aria-label="Day" />
    <button type="button" :disabled="day === ''" @click="move(1)">Next</button>
  </div>
</template>

<style scoped>
.day-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>`;

const PICKER_OLD = String.raw`      <div class="day-picker">
        <button type="button" :disabled="day === ''" @click="moveDay(-1)">Previous</button>
        <input v-model="day" type="date" aria-label="Day" />
        <button type="button" :disabled="day === ''" @click="moveDay(1)">Next</button>
      </div>`;
const APP2_SCRIPT = edit(APP1_SCRIPT,
  ["import BookingCard from './components/BookingCard.vue'\n", "import BookingCard from './components/BookingCard.vue'\nimport DayPicker from './components/DayPicker.vue'\n"],
  ["import { addNights } from './dates'\n", ''],
  ['\n\nfunction moveDay(nights: number): void {\n  day.value = addNights(day.value, nights)\n}', ''],
);
const APP2_TEMPLATE = edit(APP1_TEMPLATE, [PICKER_OLD, '      <DayPicker v-model="day" />']);
const APP2_STYLE = edit(APP1_STYLE, ['\n\n.day-picker {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}', '']);

// ── StatusSelect ──
const TYPES = String.raw`export type BookingStatus = 'confirmed' | 'pending' | 'cancelled'

/** A status to filter the bookings by, or all of them. */
export type StatusFilter = BookingStatus | 'all'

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
}`;

const SELECT = (cancelled = 'cancelled') => String.raw`<script setup lang="ts">
import type { StatusFilter } from '../types'

const status = defineModel<StatusFilter>({ required: true })

const OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: '${cancelled}', label: 'Cancelled' },
]
</script>

<template>
  <select v-model="status" aria-label="Status">
    <option v-for="option in OPTIONS" :key="option.value" :value="option.value">
      {{ option.label }}
    </option>
  </select>
</template>`.replace('${cancelled}', cancelled);

const SELECT_OLD = String.raw`    <select v-model="status" aria-label="Status">
      <option value="all">All statuses</option>
      <option value="confirmed">Confirmed</option>
      <option value="pending">Pending</option>
      <option value="cancelled">Cancelled</option>
    </select>`;
const APP3_SCRIPT = edit(APP2_SCRIPT,
  ["import DayPicker from './components/DayPicker.vue'\n", "import DayPicker from './components/DayPicker.vue'\nimport StatusSelect from './components/StatusSelect.vue'\n"],
  ["import type { BookingStatus } from './types'\n\ntype StatusFilter = BookingStatus | 'all'\n", "import type { StatusFilter } from './types'\n"],
);
const APP3_TEMPLATE = edit(APP2_TEMPLATE, [SELECT_OLD, '    <StatusSelect v-model="status" />']);

export const APP_DAY9 = { script: APP3_SCRIPT, template: APP3_TEMPLATE, style: APP2_STYLE };
export const PICKER_DAY9 = PICKER;
export const CARD_DAY9 = { script: CARD_SCRIPT, template: CARD_TEMPLATE, style: CARD_STYLE };

export default {
  description: 'Day 9 of Vue for Laravel developers: typed emits with defineEmits so a child can ask its parent to act, defineModel for components that work with v-model, and a status select whose options the type checker sees.',
  practiceTime: '45 min',
  goal: 'The cancel button moves into the card, which now asks the list to cancel its booking. The board’s day picker and the status filter become components you use with `v-model`.',
  intro: [
    '[A BookingCard component](L#08) ended on a rule: a component never changes its props. The data’s owner changes it, and anyone else asks. Today the card learns to ask, with an **event**, and two pieces of the form become components that work with `v-model` exactly like an `<input>`.',
  ],
  sections: [
    {
      title: 'Events: the child asks, the parent acts',
      blocks: [
        {
          title: '1. defineEmits',
          text: [
            'A component declares the events it can send with `defineEmits`, typed like props. `cancel: [id: number]` reads: an event called `cancel`, with one argument, the booking’s id. `emit(\'cancel\', booking.id)` sends it:',
          ],
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          code: CARD,
          after: [
            'The card does not cancel anything. It says “cancel was clicked for booking 1042” and leaves the decision to whoever uses it. The event carries the id, not the booking: the owner looks the booking up in its own data, which is the version it trusts.',
          ],
        },
        {
          title: '2. Listening',
          text: ['The parent listens with `@`, as it would for a click, and `cancel` now takes an id:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP1_SCRIPT, APP1_TEMPLATE, APP1_STYLE),
          demo: { height: 1450 },
          after: [
            '`@cancel="cancel"` passes the event’s arguments to the function, so `cancel` receives the id. The `Booking` type import is gone from `App.vue`: nothing there handles a whole booking from outside any more.',
            'An id that is not in the list cannot happen today, but it will once bookings come from a server and the list can change between the click and the event. `cancel` says so in the console instead of failing silently.',
          ],
        },
        {
          title: '3. The wrong payload',
          text: ['Events are typed on both sides. Send the booking instead of its id:'],
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2345',
          code: sfc(CARD_SCRIPT, edit(CARD_TEMPLATE, ["@click=\"emit('cancel', booking.id)\"", "@click=\"emit('cancel', booking)\""]), CARD_STYLE),
          after: [
            'The declaration is the contract: the card promised an id, and the parent was written against that promise. Change the contract on purpose and vue-tsc shows every listener that has to follow.',
          ],
        },
      ],
    },
    {
      title: 'v-model on your own component',
      blocks: [
        {
          title: '4. defineModel',
          text: [
            'The three controls that pick the board’s day belong together, so they become a `DayPicker`. Its parent should use it like a date input, with `v-model`. `defineModel` gives the component a ref that **is** the parent’s `v-model`: read it to get the parent’s value, write it to change the parent’s value.',
          ],
          path: 'src/components/DayPicker.vue',
          project: true,
          code: PICKER,
          after: [
            '`defineModel<string>({ required: true })` is a `Ref<string>`. Inside, the input binds to it with `v-model` and the buttons write `day.value`, and each write goes up to the parent. The guard in `move` stays even though the buttons are disabled at an empty day: a function should not rely on the template that happens to call it.',
          ],
        },
        {
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP2_SCRIPT, APP2_TEMPLATE, APP2_STYLE),
          demo: { height: 1450 },
          after: [
            '`moveDay` and the `addNights` import leave `App.vue`: stepping through days is the picker’s business. The parent only owns the day.',
          ],
        },
        {
          title: 'What v-model stands for',
          table: [
            ['In the parent', 'Means'],
            ['`<DayPicker v-model="day" />`', '`<DayPicker :modelValue="day" @update:modelValue="(value) => (day = value)" />`'],
            ['In the child', '`defineModel()` declares the `modelValue` prop and the `update:modelValue` event, and wraps both in one ref'],
          ],
          after: [
            'So `v-model` does not break the one-way rule: the value still comes down as a prop, and changes still go up as an event. `defineModel` writes that pair for you. Writing to its ref never changes a prop; it sends the event, and the parent changes its own data.',
          ],
        },
      ],
    },
    {
      title: 'A select the type checker can see',
      blocks: [
        {
          title: '5. StatusFilter moves to types.ts',
          text: ['A second file now needs `StatusFilter`, so, as [the search lesson](L#05) said it would, the type moves to `types.ts`:'],
          path: 'src/types.ts',
          project: true,
          code: TYPES,
        },
        {
          title: '6. Options from a typed list',
          text: ['The [Week 1 checkpoint](L#07) ended with a typo in an `<option value>` that nothing caught. In a component, the options come from a list, and the list has a type:'],
          path: 'src/components/StatusSelect.vue',
          project: true,
          code: SELECT(),
          noFormat: true,
          after: [
            '`{ value: StatusFilter; label: string }[]` is an array of objects with those two fields. Each `:value` is bound from the list, so every value the select can produce has passed the type checker. A `<select>` has no `scoped` styles here: it uses the global ones from `main.css`, so the block is left out.',
          ],
        },
        {
          path: 'src/components/StatusSelect.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2820',
          code: SELECT('canceled'),
          after: ['The checkpoint’s bug, caught where it is written.'],
        },
        {
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP3_SCRIPT, APP3_TEMPLATE, APP2_STYLE),
          demo: { height: 1450 },
          after: [
            '`App.vue` imports `StatusFilter` from `types.ts` and uses the select with `v-model`, as it uses the day picker. Its script now holds state and the rules that change it; the pieces of screen live in components.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A PHP function can only return a value; it cannot call back into the page that included it. The closest thing to an event is a callable you pass in:'],
    blocks: [
      {
        path: 'card.php',
        lang: 'php',
        fragment: true,
        code: String.raw`/** @param Closure(int): void $onCancel */
function bookingCard(Booking $booking, Closure $onCancel): string
{
    // …
}`,
        after: [
          'That is close in spirit: the card does not decide, it calls what its owner gave it. Vue makes it declarative, `@cancel="cancel"` in the template, and typed in both directions, so the type checker knows what each side sends and expects.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, step 13, two guide pages, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do step 13 (Emits). Then read [Component Events](https://vuejs.org/guide/components/events) and [Component v-model](https://vuejs.org/guide/components/v-model) in the guide.',
      '**Exercise.** Make the search field a `SearchBox` component with `defineModel<string>`. It keeps the `.trim`, the placeholder and the label, and `App.vue` uses it with `v-model="search"`.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/components/SearchBox.vue',
        project: true,
        aside: 'search-box',
        code: String.raw`<script setup lang="ts">
const search = defineModel<string>({ required: true })
</script>

<template>
  <input v-model.trim="search" type="search" placeholder="Guest or room" aria-label="Search" />
</template>`,
      },
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: 'search-box',
        noFormat: true,
        code: sfc(
          edit(APP3_SCRIPT, ["import DayPicker from './components/DayPicker.vue'\n", "import DayPicker from './components/DayPicker.vue'\nimport SearchBox from './components/SearchBox.vue'\n"]),
          edit(APP3_TEMPLATE, ['    <input v-model.trim="search" type="search" placeholder="Guest or room" aria-label="Search" />', '    <SearchBox v-model="search" />']),
          APP2_STYLE,
        ),
        after: [
          '`App.vue`’s scoped rule `.filters input` still reaches the field, although it now belongs to another component: a child component’s **root** element gets its parent’s scope too, so the parent can place it. Anything deeper inside a child is out of the parent’s reach, which is the point of scoped styles.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a confirmation dialog and a table view, built from components that take any content, with slots.',
};
