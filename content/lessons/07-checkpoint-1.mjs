// Week 1 · Day 7 · Checkpoint: five broken versions of the finished Week 1 app. Each one is shown without
// change marks (they would point at the bug), and its solution, folded, is compared with it.

import { finished } from './06-build-arrivals-board.mjs';

const { sfc } = finished;
const SCRIPT = finished.script();
const TEMPLATE = finished.template();
const STYLE = finished.style;
const app = (script = SCRIPT, template = TEMPLATE) => sfc(script, template, STYLE);

const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`checkpoint: "${from}" is not in the finished app`);
  return text.replace(from, to);
};

const exercise = ({ n, title, report, bug, fix, why, demo }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    {
      path: 'src/App.vue',
      project: true,
      aside: true,
      noDiff: true,
      collapse: true,
      noFormat: true,
      ...bug,
      ...(demo ? { demo: { wrong: true, height: 900, caption: demo } } : {}),
    },
    {
      solution: 'Show the fix',
      path: 'src/App.vue',
      project: true,
      aside: true,
      against: 'previous',
      noFormat: true,
      code: fix,
      after: why,
    },
  ],
});

export default {
  description: 'Day 7 of Vue for Laravel developers, the Week 1 checkpoint: five broken versions of the bookings app to fix and explain, from lost reactivity to side effects in computed values.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: five broken copies of the finished app. Find what is wrong in each, fix it, and say why it broke.',
  intro: [
    'Each version below is the finished Week 1 app with one mistake in it, the kind you will make in your own code. Some are caught by vue-tsc or ESLint, and you get their real report. Two are caught by nothing: the app builds, passes every check, and is wrong. For those you get the app itself, and a description of what goes wrong.',
    'For each one: find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    exercise({
      n: 1,
      title: 'The count that never changes',
      report: ['Type a search: the list gets shorter, but the header still says “6 of 6 bookings”.'],
      bug: { code: app(swap(SCRIPT, '\n\n// The board opens', '\n\nconst shownCount = shown.value.length\n\n// The board opens'), swap(TEMPLATE, '{{ shown.length }} of', '{{ shownCount }} of')) },
      demo: 'Type “sea” in the search. The list changes; the count does not.',
      fix: app(),
      why: [
        '`shown.value.length` is read once, when the component starts, and the number goes into a plain `const`. It is the destructuring trap from [booking details](L#03#the-destructuring-trap) in another form: taking a value out of reactive state gives you a copy that nothing updates.',
        'Read the reactive value where it is used, `shown.length` in the template, or make the count a `computed`.',
      ],
    }),
    exercise({
      n: 2,
      title: 'A guard that does not compile',
      report: ['Someone added a guard to `moveDay`, so that it never runs on an empty day:'],
      bug: { broken: 'types', expect: 'TS2367', code: app(swap(SCRIPT, 'function moveDay(nights: number): void {\n  day.value', "function moveDay(nights: number): void {\n  if (day === '') {\n    return\n  }\n  day.value")) },
      fix: app(swap(SCRIPT, 'function moveDay(nights: number): void {\n  day.value', "function moveDay(nights: number): void {\n  if (day.value === '') {\n    return\n  }\n  day.value")),
      why: [
        'In the script, `day` is the ref, the box; the string is `day.value`. TypeScript sees a `Ref<string>` compared with a string and knows the answer is always false, which is why it calls the comparison unintentional.',
        'With `.value` the guard is correct, and a second line of defence next to `:disabled`: a function that is called from more than one place should not rely on the template to protect it.',
      ],
    }),
    exercise({
      n: 3,
      title: 'A Clear button that never hides',
      report: ['The condition on the Clear button was moved out of the template, into a `computed` with a name. vue-tsc is happy with it; ESLint is not:'],
      bug: { broken: 'lint', expect: 'vue/no-ref-as-operand', code: app(swap(SCRIPT, 'function clearFilters(): void {', "const filtering = computed(() => !!search || status.value !== 'all')\n\nfunction clearFilters(): void {"), swap(TEMPLATE, `<button v-if="search !== '' || status !== 'all'" type="button" @click="clearFilters">\n      Clear\n    </button>`, '<button v-if="filtering" type="button" @click="clearFilters">Clear</button>')) },
      fix: app(swap(SCRIPT, 'function clearFilters(): void {', "const filtering = computed(() => search.value !== '' || status.value !== 'all')\n\nfunction clearFilters(): void {"), swap(TEMPLATE, `<button v-if="search !== '' || status !== 'all'" type="button" @click="clearFilters">\n      Clear\n    </button>`, '<button v-if="filtering" type="button" @click="clearFilters">Clear</button>')),
      why: [
        '`!!search` turns the ref itself into a boolean, and an object is always true, so `filtering` is always true and the button never hides. In the template the same name was the unwrapped string; in the script it is the box, and the box is never empty.',
        'vue-tsc lets it through, because turning any value into a boolean is valid TypeScript. This is the ESLint rule from [the rooms counter](L#02#value-in-the-script-not-in-the-template), and it is why `npm run lint` runs on every commit, not only the type check.',
      ],
    }),
    exercise({
      n: 4,
      title: 'Saving the search',
      report: ['A small refactor of the `watch` line, and the type checker refuses it:'],
      bug: { broken: 'types', expect: 'TS2769', code: app(swap(SCRIPT, 'watch(search, saveSearch)', 'watch(search.value, saveSearch)')) },
      fix: app(),
      why: [
        '`watch` needs something it can watch: a ref, a reactive object, or a function that reads reactive state. `search.value` is a plain string, taken at the moment of the call; there is nothing in it to watch.',
        'Pass the ref itself, `watch(search, saveSearch)`, or a getter, `watch(() => search.value, saveSearch)`. “No overload matches this call” is TypeScript’s way of saying that none of `watch`’s allowed shapes takes a string.',
      ],
    }),
    exercise({
      n: 5,
      title: 'The filter that finds nothing',
      report: ['Choose “Cancelled” in the status filter: “No bookings match the search”, although Lina Okafor’s booking is cancelled. The other filters work.'],
      bug: { code: app(SCRIPT, swap(TEMPLATE, '<option value="cancelled">Cancelled</option>', '<option value="canceled">Cancelled</option>')) },
      demo: 'Choose “Cancelled” in the status filter.',
      fix: app(),
      why: [
        'The option’s value is `canceled`, with one l, so `status` becomes `\'canceled\'`, and no booking has that status. The union type protects the script and the data, but an option’s `value` in the template is a plain string attribute: nothing checks it against `StatusFilter`.',
        'Values written by hand in a template are a weak spot. In Week 2 the options come from a list typed as `StatusFilter[]`, and then the type checker sees them.',
      ],
    }),
  ],
  next: 'Next week: the 200-line component comes apart into small, typed components, starting with a card for one booking.',
};
