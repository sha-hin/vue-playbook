<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { RouterView } from 'vue-router'

// The public pages carry the name guests know, not the dashboard's.
useHead({ titleTemplate: '%s · Rooms to stay' })
</script>

<template>
  <header class="public-header">
    <p class="name">Rooms to stay</p>
  </header>
  <main>
    <RouterView />
  </main>
</template>

<style scoped>
.public-header {
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
  padding-bottom: 8px;
}

.name {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
}
</style>
