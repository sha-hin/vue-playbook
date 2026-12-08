// The app at the end of Week 1, as three strings: the parts of src/App.vue that Week 2 takes apart.
// Week 2's lessons build each version of App.vue from these with plain string edits (`edit` below),
// so a version shows exactly what changed. check.mjs checks every result with Prettier.

export const WEEK1_SCRIPT = String.raw`import { computed, ref, watch } from 'vue'
import { sampleBookings } from './data/bookings'
import { addNights, nightsBetween, nightsLabel } from './dates'
import { formatCents } from './money'
import type { Booking, BookingStatus } from './types'

type StatusFilter = BookingStatus | 'all'

const SEARCH_KEY = 'bookings.search'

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
}

const appName = 'Bookings'
const bookings = ref(sampleBookings())
const search = ref(readSavedSearch())
const status = ref<StatusFilter>('all')

watch(search, saveSearch)

const shown = computed(() => {
  const words = search.value.toLowerCase()
  return bookings.value.filter(
    (booking) =>
      (status.value === 'all' || booking.status === status.value) &&
      (booking.guest.toLowerCase().includes(words) || booking.room.toLowerCase().includes(words)),
  )
})

// The board opens on a day of the sample data; once the app has real data, it opens on today.
const day = ref('2027-01-17')

const activeBookings = computed(() =>
  bookings.value.filter((booking) => booking.status !== 'cancelled'),
)
const arrivals = computed(() =>
  activeBookings.value.filter((booking) => booking.checkIn === day.value),
)
const departures = computed(() =>
  activeBookings.value.filter((booking) => booking.checkOut === day.value),
)

function totalCents(booking: Booking): number {
  return nightsBetween(booking.checkIn, booking.checkOut) * booking.nightlyRateCents
}

function cancel(booking: Booking): void {
  booking.status = 'cancelled'
}

function clearFilters(): void {
  search.value = ''
  status.value = 'all'
}

function moveDay(nights: number): void {
  day.value = addNights(day.value, nights)
}`;

export const WEEK1_TEMPLATE = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ shown.length }} of {{ bookings.length }} bookings</p>
  </header>

  <section class="board" aria-labelledby="board-title">
    <div class="row">
      <h2 id="board-title">Arrivals and departures</h2>
      <div class="day-picker">
        <button type="button" :disabled="day === ''" @click="moveDay(-1)">Previous</button>
        <input v-model="day" type="date" aria-label="Day" />
        <button type="button" :disabled="day === ''" @click="moveDay(1)">Next</button>
      </div>
    </div>
    <div class="columns">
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
    </div>
  </section>

  <form class="filters" role="search" @submit.prevent>
    <input v-model.trim="search" type="search" placeholder="Guest or room" aria-label="Search" />
    <select v-model="status" aria-label="Status">
      <option value="all">All statuses</option>
      <option value="confirmed">Confirmed</option>
      <option value="pending">Pending</option>
      <option value="cancelled">Cancelled</option>
    </select>
    <button v-if="search !== '' || status !== 'all'" type="button" @click="clearFilters">
      Clear
    </button>
  </form>

  <p v-if="shown.length === 0">No bookings match the search.</p>
  <ul v-else class="bookings">
    <li
      v-for="booking in shown"
      :key="booking.id"
      class="booking"
      :class="{ cancelled: booking.status === 'cancelled' }"
    >
      <div class="row">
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
      <p v-if="booking.status === 'pending'" class="note">Waiting for the deposit</p>
      <div v-if="booking.status !== 'cancelled'" class="actions">
        <button type="button" @click="cancel(booking)">Cancel booking</button>
      </div>
    </li>
  </ul>`;

export const WEEK1_STYLE = String.raw`header {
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
}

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
}

.day-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`;

export const sfc = (script, template, style) => `<script setup lang="ts">
${script}
</script>

<template>
${template}
</template>
${style ? `\n<style scoped>\n${style}\n</style>` : ''}`.replace(/\n$/, '');

// Replaces each [from, to] pair once, and fails loudly when `from` is not there: a lesson must never
// show a version that silently lost a change.
export function edit(text, ...pairs) {
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`edit: not found:\n${from}`);
    text = text.replace(from, to);
  }
  return text;
}
