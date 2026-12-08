<script setup lang="ts">
import { onMounted, provide, readonly, ref, watch } from 'vue'
import { useHead } from '@unhead/vue'
import { RouterView, useRoute } from 'vue-router'
import ProblemBanner from './components/ProblemBanner.vue'
import { themeKey } from './theme'
import type { Theme } from './theme'

const route = useRoute()

// Every page has a title of its own: the browser's tab, its history and screen readers name it. A page
// can set its own with useHead; otherwise it comes from its route. Search engines are kept out of every
// page but the public ones.
useHead({
  title: () => route.meta.title,
  titleTemplate: (title) => (title === undefined ? 'Bookings' : `${title} · Bookings`),
  meta: () => (route.meta.serverRendered === true ? [] : [{ name: 'robots', content: 'noindex' }]),
})

const theme = ref<Theme>('light')

provide(themeKey, {
  theme: readonly(theme),
  toggle: () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  },
})

// The theme lives on <html>, where main.css reads it: the page outside the app follows too. Only the
// browser has a page, so it is set once the app is mounted, and on every change after that.
onMounted(() => {
  document.documentElement.dataset.theme = theme.value
})
watch(theme, (value) => {
  document.documentElement.dataset.theme = value
})
</script>

<template>
  <ProblemBanner />
  <RouterView />
</template>
