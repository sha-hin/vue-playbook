// Week 4 · Day 1 · Nothing fails silently: an error report sent to the API, the app's error handler,
// errors outside Vue, a problem banner, and an error boundary with onErrorCaptured.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY17 } from './17-layout-and-protected-area.mjs';
import { DAY18 } from './18-shared-state.mjs';
import { DAY19 } from './19-booking-form.mjs';
import { DAY20 } from './20-build-guests-pages.mjs';

// ´ stands for a backtick and §{ for ${ inside String.raw (see build/fmt.mjs).
const js = (s, ...v) => String.raw(s, ...v).replaceAll('´', '`').replaceAll('§{', '${');

// ── The mock API takes error reports ──
const HANDLERS = await pretty(edit(DAY19.handlers,
  ['export const handlers = [\n', js`export const handlers = [
  // A real API would store the reports for the team; the mock shows them in this page's console.
  http.post('/api/errors', async ({ request }) => {
    const report: unknown = await request.json().catch(() => null)
    console.info('The mock API received an error report:', report)
    return new HttpResponse(null, { status: 204 })
  }),

`],
), 'ts');

const reportErrorSource = (once) => js`export interface ErrorReport {
  message: string
  /** Where in the app the error was caught. */
  where: string
  page: string
  stack: string | null
}
${once ? `
// The errors reported since the page loaded. An error in a watcher or a render can happen again and
// again; the team needs it once, not a thousand times.
const reported = new Set<string>()
` : ''}
/**
 * For an error no code handled: logs it, and sends it to the API so the team hears of it. Never throws,
 * and does not use api.ts: reporting must work even when that is what broke.
 */
export function reportError(error: unknown, where: string): void {
  console.error(´Unhandled error (§{where}):´, error)
  const report: ErrorReport = {
    message: error instanceof Error ? error.message : String(error),
    where,
    page: window.location.href,
    stack: error instanceof Error ? (error.stack ?? null) : null,
  }${once ? `
  const key = \`\${report.where}: \${report.message}\`
  if (reported.has(key)) {
    return
  }
  reported.add(key)` : ''}
  // keepalive lets the report leave even if the page is being closed.
  fetch('/api/errors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
    keepalive: true,
  })
    .then((response) => {
      if (!response.ok) {
        console.error(´The API refused the error report: §{response.status}.´)
      }
    })
    .catch((sendError: unknown) => {
      console.error('The error report could not be sent:', sendError)
    })
}`;
const ERRORS = await pretty(reportErrorSource(false), 'ts');
const ERRORS_ONCE = await pretty(reportErrorSource(true), 'ts');

// ── Telling staff ──
const PROBLEMS = await pretty(String.raw`import { defineStore } from 'pinia'
import { ref } from 'vue'

/** A problem staff should know about, shown at the top of every page until they dismiss it. */
export const useProblemsStore = defineStore('problems', () => {
  const message = ref<string | null>(null)

  function show(text: string): void {
    message.value = text
  }

  function dismiss(): void {
    message.value = null
  }

  return { message, show, dismiss }
})`, 'ts');

const BANNER = await pretty(String.raw`<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useProblemsStore } from '../stores/problems'

const problems = useProblemsStore()
const { message } = storeToRefs(problems)
</script>

<template>
  <div v-if="message !== null" class="problem" role="alert">
    <p>{{ message }}</p>
    <button type="button" @click="problems.dismiss()">Dismiss</button>
  </div>
</template>

<style scoped>
.problem {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecea;
  color: #a12a21;
}

p {
  margin: 0;
}
</style>`, 'vue');

const APP = await pretty(edit(DAY17.app,
  ["import { RouterView } from 'vue-router'\n", "import { RouterView } from 'vue-router'\nimport ProblemBanner from './components/ProblemBanner.vue'\n"],
  ['  <RouterView />', '  <ProblemBanner />\n  <RouterView />'],
), 'vue');

const mainSource = (outside) => edit(DAY18.main,
  ["import { configureApi } from './api'\nimport App from './App.vue'\n", "import { configureApi } from './api'\nimport App from './App.vue'\nimport { reportError } from './errors'\n"],
  ["import { useSessionStore } from './stores/session'\n", "import { useProblemsStore } from './stores/problems'\nimport { useSessionStore } from './stores/session'\n"],
  ['app.use(pinia)\n', `app.use(pinia)

// An error nobody handled is reported, and staff are told: a page that broke halfway must not look fine.
const problems = useProblemsStore(pinia)

function unhandled(error: unknown, where: string): void {
  reportError(error, where)
  problems.show('Something went wrong. It has been reported; if the page stops working, reload it.')
}

app.config.errorHandler = (error, _instance, info) => {
  unhandled(error, \`Vue: \${info}\`)
}
${outside ? `
// Errors outside any component: a promise nobody waited for, or a script that failed.
window.addEventListener('unhandledrejection', (event) => {
  unhandled(event.reason, 'unhandled promise')
})
window.addEventListener('error', (event) => {
  unhandled(event.error ?? event.message, 'script')
})
` : ''}`],
);
const MAIN_1 = mainSource(false);
const MAIN_2 = mainSource(true);

// ── An error boundary ──
const BOUNDARY = await pretty(js`<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'
import { reportError } from '../errors'

const failed = ref(false)

onErrorCaptured((error, _instance, info) => {
  reportError(error, ´page: §{info}´)
  failed.value = true
  // Handled here: the app's error handler does not get it as well.
  return false
})
</script>

<template>
  <div v-if="failed" class="failed" role="alert">
    <h2>This page could not be shown</h2>
    <p>The problem has been reported. The menu still works, and you can try the page again.</p>
    <button type="button" @click="failed = false">Try again</button>
  </div>
  <slot v-else />
</template>

<style scoped>
.failed {
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
}

h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
</style>`, 'vue');

const LAYOUT = await pretty(edit(DAY20.layout,
  ["import { RouterLink, RouterView, useRouter } from 'vue-router'\nimport AppHeader from '../components/AppHeader.vue'\n", "import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'\nimport AppHeader from '../components/AppHeader.vue'\nimport ErrorBoundary from '../components/ErrorBoundary.vue'\n"],
  ['const router = useRouter()\n', 'const route = useRoute()\nconst router = useRouter()\n'],
  ['    <RouterView />\n', '    <ErrorBoundary :key="route.path">\n      <RouterView />\n    </ErrorBoundary>\n'],
), 'vue');

const MONEY_BUG = String.raw`/** Shows a whole number of cents in a currency, euros unless told otherwise, such as €285.00. */
export function formatCents(cents: number, currency = 'EURO'): string {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(cents / 100)
}`;

export const DAY22 = { handlers: HANDLERS, errors: ERRORS, main: MAIN_2, app: APP, layout: LAYOUT, boundary: BOUNDARY };

export default {
  description: 'Day 22 of Vue for Laravel developers: nothing fails silently. Error reports sent to the API, app.config.errorHandler, errors outside Vue, a problem banner, and an error boundary with onErrorCaptured.',
  practiceTime: '45–60 min',
  goal: 'Every error that no code handles is reported to the API and told to staff, and a page that breaks is replaced by a message while the rest of the app keeps working.',
  intro: [
    'The app handles the failures it expects: a refused change, an API that is down. An error nobody expected, a bug, is another matter. Vue catches it and writes it to the console, and that is all: the page may be half drawn, staff do not know why, and nobody else ever hears of it. Today every such error gets reported, and staff get told.',
  ],
  sections: [
    {
      title: 'A report for every error',
      blocks: [
        {
          title: '1. The mock API takes reports',
          path: 'src/mocks/handlers.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: HANDLERS,
          after: ['No token is needed: an error can happen before anyone signs in.'],
        },
        {
          title: '2. reportError',
          text: ['One function reports an error: it logs it, and sends what the team needs to find it, the message, the stack and the page:'],
          path: 'src/errors.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: ERRORS,
          after: [
            'It calls `fetch` itself, without the token and the 401 handling of `request`. A report sent through the code that may have failed could fail with it, and a report that fails is only logged: reporting an error must never cause another one.',
          ],
        },
      ],
    },
    {
      title: 'The app’s error handler',
      blocks: [
        {
          title: '3. Something to show staff',
          text: ['A small store holds the problem to show, and a banner shows it:'],
          path: 'src/stores/problems.ts',
          project: true,
          noFormat: true,
          defer: true,
          code: PROBLEMS,
        },
        {
          path: 'src/components/ProblemBanner.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BANNER,
        },
        {
          text: ['It sits in `App.vue`, above every page, the sign-in page included:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: APP,
        },
        {
          title: '4. app.config.errorHandler',
          text: [
            'Vue catches errors thrown in a component’s setup, its render, its watchers, its lifecycle hooks and its event handlers, a promise returned by an `@click` handler included. `app.config.errorHandler` is called with each one that no component handled:',
          ],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN_1,
          after: [
            '`info` says where the error was caught. A development build gives a phrase such as `render function`; a production build gives a link to Vue’s error reference instead, such as `https://vuejs.org/error-reference/#runtime-1`, to keep the build small.',
            'Once a handler is set, Vue no longer writes these errors to the console itself: the handler has taken over that job, and `reportError` does it.',
          ],
        },
      ],
    },
    {
      title: 'Errors outside Vue',
      blocks: [
        {
          title: '5. Promises nobody waited for',
          text: [
            'Some code runs outside any component. `void router.replace(…)` in the search’s setter starts a promise and does not wait for it: if it rejects, no component sees it. The browser fires `unhandledrejection` for it, and `error` for a script that throws outside Vue:',
          ],
          path: 'src/main.ts',
          project: true,
          noFormat: true,
          code: MAIN_2,
        },
      ],
    },
    {
      title: 'An error boundary',
      blocks: [
        {
          title: '6. onErrorCaptured',
          text: [
            'A banner is enough for an error in a button. A page whose render throws is worse: it shows nothing, or half of itself. `onErrorCaptured` lets a component catch the errors of every component inside it, the way a `try` block catches the errors of the code inside it.',
            'A component that does this for its slot is an **error boundary**. This one shows a message in place of its content when the content fails:',
          ],
          path: 'src/components/ErrorBoundary.vue',
          project: true,
          noFormat: true,
          defer: true,
          code: BOUNDARY,
          after: [
            'Returning `false` stops the error there: it does not go up to the parents, nor to the app’s error handler, so the boundary reports it itself. “Try again” sets `failed` back to `false`, which builds the slot’s content again.',
          ],
        },
        {
          title: '7. Around every page',
          text: ['The layout puts the boundary around `<RouterView />`. A page that fails leaves the header and the menu working:'],
          path: 'src/layouts/DashboardLayout.vue',
          project: true,
          noFormat: true,
          code: LAYOUT,
          after: [
            '`:key="route.path"` gives each page a boundary of its own. Without it, a page that failed would leave the boundary showing its message on the next page too.',
          ],
        },
        {
          title: '8. Seeing it work',
          text: [
            'To see the boundary at work, here is a mistake the type checker cannot catch. Someone gave `formatCents` a currency, and typed `\'EURO\'` for the default; the currency code is `\'EUR\'`. `Intl.NumberFormat` throws a `RangeError` the first time a price is drawn:',
          ],
          path: 'src/money.ts',
          project: true,
          aside: true,
          code: MONEY_BUG,
          demo: { wrong: true, height: 1100, caption: 'Sign in with staff@example.com and demo-password: the list cannot draw its prices, and the boundary replaces it. Open Guests: it has no prices, and works. With the console open, you see the report the mock API received.' },
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, one handler catches what nothing else did, logs it, and shows a page of its own:'],
    blocks: [
      {
        path: 'bootstrap.php',
        lang: 'php',
        fragment: true,
        code: String.raw`set_exception_handler(function (Throwable $error): void {
    error_log((string) $error);
    http_response_code(500);
    require 'error-page.php';
});`,
        after: [
          'The same job in the same place, with a difference. In PHP an uncaught error ends the request, and the next request starts clean. In the browser the page goes on running after the error, in whatever state it was left: so the handler also tells staff, a boundary takes the broken part off the screen, and the report has to travel to the server, because the error happened on someone else’s computer.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two reference pages and one exercise',
    text: [
      'Read [onErrorCaptured()](https://vuejs.org/api/composition-api-lifecycle#onerrorcaptured) and [app.config.errorHandler](https://vuejs.org/api/application#app-config-errorhandler) in the Vue API reference.',
      '**Exercise.** An error in a watcher can happen every time the watcher runs, and each time `reportError` sends a report. Send each error, the same message from the same place, once per page load.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/errors.ts',
        project: true,
        aside: true,
        noFormat: true,
        code: ERRORS_ONCE,
        after: ['The console still gets every one, for whoever is debugging; the API gets each one once.'],
      },
    ],
  },
  next: 'Tomorrow: thousands of bookings, and keeping the app fast with them.',
};
