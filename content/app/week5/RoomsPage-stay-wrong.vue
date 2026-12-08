<script setup lang="ts">
import { ref, watch } from 'vue'
import { ROOMS } from '../data/rooms'
import { nightsLabel } from '../dates'
import { formatCents } from '../money'

const STAYS = [1, 2, 3, 4, 5, 6, 7, 14]

// The length of stay the prices are for, kept for the guest's next visit. The server has no
// localStorage, so it uses one night.
function savedNights(): number {
  if (import.meta.env.SSR) {
    return 1
  }
  const saved = Number(localStorage.getItem('rooms.nights'))
  return STAYS.includes(saved) ? saved : 1
}

const nights = ref(savedNights())
watch(nights, (value) => {
  localStorage.setItem('rooms.nights', String(value))
})
</script>

<template>
  <h1>Our rooms</h1>
  <label class="stay">
    Prices for
    <select v-model.number="nights">
      <option v-for="stay in STAYS" :key="stay" :value="stay">{{ nightsLabel(stay) }}</option>
    </select>
  </label>
  <ul class="rooms">
    <li v-for="room in ROOMS" :key="room.slug">
      <h2>{{ room.name }}</h2>
      <p>{{ room.description }}</p>
      <p class="facts">
        Sleeps {{ room.sleeps }} · {{ formatCents(room.nightlyRateCents * nights) }} for
        {{ nightsLabel(nights) }}
      </p>
    </li>
  </ul>
</template>

<style scoped>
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
