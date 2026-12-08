// Week 1 · Day 3 · Booking details: an interface for a booking, import type, reactive(), the
// destructuring trap, computed values, and why a computed is read-only.
//
// App.vue keeps the header and the rooms counter from Day 2 and grows a booking card. Its blocks are put
// together from the pieces below, so each version is written once; check.mjs checks the result with
// Prettier like any other block (these blocks are marked noFormat: fmt.mjs cannot rewrite them in place).

const sfc = (script, template, style) => `<script setup lang="ts">
${script}
</script>

<template>
${template}
</template>

<style scoped>
${style}
</style>`;

const ROOMS_SCRIPT = String.raw`const appName = 'Bookings'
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
}`;

const ROOMS_TEMPLATE = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} of {{ totalRooms }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
    <button type="button" @click="checkOutGuest">Check a guest out</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>`;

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

const BOOKING = String.raw`const booking: Booking = reactive({
  id: 1042,
  guest: 'Sara Haddad',
  room: 'Garden 2',
  checkIn: '2027-01-14',
  checkOut: '2027-01-17',
  nightlyRateCents: 9500,
})`;

const EXTEND = String.raw`function extendStay(): void {
  booking.checkOut = addNights(booking.checkOut, 1)
}`;

const CARD_DATES = String.raw`  <article class="booking">
    <h2>{{ booking.guest }}</h2>
    <p>{{ booking.room }} · {{ booking.checkIn }} to {{ booking.checkOut }}</p>
    <div class="actions">
      <button type="button" @click="extendStay">One night more</button>
    </div>
  </article>`;

const CARD_PRICE = String.raw`  <article class="booking">
    <h2>{{ booking.guest }}</h2>
    <p>{{ booking.room }} · {{ booking.checkIn }} to {{ booking.checkOut }}</p>
    <p>{{ nightsLabel(nights) }} · {{ formatCents(totalCents) }}</p>
    <div class="actions">
      <button type="button" @click="shortenStay">One night less</button>
      <button type="button" @click="extendStay">One night more</button>
    </div>
  </article>`;

const IMPORTS_1 = String.raw`import { reactive, ref } from 'vue'
import { addNights } from './dates'
import type { Booking } from './types'`;

const IMPORTS_2 = String.raw`import { computed, reactive, ref } from 'vue'
import { addNights, nightsBetween, nightsLabel } from './dates'
import { formatCents } from './money'
import type { Booking } from './types'`;

const COMPUTED = String.raw`const nights = computed(() => nightsBetween(booking.checkIn, booking.checkOut))
const totalCents = computed(() => nights.value * booking.nightlyRateCents)`;

const SHORTEN = String.raw`function shortenStay(): void {
  if (nights.value <= 1) {
    return
  }
  booking.checkOut = addNights(booking.checkOut, -1)
}`;

// One version of App.vue: its template, its imports, then the rooms code and the given parts of the script.
const version = (template, imports, ...parts) => sfc([imports, ROOMS_SCRIPT, ...parts].join('\n\n'), template, STYLE);

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const DATES_1 = js`const DAY_MS = 24 * 60 * 60 * 1000

// A day is written YYYY-MM-DD and read as midnight UTC, so no time zone and no change to summer time
// can add or remove an hour between two days.
function parseDay(day: string): number {
  const time = Date.parse(day)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(time)) {
    throw new Error(´Not a YYYY-MM-DD date: §{day}´)
  }
  return time
}

export function addNights(day: string, nights: number): string {
  return new Date(parseDay(day) + nights * DAY_MS).toISOString().slice(0, 10)
}`;

const DATES_2 = js`const DAY_MS = 24 * 60 * 60 * 1000

// A day is written YYYY-MM-DD and read as midnight UTC, so no time zone and no change to summer time
// can add or remove an hour between two days.
function parseDay(day: string): number {
  const time = Date.parse(day)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(time)) {
    throw new Error(´Not a YYYY-MM-DD date: §{day}´)
  }
  return time
}

export function addNights(day: string, nights: number): string {
  return new Date(parseDay(day) + nights * DAY_MS).toISOString().slice(0, 10)
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((parseDay(checkOut) - parseDay(checkIn)) / DAY_MS)
}

export function nightsLabel(nights: number): string {
  return nights === 1 ? '1 night' : ´§{nights} nights´
}`;

export default {
  description: 'Day 3 of Vue for Laravel developers: a TypeScript interface for a booking, reactive() for objects, the destructuring trap that silently breaks reactivity, and computed values for nights and price.',
  practiceTime: '45 min',
  goal: 'A booking card under the counter: the guest, the room and the dates of one booking, with its nights and its price worked out automatically when the stay gets longer or shorter.',
  intro: [
    'A booking is more than one number: a guest, a room, two dates, a price. Today the app gets its first real piece of data, a booking as a typed object, and learns to derive values from it instead of storing them twice.',
  ],
  sections: [
    {
      title: 'A type for a booking',
      blocks: [
        {
          title: '1. An interface',
          text: ['Before the data, its shape. An **interface** lists the fields an object must have, and the type of each one. Put the app’s types in their own file:'],
          path: 'src/types.ts',
          project: true,
          code: String.raw`export interface Booking {
  id: number
  guest: string
  room: string
  /** The day the guest arrives, as YYYY-MM-DD. */
  checkIn: string
  /** The day the guest leaves, as YYYY-MM-DD. */
  checkOut: string
  /** The price of one night, in cents. */
  nightlyRateCents: number
}`,
          after: [
            'An interface exists only for the type checker: it disappears from the built JavaScript and costs nothing at run time. The `/** … */` comments are shown when you hover a field in the editor.',
            'Money is a whole number of cents, never a decimal. `0.1 + 0.2` is not exactly `0.3` in binary, in JavaScript or in PHP; cents add up exactly, and only become a decimal when they are shown.',
          ],
        },
        {
          title: '2. A helper for dates',
          text: ['Extending a stay moves the departure day. Date arithmetic goes in a small module of its own, with the one function today needs:'],
          path: 'src/dates.ts',
          project: true,
          code: DATES_1,
          noFormat: true,
          after: [
            '`parseDay` is not exported: it is private to this file. It refuses anything that is not a real `YYYY-MM-DD` day with an error that names the bad value, instead of quietly returning `NaN` and showing “Invalid Date” on screen.',
          ],
        },
      ],
    },
    {
      title: 'reactive() for an object',
      blocks: [
        {
          title: '3. One booking on screen',
          text: ['`ref` works for any value, objects too. For an object there is also `reactive()`: it returns the object itself, made reactive, so you read and write its fields with no `.value`.'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_DATES}`, IMPORTS_1, BOOKING, EXTEND),
          demo: true,
          after: [
            '`const booking: Booking` holds the object to the interface: a missing field, a wrong type or a typo in a field name is an error right there, where you wrote the data.',
            'Clicking writes `booking.checkOut`, and that is enough: `reactive()` watches every field of the object, at every depth, the way `ref` watches `.value`.',
          ],
        },
        {
          title: '4. import type',
          text: ['`Booking` is imported with `import type`, not `import`. Try the plain form:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS1484',
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_DATES}`, IMPORTS_1.replace('import type { Booking }', 'import { Booking }'), BOOKING, EXTEND),
          after: [
            'The scaffold’s TypeScript settings turn on `verbatimModuleSyntax`: every import of something that exists only as a type must say so. The build then knows, file by file, which imports to drop, without having to check the whole program. Your editor offers the fix in one click.',
          ],
        },
        {
          title: '5. A field missing',
          text: ['The interface earns its keep the first time a field is forgotten:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2741',
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_DATES}`, IMPORTS_1, BOOKING.replace("  room: 'Garden 2',\n", ''), EXTEND),
          after: [
            'Without the interface the card would show an empty room and nothing would complain. With it, the mistake is a red line in the editor.',
          ],
        },
      ],
    },
    {
      title: 'The destructuring trap',
      blocks: [
        {
          title: '6. Taking a field out of a reactive object',
          text: ['Destructuring is a habit from everyday JavaScript, and it quietly breaks reactivity. Take `checkOut` out of the booking to shorten the template:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_DATES.replace('to {{ booking.checkOut }}', 'to {{ checkOut }}')}`, IMPORTS_1, `${BOOKING}\nconst { checkOut } = booking`, EXTEND),
          demo: { wrong: true, caption: 'Click “One night more”: the departure day stays the same. vue-tsc and ESLint both pass.' },
          after: [
            '`const { checkOut } = booking` copies the string that is in the field at that moment into a new, plain variable. Later writes change `booking.checkOut`, not the copy, and the template reads the copy.',
            'Reactivity lives in the object, in its fields, not in the values you take out of it. Read `booking.checkOut` where you need it, every time. When you really need separate reactive pieces, `toRefs(booking)` turns each field into a ref linked to the object; [the composables lesson](L#10) uses it.',
          ],
        },
        {
          title: '7. ref or reactive?',
          table: [
            ['', '`ref()`', '`reactive()`'],
            ['Holds', 'Any value: a number, a string, `null`, an object, an array', 'Objects and arrays only'],
            ['In the script', 'Through `.value`', 'Directly: `booking.guest`'],
            ['In the template', 'Unwrapped: `roomsFree`', 'Directly: `booking.guest`'],
            ['Replace the whole value', '`booking.value = other`', 'Not possible: you can only change its fields'],
            ['Destructure it', 'Not needed', 'Loses reactivity'],
          ],
          after: [
            'The Vue guide recommends `ref` as the default, for exactly the last two rows. This course uses `reactive` where an object is edited field by field, like this booking, and `ref` everywhere else.',
          ],
        },
      ],
    },
    {
      title: 'computed: values worked out from others',
      blocks: [
        {
          title: '8. Nights and the total',
          text: [
            'The number of nights and the price follow from the dates and the rate. Storing them as fields would mean keeping them in step by hand on every change. A **computed** value is worked out from reactive state instead, and Vue keeps it current.',
            'First the helpers it needs: two more functions for the dates (the second writes “1 night” and “3 nights” correctly), and one for showing money.',
          ],
          path: 'src/dates.ts',
          project: true,
          code: DATES_2,
          noFormat: true,
        },
        {
          path: 'src/money.ts',
          project: true,
          code: String.raw`const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

/** Shows a whole number of cents as euros, such as €285.00. */
export function formatCents(cents: number): string {
  return euros.format(cents / 100)
}`,
          after: ['The formatter is created once, when the module loads, and reused for every call: creating an `Intl.NumberFormat` is slow compared with using one.'],
        },
        {
          text: ['Now the card. `computed()` takes a function and returns a read-only ref holding its result:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_PRICE}`, IMPORTS_2, BOOKING, COMPUTED, EXTEND, SHORTEN),
          demo: true,
          after: [
            'A computed records which reactive values its function read, as a render does: `nights` read `booking.checkIn` and `booking.checkOut`. Change one of them and `nights` is worked out again, then `totalCents`, which read `nights`, then the card. Change something else, such as the rooms counter, and Vue reuses the last result without calling the function.',
            'In the script a computed is read with `.value`, like any ref (`nights.value` in `totalCents` and `shortenStay`); in the template it is unwrapped. `formatCents` is an imported function, and the template can call it: everything imported in `<script setup>` is available there too.',
          ],
        },
        {
          title: '9. A computed is read-only',
          text: ['It is tempting to shorten the stay by lowering the number of nights:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2540',
          code: version(`${ROOMS_TEMPLATE}\n\n${CARD_PRICE}`, IMPORTS_2, BOOKING, COMPUTED, EXTEND, SHORTEN.replace('booking.checkOut = addNights(booking.checkOut, -1)', 'nights.value = nights.value - 1')),
          after: [
            'A computed is a result, not a place to store things: you change what it is computed from, here the departure day, and it follows. The working `shortenStay` above does exactly that.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In PHP the same booking would be a class with typed properties, and the derived values methods:'],
    blocks: [
      {
        path: 'Booking.php',
        lang: 'php',
        fragment: true,
        code: String.raw`final class Booking
{
    public function __construct(
        public readonly int $id,
        public string $guest,
        public string $room,
        public string $checkIn,
        public string $checkOut,
        public int $nightlyRateCents,
    ) {}

    public function nights(): int
    {
        return (new DateTimeImmutable($this->checkIn))->diff(new DateTimeImmutable($this->checkOut))->days;
    }
}`,
        after: [
          'A TypeScript interface is closer to the constructor’s parameter list than to the class: it describes the shape and nothing else, and it is gone when the code runs. The methods become computed values, with one difference PHP has no reason for: a computed remembers its result until something it read changes.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, step 8, the computed guide, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do step 8 (Computed Property). Then read [Computed Properties](https://vuejs.org/guide/essentials/computed) in the guide, and in [Reactivity Fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals) the section “Limitations of reactive()”.',
      '**Exercise.** Stays of 7 nights or more get 10% off. Show the discount on the card (“Weekly discount: −€66.50”) and take it off the total. Keep the money in whole cents: round the discount, not the total.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: version(
          `${ROOMS_TEMPLATE}\n\n${CARD_PRICE.replace('    <p>{{ nightsLabel(nights) }} · {{ formatCents(totalCents) }}</p>', '    <p>{{ nightsLabel(nights) }} · {{ formatCents(totalCents) }}</p>\n    <p>Weekly discount: −{{ formatCents(discountCents) }}</p>')}`,
          IMPORTS_2,
          BOOKING,
          String.raw`const WEEKLY_NIGHTS = 7
const WEEKLY_DISCOUNT = 0.1

const nights = computed(() => nightsBetween(booking.checkIn, booking.checkOut))
const fullPriceCents = computed(() => nights.value * booking.nightlyRateCents)
const discountCents = computed(() =>
  nights.value >= WEEKLY_NIGHTS ? Math.round(fullPriceCents.value * WEEKLY_DISCOUNT) : 0,
)
const totalCents = computed(() => fullPriceCents.value - discountCents.value)`,
          EXTEND,
          SHORTEN,
        ),
        after: [
          'Three computed values, each built on the last. The discount line shows “−€0.00” for short stays; hiding it until it applies needs `v-if`, which is tomorrow.',
        ],
      },
    ],
  },
  next: 'Tomorrow: from one booking to all of them, in a list.',
};
