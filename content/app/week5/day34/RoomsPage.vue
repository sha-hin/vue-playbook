<script setup lang="ts">
import { useSeoMeta } from '@unhead/vue'
import { storeToRefs } from 'pinia'
import { onMounted, onServerPrefetch, useSSRContext } from 'vue'
import { RouterLink } from 'vue-router'
import { useSavedNumber } from '../composables/useSavedNumber'
import { nightsLabel } from '../dates'
import { formatCents } from '../money'
import type { PageContext } from '../entry-server'
import { useRoomsStore } from '../stores/rooms'

const store = useRoomsStore()
const { rooms, loaded, error } = storeToRefs(store)

// The server waits for the rooms before it renders the page. In the browser they are already there,
// with the page; they are only loaded when the page was not rendered on the server.
const page = import.meta.env.SSR ? useSSRContext<PageContext>() : undefined
onServerPrefetch(async () => {
  await store.load()
  // A page without its rooms is not one to keep: caches and search engines are told to come back.
  if (!loaded.value && page !== undefined) {
    page.status = 503
  }
})
onMounted(() => {
  void store.load()
})

// What search engines and link previews show for this page.
useSeoMeta({
  title: 'Our rooms',
  description: 'Five rooms by the bay, from a garden double to a loft for four, with their prices.',
  ogTitle: 'Our rooms',
  ogDescription:
    'Five rooms by the bay, from a garden double to a loft for four, with their prices.',
  ogType: 'website',
})

const STAYS = [1, 2, 3, 4, 5, 6, 7, 14]

// The length of stay the prices are for, kept for the guest's next visit.
const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))
</script>

<template>
  <h1>Our rooms</h1>
  <label class="stay">
    Prices for
    <select v-model.number="nights">
      <option v-for="stay in STAYS" :key="stay" :value="stay">{{ nightsLabel(stay) }}</option>
    </select>
  </label>
  <p v-if="!loaded && error === null" class="state">Loading the rooms…</p>
  <p v-else-if="!loaded" class="state" role="alert">The rooms could not be loaded: {{ error }}</p>
  <ul v-else class="rooms">
    <li v-for="room in rooms" :key="room.slug">
      <h2>
        <RouterLink :to="{ name: 'room', params: { slug: room.slug } }">{{ room.name }}</RouterLink>
      </h2>
      <p>{{ room.description }}</p>
      <p class="facts">
        Sleeps {{ room.sleeps }} · {{ formatCents(room.nightlyRateCents * nights) }} for
        {{ nightsLabel(nights) }}
      </p>
    </li>
  </ul>
</template>

<style scoped>
.state {
  padding: 24px 0;
  color: var(--muted);
}

.stay {
  display: inline-flex;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 16px;
}

.rooms {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.rooms li {
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

h2 {
  margin: 0 0 4px;
  font-size: 20px;
}

p {
  margin: 0;
}

.facts {
  margin-top: 8px;
  color: var(--muted);
}
</style>
