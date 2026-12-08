// Week 4 · Day 3 · Async pages and accessible forms: a page with async setup under <Suspense>, focus and
// title that follow the page, and a form that takes staff to the first field it refused.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY19 } from './19-booking-form.mjs';
import { DAY20 } from './20-build-guests-pages.mjs';
import { DAY23 } from './23-thousands-of-bookings.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// ── A page that waits for its data ──
const PAGE = await pretty(edit(DAY19.detailsPage,
  ["import { errorMessage } from '../api'", "import { errorMessage, request } from '../api'"],
  ["import { useFetch } from '../composables/useFetch'\n", ''],
  ["import type { BookingStatus } from '../types'", "import type { Booking, BookingStatus } from '../types'"],
  ['const { data: booking, error, loading } = useFetch(() => `/bookings/${props.id}`, parseBooking)\n', js`
// The page waits for its booking before it shows: the layout's <Suspense> shows a loading line
// meanwhile. A booking that cannot be loaded is a message on the page, not a broken page.
const booking = ref<Booking | null>(null)
let problem: string | null = null
try {
  booking.value = await request(´/bookings/§{props.id}´, parseBooking)
} catch (caught) {
  problem = errorMessage(caught)
  console.error(´Could not load booking §{props.id}:´, caught)
}
`],
  ['  <p v-if="loading" class="state">Loading the booking…</p>\n  <p v-else-if="error !== null" class="state" role="alert">{{ error }}</p>', '  <p v-if="problem !== null" class="state" role="alert">{{ problem }}</p>'],
), 'vue');

const MAIN_BEFORE = `  <main>
    <ErrorBoundary :reset-key="route.path">
      <RouterView v-slot="{ Component }">
        <KeepAlive include="BookingsPage">
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </ErrorBoundary>
  </main>`;
const mainMarkup = (focus) => `  <main${focus ? ' ref="main" tabindex="-1"' : ''}>
    <ErrorBoundary :reset-key="route.path">
      <RouterView v-slot="{ Component, route: shown }">
        <KeepAlive include="BookingsPage">
          <Suspense :timeout="200">
            <component :is="Component" :key="shown.path" />
            <template #fallback>
              <p class="state">Loading…</p>
            </template>
          </Suspense>
        </KeepAlive>
      </RouterView>
    </ErrorBoundary>
  </main>`;
const LAYOUT_1 = await pretty(edit(DAY23.layout,
  [MAIN_BEFORE, mainMarkup(false)],
  ['.user {\n  color: var(--muted);\n}', '.user {\n  color: var(--muted);\n}\n\n.state {\n  padding: 24px 0;\n  color: var(--muted);\n}'],
), 'vue');

const LAYOUT_2 = await pretty(edit(LAYOUT_1,
  ["import { storeToRefs } from 'pinia'\n", "import { storeToRefs } from 'pinia'\nimport { nextTick, useTemplateRef, watch } from 'vue'\n"],
  ['const { currentUser } = storeToRefs(session)\n', `const { currentUser } = storeToRefs(session)

// After a move to another page, the focus goes to the page, so keyboard and screen reader users start
// there, and not on a link that is no longer on the screen.
const main = useTemplateRef('main')
watch(
  () => route.path,
  async () => {
    await nextTick()
    main.value?.focus()
  },
)
`],
  [mainMarkup(false), mainMarkup(true)],
  ['nav {\n', "main:focus {\n  outline: none;\n}\n\nnav {\n"],
), 'vue');

const LAYOUT_SKIP = await pretty(edit(LAYOUT_2,
  ['<template>\n  <AppHeader>', '<template>\n  <a class="skip" href="#main" @click.prevent="main?.focus()">Skip to the page</a>\n  <AppHeader>'],
  ['  <main ref="main" tabindex="-1">', '  <main id="main" ref="main" tabindex="-1">'],
  ['main:focus {\n', `/* Out of sight until it gets the focus: the first Tab on the page shows it. */
.skip {
  position: absolute;
  left: -9999px;
}

.skip:focus {
  position: static;
}

main:focus {
`],
), 'vue');

// ── A title for every page ──
const R = DAY20.router;
const title = (name, text) => [`          name: '${name}',\n`, `          name: '${name}',\n          meta: { title: '${text}' },\n`];
const ROUTER = await pretty(edit(R,
  ['    /** Only signed-in staff may see this route and every route nested in it. */\n    requiresAuth?: boolean\n', "    /** Only signed-in staff may see this route and every route nested in it. */\n    requiresAuth?: boolean\n    /** The page's title, shown in the browser's tab and read out by screen readers. */\n    title?: string\n"],
  ["    { path: '/login', name: 'login', component: () => import('../pages/LoginPage.vue') },", "    {\n      path: '/login',\n      name: 'login',\n      meta: { title: 'Sign in' },\n      component: () => import('../pages/LoginPage.vue'),\n    },"],
  title('new-booking', 'New booking'),
  title('booking', 'Booking'),
  title('edit-booking', 'Edit booking'),
  ["        { path: 'guests', name: 'guests', component: () => import('../pages/GuestsPage.vue') },", "        {\n          path: 'guests',\n          name: 'guests',\n          meta: { title: 'Guests' },\n          component: () => import('../pages/GuestsPage.vue'),\n        },"],
  title('guest', 'Guest'),
  title('not-found', 'Page not found').map((s) => s.replaceAll('          ', '      ')),
  ['  return true\n})', `  return true
})

// Every page has a title of its own: the browser's tab, its history and screen readers name it.
router.afterEach((to) => {
  document.title = to.meta.title === undefined ? 'Bookings' : \`\${to.meta.title} · Bookings\`
})`],
), 'ts');

// ── A form that takes staff to what it refused ──
const FORM = await pretty(edit(DAY19.form,
  ["import { computed, reactive, useId } from 'vue'", "import { computed, nextTick, reactive, useId, useTemplateRef, watch } from 'vue'"],
  ['const id = useId()\n', `const id = useId()

// When the API refuses fields, the focus goes to the first of them: staff who use a keyboard or a screen
// reader land on the problem instead of looking for it.
const form = useTemplateRef('form')
watch(
  () => props.errors,
  async () => {
    await nextTick()
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  },
)
`],
  ['  <form class="booking-form" @submit.prevent', '  <form ref="form" class="booking-form" @submit.prevent'],
), 'vue');

export const DAY24 = { bookingPage: PAGE, layout: LAYOUT_2, router: ROUTER, form: FORM };

export default {
  description: 'Day 24 of Vue for Laravel developers: async pages and accessible forms. Async setup under Suspense, focus and a title that follow the page, and a form that takes staff to the field it refused.',
  practiceTime: '45–60 min',
  goal: 'A page can wait for its data before it shows, a new page takes the focus and names itself, and a refused form puts staff on the field to fix.',
  intro: [
    'Two things today about what happens between pages. The details page stops drawing a loading line of its own, and waits for its booking instead. And the app starts to work for staff who use a keyboard or a screen reader: after a click on a link, the browser does not know a new page is on screen, unless the app tells it.',
  ],
  sections: [
    {
      title: 'A page that waits',
      blocks: [
        {
          title: '1. Async setup',
          text: [
            'A `<script setup>` can `await` at its top level. The component then waits: it is drawn when its setup has finished, with its data. Here the details page loads its booking before anything else:',
          ],
          path: 'src/pages/BookingPage.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: PAGE,
          after: [
            'The `useFetch`, its `loading` and the loading line are gone. The `try` keeps a missing booking a message on the page. An error that escaped the setup would reach the [error boundary](L#22), which is right for a bug and wrong for a booking that does not exist.',
            'Setup runs once. A new id needs a new component, and the layout below makes one for each path.',
          ],
        },
        {
          title: '2. Suspense',
          text: [
            'A component that awaits in its setup needs a `<Suspense>` above it. `<Suspense>` shows its `#fallback` slot until every component inside it has finished its setup, then its default slot. Inside `<RouterView>` and `<KeepAlive>` it goes in that order, around the page:',
          ],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT_1,
          demo: { height: 1500, caption: 'Sign in with staff@example.com and demo-password, and open a booking: the list stays a moment, then “Loading…”, then the booking, in one piece.' },
          after: [
            'On the first page, `<Suspense>` shows the fallback at once. When the page changes, it keeps the old page on screen while the new one loads, and shows the fallback after `timeout`, 200 ms here: a page that loads quickly never flashes “Loading…”.',
            '`:key="shown.path"` makes a new page component for each path, so `/bookings/1042` and `/bookings/1043` each run their own setup. `shown` is the route the slot is drawing, which can differ from `route` while a page is loading.',
            '`<Suspense>` is still marked experimental in the Vue guide: its API may change. It is used here for pages only, in one place, so a change would be one file to update.',
          ],
        },
      ],
    },
    {
      title: 'Focus that follows the page',
      blocks: [
        {
          title: '3. A title for every page',
          text: [
            'A page load in the browser gives a new `<title>`, which screen readers read. The app changes pages without a load, so it sets the title itself, after each navigation, from the route’s `meta`:',
          ],
          path: 'src/router/index.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ROUTER,
          after: ['The list has no `meta.title`: its title is the app’s name, “Bookings”.'],
        },
        {
          title: '4. Focus on the page',
          text: [
            'After a click on Details, the focus stays on the link, which is gone with the list. Keyboard users start from nowhere, and a screen reader says nothing of the new page. The layout moves the focus to `<main>` after every change of path:',
          ],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT_2,
          demo: { height: 1500, caption: 'Sign in, then use only the keyboard: Tab to a Details link, press Enter, and press Tab again. The focus goes on from the top of the booking page.' },
          after: [
            '`tabindex="-1"` lets code focus `<main>`, without adding it to the Tab order. It is not a control, so it shows no focus ring. A search typed in the list changes only the query, not the path, so the focus stays in the search field.',
          ],
        },
      ],
    },
    {
      title: 'A form everyone can fix',
      blocks: [
        {
          title: '5. The first refused field',
          text: [
            'The form already ties each message to its field. When the API refuses the form, the messages appear, but the focus stays on the button: a screen reader user hears the alert and has to find the fields. The form now moves the focus to the first refused field:',
          ],
          path: 'src/components/BookingForm.vue',
          project: true,
          noFormat: true,
          code: FORM,
          demo: { height: 1500, caption: 'Sign in, open New booking, and fill it in with Garden 2, from 2027-01-15 to 2027-01-16. Send it: the focus lands on Room, and a screen reader reads its message.' },
          after: [
            'The watcher waits for `nextTick`, when the new `aria-invalid` values are on the page, and takes the first field marked: the first in the form, whatever the API listed first.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['A plain PHP app gets these for free, because every page is a page load:'],
    blocks: [
      {
        path: 'booking.php',
        lang: 'php',
        fragment: true,
        code: String.raw`<title>Booking · Bookings</title>
<?php $booking = find_booking((int) $_GET['id']); ?>`,
        after: [
          'The browser waits for the whole page with its data, shows it, reads its new title, and starts the focus at the top. A single-page app does each of these on its own: `<Suspense>` waits for the data, `afterEach` sets the title, and the layout moves the focus. Leaving one out is a page that works with a mouse and confuses everyone else.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Suspense](https://vuejs.org/guide/built-ins/suspense) and [Accessibility](https://vuejs.org/guide/best-practices/accessibility) in the Vue guide.',
      '**Exercise.** Keyboard users go through the header and the menu on every page before they reach it. Add a “Skip to the page” link, the first thing on the page, hidden until it has the focus, that puts the focus on `<main>`.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/layouts/DashboardLayout.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: LAYOUT_SKIP,
        after: [
          '`@click.prevent` keeps the router from seeing `#main` as a new address, and the `href` keeps it a real link, which also works with the Enter key.',
        ],
      },
    ],
  },
  next: 'Tomorrow: a test suite for the components, composables and stores.',
};
