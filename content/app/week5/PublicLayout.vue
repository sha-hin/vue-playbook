<script setup lang="ts">
import { RouterView } from 'vue-router'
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
