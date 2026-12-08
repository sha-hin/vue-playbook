// Week 3 · Day 4 · Shared state with Pinia: a setup store for the session, storeToRefs, a bookings store
// shared by the list and the details page, a store using another, and the token sent with every request
// and checked by the mock API.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY15 } from './15-bookings-from-an-api.mjs';
import { DAY16 } from './16-list-and-details-pages.mjs';
import { DAY17 } from './17-layout-and-protected-area.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

const PACKAGE_JSON = edit(DAY16.pkg, ['    "vue": "^3.5.42",\n', '    "pinia": "^4.1.0",\n    "vue": "^3.5.42",\n']);

const MAIN_1 = edit(DAY16.main,
  ["import { createApp } from 'vue'\n", "import { createPinia } from 'pinia'\nimport { createApp } from 'vue'\n"],
  ["createApp(App).use(router).mount('#app')", "createApp(App).use(createPinia()).use(router).mount('#app')"],
);

// ── The session store ──
const SESSION_HELPERS = DAY17.session.slice(DAY17.session.indexOf('export interface StaffUser'), DAY17.session.indexOf('// One session for the whole app'));
const sessionStore = (full) => pretty(js`import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { request } from '../api'
${full ? "import { useBookingsStore } from './bookings'\n" : ''}
${SESSION_HELPERS}${full ? `// The answer to a sign-out has no body to check.
const ignoreBody = (): null => null

` : ''}export const useSessionStore = defineStore('session', () => {
  const session = ref<Session | null>(readSaved())

  const currentUser = computed(() => session.value?.user ?? null)
  const signedIn = computed(() => session.value !== null)${full ? `
  const token = computed(() => session.value?.token ?? null)` : ''}

  /** Signs in with the API; throws the API's refusal, such as a wrong password. */
  async function signIn(email: string, password: string): Promise<void> {
    session.value = await request('/login', parseSession, {
      method: 'POST',
      body: { email, password },
    })
    save(session.value)
  }
${full ? `
  /** Forgets the session in this browser, and everything loaded with it. */
  function forgetSession(): void {
    session.value = null
    save(null)
    useBookingsStore().clear()
  }

  /** Forgets the session, and tells the API to stop accepting its token. */
  function signOut(): void {
    const ending = session.value
    if (ending === null) {
      return
    }
    forgetSession()
    request('/logout', ignoreBody, { method: 'POST', token: ending.token }).catch(
      (error: unknown) => {
        console.error('The API was not told about the sign-out; its token still works:', error)
      },
    )
  }

  return { session, currentUser, signedIn, token, signIn, forgetSession, signOut }` : `
  function signOut(): void {
    session.value = null
    save(null)
  }

  return { session, currentUser, signedIn, signIn, signOut }`}
})`, 'ts');
const SESSION_1 = await sessionStore(false);
const SESSION_2 = await sessionStore(true);

const ROUTER = await pretty(edit(DAY17.router,
  ["import { isSignedIn } from '../session'", "import { useSessionStore } from '../stores/session'"],
  ['router.beforeEach((to) => {\n  if (to.meta.requiresAuth === true && !isSignedIn()) {', 'router.beforeEach((to) => {\n  const session = useSessionStore()\n  if (to.meta.requiresAuth === true && !session.signedIn) {'],
), 'ts');

const LOGIN = await pretty(edit(DAY17.login,
  ["import { signIn } from '../session'\n", "import { useSessionStore } from '../stores/session'\n"],
  ['const router = useRouter()\n', 'const router = useRouter()\nconst session = useSessionStore()\n'],
  ['    await signIn(email.value, password.value)', '    await session.signIn(email.value, password.value)'],
), 'vue');

const layout = (pending) => pretty(edit(DAY17.layout,
  ["import { RouterLink, RouterView, useRouter } from 'vue-router'\nimport AppHeader from '../components/AppHeader.vue'\nimport { currentUser, signOut } from '../session'\n\nconst router = useRouter()\n",
   `import { storeToRefs } from 'pinia'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
${pending ? "import { useBookingsStore } from '../stores/bookings'\n" : ''}import { useSessionStore } from '../stores/session'

const router = useRouter()
const session = useSessionStore()
const { currentUser } = storeToRefs(session)${pending ? '\nconst { pendingCount } = storeToRefs(useBookingsStore())' : ''}
`],
  ['  signOut()\n', '  session.signOut()\n'],
  ...(pending ? [["    <RouterLink :to=\"{ name: 'bookings' }\">Bookings</RouterLink>", "    <RouterLink :to=\"{ name: 'bookings' }\">\n      Bookings\n      <span v-if=\"pendingCount > 0\" class=\"count\">{{ pendingCount }} pending</span>\n    </RouterLink>"],
    ['.user {\n  color: var(--muted);\n}', '.user {\n  color: var(--muted);\n}\n\n.count {\n  margin-left: 4px;\n  padding: 0 6px;\n  border-radius: 8px;\n  background: var(--line);\n  font-size: 13px;\n}']] : []),
), 'vue');
const LAYOUT = await layout(false);

// ── The bookings store ──
const bookingsStore = (pending) => pretty(js`import { defineStore } from 'pinia'
import { ${pending ? 'computed, ' : ''}ref } from 'vue'
import { errorMessage, request } from '../api'
import { parseBooking, parseBookings } from '../data/bookings'
import type { Booking, BookingStatus } from '../types'

export const useBookingsStore = defineStore('bookings', () => {
  const items = ref<Booking[]>([])
  // Whether \`items\` holds an answer of the API yet; until then an empty list means nothing.
  const loaded = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)
${pending ? `
  const pendingCount = computed(
    () => items.value.filter((booking) => booking.status === 'pending').length,
  )
` : ''}
  // clear() starts a new session of the store. An answer that comes after it was asked for in the
  // session before, maybe by someone else, and is dropped.
  let session = 0

  /** Loads the list again. What the store already holds stays on screen until the answer comes. */
  async function load(): Promise<void> {
    if (loading.value) {
      return
    }
    const asked = session
    loading.value = true
    error.value = null
    try {
      const answer = await request('/bookings', parseBookings)
      if (asked === session) {
        items.value = answer
        loaded.value = true
      }
    } catch (caught) {
      if (asked === session) {
        error.value = errorMessage(caught)
      }
      console.error('Could not load the bookings:', caught)
    } finally {
      if (asked === session) {
        loading.value = false
      }
    }
  }

  /** Changes a booking's status with the API; throws its refusal. Returns the booking as saved. */
  async function setStatus(id: number, next: BookingStatus): Promise<Booking> {
    const saved = await request(´/bookings/§{id}´, parseBooking, {
      method: 'PATCH',
      body: { status: next },
    })
    const index = items.value.findIndex((booking) => booking.id === saved.id)
    if (index !== -1) {
      items.value[index] = saved
    }
    return saved
  }

  /** Empties the store, when the staff member who loaded it signs out. */
  function clear(): void {
    session += 1
    items.value = []
    loaded.value = false
    loading.value = false
    error.value = null
  }

  return { items, loaded, loading, error, ${pending ? 'pendingCount, ' : ''}load, setStatus, clear }
})`, 'ts');
const BOOKINGS = await bookingsStore(false);

const S = DAY16.script;
const PAGE_SCRIPT = edit(S,
  ["import { computed, ref } from 'vue'\n", "import { storeToRefs } from 'pinia'\nimport { computed, ref } from 'vue'\n"],
  ["import { errorMessage, request } from '../api'", "import { errorMessage } from '../api'"],
  ["import { useFetch } from '../composables/useFetch'\n", ''],
  ["import { isStatusFilter, parseBooking, parseBookings } from '../data/bookings'\n", "import { isStatusFilter } from '../data/bookings'\nimport { useBookingsStore } from '../stores/bookings'\n"],
  ["const { data, error, loading } = useFetch('/bookings', parseBookings)\nconst bookings = computed(() => data.value ?? [])\n", `const store = useBookingsStore()
const { items: bookings, loaded, error } = storeToRefs(store)

// Every visit asks for the list again; the list the store already holds shows meanwhile.
void store.load()
`],
  [S.slice(S.indexOf('async function setStatus'), S.indexOf('function clearFilters')), js`async function setStatus(id: number, next: BookingStatus): Promise<void> {
  actionError.value = null
  try {
    await store.setStatus(id, next)
  } catch (caught) {
    actionError.value = ´Booking §{id} was not changed: §{errorMessage(caught)}´
    console.error(´Could not change booking §{id}:´, caught)
  }
}

`],
);
const PAGE_TEMPLATE = edit(DAY16.template,
  ['  <p v-if="loading" class="state">Loading the bookings…</p>\n  <p v-else-if="error !== null" class="state" role="alert">', '  <p v-if="!loaded && error === null" class="state">Loading the bookings…</p>\n  <p v-else-if="!loaded" class="state" role="alert">'],
  ['  <template v-else>\n', '  <template v-else>\n    <p v-if="error !== null" class="action-error" role="alert">\n      The list may be out of date: {{ error }}\n    </p>\n'],
);
const BOOKINGS_PAGE = await pretty(`<script setup lang="ts">
${PAGE_SCRIPT}
</script>

<template>
${PAGE_TEMPLATE}
</template>

<style scoped>
${DAY16.style}
</style>`, 'vue');

const BOOKING_PAGE = await pretty(edit(DAY16.bookingPage,
  ["import { errorMessage, request } from '../api'", "import { errorMessage } from '../api'"],
  ["import { parseBooking } from '../data/bookings'\n", "import { parseBooking } from '../data/bookings'\nimport { useBookingsStore } from '../stores/bookings'\n"],
  ['}>()\n\n', '}>()\n\nconst bookings = useBookingsStore()\n'],
  ['    booking.value = await request(`/bookings/${props.id}`, parseBooking, {\n      method: \'PATCH\',\n      body: { status: next },\n    })', '    booking.value = await bookings.setStatus(props.id, next)'],
), 'vue');

// ── The token ──
const A = DAY15.api;
const API = await pretty(edit(A,
  ["export interface RequestOptions {\n  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'\n  /** Sent as JSON. */\n  body?: unknown\n  signal?: AbortSignal\n}\n\nconst API_BASE = '/api'\n", js`export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Sent as JSON. */
  body?: unknown
  signal?: AbortSignal
  /** Sent instead of the signed-in staff member's token. */
  token?: string
}

const API_BASE = '/api'

export interface ApiAuth {
  /** The token to send, or null when nobody is signed in. */
  token: () => string | null
  /** Called when the API refuses a token that was sent: the session is over. */
  onUnauthorized: () => void
}

// Set once by main.ts. api.ts imports no store: the stores import it.
let auth: ApiAuth = { token: () => null, onUnauthorized: () => undefined }

export function configureApi(value: ApiAuth): void {
  auth = value
}
`],
  ["  const response = await fetch(API_BASE + path, {\n    method: options.method ?? 'GET',\n    headers:\n      options.body === undefined\n        ? { Accept: 'application/json' }\n        : { Accept: 'application/json', 'Content-Type': 'application/json' },\n", js`  const token = options.token ?? auth.token()
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (token !== null) {
    headers.set('Authorization', ´Bearer §{token}´)
  }
  const response = await fetch(API_BASE + path, {
    method: options.method ?? 'GET',
    headers,
`],
  ['  if (!response.ok) {\n', '  if (!response.ok) {\n    if (response.status === 401 && token !== null) {\n      auth.onUnauthorized()\n    }\n'],
), 'ts');

const MAIN_2 = edit(MAIN_1,
  ["import App from './App.vue'\nimport { router } from './router'\n", "import { configureApi } from './api'\nimport App from './App.vue'\nimport { router } from './router'\nimport { useSessionStore } from './stores/session'\n"],
  ["createApp(App).use(createPinia()).use(router).mount('#app')", `const app = createApp(App)
const pinia = createPinia()
app.use(pinia)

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

app.use(router)
app.mount('#app')`],
);

const H = DAY17.handlers;
const HANDLERS = await pretty(edit(H,
  ["const STAFF = [{ name: 'Front desk', email: 'staff@example.com', password: 'demo-password' }]\n", js`const STAFF = [{ name: 'Front desk', email: 'staff@example.com', password: 'demo-password' }]

// The tokens the mock API has handed out. They are kept in localStorage, so that reloading the page does
// not end every session: a real server keeps its sessions too.
const TOKENS_KEY = 'mock-api.tokens'

function readTokens(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '[]')
    return new Set(Array.isArray(saved) ? saved.filter((token) => typeof token === 'string') : [])
  } catch (error) {
    console.error('The mock API could not read its tokens:', error)
    return new Set()
  }
}

function saveTokens(tokens: Set<string>): void {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify([...tokens]))
  } catch (error) {
    console.error('The mock API could not save its tokens:', error)
  }
}

// The token a request carries, as \`Authorization: Bearer <token>\`, if the mock API handed it out.
function tokenOf(request: Request): string | null {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? null
  return token !== null && readTokens().has(token) ? token : null
}

function unauthorized(): Response {
  return HttpResponse.json({ message: 'Sign in first.' }, { status: 401 })
}
`],
  ["    return HttpResponse.json({\n      token: crypto.randomUUID(),\n", "    const token = crypto.randomUUID()\n    saveTokens(readTokens().add(token))\n    return HttpResponse.json({\n      token,\n"],
  ["  http.get('/api/bookings', async () => {\n    await delay(LATENCY_MS)\n", `  http.post('/api/logout', async ({ request }) => {
    await delay(LATENCY_MS)
    const token = tokenOf(request)
    if (token === null) {
      return unauthorized()
    }
    const tokens = readTokens()
    tokens.delete(token)
    saveTokens(tokens)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/bookings', async ({ request }) => {
    await delay(LATENCY_MS)
    if (tokenOf(request) === null) {
      return unauthorized()
    }
`],
  ["  http.get<{ id: string }>('/api/bookings/:id', async ({ params }) => {\n    await delay(LATENCY_MS)\n", "  http.get<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {\n    await delay(LATENCY_MS)\n    if (tokenOf(request) === null) {\n      return unauthorized()\n    }\n"],
  ["  http.patch<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {\n    await delay(LATENCY_MS)\n", "  http.patch<{ id: string }>('/api/bookings/:id', async ({ params, request }) => {\n    await delay(LATENCY_MS)\n    if (tokenOf(request) === null) {\n      return unauthorized()\n    }\n"],
), 'ts');

export const DAY18 = { pkg: PACKAGE_JSON, main: MAIN_2, session: SESSION_2, router: ROUTER, login: LOGIN, layout: LAYOUT, bookings: BOOKINGS, bookingsPage: BOOKINGS_PAGE, bookingPage: BOOKING_PAGE, api: API, handlers: HANDLERS, pageScript: PAGE_SCRIPT, pageTemplate: PAGE_TEMPLATE };

export default {
  description: 'Day 18 of Vue for Laravel developers: shared state with Pinia. Setup stores, storeToRefs, one bookings list shared by every page, a store using another, and a token sent with every request.',
  practiceTime: '45–60 min',
  goal: 'The session and the bookings each live in one Pinia store, the list and the details page share the bookings, and every request carries the token the API now asks for.',
  intro: [
    'Two things in the app are needed in many places. The session is in a module of its own already; the bookings are loaded again by every page. **Pinia**, Vue’s official store library, gives each of them one home, a **store**, that any component can use.',
  ],
  sections: [
    {
      title: 'Pinia',
      blocks: [
        {
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install pinia',
        },
        {
          path: 'package.json',
          project: true,
          lang: 'json',
          code: PACKAGE_JSON,
        },
        {
          title: '1. Installing it',
          text: ['`createPinia()` makes the place where every store of the app lives. It is installed before the router, because the router’s guard is about to use a store:'],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN_1,
        },
      ],
    },
    {
      title: 'The session as a store',
      blocks: [
        {
          title: '2. A setup store',
          text: [
            '`defineStore(\'session\', () => { … })` defines a store. The function is written like a component’s `<script setup>`: refs are its state, computed values are its getters, functions are its actions. It runs once, the first time a component asks for the store, and every component after that gets the same one.',
          ],
          path: 'src/stores/session.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: SESSION_1,
          after: [
            'The checks and the storage functions stay as they were, at the top of the module. The store returns every ref it holds, `session` included: Pinia only knows about the state it is given, for its devtools and, later in the course, for rendering on the server.',
            'What this adds to the module of [the protected area](L#17): the Vue devtools show the store and every change to it, and the store is created for each app, not once per module, which is what server rendering will need.',
          ],
        },
        {
          title: '3. Using a store',
          text: ['`useSessionStore()` returns the store. In the guard it is called inside the function, when a navigation happens, not at the top of the module: by then Pinia is installed.'],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
          after: ['A store is a reactive object: `session.signedIn` is read without `.value`, like a prop.'],
        },
        {
          path: 'src/pages/LoginPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: LOGIN,
        },
        {
          title: '4. storeToRefs',
          text: [
            'Like a `reactive()` object, a store loses reactivity when it is destructured: `const { currentUser } = session` copies the value once. `storeToRefs(session)` returns its state and getters as refs, which can be destructured. Actions are plain functions, so they are called on the store itself:',
          ],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          remove: ['src/session.ts'],
          code: LAYOUT,
          after: ['`src/session.ts` is deleted: the store replaces it.'],
        },
      ],
    },
    {
      title: 'The bookings as a store',
      blocks: [
        {
          title: '5. One list for every page',
          path: 'src/stores/bookings.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: BOOKINGS,
          after: [
            '`loaded` tells “no bookings yet” apart from “not loaded yet”, which an empty array cannot. `load()` does not empty the list before it asks again, so a page that has seen the list once shows it straight away. `setStatus` puts the booking the API saved into the list, so every page that shows it follows.',
            '`clear()` is for signing out, below. A list can still be on its way when someone signs out; `session` makes sure that answer is dropped, instead of filling the store for the next person to sign in.',
          ],
        },
        {
          title: '6. The list page',
          text: [
            'The page takes the list from the store and asks it to load. If the store already holds a list, the page shows it while the new one comes; if loading again fails, the page keeps the list and says it may be out of date:',
          ],
          path: 'src/pages/BookingsPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BOOKINGS_PAGE,
        },
        {
          title: '7. The details page',
          text: ['The details page still loads its booking fresh from the API, but changes it through the store, so the list knows:'],
          path: 'src/pages/BookingPage.vue',
          project: true,
          noFormat: true,
          code: BOOKING_PAGE,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and demo-password. Open a pending booking, mark the deposit received, then go back: the list shows it at once, without “Loading”.' },
        },
      ],
    },
    {
      title: 'The token',
      blocks: [
        {
          title: '8. The API asks for it',
          text: [
            'Until now the mock API answered anyone. Now the bookings routes need the token from the sign-in, in an `Authorization: Bearer …` header, and answer 401 without it. `POST /api/logout` makes a token stop working:',
          ],
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
        },
        {
          title: '9. Every request sends it',
          text: [
            '`api.ts` cannot import the session store: the store imports `api.ts`, and the API code should not depend on how the app keeps its session. Instead, `api.ts` asks to be told: `configureApi` takes a function that returns the token, and one to call when the API refuses it.',
          ],
          path: 'src/api.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: API,
          after: [
            'A 401 counts as the end of the session only when a token was sent. The sign-in itself sends none, so a wrong password stays a message on the form.',
          ],
        },
        {
          title: '10. A store using another',
          text: [
            'Signing out now has two more jobs: tell the API, and empty the bookings store, so the next person to sign in on this computer never sees the last one’s data. A store uses another the way a component does, by calling `useBookingsStore()` inside an action:',
          ],
          path: 'src/stores/session.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: SESSION_2,
          after: [
            '`forgetSession` is for a session the API has already ended: there is nobody to tell. `signOut` does not wait for the API, and a failure there is logged: staff are signed out in this browser either way.',
          ],
        },
        {
          title: '11. Wiring it in main.ts',
          text: ['`useSessionStore(pinia)` gets the store outside any component, by passing Pinia itself. `main.ts` connects the two:'],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN_2,
          demo: { height: 1500, caption: 'Sign in. Then open your browser’s developer tools, and in the Application tab delete the “mock-api.tokens” entry of Local Storage: the next request is refused, and the app takes you to the sign-in page.' },
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP every request starts from nothing: shared state is what you read from the session or the database at the top of the script.'],
    blocks: [
      {
        path: 'bookings.php',
        lang: 'php',
        fragment: true,
        code: String.raw`session_start();
$user = $_SESSION['user'] ?? null;

$bookings = $pdo->query('SELECT * FROM bookings')->fetchAll();`,
        after: [
          'A Pinia store lives as long as the page is open, across every screen staff move through, so it can keep what it loaded. That is the benefit and the risk: in PHP, data from the last request cannot leak into the next one, and here it can, unless signing out clears it. When the app is rendered on the server in Week 5, one store per request matters again, as in PHP.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Defining a Store](https://pinia.vuejs.org/core-concepts/) and [Getters](https://pinia.vuejs.org/core-concepts/getters.html) in the Pinia guide.',
      '**Exercise.** Show how many bookings are pending in the menu, next to Bookings, as a getter of the bookings store.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/stores/bookings.ts',
        project: true,
        aside: 'pending',
        noFormat: true,
        defer: true,
        code: await bookingsStore(true),
      },
      {
        path: 'src/layouts/DashboardLayout.vue',
        project: true,
        aside: 'pending',
        noFormat: true,
        code: await layout(true),
        after: ['A getter is a `computed` in the store. When the deposit for a booking is received, the count in the menu follows on its own.'],
      },
    ],
  },
  next: 'Tomorrow: a form to create and edit bookings, with the API’s errors shown next to the fields they are about.',
};
