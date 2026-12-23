// Writes game/main/levels.lua from the same engine the website uses,
// so the game can never disagree with the tool. Run: node scripts/build-levels.mjs
import { writeFileSync } from 'node:fs';
import { evaluate } from '../engine/rules.js';
import { STUDENTS } from '../engine/students.js';

// In the game the school's rules are printed in each student's file, so nothing is unknown.
const strict = (s) => {
  const policy = { pellRecalc: true, loanAdjust: false };
  for (const a of s.scholarships) policy['ends:' + a.id] = true;
  return policy;
};
// Only used to rank plans and give stars. It is never shown as money.
export const VISA_PENALTY = 20000;
export const CALLS = 2;

// Easy to hard. Each student teaches a different rule.
const ORDER = ['ben', 'leo', 'nina', 'jordan', 'sam', 'priya', 'maya'];

const FILES = {
  ben: { swap: 'nutr', facts: ['Nursing scholarship ends below 12 credits.', 'Next year needs Anatomy.', 'Nothing later needs Nutrition.'] },
  nina: { swap: 'phil', facts: ['Promise scholarship needs 30 credits a year.', 'Nina passed 15 in the fall.', 'Summer credits count for the year.'] },
  maya: { swap: 'stat', facts: ['Week 8 of 15. A drop is a W.', 'Merit scholarship ends below 12 credits.', "Next year's classes need Organic Chemistry."] },
  jordan: { swap: 'soc', facts: ['Week 2. Too early for a W.', 'State grant needs 12 credits a term and 24 a year.', 'Can handle 16 credits later on.'] },
  sam: { swap: 'econ', facts: ['Passed 30 of 47 credits so far.', 'Aid needs two-thirds passed. A W counts against it.', 'The school still adjusts Pell this week.'] },
  priya: { swap: 'alg', facts: ['F-1 visa: 12 credits or more.', 'Global scholarship ends below 12 credits.', 'Week 10. Most of the work is done.'] },
  leo: { swap: 'acct', facts: ['Half-time is 6 credits.', "This term's loan is not paid out yet.", 'Older loans wait while Leo is half-time.'] },
};

const dollars = (n) => '$' + n.toLocaleString('en-US');

export function cardsFor(s) {
  const target = s.courses.find((c) => c.id === s.drop[0]);
  const other = s.courses.find((c) => c.id === FILES[s.id].swap);
  const tooEarly = s.daysDone / s.daysInTerm < 0.6;
  return [
    { id: 'add', title: 'Add a late-start class', note: s.lateStartMax + ' credits, starts next week' },
    { id: 'summer', title: 'Retake it in summer', note: target.credits + ' credits, ' + dollars(target.credits * s.summerPerCredit) },
    { id: 'incomplete', title: 'Ask for an incomplete', note: 'The instructor has to agree', refused: tooEarly ? 'The instructor said no. It is too early in the term for an incomplete.' : null },
    { id: 'swap', title: 'Drop ' + other.name + ' instead', note: other.credits + ' credits' },
  ];
}

export function choiceFor(s, cards) {
  const on = (id) => cards.some((c) => c.id === id && !c.refused);
  const target = s.drop[0];
  const choice = { drop: on('incomplete') ? [] : [target] };
  if (on('incomplete')) choice.incomplete = [target];
  if (on('swap')) choice.drop = [FILES[s.id].swap];
  if (on('add')) choice.add = s.lateStartMax;
  if (on('summer')) choice.summer = s.courses.find((c) => c.id === target).credits;
  return choice;
}

const loss = (o) => Math.max(0, o.cost + o.gap + o.atStake);
export const damage = (o) => loss(o) + (o.critical ? VISA_PENALTY : 0);

const isLane = (t) => t.id !== 'fulltime';

export function buildLevels() {
  return ORDER.map((id) => {
    const s = STUDENTS.find((x) => x.id === id);
    const cards = cardsFor(s);
    const outcomes = {};
    for (let bits = 0; bits < 2 ** cards.length; bits++) {
      const used = cards.filter((_, i) => Math.floor(bits / 2 ** i) % 2 === 1);
      if (used.length > CALLS) continue;
      const o = evaluate(s, choiceFor(s, used), strict(s));
      outcomes[bits] = {
        damage: damage(o),
        dollars: loss(o),
        visa: Boolean(o.critical),
        calls: used.length,
        fees: o.fees,
        refund: o.refund,
        lanes: o.tiles.filter(isLane).map((t) => ({
          falls: t.status === 'falls',
          why: t.why,
          amount: t.critical ? 'Visa at risk' : t.id === 'grace' ? 'Starts' : dollars(t.cost + t.gap + t.atStake),
        })),
      };
    }
    const all = Object.values(outcomes);
    const best = Math.min(...all.map((o) => o.damage));
    const target = s.courses.find((c) => c.id === s.drop[0]);
    return {
      id: s.id, name: s.name, blurb: s.blurb, class: target.name, credits: target.credits,
      total: s.courses.reduce((n, c) => n + c.credits, 0), facts: FILES[s.id].facts, cards,
      lanes: evaluate(s, {}, strict(s)).tiles.filter(isLane).map((t) => ({ id: t.id, title: t.title })),
      best, bestCalls: Math.min(...all.filter((o) => o.damage === best).map((o) => o.calls)),
      plain: outcomes[0].damage, plainDollars: outcomes[0].dollars, outcomes,
    };
  });
}

const luaKey = (k) => (Number.isInteger(Number(k)) ? '[' + k + ']' : '[' + JSON.stringify(k) + ']');
const lua = (v) => {
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return '{ ' + v.map(lua).join(', ') + ' }';
  const pairs = Object.entries(v).filter(([, x]) => x !== null && x !== undefined);
  return '{ ' + pairs.map(([k, x]) => luaKey(k) + ' = ' + lua(x)).join(', ') + ' }';
};

export const toLua = (levels) => '-- Made by scripts/build-levels.mjs from engine/rules.js. Do not edit by hand.\nreturn {\n'
  + levels.map((l) => '  ' + lua(l) + ',').join('\n') + '\n}\n';

if (process.argv[1]?.endsWith('build-levels.mjs')) {
  const levels = buildLevels();
  writeFileSync(new URL('../game/main/levels.lua', import.meta.url), toLua(levels));
  for (const l of levels) {
    console.log(l.name + ': plain $' + l.plain + ', best $' + l.best + ' in ' + l.bestCalls + ' calls, ' + l.lanes.length + ' lanes');
    for (const [b, o] of Object.entries(l.outcomes)) {
      const used = l.cards.filter((_, i) => Math.floor(b / 2 ** i) % 2 === 1);
      console.log('   ', used.map((c) => c.id + (c.refused ? '(no)' : '')).join(' + ') || 'none', o.damage);
    }
  }
}
