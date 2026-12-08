// Week 2 · Day 3 · A modal and a table for any content: the default slot, named slots with fallback
// content, scoped slots, and slot content styled by the parent.

import { sfc, edit } from '../app/week1.mjs';
import { APP_DAY9 } from './09-card-actions-date-picker.mjs';

// ── BaseModal ──
const MODAL_STYLE = String.raw`.backdrop {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(29 39 51 / 45%);
}

.dialog {
  width: min(100%, 420px);
  padding: 20px;
  border-radius: 10px;
  background: var(--card);
  box-shadow: 0 20px 50px rgb(0 0 0 / 25%);
}`;

const MODAL_1 = sfc('', String.raw`  <div class="backdrop">
    <div class="dialog" role="dialog" aria-modal="true">
      <slot />
    </div>
  </div>`, MODAL_STYLE).replace('<script setup lang="ts">\n\n</script>\n\n', '');

const MODAL_SCRIPT = String.raw`import { useId } from 'vue'

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()`;

const MODAL_TEMPLATE = String.raw`  <div class="backdrop">
    <div class="dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId">
      <h2 :id="titleId"><slot name="title" /></h2>
      <slot />
      <div class="footer">
        <slot name="footer">
          <button type="button" @click="emit('close')">Close</button>
        </slot>
      </div>
    </div>
  </div>`;

const MODAL_STYLE_2 = String.raw`${MODAL_STYLE}

h2 {
  margin: 0 0 8px;
  font-size: 20px;
}

.footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}`;
const MODAL_2 = sfc(MODAL_SCRIPT, MODAL_TEMPLATE, MODAL_STYLE_2);

// ── App.vue: a confirmation before cancelling ──
const CONFIRM_STATE = String.raw`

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
    cancel(confirmingId.value)
  }
  confirmingId.value = null
}`;

const IMPORT_MODAL = ["import BookingCard from './components/BookingCard.vue'\n", "import BaseModal from './components/BaseModal.vue'\nimport BookingCard from './components/BookingCard.vue'\n"];
const CLEAR_FN = "function clearFilters(): void {\n  search.value = ''\n  status.value = 'all'\n}";

const APP1_SCRIPT = edit(APP_DAY9.script, IMPORT_MODAL, [CLEAR_FN, CLEAR_FN + CONFIRM_STATE]);
const CARD_LISTEN = ['      <BookingCard :booking="booking" @cancel="cancel" />', '      <BookingCard :booking="booking" @cancel="askToCancel" />'];

const MODAL_USE_1 = String.raw`

  <BaseModal v-if="confirming">
    <p>Cancel the booking of {{ confirming.guest }}, {{ confirming.room }}?</p>
    <button type="button" @click="confirmingId = null">Keep it</button>
    <button type="button" @click="confirmCancel">Cancel booking</button>
  </BaseModal>`;

const MODAL_USE_2 = String.raw`

  <BaseModal v-if="confirming" @close="confirmingId = null">
    <template #title>Cancel this booking?</template>
    <p>
      {{ confirming.guest }} · {{ confirming.room }} · {{ confirming.checkIn }} to
      {{ confirming.checkOut }}
    </p>
    <template #footer>
      <button type="button" @click="confirmingId = null">Keep it</button>
      <button type="button" class="danger" @click="confirmCancel">Cancel booking</button>
    </template>
  </BaseModal>`;

const APP1_TEMPLATE = edit(APP_DAY9.template, CARD_LISTEN) + MODAL_USE_1;
const APP2_TEMPLATE = edit(APP_DAY9.template, CARD_LISTEN) + MODAL_USE_2;
const DANGER = '\n\n.danger {\n  border-color: #c2352b;\n  color: #c2352b;\n}';
const APP2_STYLE = APP_DAY9.style + DANGER;

// ── BookingsTable ──
const TABLE = (cell = '{{ booking.room }}') => String.raw`<script setup lang="ts">
import { nightsBetween, nightsLabel } from '../dates'
import type { Booking } from '../types'
import StatusBadge from './StatusBadge.vue'

defineProps<{
  bookings: Booking[]
}>()
</script>

<template>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th scope="col">Guest</th>
          <th scope="col">Room</th>
          <th scope="col">Arrives</th>
          <th scope="col">Stay</th>
          <th scope="col">Status</th>
          <th scope="col"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="booking in bookings" :key="booking.id">
          <th scope="row">{{ booking.guest }}</th>
          <td>CELL</td>
          <td>
            <time :datetime="booking.checkIn">{{ booking.checkIn }}</time>
          </td>
          <td>{{ nightsLabel(nightsBetween(booking.checkIn, booking.checkOut)) }}</td>
          <td><StatusBadge :status="booking.status" size="small" /></td>
          <td><slot name="actions" :booking="booking" /></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.scroll {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  white-space: nowrap;
}

thead th {
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
}

tbody tr:last-child > * {
  border-bottom: 0;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>`.replace('CELL', cell);

const VIEW_STATE = "\n\nconst view = ref<'cards' | 'table'>('cards')";
const VIEW_BUTTONS = String.raw`
    <div class="view" role="group" aria-label="View">
      <button type="button" :aria-pressed="view === 'cards'" @click="view = 'cards'">Cards</button>
      <button type="button" :aria-pressed="view === 'table'" @click="view = 'table'">Table</button>
    </div>`;
const TABLE_USE = (cancelCheck = "booking.status !== 'cancelled'") => String.raw`  <p v-if="shown.length === 0">No bookings match the search.</p>
  <BookingsTable v-else-if="view === 'table'" :bookings="shown">
    <template #actions="{ booking }">
      <button v-if="${cancelCheck}" type="button" @click="askToCancel(booking.id)">
        Cancel
      </button>
    </template>
  </BookingsTable>
  <ul v-else class="bookings">`.replace('${cancelCheck}', cancelCheck);

const APP3_SCRIPT = edit(APP1_SCRIPT,
  ["import BookingCard from './components/BookingCard.vue'\n", "import BookingCard from './components/BookingCard.vue'\nimport BookingsTable from './components/BookingsTable.vue'\n"],
  ["const status = ref<StatusFilter>('all')", "const status = ref<StatusFilter>('all')" + VIEW_STATE],
);
const APP3_TEMPLATE_WITH = check => edit(APP2_TEMPLATE,
  ['      Clear\n    </button>\n  </form>', `      Clear\n    </button>${VIEW_BUTTONS}\n  </form>`],
  ['  <p v-if="shown.length === 0">No bookings match the search.</p>\n  <ul v-else class="bookings">', TABLE_USE(check)],
);
const VIEW_STYLE = String.raw`

.view {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

.view [aria-pressed='true'] {
  border-color: var(--accent);
  color: var(--accent);
}`;
const APP3_STYLE = APP2_STYLE + VIEW_STYLE;

export const TABLE_DAY10 = TABLE();
export const APP_DAY10 = { script: APP3_SCRIPT, template: APP3_TEMPLATE_WITH(), style: APP3_STYLE };
export const MODAL_DAY10 = { script: MODAL_SCRIPT, template: MODAL_TEMPLATE, style: MODAL_STYLE_2 };

export default {
  description: 'Day 10 of Vue for Laravel developers: components that take any content, with the default slot, named slots and fallback content for a confirmation dialog, and scoped slots for a bookings table.',
  practiceTime: '45 min',
  goal: 'Cancelling now asks first, in a dialog that any part of the app can reuse, and the bookings can be shown as a table, whose last column the page fills in.',
  intro: [
    'Props pass data into a component. Some components need more than data: a dialog does not know what it will say, and a table does not know which buttons go in its last column. **Slots** let the parent pass in a piece of template, and the component decides where it goes.',
  ],
  sections: [
    {
      title: 'The default slot',
      blocks: [
        {
          title: '1. A dialog with nothing in it',
          text: ['A modal is a frame: a dimmed backdrop and a box in the middle. What goes in the box is the user’s business. `<slot />` marks the spot:'],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: MODAL_1,
          after: [
            'A component without script needs no `<script>` block at all. `role="dialog"` and `aria-modal="true"` tell screen readers that this box is a dialog and that the page behind it is out of reach while it is open.',
          ],
        },
        {
          title: '2. Asking before cancelling',
          text: [
            'The card’s `cancel` event now opens the question instead of cancelling. `confirmingId` holds the booking being asked about, and the dialog renders while there is one. Everything between `<BaseModal>` and `</BaseModal>` goes where the `<slot />` is:',
          ],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP1_SCRIPT, APP1_TEMPLATE, APP_DAY9.style),
          demo: { height: 1450, caption: 'Click “Cancel booking” on a card, then keep it or cancel it.' },
          after: [
            '`v-if="confirming"` does two jobs: it shows the dialog only while a booking is being asked about, and it tells vue-tsc that inside, `confirming` is a booking and not `undefined`, so `confirming.guest` type-checks.',
            'The slot content is written in `App.vue`, so it uses `App.vue`’s data: `confirming` and `confirmCancel` belong to the parent, and the modal never sees them.',
          ],
        },
      ],
    },
    {
      title: 'Named slots and fallback content',
      blocks: [
        {
          title: '3. A title, a body and a footer',
          text: [
            'A real dialog has three places to fill: the title, the body and the buttons. A component can have several slots, each with a `name`; the one without a name is still the default. Content inside a `<slot>` is its **fallback**: shown when the parent passes nothing for it.',
          ],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: MODAL_2,
          after: [
            'The footer’s fallback is a Close button, which sends a `close` event, so a dialog that only informs needs no buttons of its own. `useId()`, new in Vue 3.5, gives each modal a unique id for `aria-labelledby`, so the dialog is announced with its title even when two modals exist at once.',
          ],
        },
        {
          text: ['The parent fills named slots with `<template #name>`. Content outside any `<template>` goes to the default slot:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP1_SCRIPT, APP2_TEMPLATE, APP2_STYLE),
          demo: { height: 1450, caption: 'Open the dialog: the title, the details and the two buttons sit in the modal’s three places.' },
          after: [
            '`#title` is short for `v-slot:title`. The footer is filled, so its Close fallback does not show; `@close` is still wired, for the day Escape and a click outside close the dialog.',
            '`.danger` is a scoped style of `App.vue`, and it reaches the button although the button ends up inside `BaseModal`. Slot content belongs to the component that wrote it, its styles included.',
          ],
        },
      ],
    },
    {
      title: 'Scoped slots',
      blocks: [
        {
          title: '4. A table that does not know its buttons',
          text: [
            'A table view of the bookings, for the days when cards take too much room. The table knows how to show a booking, but the actions are the page’s choice. A **scoped slot** passes data back up to the slot content: `<slot name="actions" :booking="booking" />` renders once per row, and gives that row’s booking to whatever the parent puts there.',
          ],
          path: 'src/components/BookingsTable.vue',
          project: true,
          noFormat: true,
          code: TABLE(),
          after: [
            '`.visually-hidden` keeps the last column’s header for screen readers without showing it. On a narrow screen the table scrolls sideways inside its frame, rather than squeezing the page.',
          ],
        },
        {
          text: ['The parent receives the slot’s data in `#actions="{ booking }"`, and switches between the two views with two buttons:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP3_SCRIPT, APP3_TEMPLATE_WITH(), APP3_STYLE),
          demo: { height: 1450, caption: 'Switch to the table view, and cancel a booking from it.' },
          after: [
            '`#actions="{ booking }"` destructures the slot’s props: the table passes `{ booking }` for each row, and the template inside uses it. The same question dialog opens from either view, because both send the same id to `askToCancel`.',
            '`:aria-pressed` tells assistive technology which view button is on, and the CSS uses the same attribute for its look: the state is written once, and both read it.',
          ],
        },
        {
          title: '5. Slot props are typed',
          text: ['vue-tsc knows what each slot passes. A typo in the slot content:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2551',
          code: sfc(APP3_SCRIPT, APP3_TEMPLATE_WITH("booking.statuz !== 'cancelled'"), APP3_STYLE),
          after: ['The type of `booking` comes from the `:booking` the table binds: no declaration needed on the parent’s side.'],
        },
      ],
    },
  ],
  php: {
    text: ['PHP has no slots, and the usual workaround shows why they help: pass the inner HTML as a string.'],
    blocks: [
      {
        path: 'modal.php',
        lang: 'php',
        fragment: true,
        code: String.raw`function modal(string $title, string $bodyHtml, ?string $footerHtml = null): string
{
    $footer = $footerHtml ?? '<button type="button" data-close>Close</button>';

    return "<div class=\"dialog\"><h2>{$title}</h2>{$bodyHtml}<div class=\"footer\">{$footer}</div></div>";
}`,
        after: [
          'Named arguments for the named slots, `null` for the fallback: the shape is the same. But the HTML is a string, built and escaped by hand, with no types and no events. A slot is a piece of template: it stays reactive, it keeps the parent’s data and styles, and a scoped slot even gets data back from the component, which a string cannot do.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, step 14, the slots guide, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do step 14 (Slots). Then read [Slots](https://vuejs.org/guide/components/slots) in the guide.',
      '**Exercise.** Add a small “Help” button to the header that opens a `BaseModal` explaining the statuses in two or three lines. Give it a title and a body only, so the footer shows its fallback Close button.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: sfc(
          edit(APP3_SCRIPT, ["const view = ref<'cards' | 'table'>('cards')", "const view = ref<'cards' | 'table'>('cards')\nconst helpOpen = ref(false)"]),
          edit(APP3_TEMPLATE_WITH(),
            ['    <p>{{ shown.length }} of {{ bookings.length }} bookings</p>\n  </header>', '    <p>{{ shown.length }} of {{ bookings.length }} bookings</p>\n    <button type="button" @click="helpOpen = true">Help</button>\n  </header>'],
            ['  <BaseModal v-if="confirming"', String.raw`  <BaseModal v-if="helpOpen" @close="helpOpen = false">
    <template #title>Statuses</template>
    <p>Confirmed: the deposit is paid. Pending: the deposit is still due.</p>
    <p>Cancelled: the stay will not happen, and nothing is owed.</p>
  </BaseModal>

  <BaseModal v-if="confirming"`],
          ),
          APP3_STYLE,
        ),
        after: [
          'No footer passed, so the modal shows its own Close button, which sends `close`, and the parent sets `helpOpen` back to `false`. The modal never changes `helpOpen` itself: it only asks, as [card actions](L#09) taught.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the dialog takes the focus when it opens, closes with Escape or a click outside, and the app gets a dark theme that any component can reach.',
};
