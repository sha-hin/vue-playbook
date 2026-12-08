import './assets/main.css'

import { createHead } from '@unhead/vue/client'
import { parse } from 'devalue'
import { createWebHistory } from 'vue-router'
import { configureApi } from './api'
import { createApp } from './app'
import { reportError } from './errors'
import { useProblemsStore } from './stores/problems'
import { useSessionStore } from './stores/session'

// The mock API answers /api requests in the browser when VITE_MOCK_API is "true" (see .env). It starts
// before the app, so that the very first request already reaches it.
async function startMockApi(): Promise<void> {
  if (import.meta.env.VITE_MOCK_API !== 'true') {
    return
  }
  const { worker } = await import('./mocks/browser')
  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
  })
}

try {
  await startMockApi()
} catch (error) {
  console.error('The mock API did not start; requests go to the network:', error)
}

const container = document.querySelector('#app')
if (container === null) {
  throw new Error('index.html has no element with the id app.')
}
// A page the server rendered has its HTML in #app already: the app hydrates it. Any other page, such as
// the staff area, is drawn here, as before.
const { app, router, pinia } = createApp(
  createWebHistory(import.meta.env.BASE_URL),
  container.hasChildNodes(),
)
// The page's title and meta tags, kept up to date as the pages change.
app.use(createHead())

// The stores start from what they held on the server, so the first render matches the HTML.
const state = document.querySelector('#app-state')?.textContent
if (state !== undefined && state !== null) {
  pinia.state.value = parse(state) as typeof pinia.state.value
}

// An error nobody handled is reported, and staff are told: a page that broke halfway must not look fine.
const problems = useProblemsStore(pinia)

function unhandled(error: unknown, where: string): void {
  reportError(error, where)
  problems.show('Something went wrong. It has been reported; if the page stops working, reload it.')
}

app.config.errorHandler = (error, _instance, info) => {
  unhandled(error, `Vue: ${info}`)
}

// Errors outside any component: a promise nobody waited for, or a script that failed.
window.addEventListener('unhandledrejection', (event) => {
  unhandled(event.reason, 'unhandled promise')
})
window.addEventListener('error', (event) => {
  unhandled(event.error ?? event.message, 'script')
})

// Every request carries the signed-in staff member's token. When the API refuses it, the session is
// over: it is forgotten, and the sign-in page brings staff back to the page they were on.
const session = useSessionStore(pinia)
configureApi({
  token: () => session.token,
  onUnauthorized: () => {
    session.forgetSession()
    const current = router.currentRoute.value
    if (current.name !== 'login') {
      void router.push({ name: 'login', query: { redirect: current.fullPath } })
    }
  },
})

// After a new deploy, a tab opened before it asks for page files that are gone, and Vite reports
// vite:preloadError. Reloading gets the new version. At most once a minute: a file missing for any
// other reason must not reload the page forever, and then the error goes on to the handlers above.
const RELOADED_AT = 'bookings.reloaded-at'

function reloadForNewVersion(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000) {
      return false
    }
    sessionStorage.setItem(RELOADED_AT, String(Date.now()))
  } catch (error) {
    console.error('Cannot remember a reload, so the page is not reloaded:', error)
    return false
  }
  window.location.reload()
  return true
}

window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) {
    event.preventDefault()
  }
})

// The first page is matched, and its code loaded, before the app is mounted: hydration needs the page
// the server rendered.
await router.isReady()
app.mount(container)
