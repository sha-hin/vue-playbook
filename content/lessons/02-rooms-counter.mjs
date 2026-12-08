// Week 1 · Day 2 · A live rooms counter: a plain variable does not update the page, ref does; .value in
// script and not in the template; ref<T> with a union type.

export default {
  description: 'Day 2 of Vue for Laravel developers: why a plain variable does not update the page, how ref makes state reactive, when to write .value, and typing a ref with ref<T>.',
  practiceTime: '30–45 min',
  goal: 'The header gets a live counter: rooms free tonight, with buttons to check a guest in and out, and the time of the last check-in.',
  intro: [
    'Yesterday’s page shows fixed values. Today one of them changes while you look at it, and that needs the idea the whole of Vue is built on: **reactive state**, data that Vue watches so it can update the page when the data changes.',
  ],
  sections: [
    {
      title: 'Buttons first',
      blocks: [
        {
          title: '1. A style for buttons',
          text: ['Every button in the app looks the same, so the style goes in the global stylesheet:'],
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

button {
  font: inherit;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
  cursor: pointer;
}

button:hover {
  border-color: var(--accent);
}`,
        },
      ],
    },
    {
      title: 'A plain variable does not update the page',
      blocks: [
        {
          title: '2. Count down on click',
          text: [
            'Add a number of free rooms and a button that lowers it. `@click="checkInGuest"` calls the `checkInGuest` function when the button is clicked; [the search lesson](L#05) covers events properly, this is all you need today.',
          ],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
let roomsFree = 4

function checkInGuest(): void {
  roomsFree = roomsFree - 1
  console.log('roomsFree is now', roomsFree)
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
</template>

<style scoped>
header {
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
</style>`,
          demo: { wrong: true, caption: 'Click the button a few times: the page keeps saying 4. Open your browser’s console (F12) and it says the variable went down.' },
          after: [
            '`(): void` after the function name says what it returns: nothing. ESLint does not ask for it, but writing return types on your own functions is a habit worth having from day one: the type checker then tells you when a function stops returning what its callers expect.',
            'The variable changed. The page did not, because nothing told Vue to render it again. Vue renders a component once, reads the values it used, and draws them. A plain `let` is just memory: writing to it makes no sound Vue could hear.',
          ],
        },
      ],
    },
    {
      title: 'ref makes it reactive',
      blocks: [
        {
          title: '3. ref()',
          text: ['`ref(4)` puts the value in a small box that Vue watches. Read and write it through `.value`:'],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const roomsFree = ref(4)

function checkInGuest(): void {
  roomsFree.value--
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
</template>

<style scoped>
header {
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
</style>`,
          demo: true,
          after: [
            'Now it counts. When the component renders, it reads `roomsFree.value`, and Vue notes that this render depends on it. When `checkInGuest` writes `roomsFree.value`, Vue knows which renders used it and runs them again. That is all reactivity is: reads are recorded, writes trigger the renders that read.',
            '`roomsFree` is a `const`: the box never changes, only what is inside it. Click past zero and it goes negative; step 7 fixes that.',
          ],
        },
      ],
    },
    {
      title: '.value in the script, not in the template',
      blocks: [
        {
          title: '4. Forgetting .value',
          text: ['In `<script setup>`, `roomsFree` is the box, not the number. Count the box down and vue-tsc stops you:'],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          expect: 'TS2588',
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const roomsFree = ref(4)

function checkInGuest(): void {
  roomsFree--
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
</template>

<style scoped>
header {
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
</style>`,
          after: [
            'TypeScript’s message is about the box: `roomsFree` is a `const`, and `--` tries to replace it. ESLint’s Vue rules know this exact mistake and name it: “Must use `.value`”. It is one of the few that `npm run lint` fixes for you, since there is only one right answer.',
          ],
        },
        {
          title: '5. Writing .value in the template',
          text: ['The template is the other way round. Vue unwraps a ref you declared in `<script setup>`, so there `roomsFree` already is the number:'],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          expect: 'TS2551',
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const roomsFree = ref(4)

function checkInGuest(): void {
  roomsFree.value--
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree.value }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
</template>

<style scoped>
header {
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
</style>`,
          after: [
            'One rule covers both cases: **`.value` in the script, never in the template.** The type checker enforces it, so you only have to read its message.',
          ],
        },
      ],
    },
    {
      title: 'Typing a ref',
      blocks: [
        {
          title: '6. When the first value is not the whole story',
          text: [
            '`ref(4)` is a `Ref<number>`: TypeScript reads the type from the start value, and from then on the ref only takes numbers. That breaks down when the start value is a placeholder. The time of the last check-in starts as `null`, “nothing yet”, and later holds a string:',
          ],
          path: 'src/App.vue',
          project: true,
          broken: 'types',
          expect: 'TS2322',
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const roomsFree = ref(4)
const lastCheckIn = ref(null)

function checkInGuest(): void {
  roomsFree.value--
  lastCheckIn.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>
</template>

<style scoped>
header {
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
</style>`,
          after: [
            'From `ref(null)` TypeScript can only conclude “this holds `null`, forever”. Say what it really holds, between angle brackets:',
          ],
        },
        {
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const roomsFree = ref(4)
const lastCheckIn = ref<string | null>(null)

function checkInGuest(): void {
  roomsFree.value--
  lastCheckIn.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>
</template>

<style scoped>
header {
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
</style>`,
          demo: true,
          after: [
            '`string | null` is a **union type**: either a string or `null`, and nothing else. Every place that reads it has to handle both, which is what `?? \'none yet\'` does: `??` gives the right side when the left is `null` or `undefined`.',
            'Write the type yourself exactly in this case, when the start value does not show everything the ref will hold. Otherwise let TypeScript infer it.',
          ],
        },
      ],
    },
    {
      title: 'The finished counter',
      blocks: [
        {
          title: '7. Never below zero, never above the total',
          text: ['Add the hotel’s size, a check-out button, and a guard in each function so the counter stays between 0 and the number of rooms:'],
          path: 'src/App.vue',
          project: true,
          code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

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
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>{{ roomsFree }} of {{ totalRooms }} rooms free tonight</p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
    <button type="button" @click="checkOutGuest">Check a guest out</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>
</template>

<style scoped>
header {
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
</style>`,
          demo: true,
          after: [
            '`totalRooms` stays a plain `const`: it never changes, so it does not need a box. Only state that changes while the page is open needs `ref`.',
            'A button that does nothing at the limit is better than a wrong number, but the best is a button that shows it cannot be used. Making it `disabled` needs attribute bindings, on [the bookings list](L#04) day.',
          ],
        },
      ],
    },
  ],
  php: {
    text: [
      'A ref is the same trick as an object in PHP: you hand out the object, and everyone who holds it sees changes to its property.',
    ],
    blocks: [
      {
        path: 'counter.php',
        lang: 'php',
        fragment: true,
        code: String.raw`final class Box
{
    public function __construct(public int $value) {}
}

$roomsFree = new Box(4);
$roomsFree->value--;`,
        after: [
          'Vue adds the part PHP never needed: its box notices every read and every write of `value`. In PHP the page is printed once and the request ends, so nobody is there to react. In the browser the page stays open, and that notice is what lets it redraw itself.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, steps 3–4, the reactivity guide, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do step 4 (Event Listeners); step 3 (Attribute Bindings) is good preparation for Day 4. Then read [Reactivity Fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals) up to “Declaring Methods”.',
      '**Exercise.** Count the check-ins of the day: a second number in the rooms line, “3 check-ins today”, that goes up on every successful check-in and never goes down.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        code: String.raw`<script setup lang="ts">
import { ref } from 'vue'

const appName = 'Bookings'
const arrivalsToday = 3
const departuresToday = 2
const totalRooms = 6
const roomsFree = ref(4)
const checkInsToday = ref(0)
const lastCheckIn = ref<string | null>(null)

function checkInGuest(): void {
  if (roomsFree.value === 0) {
    return
  }
  roomsFree.value--
  checkInsToday.value++
  lastCheckIn.value = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function checkOutGuest(): void {
  if (roomsFree.value === totalRooms) {
    return
  }
  roomsFree.value++
}
</script>

<template>
  <header>
    <h1>{{ appName }}</h1>
    <p>{{ arrivalsToday }} arrivals and {{ departuresToday }} departures today</p>
  </header>

  <section class="rooms">
    <p>
      {{ roomsFree }} of {{ totalRooms }} rooms free tonight · {{ checkInsToday }} check-ins today
    </p>
    <button type="button" @click="checkInGuest">Check a guest in</button>
    <button type="button" @click="checkOutGuest">Check a guest out</button>
  </section>
  <p class="last">Last check-in: {{ lastCheckIn ?? 'none yet' }}</p>
</template>

<style scoped>
header {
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
</style>`,
        after: [
          'The new count goes up after the guard, so a click on a full house changes nothing at all. Each piece of state that changes gets its own `ref`.',
        ],
      },
    ],
  },
  next: 'Tomorrow: one whole booking on screen, as a typed object, with its nights and price worked out for you.',
};
