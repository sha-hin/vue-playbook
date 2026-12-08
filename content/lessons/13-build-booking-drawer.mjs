// Week 2 · Day 6 · Build day: a drawer with everything about one booking, built from this week's
// components, events, slots, lifecycle hooks and composables.

import { sfc, edit } from '../app/week1.mjs';
import { CARD_DAY9 } from './09-card-actions-date-picker.mjs';
import { MODAL_DAY11 } from './11-focus-and-theme.mjs';
import { APP_DAY12 } from './12-composables.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const USE_DIALOG = String.raw`import { onMounted, onUnmounted } from 'vue'
import type { Ref } from 'vue'

/**
 * What every dialog does while it is on the page: it takes the focus when it opens, closes with Escape,
 * and gives the focus back to what had it before. For a component that is mounted only while open.
 */
export function useDialog(element: Readonly<Ref<HTMLElement | null>>, close: () => void): void {
  let opener: HTMLElement | null = null

  function closeOnEscape(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      close()
    }
  }

  onMounted(() => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element.value?.focus()
    document.addEventListener('keydown', closeOnEscape)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', closeOnEscape)
    opener?.focus()
  })
}`;

const MODAL_SCRIPT = String.raw`import { useId, useTemplateRef } from 'vue'
import { useDialog } from '../composables/useDialog'

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()
const dialog = useTemplateRef('dialog')

useDialog(dialog, () => emit('close'))`;
const MODAL = sfc(MODAL_SCRIPT, MODAL_DAY11.template, MODAL_DAY11.style);

const DRAWER_SCRIPT = String.raw`import { computed, useId, useTemplateRef } from 'vue'
import { useDialog } from '../composables/useDialog'
import { nightsBetween, nightsLabel } from '../dates'
import { formatCents } from '../money'
import type { Booking } from '../types'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{
  booking: Booking
}>()

const emit = defineEmits<{
  close: []
  cancel: [id: number]
  confirmDeposit: [id: number]
}>()

const titleId = useId()
const panel = useTemplateRef('panel')

useDialog(panel, () => emit('close'))

const nights = computed(() => nightsBetween(props.booking.checkIn, props.booking.checkOut))
const totalCents = computed(() => nights.value * props.booking.nightlyRateCents)`;

const DRAWER_TEMPLATE = String.raw`  <div class="backdrop" @click.self="emit('close')">
    <aside
      ref="panel"
      class="panel"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
    >
      <div class="row">
        <h2 :id="titleId">{{ booking.guest }}</h2>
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
      <div class="actions">
        <button
          v-if="booking.status === 'pending'"
          type="button"
          @click="emit('confirmDeposit', booking.id)"
        >
          Deposit received
        </button>
        <button
          v-if="booking.status !== 'cancelled'"
          type="button"
          class="danger"
          @click="emit('cancel', booking.id)"
        >
          Cancel booking
        </button>
        <button type="button" @click="emit('close')">Close</button>
      </div>
    </aside>
  </div>`;

const DRAWER_STYLE = String.raw`.backdrop {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  background: rgb(29 39 51 / 45%);
}

.panel {
  width: min(100%, 380px);
  padding: 20px;
  overflow-y: auto;
  background: var(--card);
  box-shadow: -10px 0 40px rgb(0 0 0 / 20%);
  outline: none;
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
  margin: 20px 0;
}

dt {
  color: var(--muted);
}

dd {
  margin: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.danger {
  border-color: #c2352b;
  color: #c2352b;
}`;
const DRAWER = sfc(DRAWER_SCRIPT, DRAWER_TEMPLATE, DRAWER_STYLE);

// ── BookingCard: a Details button ──
const CARD_SCRIPT = edit(CARD_DAY9.script, ['const emit = defineEmits<{\n  cancel: [id: number]\n}>()', 'const emit = defineEmits<{\n  cancel: [id: number]\n  details: [id: number]\n}>()']);
const CARD_TEMPLATE = edit(CARD_DAY9.template, [String.raw`    <div v-if="booking.status !== 'cancelled'" class="actions">
      <button type="button" @click="emit('cancel', booking.id)">Cancel booking</button>
    </div>`, String.raw`    <div class="actions">
      <button type="button" @click="emit('details', booking.id)">Details</button>
      <button
        v-if="booking.status !== 'cancelled'"
        type="button"
        @click="emit('cancel', booking.id)"
      >
        Cancel booking
      </button>
    </div>`]);
const CARD_STYLE = edit(CARD_DAY9.style, ['.actions {\n  margin-top: 12px;\n}', '.actions {\n  display: flex;\n  gap: 8px;\n  margin-top: 12px;\n}']);
const CARD = sfc(CARD_SCRIPT, CARD_TEMPLATE, CARD_STYLE);

// ── App.vue ──
const CONFIRM_FN = "function confirmCancel(): void {\n  if (confirmingId.value !== null) {\n    cancel(confirmingId.value)\n  }\n  confirmingId.value = null\n}";
const DRAWER_STATE = js`

// The booking shown in the drawer; null while the drawer is closed.
const openId = ref<number | null>(null)
const opened = computed(() => bookings.value.find((booking) => booking.id === openId.value))

function openDetails(id: number): void {
  openId.value = id
}

function confirmDeposit(id: number): void {
  const booking = bookings.value.find((candidate) => candidate.id === id)
  if (booking === undefined) {
    console.error(´Cannot confirm the deposit of booking §{id}: it is not in the list.´)
    return
  }
  booking.status = 'confirmed'
}

// The question about cancelling replaces the drawer: one dialog at a time.
function cancelFromDrawer(id: number): void {
  openId.value = null
  askToCancel(id)
}`;
const APP_SCRIPT = edit(APP_DAY12.script,
  ["import BookingCard from './components/BookingCard.vue'\n", "import BookingCard from './components/BookingCard.vue'\nimport BookingDrawer from './components/BookingDrawer.vue'\n"],
  [CONFIRM_FN, CONFIRM_FN + DRAWER_STATE],
);
const DRAWER_USE = String.raw`

  <BookingDrawer
    v-if="opened"
    :booking="opened"
    @close="openId = null"
    @cancel="cancelFromDrawer"
    @confirm-deposit="confirmDeposit"
  />`;
const APP_TEMPLATE = edit(APP_DAY12.template,
  ['        <BookingCard :booking="booking" @cancel="askToCancel" />', '        <BookingCard :booking="booking" @cancel="askToCancel" @details="openDetails" />'],
  ['      <template #actions="{ booking }">\n', '      <template #actions="{ booking }">\n        <button type="button" @click="openDetails(booking.id)">Details</button>\n'],
  ['\n\n  <BaseModal v-if="confirming"', `${DRAWER_USE}\n\n  <BaseModal v-if="confirming"`],
);

export const WEEK2 = {
  modal: MODAL,
  app: { script: APP_SCRIPT, template: APP_TEMPLATE, style: APP_DAY12.style },
  card: { script: CARD_SCRIPT, template: CARD_TEMPLATE, style: CARD_STYLE },
  drawer: { script: DRAWER_SCRIPT, template: DRAWER_TEMPLATE, style: DRAWER_STYLE },
  useDialog: USE_DIALOG,
};

export default {
  description: 'Day 13 of Vue for Laravel developers, the Week 2 build day: a side drawer with everything about one booking and its actions, built from typed props and events, lifecycle hooks, and a composable shared with the dialog.',
  practiceTime: '60–90 min',
  goal: 'Every booking gets a Details button that opens a drawer at the side: all its details, the total, and the actions that fit its status, with the same keyboard behaviour as the dialog.',
  intro: [
    'No new idea today: a feature built with this week’s tools. Read the brief, build it in your copy of the app, and then compare with the version below. Expect one decision the brief does not spell out: the drawer and the dialog both need the focus and Escape handling, and copying `BaseModal`’s code is the wrong answer.',
  ],
  sections: [
    {
      title: 'The brief',
      blocks: [
        {
          table: [
            ['The drawer must', 'You need'],
            ['Open from a Details button on each card and in each table row', 'A new event on the card, and the table’s `actions` slot, [card actions](L#09) and [the modal and table](L#10)'],
            ['Show the booking: id, room, dates, nights, rate per night, total', 'Props and computed values in a new component, [a BookingCard component](L#08)'],
            ['Offer “Deposit received” for a pending booking, and “Cancel booking” unless cancelled', 'Typed events with the booking’s id; the changes happen in `App.vue`'],
            ['Cancel through the existing question, never directly', 'The drawer closes, the dialog opens: one dialog at a time'],
            ['Take the focus, close with Escape or a click outside, give the focus back', 'The dialog’s behaviour, moved into a composable both use, [composables](L#12)'],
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
          title: '1. The dialog behaviour as a composable',
          text: ['The focus, Escape and focus-back code from [the dialog](L#11) does not depend on anything in `BaseModal`: it needs an element and a way to close. That is a composable:'],
          path: 'src/composables/useDialog.ts',
          project: true,
          code: USE_DIALOG,
          after: [
            'Lifecycle hooks work inside a composable: `onMounted` and `onUnmounted` attach to the component that calls `useDialog`, as if they were written in it. The cleanup is in the same place as the setup, so no component that uses it can forget it.',
          ],
        },
        {
          text: ['`BaseModal` keeps its template and loses its logic:'],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: MODAL,
        },
        {
          title: '2. The drawer',
          text: ['A panel on the right, over a backdrop, with a description list of the booking’s details and the actions its status allows:'],
          path: 'src/components/BookingDrawer.vue',
          project: true,
          noFormat: true,
          code: DRAWER,
          after: [
            'It sends three events and changes nothing itself. `confirmDeposit` is declared in camelCase, and the parent listens with `@confirm-deposit`: Vue accepts either form in templates, and the hyphenated one is the HTML convention.',
            'The drawer computes nights and the total like the card does. Two components with the same two lines is fine; a third would be the moment for a `useStay(booking)` composable.',
          ],
        },
        {
          title: '3. A Details button on the card',
          path: 'src/components/BookingCard.vue',
          project: true,
          noFormat: true,
          code: CARD,
        },
        {
          title: '4. App.vue',
          text: ['The drawer’s state is the id of the open booking, like the dialog’s. The new functions follow the shape of `cancel`: look the booking up by id, and say so in the console when it is not there:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP_SCRIPT, APP_TEMPLATE, APP_DAY12.style),
          demo: { height: 1450, caption: 'Open Tom Becker’s details, mark the deposit received, then cancel Maria Rossi’s booking from her drawer.' },
          after: [
            '`cancelFromDrawer` closes the drawer before it opens the question. With both open, one Escape would close both, and the focus would have two places to go back to.',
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
            ['Details on a pending booking, then “Deposit received”', 'The badge turns to confirmed in the drawer, on the card and in the table, and the button disappears'],
            ['Details on a cancelled booking', '“Nothing to pay”, and no cancel or deposit button'],
            ['Open the drawer with the keyboard, press Escape', 'The drawer closes, and the focus is back on the Details button'],
            ['“Cancel booking” in the drawer', 'The drawer closes and the question opens; keeping the booking leaves it as it was'],
            ['`npm run type-check` and `npm run lint`', 'Nothing to report'],
          ],
          after: [
            'If your drawer has its own copy of the focus and Escape code, move it into a composable now: that is the part of today that matters most.',
          ],
        },
      ],
    },
  ],
  next: 'Tomorrow: the Week 2 checkpoint. Five broken versions of the components you built this week.',
};
