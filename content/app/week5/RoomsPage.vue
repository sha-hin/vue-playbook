<script setup lang="ts">
import { ROOMS } from '../data/rooms'
import { formatCents } from '../money'
</script>

<template>
  <h1>Our rooms</h1>
  <ul class="rooms">
    <li v-for="room in ROOMS" :key="room.slug">
      <h2>{{ room.name }}</h2>
      <p>{{ room.description }}</p>
      <p class="facts">
        Sleeps {{ room.sleeps }} · {{ formatCents(room.nightlyRateCents) }} a night
      </p>
    </li>
  </ul>
</template>

<style scoped>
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
