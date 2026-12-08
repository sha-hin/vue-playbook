// The two or three rules each day leaves you with: shown at the end of the lesson, under "Remember".
// Rules, not a summary: what to do next time, in a sentence each.

export default {
  1: ['Start every app with create-vue and the flags you need; add the rest with `npm install` the day you need it.', 'Run `npm run type-check` and `npm run lint` before every commit: vue-tsc reads your templates, not only your scripts.', 'Global styles go in one CSS file imported by `main.ts`; a component’s own styles go in its `<style scoped>`.'],
  2: ['State that changes while the page is open goes in a `ref`; values that never change stay plain `const`s.', '`.value` in the script, never in the template.', 'Write the type, `ref<string | null>(null)`, only when the start value does not show everything the ref will hold.'],
  3: ['Describe your data with an interface, import it with `import type`, and hold objects to it with `const booking: Booking`.', 'Never destructure a reactive object: read `booking.checkOut` where you need it.', 'A value that follows from others is a `computed`, never a second copy kept in step by hand; to change it, change what it is computed from.', 'Money is whole cents in a `number`, formatted only for display.'],
  4: ['A closed set of values is a union of string literals, not a `string`.', 'Every `v-for` gets a `:key` with the record’s id, never its index.', 'Never put `v-if` on the element with `v-for`: filter the list in a `computed` and loop over that.'],
  5: ['Every `<form>` gets `@submit.prevent`, with or without a handler.', 'Use `v-model` for form fields, and a `computed` for anything derived from them.', '`watch` is for side effects only (saving, logging, calling an API); a value derived from another is a `computed`.', 'Code that touches `localStorage` catches its errors: storage is not always there.'],
  6: ['Build a feature from state outwards: the refs it needs, the computed values built on them, then the template.', 'Disable a control that cannot work right now, and still guard the function behind it.'],
  7: ['A quiet type check does not mean a right answer: read reactive values where you use them, keep computed values free of writes, and treat hand-written values in templates as unchecked.'],
};
