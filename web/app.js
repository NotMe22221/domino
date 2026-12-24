import { analyze, rescues, unknowns } from '../engine/rules.js';
import { SOURCES } from '../engine/sources.js';
import { STUDENTS, BLANK } from '../engine/students.js';
import { money, range, names, describeWay, describeQuestion, email } from './words.js';
import { colleges, majors, compare } from './gradbuddy.js';
import { drawForm } from './form.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const KEY = 'domino-student-v1';

let s;            // the student on screen
let way = null;   // the way out being tried
let standing = false;

function load(student) {
  s = structuredClone(student);
  s.policy ??= {};
  way = null; standing = false;
  drawForm($('mine'), s, () => { s.id = 'mine'; s.name = 'You'; way = null; standing = false; save(); draw(); });
  draw();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };
function saved() {
  try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.courses?.length && Array.isArray(x.drop) ? { ...STUDENTS[0], ...x } : null; } catch { return null; }
}

/* Dominoes */
const PIPS = { fulltime: [6, 6], pell: [5, 3], loan: [4, 4], grace: [2, 5], sap: [3, 6], grad: [1, 4], visa: [5, 5] };
const SPOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function tileSvg(id) {
  const [a, b] = PIPS[id] ?? [2, 4];
  const dots = (n, top) => SPOTS[n].map((i) => `<circle cx="${19 + (i % 3) * 21}" cy="${top + Math.floor(i / 3) * 21}" r="6.2"/>`).join('');
  return `<svg viewBox="0 0 80 160" aria-hidden="true"><rect x="0" y="0" width="80" height="160" rx="9" fill="#0c0809"/><rect x="0" y="0" width="75" height="160" rx="9" fill="#2b2324"/><g fill="#fff4d6" transform="translate(-3 0)">${dots(a, 19)}${dots(b, 98)}</g><rect x="8" y="78" width="59" height="3" fill="#0c0809"/></svg>`;
}

function amount(t) {
  if (t.critical) return 'at risk';
  if (t.status === 'stands') return 'stands';
  if (t.id === 'sap') return 'at risk';
  if (t.id === 'loan') return `${money(t.high)} less`;
  if (t.high === 0) return t.id === 'grace' ? 'starts' : 'lost';
  return t.low === t.high ? money(t.high) : t.low === 0 ? `up to ${money(t.high)}` : `${money(t.low)}–${money(t.high)}`;
}

// What dropping one class, by itself, could cost.
function price({ low, high }) {
  if (high.critical) return ['bad', 'visa at risk'];
  if (high.atStake) return ['bad', `${money(high.atStake)} aid at risk`];
  if (high.cost > 0) return ['bad', low.cost <= 0 ? `up to ${money(high.cost)}` : low.cost === high.cost ? money(high.cost) : `${money(low.cost)}–${money(high.cost)}`];
  if (high.gap) return ['bad', `${money(high.gap)} less in loans`];
  return high.falls ? ['bad', 'has a catch'] : ['ok', 'nothing falls'];
}

let shown = '';
function drawRow(result) {
  const row = $('row');
  const ids = result.tiles.map((t) => t.id).join();
  if (ids !== shown) {
    shown = ids;
    row.replaceChildren(...result.tiles.map((t) => {
      const box = el('div', { className: 'tile' });
      box.innerHTML = tileSvg(t.id);
      return el('li', { className: 'stands' }, box, el('b'), el('em'));
    }));
    row.offsetWidth; // start from standing, so the first fall is seen
  }
  const items = [...row.children];
  items.forEach((li, i) => { li.style.zIndex = items.length - i; });
  let wait = 0;
  // Work from the right so each domino knows whether it lands on another or on the table.
  const sameLine = (i) => i + 1 < items.length && items[i + 1].offsetTop === items[i].offsetTop;
  result.tiles.forEach((t, i) => {
    const li = items[i];
    const down = t.status === 'falls';
    const nextDown = sameLine(i) && result.tiles[i + 1].status === 'falls';
    const gap = li.offsetWidth; const h = li.firstChild.offsetHeight; const w = li.firstChild.offsetWidth;
    const touch = Math.min(82, (Math.asin(Math.min(1, Math.max(0.2, (gap - w) / h))) * 180) / Math.PI);
    li.style.setProperty('--angle', `${!sameLine(i) ? 26 : nextDown ? Math.min(66, touch + 22) : touch}deg`);
    li.style.setProperty('--wait', down || t.status === 'wobbles' ? `${(wait += 0.16)}s` : '0s');
    li.className = t.status;
    li.classList.toggle('back', !down && t.status !== 'wobbles');
    li.children[1].textContent = t.title;
    li.children[2].textContent = amount(t);
  });
}

/* Page */
function draw() {
  const choice = way ? way.choice : standing ? {} : { drop: s.drop };
  const plain = analyze(s, { drop: s.drop });
  const now = analyze(s, choice);
  const list = s.drop.length ? rescues(s, { drop: s.drop }) : [];

  const mine = saved();
  $('who').replaceChildren(...[...STUDENTS, ...(s.id === 'mine' ? [s] : mine ? [mine] : [])].map((x) => {
    const b = el('button', { type: 'button', textContent: x.id === 'mine' ? 'You' : x.name, title: x.blurb ?? '' });
    b.setAttribute('aria-pressed', x.id === s.id);
    b.onclick = () => load(x);
    return b;
  }));
  // While a way out is showing, cross out the classes that way drops.
  const dropped = way ? way.choice.drop ?? [] : s.drop;
  $('classes').replaceChildren(...s.courses.map((c) => {
    const off = dropped.includes(c.id);
    const b = el('button', { type: 'button' }, el('strong', { textContent: c.name }), el('span', { textContent: `${c.credits} credits${c.needed ? ', needed later' : ''}` }));
    const [kind, text] = price(analyze(s, { drop: [c.id] }));
    b.append(el('em', { className: kind, textContent: text }));
    b.setAttribute('aria-pressed', off);
    b.onclick = () => {
      s.drop = off ? dropped.filter((id) => id !== c.id) : [...dropped, c.id];
      way = null; standing = false; if (s.id === 'mine') save(); draw();
      $('classes').children[s.courses.indexOf(c)]?.focus();
    };
    return b;
  }));

  drawRow(now);
  drawVerdict(now, plain);
  drawWays(list, plain);
  drawAsks(plain);
  drawWhy(now);
  if (document.activeElement !== $('b-amount')) $('b-amount').value = Math.max(0, plain.high.cost);
}

function drawVerdict(now, plain) {
  const h = $('verdict'); const note = $('verdictNote');
  const title = (...kids) => h.replaceChildren(...kids);
  $('reset').hidden = !(way || standing);
  $('reset').textContent = `See what dropping ${names(s, s.drop)} does`;
  if (!s.drop.length) { title('Everything is standing. Tap a class to see what dropping it does.'); note.textContent = ''; return; }
  const { low, high } = now;
  const n = names(s, s.drop);
  const extra = [];
  if (high.gap) extra.push(`You would also get ${range(Math.min(low.gap, high.gap), Math.max(low.gap, high.gap))} less in loans this year, so you need another way to cover that.`);
  if (high.atStake) extra.push(`You would fail your school's progress check. Many schools give one warning term first, but ${money(high.atStake)} a year in federal aid depends on it.`);
  if (high.critical) extra.push('Talk to your international office before you do anything.');
  if (way) {
    const cost = high.cost;
    title(cost <= 0 ? 'This way costs you nothing extra.' : `This way costs ${range(low.cost, high.cost)}.`);
    extra.unshift(`Just dropping ${n} could cost up to ${money(plain.high.cost)}.`);
  } else if (high.cost > 0 && low.cost !== high.cost) {
    title(`Dropping ${n} costs `, el('mark', { textContent: low.cost <= 0 ? `up to ${money(high.cost)}` : range(low.cost, high.cost) }), '.');
    extra.unshift('It is a range because some rules depend on your school.');
  } else if (high.cost > 0) {
    title(`Dropping ${n} costs `, el('mark', { textContent: money(high.cost) }), '.');
  } else if (high.falls) {
    title(`Dropping ${n} has a catch.`);
    if (!extra.length && high.cost >= 0) extra.push('You would no longer be full-time. Some housing, insurance and sports rules need that, so check those too.');
    if (high.cost < 0) extra.unshift(`You would get back at least ${money(-high.cost)} in tuition.`);
  } else {
    title(`You can drop ${n} safely.`);
    extra.unshift('Nothing we check would fall. Confirm it with your aid office first.');
  }
  note.textContent = extra.join(' ');
}

function drawWays(list, plain) {
  $('waysSection').hidden = !s.drop.length || (!list.length && !plain.high.falls);
  $('waysNote').textContent = list.length ? 'Cheapest first. Try one to stand the dominoes back up.' : 'Domino found no cheaper way. Talk to your adviser before you drop.';
  $('ways').replaceChildren(...list.map((w) => {
    const d = describeWay(s, w);
    const { low, high } = w.result;
    const cost = high.cost <= 0 && !high.gap ? 'No extra cost' : range(low.cost, high.cost);
    const on = way && way.kind === w.kind;
    const b = el('button', { type: 'button', textContent: on ? 'Showing' : 'Try it' });
    b.setAttribute('aria-pressed', Boolean(on));
    b.setAttribute('aria-label', `Try it: ${d.title}`);
    b.onclick = () => { way = on ? null : w; standing = false; draw(); $('row').scrollIntoView({ block: 'center' }); };
    const price = el('strong', {}, cost);
    if (high.gap) price.append(el('small', { textContent: `and ${money(high.gap)} less in loans` }));
    if (w.saves > 0) price.append(el('small', { textContent: `saves up to ${money(w.saves)}` }));
    return el('li', {}, el('div', {}, el('h3', { textContent: d.title }), el('p', { textContent: d.body })), price, b);
  }));
}

function drawAsks(plain) {
  const answered = Object.keys(s.policy);
  const open = unknowns(s).filter((k) => plain.questions.some((q) => q.key === k));
  const keys = [...plain.questions.map((q) => q.key), ...answered.filter((k) => k.startsWith('ends:') ? s.scholarships.some((a) => `ends:${a.id}` === k) : true)];
  $('askSection').hidden = !s.drop.length;
  $('asks').replaceChildren(...keys.map((key) => {
    const q = describeQuestion(s, key);
    const worth = plain.questions.find((x) => x.key === key)?.worth;
    const buttons = [[true, q.yes], [false, q.no], [undefined, 'Not sure yet']].map(([value, text]) => {
      const b = el('button', { type: 'button', textContent: text });
      b.setAttribute('aria-pressed', s.policy[key] === value);
      b.onclick = () => { if (value === undefined) delete s.policy[key]; else s.policy[key] = value; way = null; if (s.id === 'mine') save(); draw(); };
      return b;
    });
    const legend = el('legend', { textContent: q.ask });
    legend.append(el('small', { textContent: worth ? `The answer is worth ${money(worth)}.` : 'Answered.' }));
    return el('fieldset', { className: 'ask' }, legend, el('div', {}, ...buttons));
  }));
  $('mailText').textContent = email(s, open);
}

function drawWhy(now) {
  $('why').replaceChildren(...now.tiles.map((t) => {
    const src = SOURCES[t.source];
    const small = el('small');
    small.append(src.url ? el('a', { href: src.url, textContent: src.label, target: '_blank', rel: 'noopener' }) : src.label);
    return el('li', { className: t.status }, el('b', { textContent: t.title }), el('div', {}, t.why, small), el('strong', { textContent: amount(t) }));
  }));
}

$('blank').onclick = () => { load(BLANK); save(); draw(); $('c-name-0').focus(); };
$('reset').onclick = () => { way = null; standing = false; draw(); };
$('copy').onclick = async () => {
  const b = $('copy');
  try { await navigator.clipboard.writeText($('mailText').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text to copy it'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 2000);
};

/* GradBuddy */
let found = [];
const options = (id, list) => $(id).replaceChildren(...list.map((value) => el('option', { value })));
async function loadColleges() {
  const state = $('b-cstate').value.trim().toUpperCase();
  if (state.length !== 2) return;
  try { found = (await colleges(state)).filter((c) => c.degrees.some((d) => d !== 'masters')); options('collegeList', found.map((c) => c.name)); if (!$('b-state').value) $('b-state').value = state; } catch { found = []; }
}
async function loadMajors() {
  const c = found.find((x) => x.name === $('b-college').value);
  if (c) try { options('majorList', (await majors(c.unit_id)).map((m) => m.name)); } catch { /* typing a name still works */ }
}
$('b-cstate').addEventListener('change', loadColleges);
$('b-college').addEventListener('change', loadMajors);
$('borrow').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('borrowOut'); const button = e.target.querySelector('button');
  const extra = Number($('b-amount').value);
  if (!(extra > 0)) { out.replaceChildren(el('p', { textContent: 'There is nothing to borrow. Enter an amount above $0 to compare.' })); return; }
  button.disabled = true; out.replaceChildren(el('p', { textContent: 'Asking GradBuddy for two plans.' }));
  try {
    const college = found.find((x) => x.name === $('b-college').value)?.unit_id ?? $('b-college').value;
    const { before, after } = await compare({ college, major: $('b-major').value, state: $('b-state').value.trim().toUpperCase(), family_income: Number($('b-income').value) }, extra);
    const link = (p, text) => el('a', { href: p.link, target: '_blank', rel: 'noopener', textContent: text });
    if (before.ok && after.ok) {
      const bar = (cls, text, p) => { const i = el('i', { textContent: money(p.repaid) }); i.style.width = `${Math.max(18, (100 * p.repaid) / Math.max(after.repaid, before.repaid, 1))}%`; return el('div', { className: `bar ${cls}` }, text, i); };
      out.replaceChildren(
        el('h3', { textContent: `Borrowing ${money(extra)} means repaying ${money(after.repaid - before.repaid)} more.` }),
        bar('', 'As things are', before), bar('more', 'Covering the drop', after),
        ...(after.private > before.private + 1 && after.privateRate ? [el('p', { textContent: `It adds up fast because ${money(after.private - before.private)} of it would come from a private loan, which GradBuddy estimates at ${Math.round(after.privateRate * 1000) / 10}% interest.` })] : []),
        el('p', {}, 'Bars show the total you would repay on loans for the whole degree. Open the full plans on GradBuddy: ', link(before, 'as things are'), ' or ', link(after, 'covering the drop'), '.'),
      );
    } else if (before.ok) {
      out.replaceChildren(el('h3', { textContent: `Your loans could not cover another ${money(extra)}.` }), el('p', {}, `GradBuddy found no workable plan once this cost is added. ${after.title}${/[.!?]$/.test(after.title) ? '' : '.'} ${after.fixes[0]?.body ?? ''} `, link(before, 'See the plan without it'), '.'));
    } else {
      out.replaceChildren(el('h3', { textContent: before.title }), el('p', { textContent: `This is before adding the cost of dropping. ${before.fixes[0]?.body ?? ''}` }));
    }
  } catch (err) {
    out.replaceChildren(el('p', { textContent: err.message }));
  }
  button.disabled = false;
});

let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; draw(); } });

// Example answers for the GradBuddy form.
Object.assign($('b-cstate'), { value: 'MN' }); Object.assign($('b-state'), { value: 'MN' });
$('b-college').value = 'University of Minnesota-Twin Cities'; $('b-major').value = 'Economics'; $('b-income').value = 48000;
loadColleges().then(loadMajors);
load(STUDENTS[0]);
document.fonts?.ready.then(draw);
