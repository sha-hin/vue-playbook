// Week 2 · Day 7 · Checkpoint: five broken versions of this week's components. Each one is shown folded
// and without change marks (they would point at the bug), and its solution, folded, is compared with it.

import { sfc, edit } from '../app/week1.mjs';
import { PICKER_DAY9 } from './09-card-actions-date-picker.mjs';
import { WEEK2 } from './13-build-booking-drawer.mjs';

const { app, card, drawer } = WEEK2;
const APP = sfc(app.script, app.template, app.style);
const CARD = sfc(card.script, card.template, card.style);
const DRAWER = sfc(drawer.script, drawer.template, drawer.style);

const exercise = ({ n, title, report, path, bug, fix, why, demo }) => ({
  title: `${n}. ${title}`,
  text: report,
  blocks: [
    { path, project: true, aside: true, noDiff: true, collapse: true, noFormat: true, ...bug, ...(demo ? { demo: { wrong: true, height: 1450, caption: demo } } : {}) },
    { solution: 'Show the fix', path, project: true, aside: true, against: 'previous', noFormat: true, code: fix, after: why },
  ],
});

export default {
  description: 'Day 14 of Vue for Laravel developers, the Week 2 checkpoint: five broken versions of the bookings app’s components, from a v-model that never reaches the parent to an event nobody listens to.',
  practiceTime: '45–60 min',
  goal: 'No new feature today: five broken copies of this week’s components. Find what is wrong in each, fix it, and say why it broke.',
  intro: [
    'Each version below is the app as it stands after the drawer, with one mistake in one file, the kind that comes with components. Four are caught by vue-tsc or ESLint, one of them only by luck, and you get their real report. One is caught by nothing, and you get the broken app to try.',
    'For each one: find the mistake, fix it in your copy of the app, and put the reason in one sentence. Then open the fix.',
  ],
  sections: [
    exercise({
      n: 1,
      title: 'A day picker that only moves itself',
      report: ['Click Next on the board: the date in the picker changes, but the arrivals and departures stay on 2027-01-17.'],
      path: 'src/components/DayPicker.vue',
      bug: {
        code: edit(PICKER_DAY9,
          ["import { addNights } from '../dates'\n\nconst day = defineModel<string>({ required: true })", "import { ref } from 'vue'\nimport { addNights } from '../dates'\n\nconst model = defineModel<string>({ required: true })\nconst day = ref(model.value)"],
        ),
      },
      demo: 'Click Next twice on the board. The picker says 2027-01-19; the lists do not follow.',
      fix: PICKER_DAY9,
      why: [
        '`ref(model.value)` copies the parent’s day once, into a ref of the picker’s own. From then on the buttons and the input change the copy, and nothing goes up to the parent. It is the copy-out-of-reactive-state mistake again, one level higher.',
        'Use the model ref itself: writing to what `defineModel` returns is what sends the change to the parent.',
      ],
    }),
    exercise({
      n: 2,
      title: 'A drawer that confirms the deposit itself',
      report: ['Someone wanted fewer events, and made “Deposit received” change the booking directly. vue-tsc accepts it; ESLint does not:'],
      path: 'src/components/BookingDrawer.vue',
      bug: {
        broken: 'lint',
        expect: 'vue/no-mutating-props',
        code: sfc(
          edit(drawer.script, ['useDialog(panel, () => emit(\'close\'))', "useDialog(panel, () => emit('close'))\n\nfunction confirmDeposit(): void {\n  props.booking.status = 'confirmed'\n}"]),
          edit(drawer.template, ["        <button\n          v-if=\"booking.status === 'pending'\"\n          type=\"button\"\n          @click=\"emit('confirmDeposit', booking.id)\"\n        >", '        <button v-if="booking.status === \'pending\'" type="button" @click="confirmDeposit">']),
          drawer.style,
        ),
      },
      fix: DRAWER,
      why: [
        'The booking belongs to `App.vue`’s list; the drawer only got it as a prop. Changing it from inside the drawer works today and hides where changes come from tomorrow, when the change must also be sent to a server and can fail.',
        'Send the event, and let the owner change its own data: that is the one place to add the server call later.',
      ],
    }),
    exercise({
      n: 3,
      title: 'A button that sends the wrong event',
      report: ['The Details button was given a shorter event name:'],
      path: 'src/components/BookingCard.vue',
      bug: { broken: 'types', expect: 'TS2769', code: edit(CARD, ["@click=\"emit('details', booking.id)\"", "@click=\"emit('open', booking.id)\""]) },
      fix: CARD,
      why: [
        '`defineEmits` lists the only events the card can send, and `open` is not one of them. TypeScript tries each declared event in turn, and each one fails, which is why it reports every overload.',
        'Rename it in `defineEmits` and in the parent’s `@open` together, or keep the name. The declaration is the card’s public contract.',
      ],
    }),
    exercise({
      n: 4,
      title: 'Deposit received, and nothing happens',
      report: ['Open Tom Becker’s details and click “Deposit received”: the booking stays pending, and the console says nothing. vue-tsc passes too. ESLint has a clue, though it is not where the bug is:'],
      path: 'src/App.vue',
      bug: { broken: 'lint', expect: '@typescript-eslint/no-unused-vars', code: edit(APP, ['    @cancel="cancelFromDrawer"\n    @confirm-deposit="confirmDeposit"\n', '    @cancel="cancelFromDrawer"\n']) },
      demo: 'Open Tom Becker’s details and click “Deposit received”.',
      fix: APP,
      why: [
        'The drawer sends `confirmDeposit`, and nobody listens: the listener was lost from `App.vue`. An event without a listener is not an error, by design: most events are optional, and a parent listens to the ones it cares about. So vue-tsc cannot help.',
        'ESLint only noticed because `confirmDeposit` is now unused. Had the function been used somewhere else too, nothing at all would have caught this; the protection that always works is a test that clicks the button and checks the status, which Week 4 writes.',
      ],
    }),
    exercise({
      n: 5,
      title: 'The focus that never arrives',
      report: ['The drawer’s template ref was renamed in one place:'],
      path: 'src/components/BookingDrawer.vue',
      bug: { broken: 'types', expect: 'TS2339', code: edit(DRAWER, ["const panel = useTemplateRef('panel')", "const panel = useTemplateRef('dialog')"]) },
      fix: DRAWER,
      why: [
        '`useTemplateRef(\'dialog\')` looks for `ref="dialog"` in the template, and the template still says `ref="panel"`. vue-tsc reads both, and its message lists the refs that do exist: `{ panel: HTMLElement }`.',
        'Without the type checker the ref would stay `null`, `focus()` would never run, and the drawer would open with the focus left behind it, a bug only a keyboard user would notice.',
      ],
    }),
  ],
  next: 'Next week: the app talks to a server. A mock API, pages with Vue Router, and the signed-in user.',
};
