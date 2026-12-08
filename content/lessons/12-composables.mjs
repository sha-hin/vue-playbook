// Week 2 · Day 5 · Composables: useDebounce with a generic type, MaybeRefOrGetter and toValue; the
// bookings moved to a JSON file and checked with type predicates; useFetch with loading, error and
// aborted requests; and why destructuring a composable's result is safe.

import { sfc, edit } from '../app/week1.mjs';
import { APP_DAY11 } from './11-focus-and-theme.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const DEBOUNCE = String.raw`import { onScopeDispose, shallowRef, toValue, watch } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'

/**
 * A ref that follows ´source´, but only once it has stopped changing for ´delay´ milliseconds: a search
 * that runs when the typing pauses, not on every key.
 */
export function useDebounce<T>(source: MaybeRefOrGetter<T>, delay: number): Readonly<Ref<T>> {
  const debounced = shallowRef(toValue(source))
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(
    () => toValue(source),
    (value) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        debounced.value = value
      }, delay)
    },
  )

  // A timer still waiting when the component goes away must not fire into it.
  onScopeDispose(() => clearTimeout(timer))

  return debounced
}`.replaceAll('´', '`');

const FETCH = js`import { ref, shallowRef, toValue, watchEffect } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'

export interface FetchState<T> {
  /** The checked body, or null until it has loaded. */
  data: Ref<T | null>
  /** Why the last request failed, or null. */
  error: Readonly<Ref<string | null>>
  loading: Readonly<Ref<boolean>>
}

/**
 * Loads JSON from ´url´ and checks it with ´parse´, and again whenever ´url´ changes. A request still
 * running when ´url´ changes, or when the component goes away, is aborted, so an old answer can never
 * overwrite a newer one.
 */
export function useFetch<T>(
  url: MaybeRefOrGetter<string>,
  parse: (body: unknown) => T,
): FetchState<T> {
  // ref() cannot know T in advance, so the type is given here. A deep ref: a change inside the data,
  // such as a cancelled booking, is reactive.
  const data = ref(null) as Ref<T | null>
  const error = shallowRef<string | null>(null)
  const loading = shallowRef(true)

  watchEffect(async (onCleanup) => {
    const target = toValue(url)
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    error.value = null
    try {
      const response = await fetch(target, { signal: controller.signal })
      if (!response.ok) {
        throw new Error(´§{response.status} §{response.statusText}´.trim())
      }
      data.value = parse(await response.json())
    } catch (caught) {
      if (controller.signal.aborted) {
        return
      }
      error.value = caught instanceof Error ? caught.message : String(caught)
      console.error(´Could not load §{target}:´, caught)
    } finally {
      if (!controller.signal.aborted) {
        loading.value = false
      }
    }
  })

  return { data, error, loading }
}`;

const PARSE = js`import type { Booking, BookingStatus } from '../types'

const STATUSES: readonly string[] = ['confirmed', 'pending', 'cancelled'] satisfies BookingStatus[]
const DAY = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    typeof value.guest === 'string' &&
    typeof value.room === 'string' &&
    typeof value.checkIn === 'string' &&
    DAY.test(value.checkIn) &&
    typeof value.checkOut === 'string' &&
    DAY.test(value.checkOut) &&
    Number.isInteger(value.nightlyRateCents) &&
    typeof value.status === 'string' &&
    STATUSES.includes(value.status)
  )
}

/** Checks that a JSON body is a list of bookings, and says which entry is wrong when it is not. */
export function parseBookings(body: unknown): Booking[] {
  if (!Array.isArray(body)) {
    throw new Error('Expected a list of bookings.')
  }
  return body.map((entry: unknown, index) => {
    if (!isBooking(entry)) {
      throw new Error(´Entry §{index} is not a valid booking.´)
    }
    return entry
  })
}`;

const JSON_FILE = String.raw`[
  {
    "id": 1042,
    "guest": "Sara Haddad",
    "room": "Garden 2",
    "checkIn": "2027-01-14",
    "checkOut": "2027-01-17",
    "nightlyRateCents": 9500,
    "status": "confirmed"
  },
  {
    "id": 1043,
    "guest": "Tom Becker",
    "room": "Sea View 1",
    "checkIn": "2027-01-15",
    "checkOut": "2027-01-22",
    "nightlyRateCents": 14500,
    "status": "pending"
  },
  {
    "id": 1044,
    "guest": "Lina Okafor",
    "room": "Garden 1",
    "checkIn": "2027-01-16",
    "checkOut": "2027-01-18",
    "nightlyRateCents": 9500,
    "status": "cancelled"
  },
  {
    "id": 1045,
    "guest": "Ahmed Nasser",
    "room": "Loft",
    "checkIn": "2027-01-18",
    "checkOut": "2027-01-21",
    "nightlyRateCents": 18000,
    "status": "confirmed"
  },
  {
    "id": 1046,
    "guest": "Maria Rossi",
    "room": "Sea View 2",
    "checkIn": "2027-01-20",
    "checkOut": "2027-01-27",
    "nightlyRateCents": 14500,
    "status": "confirmed"
  },
  {
    "id": 1047,
    "guest": "Jonas Berg",
    "room": "Garden 2",
    "checkIn": "2027-01-23",
    "checkOut": "2027-01-24",
    "nightlyRateCents": 9500,
    "status": "pending"
  }
]`;

// ── App.vue ──
const A = APP_DAY11;
const SHOWN_OLD = '  const words = search.value.toLowerCase()';
const APP1_SCRIPT = edit(A.script,
  ["import StatusBadge from './components/StatusBadge.vue'\n", "import StatusBadge from './components/StatusBadge.vue'\nimport { useDebounce } from './composables/useDebounce'\n"],
  ["const search = ref(readSavedSearch())", "const search = ref(readSavedSearch())\nconst debouncedSearch = useDebounce(search, 250)"],
  [SHOWN_OLD, '  const words = debouncedSearch.value.toLowerCase()'],
);

const LOADED = (url = 'data/bookings.json') => [
  ["import { sampleBookings } from './data/bookings'\n", "import { parseBookings } from './data/bookings'\n"],
  ["import { useDebounce } from './composables/useDebounce'\n", "import { useDebounce } from './composables/useDebounce'\nimport { useFetch } from './composables/useFetch'\n"],
  ['const bookings = ref(sampleBookings())', js`const BOOKINGS_URL = ´§{import.meta.env.BASE_URL}${url}´

const { data, error, loading } = useFetch(BOOKINGS_URL, parseBookings)
const bookings = computed(() => data.value ?? [])`],
];
const APP2_SCRIPT = edit(APP1_SCRIPT, ...LOADED());
const APP_BROKEN_SCRIPT = edit(APP2_SCRIPT, ['const bookings = computed(() => data.value ?? [])', 'const bookings = computed(() => data.value)']);

// Formatted by Prettier: indenting the old template by one level moved some of its line breaks.
const APP2_TEMPLATE = String.raw`  <AppHeader :shown="shown.length" :total="bookings.length" />

  <p v-if="loading" class="state">Loading the bookings…</p>
  <p v-else-if="error !== null" class="state" role="alert">
    The bookings could not be loaded: {{ error }}
  </p>
  <template v-else>
    <section class="board" aria-labelledby="board-title">
      <div class="row">
        <h2 id="board-title">Arrivals and departures</h2>
        <DayPicker v-model="day" />
      </div>
      <div class="columns">
        <div>
          <h3>{{ arrivals.length }} arriving</h3>
          <ul v-if="arrivals.length > 0">
            <li v-for="booking in arrivals" :key="booking.id">
              {{ booking.guest }} · {{ booking.room }}
              <StatusBadge
                v-if="booking.status === 'pending'"
                :status="booking.status"
                size="small"
              />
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
      </div>
    </section>

    <form class="filters" role="search" @submit.prevent>
      <input v-model.trim="search" type="search" placeholder="Guest or room" aria-label="Search" />
      <StatusSelect v-model="status" />
      <button v-if="search !== '' || status !== 'all'" type="button" @click="clearFilters">
        Clear
      </button>
      <div class="view" role="group" aria-label="View">
        <button type="button" :aria-pressed="view === 'cards'" @click="view = 'cards'">
          Cards
        </button>
        <button type="button" :aria-pressed="view === 'table'" @click="view = 'table'">
          Table
        </button>
      </div>
    </form>

    <p v-if="shown.length === 0">No bookings match the search.</p>
    <BookingsTable v-else-if="view === 'table'" :bookings="shown">
      <template #actions="{ booking }">
        <button
          v-if="booking.status !== 'cancelled'"
          type="button"
          @click="askToCancel(booking.id)"
        >
          Cancel
        </button>
      </template>
    </BookingsTable>
    <ul v-else class="bookings">
      <li v-for="booking in shown" :key="booking.id">
        <BookingCard :booking="booking" @cancel="askToCancel" />
      </li>
    </ul>
  </template>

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
const APP2_STYLE = `${A.style}\n\n.state {\n  padding: 24px 0;\n}`;

export const FILES_DAY12 = { fetch: FETCH, parse: PARSE, debounce: DEBOUNCE };
export const APP_DAY12 = { script: APP2_SCRIPT, template: APP2_TEMPLATE, style: APP2_STYLE };

export default {
  description: 'Day 12 of Vue for Laravel developers: composables, the Composition API’s way to reuse logic. A generic useDebounce with MaybeRefOrGetter and toValue, and a useFetch that loads the bookings from JSON, checks them, and shows loading and error states.',
  practiceTime: '45–60 min',
  goal: 'The search waits until the typing pauses, and the bookings come from a JSON file over HTTP, checked on arrival, with a loading message and a clear error when they cannot be loaded.',
  intro: [
    'Components split the screen into pieces. Logic needs the same: waiting for the typing to pause, or loading data with its loading and error states, is not about one component, and should not be written again in each one that needs it. A **composable** is a function that uses Vue’s reactivity and hands back refs. By convention its name starts with `use`.',
  ],
  sections: [
    {
      title: 'useDebounce',
      blocks: [
        {
          title: '1. A generic composable',
          text: [
            'Today six bookings filter instantly. Thousands will not, and once the search goes to a server, a request per key is waste. A debounced value follows another one, but only after it has stopped changing for a moment. It works for any type of value, so the function is **generic**: `<T>` is a placeholder for the type, filled in at each call.',
          ],
          path: 'src/composables/useDebounce.ts',
          project: true,
          noFormat: true,
          code: DEBOUNCE,
          after: [
            '`MaybeRefOrGetter<T>` accepts a plain value, a ref or a getter function such as `() => props.search`, and `toValue()` reads whichever it gets. That makes the composable easy to call from anywhere.',
            '`shallowRef` is a ref that only reacts when `.value` itself is replaced, which is all a debounced value ever does. `onScopeDispose` runs when the component that called the composable goes away, like `onUnmounted`, but it also works outside components. A composable cleans up after itself, so the components that use it never have to.',
          ],
        },
        {
          title: '2. Using it',
          text: ['The search box keeps writing `search` on every key, and the list now filters on the debounced copy:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP1_SCRIPT, A.template, A.style),
          demo: { height: 1450, caption: 'Type “sea” quickly: the list changes once, a quarter of a second after the last key.' },
          after: [
            'Called with `search`, `T` becomes `string`, and `debouncedSearch` is a read-only `Ref<string>`: hover it in the editor to see TypeScript fill in the generic. Saving the search still follows every key, because the `watch` that saves it reads `search`, not the debounced copy.',
          ],
        },
      ],
    },
    {
      title: 'Data that comes from outside',
      blocks: [
        {
          title: '3. The bookings as JSON',
          text: [
            'The bookings leave the code and become a file the app loads over HTTP, the way it will load them from an API. Files in `public/` are served as they are, at the root of the site:',
          ],
          path: 'public/data/bookings.json',
          project: true,
          lang: 'json',
          code: JSON_FILE,
        },
        {
          title: '4. Checking what arrives',
          text: [
            'TypeScript checks your code, not the data it receives: whatever `response.json()` returns is `unknown`, and a server can send anything. The data module now checks the body instead of holding sample data. A function with a return type like `value is Booking` is a **type predicate**: when it returns `true`, TypeScript treats the value as a `Booking` from then on.',
          ],
          path: 'src/data/bookings.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: PARSE,
          after: [
            '`sampleBookings` is gone, so `App.vue` does not build until it loads the file instead, two steps down. Every field is checked, money as a whole number, days as `YYYY-MM-DD`, the status against the three values. `satisfies BookingStatus[]` makes TypeScript check that the list only holds real statuses, while keeping it typed as plain strings so that `includes` accepts any string. A bad entry stops the load with a message that says which one, rather than a broken card somewhere on the page later.',
          ],
        },
      ],
    },
    {
      title: 'useFetch',
      blocks: [
        {
          title: '5. Loading, error, data',
          text: ['Loading data has the same three states everywhere: still loading, failed, or here. A composable returns all three as refs:'],
          path: 'src/composables/useFetch.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: FETCH,
          after: [
            '`watchEffect` runs its function at once, records every reactive value it reads, and runs it again when one changes, like a `computed` that does something instead of returning something. Here it reads `toValue(url)`, so a new url means a new request. `onCleanup` registers what to do before the next run, or when the component goes away: abort the request still in flight.',
            'Every failure ends up in `error`: a network error, a status that is not 2xx (`fetch` itself only fails on network errors, a 404 is an ordinary response), or a body `parse` refuses. An aborted request is not a failure, so it changes nothing.',
          ],
        },
        {
          title: '6. Null until it loads',
          text: ['`data` is `null` until the bookings arrive, and the type says so. Use it as if it were always there:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS18047',
          code: sfc(APP_BROKEN_SCRIPT, A.template, A.style),
          after: ['TypeScript lists every place that would crash in the first moment after the page opens, before the request has answered.'],
        },
        {
          text: ['Give the rest of the app an empty list until then, and show the loading and error states in the template:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP2_SCRIPT, APP2_TEMPLATE, APP2_STYLE),
          demo: { height: 1450 },
          after: [
            '`import.meta.env.BASE_URL` is the folder the app is served from, `/` in development, so the url is right wherever the app is deployed. `<template v-else>` groups the board, the filters and the list under one condition without adding an element to the page.',
            '`const { data, error, loading } = useFetch(…)` destructures the result, and that is safe: a composable returns a plain object holding refs, and each ref stays reactive wherever it goes. It is `reactive()` objects that lose reactivity when destructured, as [booking details](L#03) showed; when you need to split one, `toRefs(object)` turns each of its fields into a ref linked to it.',
          ],
        },
        {
          title: '7. When it fails',
          text: ['A one-letter typo in the url, to see the error state:'],
          path: 'src/App.vue',
          project: true,
          aside: true,
          noFormat: true,
          code: sfc(edit(APP1_SCRIPT, ...LOADED('data/booking.json')), APP2_TEMPLATE, APP2_STYLE),
          demo: { wrong: true, height: 200, caption: 'The server answers 404, and the app says so instead of showing an empty list.' },
          after: [
            'The page says what went wrong, and the console has the full error with the url. An empty list here would have been a silent failure: “no bookings” and “could not load the bookings” must never look the same.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A composable is the closest thing Vue has to a PHP trait or a small service class: logic you write once and use in many places.'],
    blocks: [
      {
        path: 'load.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$body = file_get_contents($url);
if ($body === false) {
    throw new RuntimeException("Could not load {$url}");
}
$bookings = parseBookings(json_decode($body, true, flags: JSON_THROW_ON_ERROR));`,
        after: [
          'The difference is that a composable returns state that keeps living: `loading` turns false later, by itself, and every template that reads it updates. A PHP call returns once, with the final answer, and the request waits for it. The checking is the same idea in both: data from outside is `unknown` until a function you trust has looked at every field.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Composables](https://vuejs.org/guide/reusability/composables) in the guide, then the part of [Watchers](https://vuejs.org/guide/essentials/watchers) about `watchEffect` and side effect cleanup.',
      '**Exercise.** The saved search is the last piece of logic that should not live in `App.vue`. Write `useStoredString(key: string, fallback: string): Ref<string>`: it reads the key once, falls back when storage is missing or empty, saves every change, and logs, never throws, when storage fails. Then use it for the search.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/composables/useStoredString.ts',
        project: true,
        aside: 'stored',
        code: String.raw`import { ref, watch } from 'vue'
import type { Ref } from 'vue'

/** A string ref kept in localStorage under ´key´. Storage can be missing or full: then it is a plain ref. */
export function useStoredString(key: string, fallback: string): Ref<string> {
  const value = ref(read(key) ?? fallback)

  watch(value, (next) => {
    try {
      localStorage.setItem(key, next)
    } catch (error) {
      console.warn(´Could not save "§{key}":´, error)
    }
  })

  return value
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    console.warn(´Could not read "§{key}":´, error)
    return null
  }
}`.replaceAll('´', '`').replaceAll('§{', '${'),
      },
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: 'stored',
        noFormat: true,
        code: sfc(
          edit(APP2_SCRIPT,
            ["import { useFetch } from './composables/useFetch'\n", "import { useFetch } from './composables/useFetch'\nimport { useStoredString } from './composables/useStoredString'\n"],
            [APP2_SCRIPT.slice(APP2_SCRIPT.indexOf("const SEARCH_KEY = 'bookings.search'"), APP2_SCRIPT.indexOf('const BOOKINGS_URL')), ''],
            ['const search = ref(readSavedSearch())', "const search = useStoredString('bookings.search', '')"],
            ['watch(search, saveSearch)\n\n', ''],
          ),
          APP2_TEMPLATE,
          APP2_STYLE,
        ),
        after: [
          'Two functions, a key and a `watch` leave `App.vue`, and the next piece of state that should survive a reload costs one line. `read` is not exported: callers only ever see the composable.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a feature you build alone, with this week’s components, slots and composables: a drawer with everything about one booking.',
};
