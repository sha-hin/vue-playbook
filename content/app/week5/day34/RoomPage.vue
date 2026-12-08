<script setup lang="ts">
import { useSeoMeta } from '@unhead/vue'
import { storeToRefs } from 'pinia'
import { computed, onMounted, onServerPrefetch, useSSRContext } from 'vue'
import { RouterLink } from 'vue-router'
import { useSavedNumber } from '../composables/useSavedNumber'
import { nightsLabel } from '../dates'
import type { PageContext } from '../entry-server'
import { formatCents } from '../money'
import { useRoomsStore } from '../stores/rooms'

const props = defineProps<{
  slug: string
}>()

const store = useRoomsStore()
const { rooms, loaded, error } = storeToRefs(store)
const room = computed(() => rooms.value.find((candidate) => candidate.slug === props.slug))

// The same list as the rooms page: coming from there, nothing is loaded again.
const page = import.meta.env.SSR ? useSSRContext<PageContext>() : undefined
onServerPrefetch(async () => {
  await store.load()
  if (page === undefined) {
    return
  }
  // A room that does not exist is a 404, so search engines drop the address; a failed load is a 503.
  if (!loaded.value) {
    page.status = 503
  } else if (room.value === undefined) {
    page.status = 404
  }
})
onMounted(() => {
  void store.load()
})

useSeoMeta({
  title: () => room.value?.name ?? 'Room not found',
  description: () => room.value?.description,
  ogTitle: () => room.value?.name,
  ogDescription: () => room.value?.description,
  ogType: 'website',
})

const STAYS = [1, 2, 3, 4, 5, 6, 7, 14]

// The same key as the rooms page: the stay a guest picked there carries over.
const nights = useSavedNumber('rooms.nights', 1, (value) => STAYS.includes(value))
</script>

<template>
  <p class="back"><RouterLink :to="{ name: 'rooms' }">← All rooms</RouterLink></p>

  <p v-if="!loaded && error === null" class="state">Loading the room…</p>
  <p v-else-if="!loaded" class="state" role="alert">The room could not be loaded: {{ error }}</p>
  <template v-else-if="room">
    <h1>{{ room.name }}</h1>
    <p>{{ room.description }}</p>
    <dl>
      <dt>Sleeps</dt>
      <dd>{{ room.sleeps }}</dd>
      <dt>A night</dt>
      <dd>{{ formatCents(room.nightlyRateCents) }}</dd>
    </dl>
    <label class="stay">
      Your stay
      <select v-model.number="nights">
        <option v-for="stay in STAYS" :key="stay" :value="stay">{{ nightsLabel(stay) }}</option>
      </select>
    </label>
    <p class="total">
      {{ formatCents(room.nightlyRateCents * nights) }} for {{ nightsLabel(nights) }}
    </p>
  </template>
  <template v-else>
    <h1>Room not found</h1>
    <p>
      There is no room at this address.
      <RouterLink :to="{ name: 'rooms' }">See all rooms</RouterLink>.
    </p>
  </template>
</template>

<style scoped>
.back {
  margin: 0 0 16px;
}

.state {
  padding: 24px 0;
  color: var(--muted);
}

dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;
  margin: 16px 0;
}

dt {
  color: var(--muted);
}

dd {
  margin: 0;
}

.stay {
  display: inline-flex;
  gap: 8px;
  align-items: baseline;
}

.total {
  font-size: 20px;
  font-weight: 600;
}
</style>
