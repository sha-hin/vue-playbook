// Week 2 · Day 4 · Focus, click-outside and a theme: onMounted and template refs, a document listener
// added in onMounted and removed in onUnmounted, .self, giving the focus back, and provide / inject with
// a typed InjectionKey.

import { sfc, edit } from '../app/week1.mjs';
import { APP_DAY10, MODAL_DAY10 } from './10-modal-and-table.mjs';

// ── BaseModal, step by step ──
const M = MODAL_DAY10;

const MODAL_FOCUS_SCRIPT = String.raw`import { onMounted, useId, useTemplateRef } from 'vue'

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()
const dialog = useTemplateRef('dialog')

onMounted(() => {
  dialog.value?.focus()
})`;
const DIALOG_OPEN = '    <div class="dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId">';
const DIALOG_REF = String.raw`    <div
      ref="dialog"
      class="dialog"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
    >`;
const MODAL_FOCUS_TEMPLATE = edit(M.template, [DIALOG_OPEN, DIALOG_REF]);
const MODAL_FOCUS_STYLE = edit(M.style, ['.dialog {\n  width: min(100%, 420px);', '.dialog {\n  width: min(100%, 420px);\n  outline: none;']);

const MODAL_ESC_SCRIPT = String.raw`import { onMounted, onUnmounted, useId, useTemplateRef } from 'vue'

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()
const dialog = useTemplateRef('dialog')

function closeOnEscape(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  dialog.value?.focus()
  document.addEventListener('keydown', closeOnEscape)
})

onUnmounted(() => {
  document.removeEventListener('keydown', closeOnEscape)
})`;

const MODAL_FINAL_SCRIPT = String.raw`import { onMounted, onUnmounted, useId, useTemplateRef } from 'vue'

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()
const dialog = useTemplateRef('dialog')

// What had the focus before the dialog opened (the button that opened it), to give the focus back.
let opener: HTMLElement | null = null

function closeOnEscape(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  dialog.value?.focus()
  document.addEventListener('keydown', closeOnEscape)
})

onUnmounted(() => {
  document.removeEventListener('keydown', closeOnEscape)
  opener?.focus()
})`;
const MODAL_FINAL_TEMPLATE = edit(MODAL_FOCUS_TEMPLATE, ['  <div class="backdrop">', '  <div class="backdrop" @click.self="emit(\'close\')">']);

// ── The theme ──
const THEME_TS = String.raw`import type { InjectionKey, Ref } from 'vue'

export type Theme = 'light' | 'dark'

/** What App.vue provides to every component that needs the theme. */
export interface ThemeContext {
  theme: Readonly<Ref<Theme>>
  toggle: () => void
}

export const themeKey: InjectionKey<ThemeContext> = Symbol('theme')`;

const TOGGLE = (guard = true) => String.raw`<script setup lang="ts">
import { inject } from 'vue'
import { themeKey } from '../theme'

const context = inject(themeKey)
${guard ? "if (context === undefined) {\n  throw new Error('ThemeToggle needs the theme: App.vue must provide themeKey.')\n}\nconst { theme, toggle } = context" : 'const { theme, toggle } = context'}
</script>

<template>
  <button type="button" :aria-pressed="theme === 'dark'" @click="toggle">Dark mode</button>
</template>`;

const HEADER = String.raw`<script setup lang="ts">
import ThemeToggle from './ThemeToggle.vue'

defineProps<{
  shown: number
  total: number
}>()
</script>

<template>
  <header>
    <h1>Bookings</h1>
    <p>{{ shown }} of {{ total }} bookings</p>
    <ThemeToggle />
  </header>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 16px;
  padding-bottom: 8px;
}

h1 {
  margin: 0 auto 0 0;
  font-size: 28px;
}

p {
  margin: 0;
  color: var(--muted);
}
</style>`;

const MAIN_CSS = String.raw`:root {
  --ink: #1d2733;
  --muted: #5d6b7a;
  --line: #d9e0e7;
  --paper: #f5f7f9;
  --card: #ffffff;
  --accent: #1f7a55;
  color: var(--ink);
  background: var(--paper);
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}

:root[data-theme='dark'] {
  --ink: #e6ebf1;
  --muted: #98a3b1;
  --line: #2a3441;
  --paper: #0d1218;
  --card: #151c25;
  --accent: #42d392;
  color-scheme: dark;
}

body {
  margin: 0;
}

#app {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px;
}

button,
input,
select {
  font: inherit;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
}

button {
  cursor: pointer;
}

button:hover {
  border-color: var(--accent);
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

button:disabled:hover {
  border-color: var(--line);
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}`;

const OLD_HEADER = String.raw`  <header>
    <h1>{{ appName }}</h1>
    <p>{{ shown.length }} of {{ bookings.length }} bookings</p>
  </header>`;
const THEME_STATE = String.raw`

const theme = ref<Theme>('light')

provide(themeKey, {
  theme: readonly(theme),
  toggle: () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  },
})

// The theme lives on <html>, where main.css reads it: the page outside the app follows too.
watch(
  theme,
  (value) => {
    document.documentElement.dataset.theme = value
  },
  { immediate: true },
)`;

const APP_SCRIPT = edit(APP_DAY10.script,
  ["import { computed, ref, watch } from 'vue'", "import { computed, provide, readonly, ref, watch } from 'vue'"],
  ["import BaseModal from './components/BaseModal.vue'\n", "import AppHeader from './components/AppHeader.vue'\nimport BaseModal from './components/BaseModal.vue'\n"],
  ["import type { StatusFilter } from './types'", "import { themeKey } from './theme'\nimport type { Theme } from './theme'\nimport type { StatusFilter } from './types'"],
  ["const appName = 'Bookings'\n", ''],
  ['watch(search, saveSearch)', 'watch(search, saveSearch)' + THEME_STATE],
);
const APP_TEMPLATE = edit(APP_DAY10.template, [OLD_HEADER, '  <AppHeader :shown="shown.length" :total="bookings.length" />']);
const APP_STYLE = edit(APP_DAY10.style,
  ['header {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  border-bottom: 1px solid var(--line);\n  margin-bottom: 16px;\n}\n\nh1 {\n  margin: 0 0 8px;\n  font-size: 28px;\n}\n\n', ''],
);

export const HEADER_DAY11 = HEADER;
export const APP_DAY11 = { script: APP_SCRIPT, template: APP_TEMPLATE, style: APP_STYLE };
export const MODAL_DAY11 = { script: MODAL_FINAL_SCRIPT, template: MODAL_FINAL_TEMPLATE, style: MODAL_FOCUS_STYLE };
export const MAIN_CSS_DAY11 = MAIN_CSS;

export default {
  description: 'Day 11 of Vue for Laravel developers: lifecycle hooks and template refs to move the focus into a dialog, a keyboard listener added on mount and removed on unmount, closing on a click outside, and a dark theme shared with provide and inject.',
  practiceTime: '45 min',
  goal: 'The dialog behaves like one: it takes the focus when it opens, closes with Escape or a click outside, and gives the focus back. The header gets a dark mode switch, which reaches the theme without any prop.',
  intro: [
    'Some things cannot be said in a template. Putting the keyboard focus somewhere, listening to the whole page, giving the focus back: they need the real elements, at the right moment in a component’s life. Today’s tools are **lifecycle hooks**, functions Vue calls at those moments, and **template refs**, which hand you the element itself.',
  ],
  sections: [
    {
      title: 'The focus goes into the dialog',
      blocks: [
        {
          title: '1. onMounted and a template ref',
          text: [
            'Open the dialog with the keyboard and the focus stays on the card’s button, behind the backdrop: the next Tab moves around the page the user cannot see. The focus belongs in the dialog. `ref="dialog"` names the element, `useTemplateRef(\'dialog\')` gives you a ref that holds it, and `onMounted` runs once the element is on the page:',
          ],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: sfc(MODAL_FOCUS_SCRIPT, MODAL_FOCUS_TEMPLATE, MODAL_FOCUS_STYLE),
          demo: { height: 1450, caption: 'Open the dialog with Tab and Enter on a card’s button: the next Tab lands on the dialog’s own buttons.' },
          after: [
            'In `<script setup>` the element does not exist yet: the template has not rendered. `onMounted` waits for it. Before that, and after the component is gone, the ref holds `null`, which is why the call is `dialog.value?.focus()`. vue-tsc reads the template, so it knows `dialog` is an `HTMLDivElement | null` without being told.',
            '`tabindex="-1"` lets the box take the focus from code without adding it to the Tab order, and `outline: none` hides the ring the box would get: focus rings stay on the buttons, where they mean something.',
          ],
        },
      ],
    },
    {
      title: 'Listening to the whole page',
      blocks: [
        {
          title: '2. Escape closes it',
          text: ['A dialog closes with Escape, wherever the focus is. That means listening on `document`, outside the component, so the listener must be removed when the dialog goes away:'],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: sfc(MODAL_ESC_SCRIPT, MODAL_FOCUS_TEMPLATE, MODAL_FOCUS_STYLE),
          demo: { height: 1450, caption: 'Open the dialog and press Escape.' },
          after: [
            '`onUnmounted` runs when the component is removed, here when `v-if` turns false. Every listener, timer or subscription a component starts on something outside itself must be stopped there. Forget it and each open of the dialog adds one more listener that is never removed, each still calling `emit` on a component that no longer exists.',
            'The dialog only sends `close`; [the modal lesson](L#10#named-slots-and-fallback-content) already wired `@close` in `App.vue`, so Escape closes it with no change there.',
          ],
        },
        {
          title: '3. A click outside, and the focus given back',
          text: ['Two last touches. A click on the backdrop, but not on the box, closes the dialog. And when it closes, the focus goes back to the button that opened it, so a keyboard user does not start again from the top of the page:'],
          path: 'src/components/BaseModal.vue',
          project: true,
          noFormat: true,
          code: sfc(MODAL_FINAL_SCRIPT, MODAL_FINAL_TEMPLATE, MODAL_FOCUS_STYLE),
          demo: { height: 1450, caption: 'Open the dialog, then click the dark area around it.' },
          after: [
            '`.self` is an event modifier: the handler runs only when the click lands on the backdrop itself, not when it bubbles up from the box inside it.',
            '`opener` is a plain `let`, not a ref: nothing on the page shows it, so nothing needs to react to it. `document.activeElement` can be something that cannot take the focus back, so the `instanceof` check keeps only real HTML elements.',
          ],
        },
      ],
    },
    {
      title: 'provide and inject',
      blocks: [
        {
          title: '4. A typed key',
          text: [
            'The dark mode switch goes in the header, and the header becomes a component of its own, with the switch as another component inside it. The theme belongs to `App.vue`, which applies it to the page. Passing it as a prop through the header, which never uses it, only to reach the switch, is the problem `provide` and `inject` solve: a component **provides** a value, and any component below it, at any depth, **injects** it.',
            'The two sides find each other by a key. An `InjectionKey` is a key that carries the type of its value:',
          ],
          path: 'src/theme.ts',
          project: true,
          code: THEME_TS,
          after: [
            'A `Symbol` is a value that is unique: no other key can clash with it, even one with the same description. `Readonly<Ref<Theme>>` lets every component read the theme, and only `toggle` change it, so the theme still has one owner.',
          ],
        },
        {
          title: '5. inject',
          text: ['The switch asks for the theme with the key, and gets it typed:'],
          path: 'src/components/ThemeToggle.vue',
          project: true,
          noFormat: true,
          broken: 'types',
          expect: 'TS2339',
          code: TOGGLE(false),
          after: [
            '`inject` returns `ThemeContext | undefined`: nothing guarantees that a component above provided the key. Used outside `App.vue`, in a test for example, there would be nothing there.',
          ],
        },
        {
          path: 'src/components/ThemeToggle.vue',
          project: true,
          noFormat: true,
          code: TOGGLE(true),
          after: [
            'Throwing is right here: a switch without a theme is a bug in how the app is put together, and the message says exactly which line fixes it. After the check, TypeScript knows `context` is defined. `:aria-pressed` again carries the state for assistive technology.',
          ],
        },
        {
          title: '6. The header',
          text: ['The header takes the two counts as props, and holds the switch. It knows nothing about the theme:'],
          path: 'src/components/AppHeader.vue',
          project: true,
          code: HEADER,
          noFormat: true,
        },
        {
          title: '7. Dark colours',
          text: ['The colours already live in custom properties, so a dark theme is a second set of values, chosen by an attribute on `<html>`:'],
          path: 'src/assets/main.css',
          project: true,
          code: MAIN_CSS,
          after: ['`color-scheme: dark` also tells the browser to draw its own parts dark: scroll bars, the date picker, form controls.'],
        },
        {
          title: '8. provide',
          text: ['`App.vue` owns the theme, provides it, and writes it to `<html>`:'],
          path: 'src/App.vue',
          project: true,
          noFormat: true,
          code: sfc(APP_SCRIPT, APP_TEMPLATE, APP_STYLE),
          demo: { height: 1450, caption: 'Click “Dark mode” in the header.' },
          after: [
            '`provide(themeKey, …)` makes the context available to every component below `App.vue`. `readonly(theme)` gives them a read-only view of the same ref: they see every change, and cannot make one.',
            '`{ immediate: true }` runs the `watch` callback once at the start too, so the page gets its theme before the first change. Note what did not change: `AppHeader` passes nothing to `ThemeToggle`, and the badges, cards and table follow the theme through the CSS properties alone.',
          ],
        },
      ],
    },
  ],
  php: {
    text: [
      'Lifecycle hooks have a loose PHP cousin in constructors and destructors, and `provide` / `inject` in a service container. The second is the more useful comparison:',
    ],
    blocks: [
      {
        path: 'container.php',
        lang: 'php',
        fragment: true,
        code: String.raw`$container->set(ThemeContext::class, $theme);

// Somewhere deep down, without passing it through every layer:
$theme = $container->get(ThemeContext::class);`,
        after: [
          'A typed key, a value registered once and taken anywhere below: that is `provide` and `inject`. The difference is scope. A PHP container is global to the request. A provided value is visible only to the components below the one that provides it, so two parts of a page can provide different values under the same key, and each subtree sees its own.',
        ],
      },
    ],
  },
  practice: {
    summary: 'The Vue tutorial, step 9, three guide pages, and one exercise',
    text: [
      'In [the Vue tutorial](https://vuejs.org/tutorial/), do step 9 (Lifecycle and Template Refs). Then read [Lifecycle Hooks](https://vuejs.org/guide/essentials/lifecycle), [Template Refs](https://vuejs.org/guide/essentials/template-refs) and [Provide / Inject](https://vuejs.org/guide/components/provide-inject) in the guide.',
      '**Exercise.** Remember the theme: read it from `localStorage` when the app starts, and save it on every change. Anything in storage that is not `light` or `dark` counts as `light`.',
    ],
    blocks: [
      {
        solution: true,
        path: 'src/App.vue',
        project: true,
        aside: true,
        noFormat: true,
        code: sfc(
          edit(APP_SCRIPT,
            ["const theme = ref<Theme>('light')", String.raw`const THEME_KEY = 'bookings.theme'

function readSavedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch (error) {
    console.warn('Could not read the saved theme:', error)
    return 'light'
  }
}

const theme = ref<Theme>(readSavedTheme())`],
            ["    document.documentElement.dataset.theme = value\n  },", String.raw`    document.documentElement.dataset.theme = value
    try {
      localStorage.setItem(THEME_KEY, value)
    } catch (error) {
      console.warn('Could not save the theme:', error)
    }
  },`],
          ),
          APP_TEMPLATE,
          APP_STYLE,
        ),
        after: [
          'Comparing with `\'dark\'` and falling back to `\'light\'` turns any stored value, an old one or garbage, into a valid `Theme`. Saving in the same `watch` that applies the theme keeps the two in step.',
        ],
      },
    ],
  },
  next: 'Tomorrow: the logic that keeps growing in `App.vue`, waiting and fetching, moves into composables: functions you can reuse in any component.',
};
