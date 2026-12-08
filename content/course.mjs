// The course: 6 weeks, 7 days each, one lesson page per day, all building the same app (a bookings
// dashboard). Days 1–5 teach, Day 6 builds a feature alone, Day 7 is the checkpoint. Weeks 1–5 are Vue
// alone; Laravel joins only in Week 6, with Inertia. A lesson is published when it is in READY and its
// file exists in content/lessons/<slug>.mjs.
//
// n: lesson number (1–42) · week, day: where it sits · title: the feature the day adds
// learn: one line under the heading · tags: the concepts it teaches (search + overview)
// kind: 'learn' | 'build' | 'checkpoint'

export const SETUP = {
  slug: '00-setup',
  title: 'Day 0: Set up your machine',
  learn: 'Node.js, VS Code with the official Vue extension, and Vue DevTools in your browser. 30 minutes.',
  tags: ['Node.js', 'npm', 'Vue (Official)', 'Vue DevTools'],
};

export const WEEKS = [
  { n: 1, title: 'From empty project to a live list', milestone: 'a bookings list with search and filters', blurb: 'A new Vue + TypeScript app, single-file components, reactivity with `ref`, `reactive` and `computed`, lists, conditions, events, `v-model` and `watch`.' },
  { n: 2, title: 'Turning it into components', milestone: 'the list split into typed components and composables', blurb: 'Typed props and emits, `v-model` on your own components, slots, lifecycle hooks, template refs, `provide` / `inject`, and composables.' },
  { n: 3, title: 'Becoming a real SPA', milestone: 'pages, sign-in and forms against an API', blurb: 'A typed API layer, Vue Router with nested routes and guards, Pinia stores, the sign-in flow, and a booking form that shows server validation errors.' },
  { n: 4, title: 'Making it production-ready', milestone: 'a tested, deployed app', blurb: 'Error handling that never fails silently, performance with thousands of rows, `Suspense`, accessibility, tests with Vitest, and the deploy.' },
  { n: 5, title: 'Rendering on the server', milestone: 'public pages rendered on the server', blurb: 'Server-side rendering from first principles: `renderToString`, the Vite SSR build, hydration, state per request, and SEO.' },
  { n: 6, title: 'Moving to Laravel + Inertia', milestone: 'the app on Laravel with Inertia', blurb: 'The same app on a Laravel backend with Inertia v3: pages, shared data, typed routes, forms with Laravel validation, permissions, SSR and the final deploy.' },
];

const L = (n, week, day, slug, title, learn, tags, kind = 'learn') => ({ n, week, day, slug, title, learn, tags, kind });

export const LESSONS = [
  L(1, 1, 1, '01-create-the-app', 'Create the app', 'Scaffold a Vue + TypeScript app with create-vue, see what every file does, and write the first screen.', ['create-vue', 'Vite', 'single-file components', '<script setup>', '{{ }} interpolation', 'vue-tsc', 'scoped styles']),
  L(2, 1, 2, '02-rooms-counter', 'A live rooms counter', 'Why a plain variable does not update the page, and how `ref` makes it reactive.', ['ref', '.value', 'reactivity', 'Ref<T>', 'union types']),
  L(3, 1, 3, '03-booking-details', 'Booking details', 'One booking as a typed reactive object, the destructuring trap, and values computed from others.', ['interface', 'import type', 'reactive', 'destructuring', 'computed']),
  L(4, 1, 4, '04-bookings-list', 'The bookings list', 'Render a list with `v-for` and `:key`, bind attributes and classes, and show parts with `v-if`.', ['literal types', 'v-for', ':key', 'v-bind', ':class', 'v-if', 'v-show']),
  L(5, 1, 5, '05-search-and-filters', 'Search and filters', 'Handle clicks and form submits, bind inputs with `v-model`, and remember the search with `watch`.', ['@click', 'event modifiers', 'v-model', 'watch', 'localStorage']),
  L(6, 1, 6, '06-build-arrivals-board', 'Build the arrivals board', 'Who arrives and who leaves on a chosen day, built with only what this week taught.', ['v-model', 'computed', 'v-for', ':disabled'], 'build'),
  L(7, 1, 7, '07-checkpoint-1', 'Week 1 checkpoint', 'Five broken versions of the app to fix and explain. Pass them all before Week 2.', ['reactivity', 'computed', 'watch'], 'checkpoint'),

  L(8, 2, 1, '08-booking-card', 'A BookingCard component', 'Move a row into its own component and pass it data with typed props.', ['components', 'defineProps', 'props', 'one-way data flow']),
  L(9, 2, 2, '09-card-actions-date-picker', 'Card actions and a date picker', 'Tell the parent what happened with typed emits, and build a component that works with `v-model`.', ['defineEmits', 'emits', 'defineModel', 'v-model on components']),
  L(10, 2, 3, '10-modal-and-table', 'A modal and a table for any content', 'Default, named and scoped slots.', ['slots', 'named slots', 'scoped slots']),
  L(11, 2, 4, '11-focus-and-theme', 'Focus, click-outside and a theme', 'Lifecycle hooks, template refs, and `provide` / `inject` for values the whole tree needs.', ['onMounted', 'onUnmounted', 'useTemplateRef', 'provide', 'inject', 'InjectionKey']),
  L(12, 2, 5, '12-composables', 'useFetch and useDebounce', 'Extract reusable logic into typed composables.', ['composables', 'generics', 'MaybeRefOrGetter', 'toValue']),
  L(13, 2, 6, '13-build-booking-drawer', 'Build the booking drawer', 'A side panel with a booking’s details and actions, made from this week’s components, slots and composables.', ['components', 'slots', 'emits'], 'build'),
  L(14, 2, 7, '14-checkpoint-2', 'Week 2 checkpoint', 'Broken components to fix: mutated props, lost reactivity, leaking listeners, untyped events.', ['props', 'emits', 'lifecycle'], 'checkpoint'),

  L(15, 3, 1, '15-bookings-from-an-api', 'Bookings from an API', 'A mock REST API, a typed fetch wrapper, loading, error and empty states, and cancelled requests.', ['fetch', 'mock API', 'AbortController', 'loading states']),
  L(16, 3, 2, '16-list-and-details-pages', 'The list and details pages', 'Vue Router: routes, params, query strings and `RouterLink`.', ['Vue Router', 'routes', 'route params', 'query strings', 'RouterLink']),
  L(17, 3, 3, '17-layout-and-protected-area', 'A dashboard layout and a protected area', 'Nested routes, lazy-loaded pages and navigation guards.', ['nested routes', 'lazy routes', 'navigation guards', 'beforeEach']),
  L(18, 3, 4, '18-shared-state', 'The signed-in user and shared state', 'Typed Pinia stores for the user and the bookings, and the sign-in flow.', ['Pinia', 'defineStore', 'getters', 'actions', 'storeToRefs', '401']),
  L(19, 3, 5, '19-booking-form', 'The booking form', 'Create and edit bookings, show the server’s validation errors, and stop double submits.', ['forms', 'validation errors', '422', 'Partial', 'Pick']),
  L(20, 3, 6, '20-build-guests-pages', 'Build the guests pages', 'A guests list and a guest page with their bookings: routes, a store and the API, put together alone.', ['Vue Router', 'Pinia', 'fetch'], 'build'),
  L(21, 3, 7, '21-checkpoint-3', 'Week 3 checkpoint', 'Stop the API mid-request, sign out on another tab, send a form twice: the app must stay correct.', ['failure handling', 'race conditions'], 'checkpoint'),

  L(22, 4, 1, '22-no-silent-failures', 'Nothing fails silently', 'Error boundaries with `onErrorCaptured`, and one global error handler.', ['onErrorCaptured', 'app.config.errorHandler', 'error handling']),
  L(23, 4, 2, '23-thousands-of-bookings', 'Thousands of bookings, smoothly', '`shallowRef`, `v-memo`, `KeepAlive`, async components and bundle analysis.', ['shallowRef', 'v-memo', 'KeepAlive', 'defineAsyncComponent', 'bundle size']),
  L(24, 4, 3, '24-async-pages-accessible-forms', 'Async pages and accessible forms', '`Suspense` and async setup, focus on route change, and forms everyone can use.', ['Suspense', 'async setup', 'accessibility', 'focus management']),
  L(25, 4, 4, '25-test-suite', 'A test suite', 'Test components, composables and stores with Vitest and Vue Test Utils.', ['Vitest', 'Vue Test Utils', 'mount', 'testing composables', 'testing Pinia']),
  L(26, 4, 5, '26-deploy-the-spa', 'Deploy the SPA', 'Environment variables, the production build, static hosting and the SPA fallback.', ['import.meta.env', 'vite build', 'static hosting', 'SPA fallback']),
  L(27, 4, 6, '27-build-occupancy-report', 'Build the occupancy report', 'A year of bookings as a report: fast, tested, accessible and deployed.', ['performance', 'Vitest', 'accessibility'], 'build'),
  L(28, 4, 7, '28-checkpoint-4', 'Week 4 checkpoint', 'A test you have never seen fail proves nothing: break the app on purpose and watch the suite catch it.', ['testing', 'error handling'], 'checkpoint'),

  L(29, 5, 1, '29-server-rendered-pages', 'Public pages rendered on the server', 'CSR, SSR and SSG, and a first server-rendered page with `createSSRApp` and `renderToString`.', ['SSR', 'createSSRApp', 'renderToString', 'CSR vs SSR']),
  L(30, 5, 2, '30-vite-ssr-build', 'The Vite SSR build', 'Client and server entries, SSR in development, and the production build.', ['Vite SSR', 'entry-server', 'entry-client', 'ssrLoadModule']),
  L(31, 5, 3, '31-hydration', 'Hydration and browser-only code', 'How hydration works, fixing mismatches, and code that must only run in the browser.', ['hydration', 'hydration mismatch', 'browser-only code']),
  L(32, 5, 4, '32-state-per-request', 'Router and store on the server', 'A fresh app for every request, and passing its state to the browser.', ['app per request', 'state serialization', 'router on the server', 'Pinia SSR']),
  L(33, 5, 5, '33-seo', 'SEO for the public pages', 'Titles and meta tags per page, and where Nuxt fits.', ['head management', 'meta tags', 'SEO', 'Nuxt']),
  L(34, 5, 6, '34-build-public-room-pages', 'Build the public room pages', 'Server-rendered room pages with their own titles, hydrated without a single mismatch.', ['SSR', 'hydration', 'SEO'], 'build'),
  L(35, 5, 7, '35-checkpoint-5', 'Week 5 checkpoint', 'Two requests at once must never see each other’s data, and the console stays free of hydration warnings.', ['state per request', 'hydration'], 'checkpoint'),

  L(36, 6, 1, '36-laravel-and-inertia', 'The app on Laravel with Inertia', 'How Inertia works, the Laravel Vue starter kit, pages and persistent layouts.', ['Inertia', 'createInertiaApp', 'Inertia::render', 'persistent layouts']),
  L(37, 6, 2, '37-navigation-and-shared-data', 'Navigation, shared data and typed routes', '`<Link>` and the router, prefetching, `HandleInertiaRequests`, and Wayfinder.', ['Link', 'router.visit', 'prefetching', 'HandleInertiaRequests', 'Wayfinder']),
  L(38, 6, 3, '38-forms-and-data-loading', 'Forms and data loading', 'Forms with Laravel validation, partial reloads, deferred and merge props, polling.', ['useForm', 'Form component', 'partial reloads', 'deferred props', 'polling']),
  L(39, 6, 4, '39-optimistic-updates-and-permissions', 'Optimistic updates and permissions', 'Inertia v3’s optimistic updates and `useHttp`, and roles from Laravel policies.', ['optimistic updates', 'useHttp', 'policies', 'authorization']),
  L(40, 6, 5, '40-ssr-tests-and-deploy', 'SSR, tests and the final deploy', 'Inertia SSR, Pest and Vitest tests, and deploying the app.', ['Inertia SSR', 'assertInertia', 'deployment', 'asset versioning']),
  L(41, 6, 6, '41-build-guests-on-inertia', 'Build the guests area on Inertia', 'Week 3’s guests pages again, on Laravel: controllers, policies and Inertia pages instead of an API and a router.', ['Inertia', 'policies', 'useForm'], 'build'),
  L(42, 6, 7, '42-checkpoint-6', 'Week 6 checkpoint', 'Tests through the whole Laravel stack, and when to pick Inertia, an API with a SPA, or Blade.', ['assertInertia', 'architecture'], 'checkpoint'),
];

// Published lessons. Everything else shows as "Soon" on the overview.
const READY = new Set(Array.from({ length: 23 }, (_, i) => i + 1));
for (const l of LESSONS) l.ready = READY.has(l.n);

export const weekOf = lesson => WEEKS.find(w => w.n === lesson.week);
