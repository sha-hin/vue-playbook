// Week 3 · Day 7 · Checkpoint: five broken versions of the routed, signed-in app. Each one is shown
// folded and without change marks (they would point at the bug), and its fix, folded, is compared with it.

import { edit } from '../app/week1.mjs';
import { DAY19 } from './19-booking-form.mjs';
import { DAY20 } from './20-build-guests-pages.mjs';

const SIGN_IN = 'Sign in with staff@example.com and demo-password.';

const exercise = ({ n, title, report, path, bug, fix, why, demo }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    { path, project: true, aside: true, noDiff: true, collapse: true, noFormat: true, ...bug, ...(demo ? { demo: { wrong: true, height: 1300, caption: demo } } : {}) },
    { solution: 'Show the fix', path, project: true, aside: true, against: 'previous', noFormat: true, code: fix, after: why },
  ],
});

export default {
  description: 'Day 21 of Vue for Laravel developers, the Week 3 checkpoint: five broken versions of the routed, signed-in bookings app, from a destructured store to an answer that arrives after a sign-out.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: five broken copies of this week’s app. Find what is wrong in each, fix it, and say why it broke.',
  intro: [
    'Each version below is the app as it stands after the guest pages, with one mistake in one file, the kind that comes with routes, stores and requests. One is caught by vue-tsc, and only by luck; you get its real report. The others pass every check, and you get the broken app to try, or a report of what someone saw.',
    'For each one: find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    exercise({
      n: 1,
      title: 'A store taken apart',
      report: ['Someone found `storeToRefs` one call too many, and took the bookings straight from the store. vue-tsc stops it:'],
      path: 'src/pages/BookingsPage.vue',
      bug: {
        broken: 'types',
        expect: 'TS2551',
        code: edit(DAY19.listPage, ['const { items: bookings, loaded, error } = storeToRefs(store)', 'const { items: bookings, loaded, error } = store']),
      },
      fix: DAY19.listPage,
      why: [
        'A store is a reactive object, and destructuring it copies each value once: `loaded` would stay `false` and the page would say “Loading” forever. `storeToRefs` returns refs that follow the store.',
        'vue-tsc saw it only because the script reads `bookings.value`, and a plain array has no `value`. A page that used those names only in its template would pass every check and still be broken.',
      ],
    }),
    exercise({
      n: 2,
      title: 'An app that never starts',
      report: ['The page is blank, before the sign-in page even shows. The console has an error from Pinia.'],
      path: 'src/router/index.ts',
      bug: {
        code: edit(DAY20.router,
          ["\nexport const router = createRouter({", "\nconst session = useSessionStore()\n\nexport const router = createRouter({"],
          ['router.beforeEach((to) => {\n  const session = useSessionStore()\n', 'router.beforeEach((to) => {\n'],
        ),
      },
      demo: 'Nothing to try: the app does not start. Open the demo in a new tab and look at the console.',
      fix: DAY20.router,
      why: [
        '`useSessionStore()` at the top of the module runs when `main.ts` imports the router, which is before `app.use(pinia)`. There is no Pinia yet, so it throws, and the module never finishes loading.',
        'Inside the guard it runs at the first navigation, after Pinia is installed. Call stores inside functions that run later: components, guards and actions.',
      ],
    }),
    exercise({
      n: 3,
      title: 'A protected area anyone can open',
      report: ['vue-tsc and ESLint have nothing to say about this one.'],
      path: 'src/router/index.ts',
      bug: { code: edit(DAY20.router, ['      meta: { requiresAuth: true },', '      meta: { requireAuth: true },']) },
      demo: `${SIGN_IN} Then sign out, and press your browser’s Back button: the bookings page opens with nobody signed in, and the API refuses it.`,
      fix: DAY20.router,
      why: [
        '`requireAuth` is not `requiresAuth`, so the guard never finds the flag. The augmented `RouteMeta` types the keys it declares, but still takes any other key, so the typo is not an error.',
        'The bookings stayed safe: the API refused the request without a token. That is the router guard doing its real job, which is only choosing a screen.',
      ],
    }),
    exercise({
      n: 4,
      title: 'A Back button that spells backwards',
      report: ['Nothing reports this one either.'],
      path: 'src/pages/BookingsPage.vue',
      bug: { code: edit(DAY19.listPage, ['    void router.replace({ query: { ...route.query, q: value === \'\' ? undefined : value } })', '    void router.push({ query: { ...route.query, q: value === \'\' ? undefined : value } })']) },
      demo: `${SIGN_IN} Type “garden” in the search, open a booking’s details, then press your browser’s Back button three times.`,
      fix: DAY19.listPage,
      why: [
        '`router.push` adds an entry to the history; `router.replace` changes the current one. The setter runs for every key typed, so each letter became a step for Back: the first Back goes to the list with “garden”, the next ones to “garde” and “gard”.',
        'A filter changes the page staff are on, it does not take them to a new one: `replace`. `push` is for going somewhere, like opening a booking.',
      ],
    }),
    exercise({
      n: 5,
      title: 'The list of the person before',
      report: [
        'A front desk shares one computer. Someone signs out while the bookings list is still loading; the next person signs in, and sees the list at once, with no “Loading”, as it was loaded for the one before. Nothing reports it, and with the mock API it only shows if you sign out within the 400 ms the list takes.',
      ],
      path: 'src/stores/bookings.ts',
      bug: {
        code: edit(DAY20.store, ['      const answer = await request(\'/bookings\', parseBookings)\n      if (asked === session) {\n        items.value = answer\n        loaded.value = true\n      }', '      items.value = await request(\'/bookings\', parseBookings)\n      loaded.value = true']),
      },
      fix: DAY20.store,
      why: [
        '`clear()` empties the store at sign-out, but a request sent before it is still on its way. Its answer lands after the clear and fills the store again, for whoever signs in next. With a real API it is also data the next person may have no right to see.',
        'The fix notes which session asked, and drops the answer if the session has changed since. Every answer that arrives after something else has changed needs that question: is this still the answer anyone wants?',
      ],
    }),
  ],
  next: 'Next week: errors nobody misses, thousands of bookings, a test suite and the first deploy.',
};
