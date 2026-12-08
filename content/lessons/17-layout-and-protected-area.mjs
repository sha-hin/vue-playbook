// Week 3 · Day 3 · A layout and a protected area: nested routes and a layout component, pages loaded
// only when visited, a sign-in page against the mock API, a session module, and a navigation guard
// reading typed route meta.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY16 } from './16-list-and-details-pages.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// ── AppHeader: room for what the page around it adds ──
const HEADER = await pretty(edit(DAY16.header,
  ['    <ThemeToggle />', '    <slot />\n    <ThemeToggle />'],
), 'vue');

// ── The layout every staff page sits in ──
const LAYOUT_SCRIPT_1 = `import { RouterLink, RouterView } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'`;
const LAYOUT_SCRIPT_2 = `import { RouterLink, RouterView, useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import { currentUser, signOut } from '../session'

const router = useRouter()

function leave(): void {
  signOut()
  void router.push({ name: 'login' })
}`;
const LAYOUT_TEMPLATE = (signedIn) => `${signedIn ? `  <AppHeader>
    <span v-if="currentUser !== null" class="user">{{ currentUser.name }}</span>
    <button type="button" @click="leave">Sign out</button>
  </AppHeader>` : '  <AppHeader />'}
  <nav aria-label="Main">
    <RouterLink :to="{ name: 'bookings' }">Bookings</RouterLink>
  </nav>
  <main>
    <RouterView />
  </main>`;
const LAYOUT_STYLE = (signedIn) => `nav {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

nav a[aria-current='page'] {
  font-weight: 600;
  text-decoration: none;
}${signedIn ? `

.user {
  color: var(--muted);
}` : ''}`;
const layout = (signedIn) => pretty(`<script setup lang="ts">
${signedIn ? LAYOUT_SCRIPT_2 : LAYOUT_SCRIPT_1}
</script>

<template>
${LAYOUT_TEMPLATE(signedIn)}
</template>

<style scoped>
${LAYOUT_STYLE(signedIn)}
</style>`, 'vue');
const LAYOUT_1 = await layout(false);
const LAYOUT_2 = await layout(true);

const APP = await pretty(edit(DAY16.app,
  ["import AppHeader from './components/AppHeader.vue'\n", ''],
  ['  <AppHeader />\n  <RouterView />', '  <RouterView />'],
), 'vue');

// ── The router, step by step ──
const BOOKING_ROUTE = (lazy) => `        {
          path: 'bookings/:id(\\\\d+)',
          name: 'booking',
          component: ${lazy ? "() => import('../pages/BookingPage.vue')" : 'BookingPage'},
          props: (route) => ({ id: Number(route.params.id) }),
        },`;
const router = ({ lazy, login, guard, guestRedirect }) => pretty(`${guard ? `import { createRouter, createWebHistory } from 'vue-router'
import DashboardLayout from '../layouts/DashboardLayout.vue'
import { isSignedIn } from '../session'

// What the routes may carry in \`meta\`, for the type checker.
declare module 'vue-router' {
  interface RouteMeta {
    /** Only signed-in staff may see this route and every route nested in it. */
    requiresAuth?: boolean
  }
}
` : `import { createRouter, createWebHistory } from 'vue-router'
import DashboardLayout from '../layouts/DashboardLayout.vue'
${lazy ? '' : `import BookingPage from '../pages/BookingPage.vue'
import BookingsPage from '../pages/BookingsPage.vue'
import NotFoundPage from '../pages/NotFoundPage.vue'
`}`}
export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [${login ? `
    { path: '/login', name: 'login', component: () => import('../pages/LoginPage.vue') },` : ''}
    {
      path: '/',
      component: DashboardLayout,${guard ? `
      meta: { requiresAuth: true },` : ''}
      children: [
        { path: '', name: 'bookings', component: ${lazy ? "() => import('../pages/BookingsPage.vue')" : 'BookingsPage'} },
${BOOKING_ROUTE(lazy)}
      ],
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: ${lazy ? "() => import('../pages/NotFoundPage.vue')" : 'NotFoundPage'} },
  ],
})${guard ? `

// Before every navigation: a protected page sends staff who are not signed in to the sign-in page, which
// brings them back to it afterwards.
router.beforeEach((to) => {
  if (to.meta.requiresAuth === true && !isSignedIn()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }${guestRedirect ? `
  if (to.name === 'login' && isSignedIn()) {
    return { name: 'bookings' }
  }` : ''}
  return true
})` : ''}`, 'ts');
const ROUTER_1 = await router({});
const ROUTER_2 = await router({ lazy: true });
const ROUTER_3 = await router({ lazy: true, login: true });
const ROUTER_4 = await router({ lazy: true, login: true, guard: true });
const ROUTER_5 = await router({ lazy: true, login: true, guard: true, guestRedirect: true });

// ── The mock API signs staff in ──
const HANDLERS = await pretty(edit(DAY16.handlers,
  ['const LATENCY_MS = 400\n', js`const LATENCY_MS = 400

// The staff accounts of the mock API. A real API keeps a password hash, never the password; the mock only
// needs one account to sign in with.
const STAFF = [{ name: 'Front desk', email: 'staff@example.com', password: 'demo-password' }]
`],
  ['export const handlers = [\n', js`export const handlers = [
  http.post('/api/login', async ({ request }) => {
    await delay(LATENCY_MS)
    const body: unknown = await request.json().catch(() => null)
    const email =
      typeof body === 'object' && body !== null && 'email' in body ? body.email : null
    const password =
      typeof body === 'object' && body !== null && 'password' in body ? body.password : null
    if (typeof email !== 'string' || typeof password !== 'string') {
      return HttpResponse.json({ message: 'An email and a password are needed.' }, { status: 422 })
    }
    const account = STAFF.find(
      (candidate) =>
        candidate.email === email.trim().toLowerCase() && candidate.password === password,
    )
    if (account === undefined) {
      return HttpResponse.json({ message: 'The email or the password is wrong.' }, { status: 401 })
    }
    return HttpResponse.json({
      token: crypto.randomUUID(),
      user: { name: account.name, email: account.email },
    })
  }),

`],
), 'ts');

// ── The session ──
const SESSION = await pretty(js`import { computed, ref } from 'vue'
import { request } from './api'

export interface StaffUser {
  name: string
  email: string
}

interface Session {
  token: string
  user: StaffUser
}

const STORAGE_KEY = 'bookings.session'

function isStaffUser(value: unknown): value is StaffUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'email' in value &&
    typeof value.email === 'string'
  )
}

function isSession(value: unknown): value is Session {
  return (
    typeof value === 'object' &&
    value !== null &&
    'token' in value &&
    typeof value.token === 'string' &&
    'user' in value &&
    isStaffUser(value.user)
  )
}

function parseSession(value: unknown): Session {
  if (!isSession(value)) {
    throw new Error('The API answered the sign-in with something that is not a session.')
  }
  return value
}

// A session saved by an earlier visit, so a reload does not sign staff out. Anything unreadable there
// counts as no session.
function readSaved(): Session | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === null) {
      return null
    }
    const value: unknown = JSON.parse(saved)
    return isSession(value) ? value : null
  } catch (error) {
    console.error('Could not read the saved session:', error)
    return null
  }
}

function save(value: Session | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    }
  } catch (error) {
    console.error('Could not save the session; it ends when the page is closed:', error)
  }
}

// One session for the whole app: this module runs once, and every file that imports it shares this ref.
const session = ref<Session | null>(readSaved())

export const currentUser = computed(() => session.value?.user ?? null)

export function isSignedIn(): boolean {
  return session.value !== null
}

/** Signs in with the API; throws the API's refusal, such as a wrong password. */
export async function signIn(email: string, password: string): Promise<void> {
  session.value = await request('/login', parseSession, {
    method: 'POST',
    body: { email, password },
  })
  save(session.value)
}

export function signOut(): void {
  session.value = null
  save(null)
}`, 'ts');

// ── The sign-in page ──
const LOGIN = await pretty(js`<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '../api'
import { signIn } from '../session'

const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const submitting = ref(false)
const failure = ref<string | null>(null)

// Where to go once signed in: the page that sent staff here. Anyone can type the query, so only a path
// of this app is used.
function nextPath(): string {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/'
}

async function submit(): Promise<void> {
  if (submitting.value) {
    return
  }
  submitting.value = true
  failure.value = null
  try {
    await signIn(email.value, password.value)
    await router.replace(nextPath())
  } catch (caught) {
    failure.value = errorMessage(caught)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login">
    <h1>Bookings</h1>
    <form @submit.prevent="submit">
      <h2>Sign in</h2>
      <label>
        Email
        <input v-model="email" type="email" autocomplete="username" required />
      </label>
      <label>
        Password
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="failure !== null" class="failure" role="alert">{{ failure }}</p>
      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.login {
  max-width: 360px;
  margin: 48px auto;
}

h1 {
  font-size: 28px;
}

form {
  display: grid;
  gap: 12px;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

h2 {
  margin: 0;
  font-size: 20px;
}

label {
  display: grid;
  gap: 4px;
}

.failure {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecea;
  color: #a12a21;
}
</style>`, 'vue');

export const DAY17 = { header: HEADER, layout: LAYOUT_2, app: APP, router: ROUTER_4, handlers: HANDLERS, session: SESSION, login: LOGIN };

export default {
  description: 'Day 17 of Vue for Laravel developers: nested routes and a layout, pages loaded only when visited, a sign-in page, a session shared by the app, and a navigation guard with typed route meta.',
  practiceTime: '45–60 min',
  goal: 'The staff pages share one layout with a menu, each page loads only when it is first visited, and nobody reaches them without signing in first.',
  intro: [
    'The bookings are for staff only, and today the app says so. First the pages get a frame of their own, so the sign-in page can look different from them; then the router learns to load a page only when someone opens it; then it learns to say no.',
  ],
  sections: [
    {
      title: 'A layout',
      blocks: [
        {
          title: '1. A slot in the header',
          text: ['The staff pages will show who is signed in, in the header. The header gets a [slot](L#10) for what the page around it adds, between the title and the theme button:'],
          path: 'src/components/AppHeader.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: HEADER,
        },
        {
          title: '2. The layout component',
          text: [
            'A **layout** is a component that holds the frame of a group of pages, with a `<RouterView />` where the page goes. Layouts live in `src/layouts/`. This one has the header and a menu; the menu has one link for now, and grows as the app does:',
          ],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: LAYOUT_1,
          after: [
            '`RouterLink` sets `aria-current="page"` on the link to the page being shown. Screen readers announce it, and the CSS uses it to mark the link.',
          ],
        },
        {
          title: '3. App.vue keeps only the theme',
          text: ['The header moves into the layout, so `App.vue` is left with the theme and one `<RouterView />`:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: APP,
        },
        {
          title: '4. Nested routes',
          text: [
            'The pages become **children** of a route that shows the layout. A child’s path is relative to its parent: `\'\'` is `/` itself, `\'bookings/:id\'` is `/bookings/1042`. The layout’s `<RouterView />` shows the child, inside `App.vue`’s `<RouterView />`, which shows the layout:',
          ],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          code: ROUTER_1,
          demo: { height: 1500, caption: 'The same app in a frame: open a booking and the header and the menu stay. Back on the list, the Bookings link is marked.' },
          after: [
            'The layout route has no name: nobody goes to the layout itself, only to one of its pages. The not-found page stays outside, without the staff menu.',
          ],
        },
      ],
    },
    {
      title: 'Pages that load when visited',
      blocks: [
        {
          title: '5. Lazy routes',
          text: [
            'Every page so far is in the one JavaScript file the browser downloads first. A route can take a function that imports its page instead, `() => import(\'../pages/BookingPage.vue\')`: Vite then puts the page in a file of its own, and the router downloads it the first time the route is visited.',
          ],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          build: true,
          code: ROUTER_2,
          after: [
            'Each page now has a file of its own, `BookingsPage-….js`, `BookingPage-….js` and `NotFoundPage-….js`, with its CSS. `index-….js` is what the browser loads first; code that several files need goes into shared files that Vite names after a module in them. `browser-….js` is MSW: `main.ts` imports it only when the mock API is on.',
            'Opening the list never downloads the details page. The layout stays a plain import: every staff page needs it, so it belongs in the first file.',
          ],
        },
      ],
    },
    {
      title: 'Signing in',
      blocks: [
        {
          title: '6. The mock API signs staff in',
          text: [
            '`POST /api/login` takes an email and a password and answers with a **token**, a random string that stands for the session, and the staff member. A wrong password is a 401:',
          ],
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
          after: ['The token proves nothing yet: no other route asks for it. Sending it with every request, and the API checking it, comes with shared state tomorrow.'],
        },
        {
          title: '7. The session',
          text: [
            'Who is signed in is needed by the sign-in page, the layout and the router. A ref created at the top of a module, outside any component, is one value for the whole app: the module runs once, and everything that imports it reads the same ref.',
          ],
          path: 'src/session.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: SESSION,
          after: [
            'Only `session.ts` can change the session: it exports a read-only `computed` for the user and two functions, never the ref itself. The session is saved in `localStorage` so a reload keeps staff signed in, and a saved value is checked like anything else read from outside.',
          ],
        },
        {
          title: '8. The sign-in page',
          path: 'src/pages/LoginPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: LOGIN,
          after: [
            '`autocomplete="username"` and `"current-password"` let password managers fill the form. The button is disabled while the request runs, and `submit` returns early if it is already running: a double click signs in once. A wrong password shows the API’s message.',
            'The page renders its own `<main>` and title: it sits outside the layout, as a top-level route.',
          ],
        },
        {
          title: '9. The route',
          text: ['The sign-in page is a top-level route, outside the layout:'],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER_3,
        },
        {
          title: '10. Route meta and a guard',
          text: [
            'A route’s `meta` holds anything you want to know about it; `requiresAuth: true` on the layout route covers every page nested in it. `router.beforeEach` runs before every navigation: it returns `true` to go on, or another route to go there instead.',
            'Out of the box every `meta` value is `unknown`. `declare module \'vue-router\'` adds `requiresAuth` to Vue Router’s own `RouteMeta` interface, so `to.meta.requiresAuth` is a `boolean | undefined`, and `requiresAuth: \'yes\'` is an error. A misspelled key is not: `RouteMeta` still takes any other key, as `unknown`. This TypeScript feature is **module augmentation**: an interface declared twice is merged into one.',
          ],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER_4,
          after: [
            'The guard puts the page staff wanted in `?redirect=`, `to.fullPath` with its query, and the sign-in page goes there once they are in.',
          ],
        },
        {
          title: '11. Who is signed in',
          text: ['The layout fills the header’s slot with the staff member’s name and a Sign out button. Signing out clears the session and goes to the sign-in page:'],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT_2,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and the password demo-password; try a wrong password first. Reload the frame: you are still signed in. Then sign out.' },
        },
      ],
    },
  ],
  php: {
    text: ['In PHP the same check sits at the top of every protected page, or in one file they all include:'],
    blocks: [
      {
        path: 'require-login.php',
        lang: 'php',
        fragment: true,
        code: String.raw`session_start();

if (!isset($_SESSION['user'])) {
    header('Location: /login?redirect=' . urlencode($_SERVER['REQUEST_URI']));
    exit;
}`,
        after: [
          'The same idea as the guard, with one difference that matters. The PHP check runs on the server, so it protects the data. The router guard runs in the browser, on code anyone can read and change: it only decides which screen to show. The data is safe only when the API itself refuses requests without a valid token, which is where it goes tomorrow.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Three guide pages and one exercise',
    text: [
      'Read [Nested Routes](https://router.vuejs.org/guide/essentials/nested-routes), [Lazy Loading Routes](https://router.vuejs.org/guide/advanced/lazy-loading) and [Navigation Guards](https://router.vuejs.org/guide/advanced/navigation-guards) in the Vue Router guide.',
      '**Exercise.** Signed-in staff who open `/login` still see the sign-in form. Send them to the bookings list instead.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/router/index.ts',
        project: true,
        aside: true,
        noFormat: true,
        code: ROUTER_5,
        after: ['A second rule in the same guard. The login route has no `meta`, so the check is on its name.'],
      },
    ],
  },
  next: 'Tomorrow: Pinia, one store for the session and one for the bookings, the token sent with every request, and the API refusing requests without it.',
};
