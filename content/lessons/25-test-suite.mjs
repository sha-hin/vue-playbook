// Week 4 · Day 4 · A test suite: Vitest set up as create-vue does it, a test of plain functions, a
// component test with Vue Test Utils, a composable tested in an effect scope with fake timers, and a
// store tested with Pinia and a mocked API.

import { edit } from '../app/week1.mjs';
import { pretty } from '../app/pretty.mjs';
import { DAY18 } from './18-shared-state.mjs';

const PACKAGE_JSON = edit(DAY18.pkg,
  ['    "preview": "vite preview",\n', '    "preview": "vite preview",\n    "test:unit": "vitest",\n'],
  ['    "@tsconfig/node24": "^24.0.5",\n', '    "@tsconfig/node24": "^24.0.5",\n    "@types/jsdom": "^30.0.0",\n'],
  ['    "@vitejs/plugin-vue": "^6.0.8",\n', '    "@vitejs/plugin-vue": "^6.0.8",\n    "@vitest/eslint-plugin": "^1.6.27",\n'],
  ['    "@vue/eslint-config-typescript": "^14.9.0",\n', '    "@vue/eslint-config-typescript": "^14.9.0",\n    "@vue/test-utils": "^2.5.0",\n'],
  ['    "jiti": "^2.7.0",\n', '    "jiti": "^2.7.0",\n    "jsdom": "^30.0.1",\n'],
  ['    "vite-plugin-vue-devtools": "^8.2.1",\n', '    "vite-plugin-vue-devtools": "^8.2.1",\n    "vitest": "^4.1.11",\n'],
);

const VITEST_CONFIG = String.raw`import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)`;

const TSCONFIG_VITEST = String.raw`{
  "extends": "./tsconfig.app.json",

  // Override to include only test files and clear exclusions.
  // Application code imported in tests is automatically included via module resolution.
  "include": ["src/**/__tests__/*", "env.d.ts"],
  "exclude": [],

  "compilerOptions": {
    // Vitest runs in a different environment than the application code.
    // Adjust lib and types accordingly.
    // The tests run in Node.js, without the DOM; the language itself is the app's, ES2022.
    "lib": ["ES2022"],
    "types": ["node", "jsdom"],

    // ´vue-tsc --build´ produces a .tsbuildinfo file for incremental type-checking.
    // Specified here to keep it out of the root directory.
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.vitest.tsbuildinfo"
  }
}`.replaceAll('´', '`');

const TSCONFIG = String.raw`{
  "files": [],
  "references": [
    {
      "path": "./tsconfig.node.json"
    },
    {
      "path": "./tsconfig.app.json"
    },
    {
      "path": "./tsconfig.vitest.json"
    }
  ]
}`;

const ESLINT = String.raw`import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

// To allow more languages other than ´ts´ in ´.vue´ files, uncomment the following lines:
// import { configureVueProject } from '@vue/eslint-config-typescript'
// configureVueProject({ scriptLangs: ['ts', 'tsx'] })
// More info at https://github.com/vuejs/eslint-config-typescript/#advanced-setup

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**', 'public/mockServiceWorker.js']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  skipFormatting,
)`.replaceAll('´', '`');

const OXLINT = String.raw`{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["eslint", "typescript", "unicorn", "oxc", "vue", "vitest"],
  "env": {
    "browser": true
  },
  "categories": {
    "correctness": "error"
  }
}`;

// ── The tests ──
const DATES_TEST = await pretty(String.raw`import { describe, expect, it } from 'vitest'
import { addNights, nightsBetween, nightsLabel } from '../dates'

describe('nightsBetween', () => {
  it('counts the nights between two days', () => {
    expect(nightsBetween('2027-01-14', '2027-01-17')).toBe(3)
  })

  it('counts a night across the change to summer time as one night', () => {
    // In most of Europe, the night of 2027-03-27 is an hour shorter.
    expect(nightsBetween('2027-03-27', '2027-03-29')).toBe(2)
  })

  it('refuses a day that is not YYYY-MM-DD', () => {
    expect(() => nightsBetween('17/01/2027', '2027-01-18')).toThrow(
      'Not a YYYY-MM-DD date: 17/01/2027',
    )
  })
})

describe('addNights', () => {
  it('moves into the next month and year', () => {
    expect(addNights('2027-12-30', 3)).toBe('2028-01-02')
  })
})

describe('nightsLabel', () => {
  it('says night for one and nights for more', () => {
    expect(nightsLabel(1)).toBe('1 night')
    expect(nightsLabel(7)).toBe('7 nights')
  })
})`, 'ts');

const CARD_TEST = await pretty(String.raw`import { mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BookingCard from '../components/BookingCard.vue'
import type { Booking } from '../types'

const pending: Booking = {
  id: 1043,
  guest: 'Tom Becker',
  room: 'Sea View 1',
  checkIn: '2027-01-15',
  checkOut: '2027-01-22',
  nightlyRateCents: 14500,
  status: 'pending',
}

// The card links with RouterLink, which needs a router. The stub stands in for it, and keeps the
// link's props for the test to read.
const global = { stubs: { RouterLink: RouterLinkStub } }

describe('BookingCard', () => {
  it('shows the stay and what it costs', () => {
    const wrapper = mount(BookingCard, { props: { booking: pending }, global })

    expect(wrapper.text()).toContain('Tom Becker')
    expect(wrapper.text()).toContain('7 nights · €1,015.00')
    expect(wrapper.text()).toContain('Waiting for the deposit')
  })

  it('asks to cancel with the booking’s id', async () => {
    const wrapper = mount(BookingCard, { props: { booking: pending }, global })

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('cancel')).toEqual([[1043]])
  })

  it('links to the booking’s page', () => {
    const wrapper = mount(BookingCard, { props: { booking: pending }, global })

    expect(wrapper.getComponent(RouterLinkStub).props('to')).toEqual({
      name: 'booking',
      params: { id: 1043 },
    })
  })

  it('offers no cancel button for a cancelled booking', () => {
    const wrapper = mount(BookingCard, {
      props: { booking: { ...pending, status: 'cancelled' } },
      global,
    })

    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain('Cancelled: nothing to pay')
  })
})`, 'ts');

const DEBOUNCE_TEST = await pretty(String.raw`import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { EffectScope, Ref } from 'vue'
import { useDebounce } from '../composables/useDebounce'

// A composable's watchers and cleanups belong to the scope it runs in; outside a component, the test
// makes one, and stops it as a component would be unmounted.
function debounceIn(scope: EffectScope, source: Ref<string>): Readonly<Ref<string>> {
  const debounced = scope.run(() => useDebounce(source, 250))
  if (debounced === undefined) {
    throw new Error('The scope was already stopped.')
  }
  return debounced
}

describe('useDebounce', () => {
  // Fake timers: the test moves the clock itself, instead of waiting for it.
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('follows the source once it has stopped changing for the delay', async () => {
    const scope = effectScope()
    const source = ref('s')
    const debounced = debounceIn(scope, source)

    source.value = 'se'
    await nextTick()
    vi.advanceTimersByTime(100)
    source.value = 'sea'
    await nextTick()
    vi.advanceTimersByTime(249)
    expect(debounced.value).toBe('s')

    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe('sea')
    scope.stop()
  })

  it('drops a waiting value when its scope stops', async () => {
    const scope = effectScope()
    const source = ref('s')
    const debounced = debounceIn(scope, source)

    source.value = 'sea'
    await nextTick()
    scope.stop()
    vi.advanceTimersByTime(250)

    expect(debounced.value).toBe('s')
  })
})`, 'ts');

const STORE_TEST = await pretty(String.raw`import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request } from '../api'
import { useBookingsStore } from '../stores/bookings'
import type { Booking } from '../types'

// Every export of api.ts becomes a spy that still runs the real code, until a test tells \`request\`
// what to answer. No request reaches a network.
vi.mock('../api', { spy: true })

const sara: Booking = {
  id: 1042,
  guest: 'Sara Haddad',
  room: 'Garden 2',
  checkIn: '2027-01-14',
  checkOut: '2027-01-17',
  nightlyRateCents: 9500,
  status: 'confirmed',
}
const tom: Booking = { ...sara, id: 1043, guest: 'Tom Becker', status: 'pending' }

describe('the bookings store', () => {
  // A new Pinia for every test: no store remembers what the last test did to it.
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(request).mockReset()
  })

  it('puts the booking the API saved in place of the old one', async () => {
    const store = useBookingsStore()
    vi.mocked(request).mockResolvedValueOnce([sara, tom])
    await store.load()

    vi.mocked(request).mockResolvedValueOnce({ ...tom, status: 'confirmed' })
    await store.setStatus(1043, 'confirmed')

    expect(store.items.map((booking) => booking.status)).toEqual(['confirmed', 'confirmed'])
    // The other booking is the same object, so the cards that show it are not drawn again.
    expect(store.items[0]).toBe(sara)
  })

  it('keeps the list when loading it again fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const store = useBookingsStore()
    vi.mocked(request).mockResolvedValueOnce([sara, tom])
    await store.load()

    vi.mocked(request).mockRejectedValueOnce(new ApiError(503, 'The server is down.'))
    await store.load()

    expect(store.items).toHaveLength(2)
    expect(store.error).toBe('The server is down.')
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
  })

  it('drops a list that arrives after a sign-out', async () => {
    const store = useBookingsStore()
    let answer: (bookings: Booking[]) => void = () => undefined
    vi.mocked(request).mockReturnValueOnce(
      new Promise<Booking[]>((resolve) => {
        answer = resolve
      }),
    )

    const loading = store.load()
    store.clear()
    answer([sara, tom])
    await loading

    expect(store.items).toEqual([])
    expect(store.loaded).toBe(false)
  })
})`, 'ts');

export const DAY25 = { pkg: PACKAGE_JSON, storeTest: STORE_TEST, debounceTest: DEBOUNCE_TEST, cardTest: CARD_TEST, datesTest: DATES_TEST };

export default {
  description: 'Day 25 of Vue for Laravel developers: a test suite. Vitest as create-vue sets it up, tests for functions, a component with Vue Test Utils, a composable with fake timers, and a Pinia store with a mocked API.',
  practiceTime: '60–75 min',
  goal: 'The app gets a test suite that runs in seconds: the date functions, the booking card, the debounce and the bookings store, with the cases that were hard to get right.',
  intro: [
    'Every check so far has been the type checker, the linter, or you with the app open. They do not see a total that is wrong by one night, or a list that comes back after a sign-out. Today the app gets tests: code that runs the app’s code and checks what it does, in a few seconds, as often as you like.',
  ],
  sections: [
    {
      title: 'Vitest',
      blocks: [
        {
          path: 'terminal',
          lang: 'shell',
          fragment: true,
          code: 'npm install -D vitest @vitest/eslint-plugin jsdom @types/jsdom @vue/test-utils',
        },
        {
          title: '1. What create-vue would have added',
          text: [
            'Creating the app with `--vitest` would have set all of this up; it is added by hand here, the same files and settings. **Vitest** runs the tests, with Vite’s own config, so `.vue` files and imports work as in the app. **jsdom** is a browser’s page written in JavaScript, for components to render into without a browser. **Vue Test Utils** mounts components and reads what they render.',
          ],
          path: 'package.json',
          project: true,
          lang: 'json',
          code: PACKAGE_JSON,
          after: ['`npm run test:unit` runs the tests and keeps watching, again on every save. `npm run test:unit -- --run` runs them once, and `--reporter=verbose` lists every test, as in the reports below.'],
        },
        {
          path: 'vitest.config.ts',
          project: true,
          defer: true,
          code: VITEST_CONFIG,
        },
        {
          text: ['Test files live in `src/__tests__/`. They get a TypeScript config of their own, with the types of Node.js and jsdom, and the app’s config leaves them out. One line differs from what create-vue writes: its `"lib": []` leaves out the newer parts of JavaScript, and `new Error(message, { cause })` in `api.ts` would not type-check in a test that imports it.'],
          path: 'tsconfig.vitest.json',
          project: true,
          lang: 'json',
          defer: true,
          code: TSCONFIG_VITEST,
        },
        {
          path: 'tsconfig.json',
          project: true,
          lang: 'json',
          defer: true,
          code: TSCONFIG,
        },
        {
          text: ['And both linters learn the rules for tests:'],
          path: 'eslint.config.ts',
          project: true,
          defer: true,
          code: ESLINT,
        },
        {
          path: '.oxlintrc.json',
          project: true,
          lang: 'json',
          defer: true,
          code: OXLINT,
        },
      ],
    },
    {
      title: 'Tests',
      blocks: [
        {
          title: '2. Plain functions',
          text: [
            'A test file is `describe` blocks of `it` cases. Each case runs code and states what must be true with `expect(value)`: `.toBe` for the same value, `.toThrow` for code that must throw. The date functions are the first, and the easiest: values in, values out.',
          ],
          path: 'src/__tests__/dates.spec.ts',
          project: true,
          noFormat: true,
          test: true,
          code: DATES_TEST,
          after: [
            'The names read as sentences, `nightsBetween refuses a day that is not YYYY-MM-DD`, because that is what a failing test prints. The summer-time case is the one the dates module was written for: it is worth a test that says so.',
          ],
        },
        {
          title: '3. A component',
          text: [
            '`mount(Component, { props })` renders a component into jsdom and returns a **wrapper**: `text()` is what it shows, `get(selector)` finds an element or fails, `trigger(\'click\')` clicks, and `emitted()` lists the events it sent.',
          ],
          path: 'src/__tests__/BookingCard.spec.ts',
          project: true,
          noFormat: true,
          test: true,
          code: CARD_TEST,
          after: [
            '`trigger` returns a promise that resolves after Vue has updated the page, so `await` it before reading what changed. The tests read the card as staff do, by its text and its button, not by its CSS classes or its inner state: a test that only breaks when the card breaks.',
          ],
        },
        {
          title: '4. A composable',
          text: [
            'A composable runs outside a component in a test. `effectScope()` gives its watchers somewhere to belong, and `scope.stop()` ends them, as unmounting a component would. **Fake timers** replace `setTimeout`: `vi.advanceTimersByTime(250)` moves the clock without waiting.',
          ],
          path: 'src/__tests__/useDebounce.spec.ts',
          project: true,
          noFormat: true,
          test: true,
          code: DEBOUNCE_TEST,
          after: [
            '`await nextTick()` after each change lets the watcher see it. The second case checks the cleanup: a timer still waiting when the page goes away must not fire.',
          ],
        },
        {
          title: '5. A store, with the API mocked',
          text: [
            'A store test needs a Pinia, and must not reach the API. `setActivePinia(createPinia())` gives each test a fresh one. `vi.mock(\'../api\', { spy: true })` turns every export of `api.ts` into a spy: the store’s `request` calls go to it, and `vi.mocked(request).mockResolvedValueOnce(…)` decides the next answer.',
          ],
          path: 'src/__tests__/bookings.spec.ts',
          project: true,
          noFormat: true,
          test: true,
          code: STORE_TEST,
          after: [
            'The last case is the race from [the Week 3 checkpoint](L#21), made by hand: an answer the test holds back with a promise it resolves itself, after the sign-out. Without the `session` check in the store, this test fails; with it, the bug cannot come back unnoticed.',
            '`console.error` is spied on in the second case. The store logs a failure on purpose, and the test checks it did, instead of filling the report with it.',
          ],
        },
      ],
    },
  ],
  php: {
    text: ['In plain PHP, the same test of `nights_between` would use PHPUnit:'],
    blocks: [
      {
        path: 'tests/DatesTest.php',
        lang: 'php',
        fragment: true,
        code: String.raw`use PHPUnit\Framework\TestCase;

final class DatesTest extends TestCase
{
    public function test_it_counts_the_nights_between_two_days(): void
    {
        $this->assertSame(3, nights_between('2027-01-14', '2027-01-17'));
    }
}`,
        after: [
          'The same shape: a case, a call, an assertion. The difference is what is tested. A PHP test calls code that ends with a response; here a test mounts a component that lives on, so it clicks, waits for the update and reads again, and it controls time and the network itself, which a PHP test rarely needs to.',
        ],
      },
    ],
  },
  practice: {
    summary: 'Two guide pages and one exercise',
    text: [
      'Read [Testing](https://vuejs.org/guide/scaling-up/testing) in the Vue guide, and [A Crash Course](https://test-utils.vuejs.org/guide/essentials/a-crash-course) in the Vue Test Utils guide.',
      '**Exercise.** Test `formatCents`: whole euros, cents, and thousands with their separator.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/__tests__/money.spec.ts',
        project: true,
        aside: true,
        noFormat: true,
        code: await pretty(String.raw`import { describe, expect, it } from 'vitest'
import { formatCents } from '../money'

describe('formatCents', () => {
  it('shows whole euros with two decimals', () => {
    expect(formatCents(9500)).toBe('€95.00')
  })

  it('keeps the cents', () => {
    expect(formatCents(14599)).toBe('€145.99')
  })

  it('separates the thousands', () => {
    expect(formatCents(101500)).toBe('€1,015.00')
  })
})`, 'ts'),
        after: ['This test would have caught the currency typo from [the error boundary](L#22) before anyone opened the app.'],
      },
    ],
  },
  next: 'Tomorrow: the production build, environment variables, and the app on a real host.',
};
