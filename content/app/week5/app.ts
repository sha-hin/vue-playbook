import { createPinia } from 'pinia'
import type { Pinia } from 'pinia'
import { createApp as createBrowserApp, createSSRApp } from 'vue'
import type { App as VueApp } from 'vue'
import type { Router, RouterHistory } from 'vue-router'
import App from './App.vue'
import { createAppRouter } from './router'

export interface BookingsApp {
  app: VueApp
  router: Router
  pinia: Pinia
}

/**
 * A new app, with its own router and stores: once in the browser, and once for every page the server
 * renders. `hydrate` is true when the page's HTML came from the server, for the app to take it over.
 */
export function createApp(history: RouterHistory, hydrate: boolean): BookingsApp {
  const app = hydrate ? createSSRApp(App) : createBrowserApp(App)
  const pinia = createPinia()
  const router = createAppRouter(history)
  // Pinia first: the router's guard uses a store.
  app.use(pinia)
  app.use(router)
  return { app, router, pinia }
}
