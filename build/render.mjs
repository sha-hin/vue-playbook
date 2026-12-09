// Shared HTML renderers used by build.mjs: escaping, inline text, syntax colours (Vue single-file
// components, TypeScript, CSS, HTML, PHP, vue-tsc and ESLint output, and more), file diffs and the small
// box-and-arrow drawings.

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Inline text: `code`, **bold**, [links](url). Everything else is escaped.
// [text](L#05) links to lesson 5, [text](L#05#anchor) to a section of it; [text](S#anchor) to the setup page.
const lessonHref = url => {
  if (url.startsWith('S#')) return `../00-setup/#${url.slice(2)}`;
  if (url.startsWith('L#')) {
    const [n, anchor] = url.slice(2).split('#');
    const slug = LESSON_SLUGS[Number(n)];
    if (!slug) throw new Error(`Link to unknown lesson ${url}`);
    return `../${slug}/${anchor ? `#${anchor}` : ''}`;
  }
  return url;
};
const LESSON_SLUGS = {};
export const registerLessons = list => { for (const l of list) LESSON_SLUGS[l.n] = l.slug; };

export const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => `<a href="${lessonHref(url)}">${text}</a>`);

export const paras = list => (list || []).map(p => `<p>${inline(p)}</p>`).join('');

// ── PHP syntax colours. Returns one HTML string per source line. ──
const KW = new Set('abstract and as break case catch class clone const continue declare default do echo else elseif enum extends final finally fn for foreach function if implements instanceof interface match namespace new or private protected public readonly require return static switch throw trait try use var while yield'.split(' '));
const LIT = new Set(['true', 'false', 'null', 'TRUE', 'FALSE', 'NULL']);
const TYPES = new Set('array bool callable float int iterable mixed never object string void self parent'.split(' '));

export function highlightLines(src) {
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#(?!\[)[^\n]*)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|(\$[A-Za-z_]\w*)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  const out = [];
  let last = 0, m;
  const push = (text, cls) => { if (text) out.push([text, cls]); };
  while ((m = re.exec(src))) {
    push(src.slice(last, m.index), '');
    last = re.lastIndex;
    const [t, com, str, v, num, word] = m;
    if (com) push(t, 'c');
    else if (str) push(t, 's');
    else if (v) push(t, v === '$this' ? 'k' : 'v');
    else if (num) push(t, 'n');
    else if (word) {
      const before = src.slice(Math.max(0, m.index - 2), m.index);
      const after = /^\s*\(/.test(src.slice(last));
      if (before === '->') push(t, after ? 'f' : '');
      else if (KW.has(t.toLowerCase()) && !before.endsWith(':')) push(t, 'k');
      else if (LIT.has(t) || TYPES.has(t)) push(t, 'k');
      else if (after) push(t, 'f');
      else if (/^[A-Z]/.test(t)) push(t, 't');
      else push(t, '');
    }
  }
  push(src.slice(last), '');

  const lines = [''];
  for (const [text, cls] of out) {
    text.split('\n').forEach((piece, i) => {
      if (i > 0) lines.push('');
      if (piece) lines[lines.length - 1] += cls ? `<span class="${cls}">${esc(piece)}</span>` : esc(piece);
    });
  }
  return lines;
}

// ── Other languages: one combined regex per language. Each rule is [pattern, class];
// patterns use only non-capturing groups, so the matching rule is the group that matched.
const TS_RULES = [
  [String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`, 'c'],
  [String.raw`'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|` + '`(?:\\\\.|[^`\\\\])*`', 's'],
  [String.raw`\b(?:import|from|export|default|const|let|var|function|return|if|else|for|of|in|while|do|switch|case|break|continue|new|class|extends|implements|interface|type|enum|readonly|public|private|protected|as|satisfies|keyof|typeof|instanceof|async|await|try|catch|finally|throw|void|delete|this|true|false|null|undefined)\b`, 'k'],
  [String.raw`\b(?:string|number|boolean|bigint|symbol|object|unknown|never|any)\b`, 'k'],
  [String.raw`\b\d[\d_]*(?:\.\d+)?\b`, 'n'],
  [String.raw`\b[A-Z]\w*\b`, 't'],
  [String.raw`\b[A-Za-z_$][\w$]*(?=\s*(?:<[^>()\n]*>)?\()`, 'f'],
];
const CSS_RULES = [
  [String.raw`\/\*[\s\S]*?\*\/`, 'c'],
  [String.raw`'[^'\n]*'|"[^"\n]*"`, 's'],
  [String.raw`@[\w-]+`, 'k'],
  [String.raw`(?<=^|[{;]\s*)[\w-]+(?=\s*:[^\n{]*[;}]|\s*:[^\n{]*$)`, 't'],
  [String.raw`#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|fr|s|ms|deg)?\b`, 'n'],
  [String.raw`\b[\w-]+(?=\()`, 'f'],
];
const HTML_RULES = [
  [String.raw`<!--[\s\S]*?-->`, 'c'],
  [String.raw`\{\{[^}\n]*\}\}`, 'v'],                                         // {{ interpolation }}
  [String.raw`<\/?[\w-]+|\/?>`, 'k'],
  [String.raw`(?<=\s)(?:v-[\w-]+(?::[\w-]+)?|[:@#][\w.-]+)(?:\.[\w-]+)*(?==|\s|>|\/)`, 'f'],   // directives: v-if, :class, @click.prevent
  [String.raw`(?<==)"[^"]*"|(?<==)'[^']*'`, 's'],                                  // attribute values only: an apostrophe in text is text
  [String.raw`(?<=<[\w-]+(?:\s+[^<>]*?)?\s)[\w-]+(?==|\s|>|\/)`, 'v'],            // plain attributes, inside a tag
];

const LANGS = {
  ts: TS_RULES,
  css: CSS_RULES,
  html: HTML_RULES,
  // vue-tsc --pretty, without its colours: the location, the error and its code, the code frame.
  tsc: [
    [String.raw`^[\w./-]+\.(?:vue|ts):\d+:\d+`, 'c'],
    [String.raw`(?<= - )error(?= TS\d+)`, 'e'],
    [String.raw`\bTS\d{4,5}\b`, 'w'],
    [String.raw`^\d+(?= )|^ (?= )`, 'c'],
    [String.raw`~+$`, 'e'],
    [String.raw`^Found \d+ errors?[^\n]*`, 'e'],
  ],
  // ESLint's stylish report: the file, then line:col, severity, message and the rule's name.
  eslint: [
    [String.raw`^\S+\.(?:vue|ts)$`, 't'],
    [String.raw`^\s+\d+:\d+`, 'c'],
    [String.raw`(?<=\d+:\d+\s+)error\b`, 'e'],
    [String.raw`(?<=\d+:\d+\s+)warning\b`, 'w'],
    [String.raw`(?<=\s)(?:@[\w-]+\/)?[\w-]+\/[\w-]+$`, 'w'],
    [String.raw`^✖[^\n]*`, 'e'],
  ],
  // What vite and npm print in the terminal.
  vite: [
    [String.raw`^> [^\n]*`, 'c'],
    [String.raw`\bVITE v[\d.]+`, 'g'],
    [String.raw`ready in \d+ ms|✓[^\n]*`, 'g'],
    [String.raw`➜`, 'g'],
    [String.raw`https?:\/\/[^\s]+`, 'v'],
  ],
  // php artisan test (Pest), without colours.
  pest: [
    [String.raw`^\s*(?:✓|PASS)[^\n]*`, 'g'],
    [String.raw`^\s*(?:⨯|✗|FAIL|FAILED)[^\n]*`, 'e'],
    [String.raw`^\s*(?:Tests|Duration):[^\n]*`, 'c'],
    [String.raw`\b\d+ failed\b`, 'e'],
    [String.raw`\b\d+ passed\b`, 'g'],
  ],
  // vitest run, without colours: passed and failed files and tests, the summary.
  vitest: [
    [String.raw`^ ✓[^\n]*`, 'g'],
    [String.raw`^ (?:❯|×|✗)[^\n]*|^ FAIL [^\n]*`, 'e'],
    [String.raw`^\s+(?:Test Files|Tests)\s+[^\n]*`, 'c'],
    [String.raw`\b\d+ failed\b`, 'e'],
    [String.raw`\b\d+ passed\b`, 'g'],
    [String.raw`(?:AssertionError|Error):[^\n]*`, 'e'],
  ],
  // curl -i output: the status line, headers, then the body.
  http: [
    [String.raw`^HTTP\/[\d.]+ [23]\d\d[^\n]*`, 'g'],
    [String.raw`^HTTP\/[\d.]+ [45]\d\d[^\n]*`, 'e'],
    [String.raw`^[\w-]+(?=: )`, 't'],
    [String.raw`"(?:\\.|[^"\\])*"`, 's'],
  ],
  text: [],
  yaml: [
    [String.raw`(?:^|(?<=\s))#[^\n]*`, 'c'],
    [String.raw`'[^'\n]*'|"[^"\n]*"`, 's'],
    [String.raw`^[ \t]*(?:- )?[\w.-]+(?=:(?:\s|$))`, 't'],
    [String.raw`(?<=:\s*|[\[,]\s*|- )(?:true|false|null|yes|no)\b`, 'k'],
    [String.raw`\b\d+(?:\.\d+)?\b`, 'n'],
  ],
  dockerfile: [
    [String.raw`^\s*#[^\n]*`, 'c'],
    [String.raw`^(?:FROM|RUN|COPY|ADD|WORKDIR|ENV|ARG|EXPOSE|CMD|ENTRYPOINT|USER|LABEL|VOLUME|HEALTHCHECK)\b`, 'k'],
    [String.raw`'[^'\n]*'|"[^"\n]*"`, 's'],
    [String.raw`(?<=\s)--?[\w-]+(?:=[^\s]+)?`, 'v'],
    [String.raw`(?<=^|&&\s|RUN\s|\|\s)\s*(?:apt-get|docker-php-ext-install|docker-php-ext-enable|pecl|composer|php)\b`, 'f'],
  ],
  shell: [
    [String.raw`(?:^|(?<=\s))#[^\n]*`, 'c'],
    [String.raw`'[^'\n]*'|"[^"\n]*"`, 's'],
    [String.raw`^\s*(?:\S+)`, 'f'],
    [String.raw`(?<=\s)--?[\w-]+(?:=[^\s]+)?`, 'v'],
  ],
  env: [
    [String.raw`(?:^|(?<=\s))#[^\n]*`, 'c'],
    [String.raw`^[A-Z0-9_]+(?==)`, 't'],
    [String.raw`(?<==)\d+(?=\s|$)`, 'n'],
    [String.raw`(?<==)[^\s#]+`, 's'],
  ],
  xml: [
    [String.raw`<!--[\s\S]*?-->`, 'c'],
    [String.raw`</?[\w:-]+|/?>`, 'k'],
    [String.raw`"[^"]*"`, 's'],
    [String.raw`(?<=\s)[\w:-]+(?==)`, 'v'],
  ],
  sql: [
    [String.raw`--[^\n]*`, 'c'],
    [String.raw`'[^'\n]*'`, 's'],
    [String.raw`\b(?:CREATE|DATABASE|TABLE|IF|NOT|EXISTS|SELECT|FROM|WHERE|AND|OR|INSERT|INTO|VALUES|UPDATE|SET|DELETE|GRANT|ON|TO|EXPLAIN|INDEX|ORDER|BY|LIMIT|IN)\b`, 'k'],
    [String.raw`\b\d+\b`, 'n'],
  ],
  json: [
    [String.raw`"(?:\\.|[^"\\])*"(?=\s*:)`, 't'],
    [String.raw`"(?:\\.|[^"\\])*"`, 's'],
    [String.raw`\b(?:true|false|null)\b`, 'k'],
    [String.raw`-?\b\d+(?:\.\d+)?\b`, 'n'],
  ],
  js: TS_RULES,
  // iCalendar (RFC 5545): BEGIN/END as keywords, property names as types, parameters as variables.
  ics: [
    [String.raw`^(?:BEGIN|END)(?=:)`, 'k'],
    [String.raw`^[A-Z][A-Z-]*(?=[;:])`, 't'],
    [String.raw`(?<=;)[A-Z-]+=[^:;\n]+`, 'v'],
  ],
  // A directory tree: the drawing characters muted, folder names as types, (notes) as comments.
  tree: [
    [String.raw`[│├└─]+`, 'c'],
    [String.raw`[\w.-]+/`, 't'],
    [String.raw`\([^)\n]*\)`, 'c'],
  ],
};
const LANG_RE = Object.fromEntries(Object.entries(LANGS).filter(([, rules]) => rules.length).map(([k, rules]) => [k, new RegExp(rules.map(([p]) => `(${p})`).join('|'), 'gm')]));

function highlightOther(src, lang) {
  const re = LANG_RE[lang], rules = LANGS[lang];
  if (!re) return esc(src);
  let html = '', last = 0, m;
  re.lastIndex = 0;
  while ((m = re.exec(src))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const i = m.slice(1).findIndex(g => g !== undefined);
    html += esc(src.slice(last, m.index)) + `<span class="${rules[i][1]}">${esc(m[0])}</span>`;
    last = re.lastIndex;
  }
  return html + esc(src.slice(last));
}

// A Vue single-file component: the template and the rest as HTML, the <script> as TypeScript, the
// <style> as CSS.
function highlightVue(src) {
  const re = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)|(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g;
  let html = '', last = 0, m;
  while ((m = re.exec(src))) {
    html += highlightOther(src.slice(last, m.index), 'html');
    html += m[1] !== undefined
      ? highlightOther(m[1], 'html') + highlightOther(m[2], 'ts') + highlightOther(m[3], 'html')
      : highlightOther(m[4], 'html') + highlightOther(m[5], 'css') + highlightOther(m[6], 'html');
    last = re.lastIndex;
  }
  return html + highlightOther(src.slice(last), 'html');
}

// A token that spans lines (a long comment) is closed at each line end and opened again on the next
// line, so every line of the result stands alone: the diff view splits the HTML into lines.
function perLine(html) {
  let open = null;
  return html.split('\n').map(line => {
    const start = open ? `<span class="${open}">` : '';
    for (const t of line.matchAll(/<span class="([^"]+)">|<\/span>/g)) open = t[1] || null;
    return start + line + (open ? '</span>' : '');
  }).join('\n');
}

// lang: 'vue', 'php' or one of LANGS. An unknown lang is a build error, never silent plain text.
export const codeHtml = (src, lang = 'text') => {
  if (lang === 'php') return highlightLines(src).join('\n');
  if (lang === 'vue') return perLine(highlightVue(src));
  if (!LANGS[lang]) throw new Error(`No highlighter for lang "${lang}"`);
  return perLine(highlightOther(src, lang));
};

// ── Line diff (longest common subsequence; files here are small) ──
function diffLines(a, b) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push(['=', i, j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { ops.push(['-', i, null]); i++; }
    else { ops.push(['+', null, j]); j++; }
  }
  while (i < n) ops.push(['-', i++, null]);
  while (j < m) ops.push(['+', null, j++]);
  return groupChanges(ops, a);
}

// Readability pass: a blank line or a lone brace that "matches" between two changes splits one
// logical change into confusing fragments. Treat such short trivial matches as changed, then show
// each changed block as all removed lines followed by all added lines.
const TRIVIAL = new Set(['', '{', '}', '};', ');', '];', ')', ']', '),']);
function groupChanges(ops, a) {
  const out = ops.map(o => o.slice());
  for (let k = 0; k < out.length; k++) {
    if (out[k][0] !== '=') continue;
    let end = k;
    while (end < out.length && out[end][0] === '=') end++;
    const run = out.slice(k, end);
    const between = k > 0 && end < out.length && out[k - 1][0] !== '=' && out[end][0] !== '=';
    if (between && run.length <= 2 && run.every(o => TRIVIAL.has(a[o[1]].trim()))) {
      for (let r = k; r < end; r++) out[r] = ['~', out[r][1], out[r][2]];
    }
    k = end - 1;
  }
  const result = [];
  let dels = [], adds = [];
  const flush = () => { result.push(...dels, ...adds); dels = []; adds = []; };
  for (const o of out) {
    if (o[0] === '=') { flush(); result.push(o); continue; }
    if (o[0] === '-' || o[0] === '~') { if (o[1] !== null) dels.push(['-', o[1], null]); }
    if (o[0] === '+' || o[0] === '~') { if (o[2] !== null) adds.push(['+', null, o[2]]); }
  }
  flush();
  return result;
}

// A complete file shown again after a change: every line of the new file, the added ones marked,
// the removed ones shown struck through in place (they are not part of the copied file).
export function changedFileHtml(oldSrc, newSrc, lang) {
  const a = oldSrc.replace(/\n$/, '').split('\n'), b = newSrc.replace(/\n$/, '').split('\n');
  const ah = codeHtml(oldSrc.replace(/\n$/, ''), lang).split('\n'), bh = codeHtml(newSrc.replace(/\n$/, ''), lang).split('\n');
  let added = 0, removed = 0;
  const lines = diffLines(a, b).map(o => {
    if (o[0] === '=') return { same: true, html: `<span class="ln">${bh[o[2]] || ' '}</span>` };
    if (o[0] === '+') { added++; return { same: false, html: `<span class="ln add">${bh[o[2]] || ' '}</span>` }; }
    removed++; return { same: false, html: `<span class="ln del">${ah[o[1]] || ' '}</span>` };
  });
  // Long runs of unchanged lines are folded, keeping a few lines of context around each change:
  // the change stays in view, the whole file is one click away, and Copy still copies the complete file.
  const CONTEXT = 3, MIN_FOLD = 6;
  let html = '';
  for (let i = 0; i < lines.length;) {
    if (!lines[i].same) { html += lines[i++].html; continue; }
    let j = i;
    while (j < lines.length && lines[j].same) j++;
    const lead = i === 0 ? 0 : CONTEXT, tail = j === lines.length ? 0 : CONTEXT;   // no context needed at the file's edges
    const hidden = j - i - lead - tail;
    if (hidden >= MIN_FOLD) {
      html += lines.slice(i, i + lead).map(l => l.html).join('');
      html += `<details class="fold"><summary>${hidden} unchanged lines</summary>${lines.slice(i + lead, j - tail).map(l => l.html).join('')}</details>`;
      html += lines.slice(j - tail, j).map(l => l.html).join('');
    } else html += lines.slice(i, j).map(l => l.html).join('');
    i = j;
  }
  return { html, added, removed };
}

// ── Box-and-arrow drawings (300 x 166 canvas) ──
// ['b', x, y, w, h, label, kind]   kind: n normal, v pattern, v2 pattern outline, i interface (dashed), x broken
// ['a', x1, y1, x2, y2, '', kind]  kind: k pattern colour, x broken, d dashed
// ['t', x, y, text, cls, anchor]   cls: s small, m mono, kv pattern colour, kx broken colour
function shape(el) {
  const t = el[0];
  if (t === 'b') {
    const [, x, y, w, h, label, kind] = el;
    const cls = { n: 'bn', v: 'bv', v2: 'bv2', i: 'bi', x: 'bx' }[kind] || 'bn';
    let s = `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/>`;
    // A label wider than its box (about 6.6 units a character, phone font included) is squeezed to fit, never cut off.
    const fit = label && label.length * 6.6 > w - 8 ? ` textLength="${w - 8}" lengthAdjust="spacingAndGlyphs"` : '';
    if (label) s += `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle"${fit} class="bl">${esc(label)}</text>`; // labels stay in the text colour; the border carries the meaning
    return s;
  }
  if (t === 'a') {
    const [, x1, y1, x2, y2, , kind] = el;
    const cls = kind === 'k' ? 'lk' : kind === 'x' ? 'lx' : kind === 'd' ? 'ld' : 'ln';
    return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#${kind === 'x' ? 'arx' : 'ar'})"/>`;
  }
  if (t === 't') {
    const [, x, y, text, cls, anchor] = el;
    return `<text x="${x}" y="${y}" class="${cls || ''}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(text)}</text>`;
  }
  return '';
}

export const svg = (els, label) => `<svg class="d" viewBox="0 0 300 166" role="img" aria-label="${esc(label)}">${els.map(shape).join('')}</svg>`;

export const markers = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<marker id="ar" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#8a94a3"/></marker>
<marker id="arx" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#d1453b"/></marker>
</defs></svg>`;
