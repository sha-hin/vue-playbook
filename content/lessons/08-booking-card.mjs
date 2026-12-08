// Week 2 · Day 1 · A BookingCard component: a first component with a typed prop, a required prop left
// out, a card with its own computed values, props are read-only, and optional props with defaults.

import { WEEK1_SCRIPT, WEEK1_TEMPLATE, WEEK1_STYLE, sfc, edit } from '../app/week1.mjs';

const BADGE_STYLE = String.raw`.status {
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
}`;

const BADGE_1 = String.raw`<script setup lang="ts">
import type { BookingStatus } from '../types'

defineProps<{
  status: BookingStatus
}>()
</script>

<template>
  <span class="status" :class="status">{{ status }}</span>
</template>

<style scoped>
${BADGE_STYLE}
</style>`.replace('${BADGE_STYLE}', BADGE_STYLE);

const BADGE_2 = String.raw`<script setup lang="ts">
import type { BookingStatus } from '../types'

const { size = 'normal' } = defineProps<{
  status: BookingStatus
  size?: 'normal' | 'small'
}>()
</script>

<template>
  <span class="status" :class="[status, size]">{{ status }}</span>
</template>

<style scoped>
${BADGE_STYLE}

.status.small {
  padding: 0 6px;
  font-size: 12px;
}
</style>`.replace('${BADGE_STYLE}', BADGE_STYLE);

const CARD_SCRIPT = String.raw`import { computed } from 'vue'
import { nightsBetween, nightsLabel } from '../dates'
import { formatCents } from '../money'
import type { Booking } from '../types'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{
  booking: Booking
}>()

const nights = computed(() => nightsBetween(props.booking.checkIn, props.booking.checkOut))
const totalCents = computed(() => nights.value * props.booking.nightlyRateCents)`;

const CARD_TEMPLATE = String.raw`  <article class="booking" :class="{ cancelled: booking.status === 'cancelled' }">
    <div class="row">
      <h2>{{ booking.guest }}</h2>
      <StatusBadge :status="booking.status" />
    </div>
    <p>
      {{ booking.room }} · <time :datetime="booking.checkIn">{{ booking.checkIn }}</time> to
      <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
    </p>
    <p v-if="booking.status === 'cancelled'">Cancelled: nothing to pay</p>
    <p v-else>{{ nightsLabel(nights) }} · {{ formatCents(totalCents) }}</p>
    <p v-if="booking.status === 'pending'" class="note">Waiting for the deposit</p>
  </article>`;

const CARD_STYLE = String.raw`.booking {
  padding: 16px;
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
  margin: 0 0 4px;
  font-size: 20px;
}

p {
  margin: 0;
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
}`;

const CARD = sfc(CARD_SCRIPT, CARD_TEMPLATE, CARD_STYLE);

// App.vue, step by step.
const BADGE_IMPORT = ["import type { Booking, BookingStatus } from './types'", "import StatusBadge from './components/StatusBadge.vue'\nimport type { Booking, BookingStatus } from './types'"];
const OLD_BADGE = '        <span class="status" :class="booking.status">{{ booking.status }}</span>';
const STATUS_STYLE_OUT = [`\n\n${BADGE_STYLE}`, ''];

const APP1_SCRIPT = edit(WEEK1_SCRIPT, BADGE_IMPORT);
const APP1_TEMPLATE = edit(WEEK1_TEMPLATE, [OLD_BADGE, '        <StatusBadge :status="booking.status" />']);
const APP1_STYLE = edit(WEEK1_STYLE, STATUS_STYLE_OUT);

const APP2_SCRIPT = edit(WEEK1_SCRIPT,
  ["import { addNights, nightsBetween, nightsLabel } from './dates'\nimport { formatCents } from './money'\n", "import BookingCard from './components/BookingCard.vue'\nimport { addNights } from './dates'\n"],
  ["\n\nfunction totalCents(booking: Booking): number {\n  return nightsBetween(booking.checkIn, booking.checkOut) * booking.nightlyRateCents\n}", ''],
);
const OLD_ITEM = WEEK1_TEMPLATE.slice(WEEK1_TEMPLATE.indexOf('    <li\n      v-for="booking in shown"'), WEEK1_TEMPLATE.indexOf('  </ul>', WEEK1_TEMPLATE.indexOf('v-for="booking in shown"')));
const NEW_ITEM = String.raw`    <li v-for="booking in shown" :key="booking.id">
      <BookingCard :booking="booking" />
      <div v-if="booking.status !== 'cancelled'" class="actions">
        <button type="button" @click="cancel(booking)">Cancel booking</button>
      </div>
    </li>
`;
const APP2_TEMPLATE = edit(WEEK1_TEMPLATE, [OLD_ITEM, NEW_ITEM]);
const APP2_STYLE = edit(WEEK1_STYLE,
  ['\n\n.booking {\n  padding: 16px;\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  background: var(--card);\n}', ''],
  STATUS_STYLE_OUT,
  ['\n\n.booking.cancelled h2 {\n  color: var(--muted);\n  text-decoration: line-through;\n}\n\n.note {\n  margin-top: 8px;\n  color: #8a5a00;\n  font-size: 14px;\n}', ''],
  ['.actions {\n  margin-top: 12px;\n}', '.actions {\n  margin-top: 8px;\n}'],
);

const APP3_SCRIPT = edit(APP2_SCRIPT, ["import BookingCard from './components/BookingCard.vue'\n", "import BookingCard from './components/BookingCard.vue'\nimport StatusBadge from './components/StatusBadge.vue'\n"]);
const BOARD_LINE = '            {{ booking.guest }} · {{ booking.room }}';
const BOARD_LINE_BADGE = String.raw`            {{ booking.guest }} · {{ booking.room }}
            <StatusBadge
              v-if="booking.status === 'pending'"
              :status="booking.status"
              size="small"
            />`;
const APP3_TEMPLATE = edit(APP2_TEMPLATE, [BOARD_LINE, BOARD_LINE_BADGE]);

export const APP = { script: APP3_SCRIPT, template: APP3_TEMPLATE, style: APP2_STYLE };
export const FILES = { badge: BADGE_2, card: CARD, cardParts: { script: CARD_SCRIPT, template: CARD_TEMPLATE, style: CARD_STYLE } };

export default {
  description: 'Day 8 of Vue for Laravel developers: split the bookings app into components, with typed props through defineProps, a card that computes its own nights and price, read-only props, and optional props with defaults.',
  practiceTime: '45 min',
  goal: 'The 280-line App.vue starts coming apart: a StatusBadge for every status on the page, and a BookingCard for every booking, each with its own nights and price.',
  intro: [
    '`App.vue` does everything: the board, the filters, the list, the styles of all three. Every change means scrolling through all of it, and nothing can be reused. Today the first pieces move into **components** of their own: files that render one thing, and get the data they need from the component that uses them.',
  ],
  sections: [
    {
      title: 'A first component',
      blocks: [
        {
          title: '1. StatusBadge',
          text: [
            'The status badge is the smallest piece with a job of its own. Components live in `src/components/`, one per file, with a name in PascalCase. A component declares the data it takes from outside as **props**, with `defineProps` and a type:',
          ],
          path: 'src/components/StatusBadge.vue',
          project: true,
          code: BADGE_1,
          noFormat: true,
          after: [
            '`defineProps<{ status: BookingStatus }>()` says: this component takes one prop, `status`, and it must be a booking status. Like `defineEmits` and `defineModel` later this week, it is a **compiler macro**: Vue’s compiler reads it, so it needs no import.',
            'In the template, a prop is used by its name, like a value from `<script setup>`. The badge’s styles move with it, into its own `<style scoped>`.',
          ],
        },
        {
          title: '2. Using it',
          text: ['Import the file and use it as a tag. The prop is passed as an attribute, bound with `:` because its value is an expression:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP1_SCRIPT, APP1_TEMPLATE, APP1_STYLE),
          demo: { height: 1400 },
          after: [
            'The page looks exactly the same; that is the point. `App.vue` lost its badge styles, and the badge can now be used anywhere with one tag.',
            'Importing the component is all it takes in `<script setup>`: the import makes `StatusBadge` available in the template, like any other imported name.',
          ],
        },
        {
          title: '3. A prop left out',
          text: ['Props are part of a component’s type, so vue-tsc checks every place that uses it. Forget the status:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2345',
          code: sfc(APP1_SCRIPT, edit(APP1_TEMPLATE, ['        <StatusBadge :status="booking.status" />', '        <StatusBadge />']), APP1_STYLE),
          after: [
            'A prop without `?` in its type is required. Pass `status="canceled"` with a typo and the error is the union from [the bookings list](L#04): the prop accepts the three statuses, nothing else.',
          ],
        },
      ],
    },
    {
      title: 'BookingCard',
      blocks: [
        {
          title: '4. A card for one booking',
          text: [
            'Now the whole card: it takes one booking, and works out its nights and price itself. That is what [the bookings list](L#04) could not do: a `computed` belongs to one component, so a component per booking means computed values per booking.',
          ],
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          code: CARD,
          after: [
            '`defineProps` returns the props, and `const props = …` keeps them. In the script you read them as `props.booking`; in the template, as `booking`. The computed values read `props.booking.checkIn`, so they follow the booking when it changes, the way they followed the reactive booking in [booking details](L#03).',
            'One component can use another: the card uses `StatusBadge`, imported from the same folder.',
          ],
        },
        {
          text: ['`App.vue` loses the card’s template, its styles and the `totalCents` helper, and passes each booking to a card:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP2_SCRIPT, APP2_TEMPLATE, APP2_STYLE),
          demo: { height: 1450 },
          after: [
            'The cancel button stays in `App.vue` for now, under the card, because cancelling changes the list, and the list belongs to `App.vue`. Moving the button into the card needs one more idea, and the next step shows why.',
          ],
        },
      ],
    },
    {
      title: 'Props are read-only',
      blocks: [
        {
          title: '5. A card that cancels itself',
          text: ['The obvious move: put the button in the card, and set the booking’s status there.'],
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          broken: 'lint',
          expect: 'vue/no-mutating-props',
          code: sfc(
            `${CARD_SCRIPT}\n\nfunction cancel(): void {\n  props.booking.status = 'cancelled'\n}`,
            edit(CARD_TEMPLATE, ['    <p v-if="booking.status === \'pending\'" class="note">Waiting for the deposit</p>', '    <p v-if="booking.status === \'pending\'" class="note">Waiting for the deposit</p>\n    <button type="button" @click="cancel">Cancel booking</button>']),
            CARD_STYLE,
          ),
          after: [
            'vue-tsc lets it through: TypeScript makes the `props` object itself read-only, not the objects inside it. ESLint’s Vue rules catch it, and the rule’s name is the principle: **a component never changes its props.**',
            'It would even work, today, because the booking is the very object from the parent’s reactive list. That is the problem. Data flows one way, down from the component that owns it; when any card may change the list behind its owner’s back, nobody can tell where a change came from. The owner changes its data; children ask it to. Asking is tomorrow’s topic: events.',
          ],
        },
      ],
    },
    {
      title: 'Optional props',
      blocks: [
        {
          title: '6. A small badge, with a default',
          text: [
            'The board can show the badge too, smaller, next to arrivals that still wait for their deposit. Add an optional `size` prop, `?` in the type, with a default value:',
          ],
          path: 'src/components/StatusBadge.vue',
          project: true,
          code: BADGE_2,
          noFormat: true,
          after: [
            'In Vue 3.5 and later you can destructure `defineProps` and give defaults in the same line: `const { size = \'normal\' } = defineProps<…>()`. This is the one place where destructuring keeps reactivity. The compiler rewrites every use of `size` into a read of the prop, so when the parent passes a new size, the badge follows. Destructuring a `reactive()` object, as in [booking details](L#03), has no compiler behind it and still breaks.',
            '`status` is used only in the template, so it is not destructured: the template reaches every prop by name anyway.',
          ],
        },
        {
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP3_SCRIPT, APP3_TEMPLATE, APP2_STYLE),
          demo: { height: 1450, caption: 'On 2027-01-15, Tom Becker arrives with his deposit still pending.' },
          after: [
            '`size="small"` has no colon: the value is the plain string `small`, not an expression. Leave the attribute out and the badge is `normal`.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP the closest thing is a function that renders one piece of HTML from its arguments:'],
    blocks: [
      {
        path: 'partials.php',
        lang: 'php',
        fragment: true,
        code: String.raw`function statusBadge(BookingStatus $status, string $size = 'normal'): string
{
    return sprintf(
        '<span class="status %s %s">%s</span>',
        $status->value,
        $size,
        htmlspecialchars($status->value),
    );
}`,
        after: [
          'Typed parameters, a default for the optional one: props are the same contract. The difference is lifetime. The PHP function runs once and returns a string. A component stays on the page, keeps its own state and computed values, and renders again when a prop changes, which is why it must never change the props it was given.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, steps 11–12, two guide pages, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do steps 11 (Components) and 12 (Props). Then read [Components Basics](https://vuejs.org/guide/essentials/component-basics) and [Props](https://vuejs.org/guide/components/props) in the guide.',
      '**Exercise.** Give `BookingCard` an optional `highlighted` prop, `false` by default, that draws the card’s border in the accent colour. `App.vue` highlights the bookings that arrive on the board’s day.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/components/BookingCard.vue',
        project: true,
        aside: 'highlight',
        noFormat: true,
        code: sfc(
          edit(CARD_SCRIPT,
            ['const props = defineProps<{\n  booking: Booking\n}>()', 'const { booking, highlighted = false } = defineProps<{\n  booking: Booking\n  highlighted?: boolean\n}>()'],
            ['const nights = computed(() => nightsBetween(props.booking.checkIn, props.booking.checkOut))\nconst totalCents = computed(() => nights.value * props.booking.nightlyRateCents)', 'const nights = computed(() => nightsBetween(booking.checkIn, booking.checkOut))\nconst totalCents = computed(() => nights.value * booking.nightlyRateCents)'],
          ),
          edit(CARD_TEMPLATE, ['  <article class="booking" :class="{ cancelled: booking.status === \'cancelled\' }">', '  <article class="booking" :class="{ cancelled: booking.status === \'cancelled\', highlighted }">']),
          `${CARD_STYLE}\n\n.booking.highlighted {\n  border-color: var(--accent);\n}`,
        ),
      },
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: 'highlight',
        noFormat: true,
        code: sfc(APP3_SCRIPT, edit(APP3_TEMPLATE, ['      <BookingCard :booking="booking" />', '      <BookingCard :booking="booking" :highlighted="booking.checkIn === day" />']), APP2_STYLE),
        after: [
          'Destructuring with a default works for `booking` too: the computed values read `booking.checkIn`, and the compiler turns that into a read of the prop. `:highlighted` needs the colon: without it, the prop would get the string `"booking.checkIn === day"`, and vue-tsc would say a string is not a boolean.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the card asks its owner to cancel a booking, with an event, and the board’s day picker becomes a component that works with `v-model`.',
};
