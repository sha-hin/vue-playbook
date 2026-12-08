// Week 3 · Day 5 · A form to create and edit bookings: Pick, Partial and Record, a form component that
// edits a copy, a composable that saves, the API's field errors shown next to their fields, and a
// double submit stopped.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY15 } from './15-bookings-from-an-api.mjs';
import { DAY18 } from './18-shared-state.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// ── Types ──
const TYPES = await pretty(String.raw`export type BookingStatus = 'confirmed' | 'pending' | 'cancelled'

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
}

/** What staff fill in for a booking: all of it but the id, which the API gives, and the status. */
export type BookingInput = Pick<Booking, 'guest' | 'room' | 'checkIn' | 'checkOut' | 'nightlyRateCents'>

/** The API's message for each field it refused. */
export type FieldErrors = Partial<Record<keyof BookingInput, string>>`, 'ts');

// ── The API's field errors ──
const API = await pretty(edit(DAY18.api,
  ['export class ApiError extends Error {\n  readonly status: number\n\n  constructor(status: number, message: string) {\n    super(message)\n    this.name = \'ApiError\'\n    this.status = status\n  }\n}',
   `export class ApiError extends Error {
  readonly status: number
  /** For a 422: the API's message for each field it refused, by field name. */
  readonly fields: Readonly<Record<string, string>>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}`],
  ['    throw new ApiError(response.status, messageIn(body) ?? `The API answered ${response.status}.`)', '    throw new ApiError(\n      response.status,\n      messageIn(body) ?? `The API answered ${response.status}.`,\n      fieldsIn(body),\n    )'],
  ['function messageIn(body: unknown): string | null {', js`// The first message for each field, from an answer like { "errors": { "guest": ["Enter a name."] } }.
function fieldsIn(body: unknown): Record<string, string> {
  const fields: Record<string, string> = {}
  if (typeof body !== 'object' || body === null || !('errors' in body)) {
    return fields
  }
  const errors: unknown = body.errors
  if (typeof errors !== 'object' || errors === null) {
    return fields
  }
  for (const [name, messages] of Object.entries(errors)) {
    if (Array.isArray(messages) && typeof messages[0] === 'string') {
      fields[name] = messages[0]
    }
  }
  return fields
}

function messageIn(body: unknown): string | null {`],
), 'ts');

// ── The mock API creates and changes bookings ──
const H = DAY18.handlers;
const HANDLERS = await pretty(edit(H,
  ["import { isBookingStatus } from '../data/bookings'\nimport type { Booking } from '../types'", "import { isBookingStatus } from '../data/bookings'\nimport type { Booking, BookingInput } from '../types'"],
  ['function unauthorized(): Response {\n  return HttpResponse.json({ message: \'Sign in first.\' }, { status: 401 })\n}\n', js`function unauthorized(): Response {
  return HttpResponse.json({ message: 'Sign in first.' }, { status: 401 })
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

type Checked = { input: BookingInput } | { errors: Record<string, string[]> }

// Checks the fields of a booking sent to the API, as a server would. For a change, the fields not sent
// keep their value in \`current\`.
function checkInput(body: unknown, current?: Booking): Checked {
  const sent = typeof body === 'object' && body !== null ? body : {}
  const field = (name: keyof BookingInput): unknown =>
    name in sent ? (sent as Record<string, unknown>)[name] : current?.[name]
  const guest = field('guest')
  const room = field('room')
  const checkIn = field('checkIn')
  const checkOut = field('checkOut')
  const rate = field('nightlyRateCents')

  const errors: Record<string, string[]> = {}
  if (typeof guest !== 'string' || guest.trim() === '') {
    errors.guest = ['Enter the guest’s name.']
  }
  if (typeof room !== 'string' || room.trim() === '') {
    errors.room = ['Enter the room.']
  }
  if (typeof checkIn !== 'string' || !DAY.test(checkIn)) {
    errors.checkIn = ['Enter the day the guest arrives.']
  }
  if (typeof checkOut !== 'string' || !DAY.test(checkOut)) {
    errors.checkOut = ['Enter the day the guest leaves.']
  } else if (typeof checkIn === 'string' && checkOut <= checkIn) {
    errors.checkOut = ['The guest leaves at least one night after arriving.']
  }
  if (typeof rate !== 'number' || !Number.isInteger(rate) || rate <= 0) {
    errors.nightlyRateCents = ['Enter the price of a night.']
  }
  if (
    Object.keys(errors).length > 0 ||
    typeof guest !== 'string' ||
    typeof room !== 'string' ||
    typeof checkIn !== 'string' ||
    typeof checkOut !== 'string' ||
    typeof rate !== 'number'
  ) {
    return { errors }
  }

  const input = { guest: guest.trim(), room: room.trim(), checkIn, checkOut, nightlyRateCents: rate }
  // What only the server can know: whether the room is free on those nights.
  const clash = [...bookings.values()].find(
    (other) =>
      other.id !== current?.id &&
      other.status !== 'cancelled' &&
      other.room === input.room &&
      other.checkIn < input.checkOut &&
      input.checkIn < other.checkOut,
  )
  if (clash !== undefined) {
    return {
      errors: {
        room: [´§{input.room} is booked from §{clash.checkIn} to §{clash.checkOut}, by §{clash.guest}.´],
      },
    }
  }
  return { input }
}

function invalid(errors: Record<string, string[]>): Response {
  return HttpResponse.json({ message: 'Some fields need a change.', errors }, { status: 422 })
}
`],
  ["  http.get<{ id: string }>('/api/bookings/:id'", js`  http.post('/api/bookings', async ({ request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
    const checked = checkInput(await request.json().catch(() => null))
    if ('errors' in checked) {
      return invalid(checked.errors)
    }
    const booking: Booking = {
      id: Math.max(0, ...bookings.keys()) + 1,
      ...checked.input,
      status: 'pending',
    }
    bookings.set(booking.id, booking)
    return HttpResponse.json(booking, { status: 201 })
  }),

  http.get<{ id: string }>('/api/bookings/:id'`],
  [H.slice(H.indexOf('    const body: unknown = await request.json().catch(() => null)\n    const status ='), H.lastIndexOf('    booking.status = status\n')), js`    if (booking.status === 'cancelled') {
      return HttpResponse.json({ message: 'A cancelled booking cannot change.' }, { status: 409 })
    }
    const body: unknown = await request.json().catch(() => null)

    // A change of status, or of the booking's fields.
    if (typeof body === 'object' && body !== null && 'status' in body) {
      if (!isBookingStatus(body.status)) {
        return HttpResponse.json(
          { message: 'The status must be confirmed, pending or cancelled.' },
          { status: 422 },
        )
      }
      booking.status = body.status
      return HttpResponse.json(booking)
    }
    const checked = checkInput(body, booking)
    if ('errors' in checked) {
      return invalid(checked.errors)
    }
    Object.assign(booking, checked.input)
    return HttpResponse.json(booking)
  }),
]`],
  ['    booking.status = status\n    return HttpResponse.json(booking)\n  }),\n]', ''],
), 'ts');

// ── The store creates and changes bookings ──
const STORE = await pretty(edit(DAY18.bookings,
  ["import type { Booking, BookingStatus } from '../types'", "import type { Booking, BookingInput, BookingStatus } from '../types'"],
  ['  /** Empties the store,', js`  /** Creates a booking with the API; throws its refusal. Returns the booking as saved. */
  async function create(input: BookingInput): Promise<Booking> {
    const saved = await request('/bookings', parseBooking, { method: 'POST', body: input })
    if (loaded.value) {
      items.value.push(saved)
    }
    return saved
  }

  /** Changes the fields sent, and only those; throws the API's refusal. Returns the booking as saved. */
  async function update(id: number, changes: Partial<BookingInput>): Promise<Booking> {
    const saved = await request(´/bookings/§{id}´, parseBooking, { method: 'PATCH', body: changes })
    replace(saved)
    return saved
  }

  /** Empties the store,`],
  ['    const index = items.value.findIndex((booking) => booking.id === saved.id)\n    if (index !== -1) {\n      items.value[index] = saved\n    }\n    return saved\n  }\n', '    replace(saved)\n    return saved\n  }\n\n  function replace(saved: Booking): void {\n    const index = items.value.findIndex((booking) => booking.id === saved.id)\n    if (index !== -1) {\n      items.value[index] = saved\n    }\n  }\n'],
  ['load, setStatus, clear }', 'load, setStatus, create, update, clear }'],
), 'ts');

// ── Saving a form ──
const USE_SAVE = await pretty(js`import { ref } from 'vue'
import type { Ref } from 'vue'
import { ApiError, errorMessage } from '../api'
import type { FieldErrors } from '../types'

export interface SaveState<T> {
  saving: Readonly<Ref<boolean>>
  /** The API's message for each field it refused. */
  fieldErrors: Readonly<Ref<FieldErrors>>
  /** Why the last save failed, or null. */
  failure: Readonly<Ref<string | null>>
  /** Saves \`input\`; does nothing while a save is running. */
  save: (input: T) => Promise<void>
}

/**
 * Runs \`send\` for a form, once at a time. A 422 puts the API's messages on their fields; any other
 * failure becomes one message for the whole form.
 */
export function useSave<T>(send: (input: T) => Promise<void>): SaveState<T> {
  const saving = ref(false)
  const fieldErrors = ref<FieldErrors>({})
  const failure = ref<string | null>(null)

  async function save(input: T): Promise<void> {
    if (saving.value) {
      return
    }
    saving.value = true
    fieldErrors.value = {}
    failure.value = null
    try {
      await send(input)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 422) {
        fieldErrors.value = caught.fields
        failure.value = 'Some fields need a change.'
      } else {
        failure.value = ´Nothing was saved: §{errorMessage(caught)}´
        console.error('Could not save the form:', caught)
      }
    } finally {
      saving.value = false
    }
  }

  return { saving, fieldErrors, failure, save }
}`, 'ts');

// ── The form ──
const fieldMarkup = (name, label, input) => `    <label :for="\`\${id}-${name}\`">${label}</label>
    ${input}
    <p v-if="errors.${name} !== undefined" :id="\`\${id}-${name}-error\`" class="field-error">
      {{ errors.${name} }}
    </p>`;
const attrs = (name) => `:id="\`\${id}-${name}\`" :aria-invalid="errors.${name} !== undefined" :aria-describedby="errors.${name} === undefined ? undefined : \`\${id}-${name}-error\`"`;
const FORM = await pretty(`<script setup lang="ts">
import { computed, reactive, useId } from 'vue'
import type { BookingInput, FieldErrors } from '../types'

const props = defineProps<{
  initial: BookingInput
  submitLabel: string
  saving: boolean
  errors: FieldErrors
}>()

const emit = defineEmits<{
  submit: [input: BookingInput]
}>()

// The form edits a copy: nothing outside it changes until the parent has saved it.
const draft = reactive({ ...props.initial })

// The price is typed in euros, and kept in whole cents.
const euros = computed({
  get: () => draft.nightlyRateCents / 100,
  set: (value: number) => {
    draft.nightlyRateCents = Number.isFinite(value) ? Math.round(value * 100) : 0
  },
})

// A prefix that makes the ids of this form's fields unique on the page.
const id = useId()
</script>

<template>
  <form class="booking-form" @submit.prevent="emit('submit', { ...draft })">
${fieldMarkup('guest', 'Guest', `<input v-model="draft.guest" ${attrs('guest')} autocomplete="off" required />`)}
${fieldMarkup('room', 'Room', `<input v-model="draft.room" ${attrs('room')} autocomplete="off" required />`)}
${fieldMarkup('checkIn', 'Arrives', `<input v-model="draft.checkIn" type="date" ${attrs('checkIn')} required />`)}
${fieldMarkup('checkOut', 'Leaves', `<input v-model="draft.checkOut" type="date" :min="draft.checkIn" ${attrs('checkOut')} required />`)}
${fieldMarkup('nightlyRateCents', 'Price a night, in euros', `<input v-model.number="euros" type="number" min="0.01" step="0.01" ${attrs('nightlyRateCents')} required />`)}
    <button type="submit" :disabled="saving">{{ saving ? 'Saving…' : submitLabel }}</button>
  </form>
</template>

<style scoped>
.booking-form {
  display: grid;
  gap: 6px;
  max-width: 420px;
}

label {
  margin-top: 8px;
  font-weight: 600;
}

[aria-invalid='true'] {
  border-color: #c2352b;
}

.field-error {
  margin: 0;
  color: #a12a21;
}

button {
  justify-self: start;
  margin-top: 12px;
}
</style>`, 'vue');

const PAGE_STYLE = `h2 {
  margin: 0 0 16px;
}

.back {
  margin: 0 0 16px;
}

.state {
  padding: 24px 0;
  color: var(--muted);
}

.failure {
  margin: 0 0 16px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecea;
  color: #a12a21;
}`;

const NEW_PAGE = await pretty(`<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import BookingForm from '../components/BookingForm.vue'
import { useSave } from '../composables/useSave'
import { useBookingsStore } from '../stores/bookings'
import type { BookingInput } from '../types'

const router = useRouter()
const bookings = useBookingsStore()

const blank: BookingInput = { guest: '', room: '', checkIn: '', checkOut: '', nightlyRateCents: 0 }

const { saving, fieldErrors, failure, save } = useSave(async (input: BookingInput) => {
  const saved = await bookings.create(input)
  await router.push({ name: 'booking', params: { id: saved.id } })
})
</script>

<template>
  <p class="back"><RouterLink :to="{ name: 'bookings' }">← All bookings</RouterLink></p>
  <h2>New booking</h2>
  <p v-if="failure !== null" class="failure" role="alert">{{ failure }}</p>
  <BookingForm
    :initial="blank"
    submit-label="Create booking"
    :saving="saving"
    :errors="fieldErrors"
    @submit="save"
  />
</template>

<style scoped>
${PAGE_STYLE}
</style>`, 'vue');

const EDIT_PAGE = await pretty(js`<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import BookingForm from '../components/BookingForm.vue'
import { useFetch } from '../composables/useFetch'
import { useSave } from '../composables/useSave'
import { parseBooking } from '../data/bookings'
import { useBookingsStore } from '../stores/bookings'
import type { Booking, BookingInput } from '../types'

const props = defineProps<{
  id: number
}>()

const router = useRouter()
const bookings = useBookingsStore()

const { data: booking, error, loading } = useFetch(() => ´/bookings/§{props.id}´, parseBooking)

function inputOf({ guest, room, checkIn, checkOut, nightlyRateCents }: Booking): BookingInput {
  return { guest, room, checkIn, checkOut, nightlyRateCents }
}

const { saving, fieldErrors, failure, save } = useSave(async (input: BookingInput) => {
  await bookings.update(props.id, input)
  await router.push({ name: 'booking', params: { id: props.id } })
})
</script>

<template>
  <p class="back">
    <RouterLink :to="{ name: 'booking', params: { id } }">← Back to the booking</RouterLink>
  </p>
  <h2>Edit booking #{{ id }}</h2>

  <p v-if="loading" class="state">Loading the booking…</p>
  <p v-else-if="error !== null" class="state" role="alert">{{ error }}</p>
  <template v-else-if="booking">
    <p v-if="failure !== null" class="failure" role="alert">{{ failure }}</p>
    <BookingForm
      :key="booking.id"
      :initial="inputOf(booking)"
      submit-label="Save changes"
      :saving="saving"
      :errors="fieldErrors"
      @submit="save"
    />
  </template>
</template>

<style scoped>
__PAGE_STYLE__
</style>`.replace('__PAGE_STYLE__', PAGE_STYLE), 'vue');

// ── Routes and links ──
const ROUTER = await pretty(edit(DAY18.router,
  ["        { path: '', name: 'bookings', component: () => import('../pages/BookingsPage.vue') },\n", "        { path: '', name: 'bookings', component: () => import('../pages/BookingsPage.vue') },\n        {\n          path: 'bookings/new',\n          name: 'new-booking',\n          component: () => import('../pages/NewBookingPage.vue'),\n        },\n"],
  ["          props: (route) => ({ id: Number(route.params.id) }),\n        },\n      ],", "          props: (route) => ({ id: Number(route.params.id) }),\n        },\n        {\n          path: 'bookings/:id(\\\\d+)/edit',\n          name: 'edit-booking',\n          component: () => import('../pages/EditBookingPage.vue'),\n          props: (route) => ({ id: Number(route.params.id) }),\n        },\n      ],"],
), 'ts');

const LIST_PAGE = await pretty(edit(DAY18.bookingsPage,
  ['    <p class="summary">{{ shown.length }} of {{ bookings.length }} bookings</p>', '    <div class="summary">\n      <p>{{ shown.length }} of {{ bookings.length }} bookings</p>\n      <RouterLink :to="{ name: \'new-booking\' }">New booking</RouterLink>\n    </div>'],
  ['.summary {\n  margin-bottom: 12px;\n}', '.summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 12px;\n  margin-bottom: 12px;\n}'],
), 'vue');

const DETAILS_PAGE = await pretty(edit(DAY18.bookingPage,
  ['    <div class="actions">\n', "    <div class=\"actions\">\n      <RouterLink\n        v-if=\"booking.status !== 'cancelled'\"\n        :to=\"{ name: 'edit-booking', params: { id: booking.id } }\"\n      >\n        Edit\n      </RouterLink>\n"],
  ['.actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;', '.actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 12px;'],
), 'vue');

export const DAY19 = { types: TYPES, api: API, handlers: HANDLERS, store: STORE, useSave: USE_SAVE, form: FORM, newPage: NEW_PAGE, editPage: EDIT_PAGE, router: ROUTER, listPage: LIST_PAGE, detailsPage: DETAILS_PAGE };

export default {
  description: 'Day 19 of Vue for Laravel developers: a form to create and edit bookings. Pick, Partial and Record, a form that edits a copy, the API’s errors next to their fields, and a double submit stopped.',
  practiceTime: '45–60 min',
  goal: 'Staff can create a booking and edit one, in one form component; what the API refuses shows next to the field it is about, and a double click saves once.',
  intro: [
    'Bookings have only been read and cancelled so far. Today staff create them and change them, and the API gets a say: it checks every field, and it knows what the browser cannot, such as whether the room is already booked for those nights.',
  ],
  sections: [
    {
      title: 'Types for a form',
      blocks: [
        {
          title: '1. Pick and Record',
          text: [
            'A form fills in part of a booking: not the id, which the API gives, nor the status. `Pick<Booking, \'guest\' | …>` is a new type with only the fields named, taken from `Booking`, so the two never drift apart.',
            '`keyof BookingInput` is the union of its field names, `\'guest\' | \'room\' | …`. `Record<K, string>` is an object with a string for each key in `K`, and `Partial<…>` makes every field optional: `FieldErrors` has a message for some fields, or none.',
          ],
          path: 'src/types.ts',
          project: true,
          noFormat: true,
          code: TYPES,
        },
        {
          title: '2. Errors for each field',
          text: [
            'When the API refuses a form, it answers 422 with a message for each field: `{ "message": "…", "errors": { "guest": ["Enter the guest’s name."] } }`, a list for each field, as many APIs do. `ApiError` keeps the first message of each:',
          ],
          path: 'src/api.ts',
          project: true,
          noFormat: true,
          code: API,
        },
      ],
    },
    {
      title: 'Saving',
      blocks: [
        {
          title: '3. The mock API checks every field',
          text: [
            '`POST /api/bookings` creates a booking, and `PATCH /api/bookings/:id` now also takes the booking’s fields. Both check them all, and answer 422 with the messages:',
          ],
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
          after: [
            'Most checks could also run in the browser; the last one cannot. Whether a room is free depends on every other booking, which only the server sees. The browser’s checks are for speed; the server’s are the ones that count.',
          ],
        },
        {
          title: '4. Partial',
          text: [
            'The store gets `create` and `update`. A PATCH changes only the fields it is sent, so `update` takes `Partial<BookingInput>`: any of the fields, or all of them.',
          ],
          path: 'src/stores/bookings.ts',
          project: true,
          noFormat: true,
          code: STORE,
        },
        {
          title: '5. A composable that saves',
          text: [
            'Both pages that show the form do the same around it: refuse a second save while one runs, put a 422’s messages on their fields, and report any other failure. That is one composable, written once:',
          ],
          path: 'src/composables/useSave.ts',
          project: true,
          noFormat: true,
          code: USE_SAVE,
          after: [
            'The `saving` check is what stops a double submit: a second click finds a save running and returns. The form also disables its button while `saving` is true, which shows staff that something is happening; the check in `save` keeps it safe for any caller, a form that forgot `:disabled` included.',
          ],
        },
      ],
    },
    {
      title: 'The form',
      blocks: [
        {
          title: '6. One form for both pages',
          text: [
            'The form takes the values to start from and the errors to show, and emits the values when it is sent. It never saves anything itself, so the new and the edit page can each decide what saving means.',
          ],
          path: 'src/components/BookingForm.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: FORM,
          after: [
            '`reactive({ ...props.initial })` copies the values once: here losing the link to the prop is the point. Typing in the form changes the copy, and a cancelled edit leaves the booking as it was.',
            'Each field gets an id from `useId()`, unique on the page. `aria-invalid` and `aria-describedby` tie the error to its field, so a screen reader reads the message with the field. The price is typed in euros and kept in cents through a [writable computed](L#16).',
          ],
        },
        {
          title: '7. The new booking page',
          path: 'src/pages/NewBookingPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: NEW_PAGE,
        },
        {
          title: '8. The edit page',
          path: 'src/pages/EditBookingPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: EDIT_PAGE,
          after: [
            '`:key="booking.id"` gives the form a new copy when the booking changes: Vue builds a new component when a `key` changes, instead of reusing the one it has.',
          ],
        },
        {
          title: '9. Routes and links',
          text: ['Two routes. `bookings/new` cannot be taken for a booking’s id, since the id route matches only digits:'],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
        },
        {
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: LIST_PAGE,
        },
        {
          path: 'src/pages/BookingPage.vue',
          project: true,
          noFormat: true,
          code: DETAILS_PAGE,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and demo-password. Create a booking in Garden 2 from 2027-01-15 to 2027-01-16: the API says the room is taken, under the Room field. Change the room, and edit it afterwards.' },
        },
      ],
    },
  ],
  php: {
    text: ['In a plain PHP form, the server checks the fields and renders the form again with the messages and the values that were typed:'],
    blocks: [
      {
        path: 'new-booking.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$errors = [];
$guest = trim($_POST['guest'] ?? '');

if ($guest === '') {
    $errors['guest'] = 'Enter the guest’s name.';
}

if ($errors === []) {
    // Save, then redirect, so a reload does not send the form twice.
    header('Location: /bookings/' . $id);
    exit;
}
?>
<input name="guest" value="<?= htmlspecialchars($guest) ?>">
<?php if (isset($errors['guest'])): ?>
    <p><?= htmlspecialchars($errors['guest']) ?></p>
<?php endif ?>`,
        after: [
          'The same split: the server decides, the form shows. Here the form never goes away, so the typed values are still there without sending them back, and the redirect after saving is a `router.push`. The double submit is stopped in the page instead of by a redirect.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Form Input Bindings](https://vuejs.org/guide/essentials/forms.html) in the Vue guide, and [Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html) in the TypeScript handbook, for `Pick`, `Partial` and `Record`.',
      '**Exercise.** Show each field’s error only until that field is changed: when staff fix the room, its message should go away before they send the form again.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/components/BookingForm.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(edit(FORM,
          ["import { computed, reactive, useId } from 'vue'", "import { computed, reactive, ref, useId, watch } from 'vue'"],
          ['// A prefix that makes', js`// The fields changed since the errors came: their messages are out of date.
const changed = ref(new Set<keyof BookingInput>())
watch(
  () => props.errors,
  () => {
    changed.value = new Set()
  },
)
for (const name of Object.keys(props.initial) as (keyof BookingInput)[]) {
  watch(
    () => draft[name],
    () => {
      changed.value.add(name)
    },
  )
}

function errorFor(name: keyof BookingInput): string | undefined {
  return changed.value.has(name) ? undefined : props.errors[name]
}

// A prefix that makes`],
        ).replaceAll(/errors\.(\w+) !== undefined/g, 'errorFor(\'$1\') !== undefined').replaceAll(/errors\.(\w+) === undefined/g, 'errorFor(\'$1\') === undefined').replaceAll(/\{\{ errors\.(\w+) \}\}/g, '{{ errorFor(\'$1\') }}'), 'vue'),
        after: [
          'A watcher for each field marks it changed; new errors from the API start the set again. `Object.keys` returns `string[]`, so the field names are given their type with `as`: the keys of `initial` are exactly those of `BookingInput`.',
        ],
      },
    ],
  },
  next: 'Tomorrow is a build day: guest pages, a list and a profile with each guest’s bookings, built from a brief.',
};
