import test from 'node:test';
import assert from 'node:assert/strict';
import { pellIntensity, reducedLoanLimit, aidEarnedShare, evaluate, analyze, rescues } from '../engine/rules.js';
import { STUDENTS } from '../engine/students.js';
import { SOURCES } from '../engine/sources.js';

const tile = (o, id) => o.tiles.find((x) => x.id === id);
const blank = { ...STUDENTS[0], scholarships: [], pellYear: 0, loanYear: 0, policy: {} };

test('Pell intensity matches the full table in the FSA Handbook (Vol. 7 Ch. 3)', () => {
  const official = { 15: 100, 12: 100, 11: 92, 10: 83, 9: 75, 8: 67, 7: 58, 6: 50, 5: 42, 4: 33, 3: 25, 2: 17, 1: 8 };
  for (const [credits, percent] of Object.entries(official)) assert.equal(pellIntensity(Number(credits)), percent);
});

test('Loan reduction matches FSA Handbook Vol. 8 Ch. 4, Examples 3, 4 and 7', () => {
  assert.equal(reducedLoanLimit(3500, 21), 3080);
  assert.equal(reducedLoanLimit(2000, 21), 1760);
  assert.equal(reducedLoanLimit(3500, 12), 1750);
  assert.equal(reducedLoanLimit(2000, 12), 1000);
  assert.equal(reducedLoanLimit(2250, 9, 12), 1688);
  assert.equal(reducedLoanLimit(1000, 9, 12), 750);
});

test('Loan after a fall drop matches question 17 of the July 2026 FAQ: nothing left in spring', () => {
  const s = { ...blank, term: 'fall', aidPaid: true, loanYear: 5500, loanLimit: 5500, otherTermCredits: 6,
    courses: [{ id: 'a', name: 'A', credits: 6 }, { id: 'b', name: 'B', credits: 6 }] };
  // Baseline is 18 of 24 credits. After the drop it is 12 of 24: $2,750 for the year, already paid.
  const o = evaluate(s, { drop: ['b'] });
  assert.equal(tile(o, 'loan').gap, 4125 - 2750);
});

test('Pell is always cut for a class that never started, and only by policy after that', () => {
  const s = { ...blank, pellYear: 7000, courses: [{ id: 'a', name: 'A', credits: 9 }, { id: 'b', name: 'B', credits: 3 }] };
  assert.equal(tile(evaluate({ ...s, phase: 'before' }, { drop: ['b'] }, { pellRecalc: false }), 'pell').cost, 875);
  assert.equal(tile(evaluate({ ...s, phase: 'early' }, { drop: ['b'] }, { pellRecalc: false }), 'pell').cost, 0);
  assert.equal(tile(evaluate({ ...s, phase: 'early' }, { drop: ['b'] }, { pellRecalc: true }), 'pell').cost, 875);
});

test('Progress check matches FSA Handbook Vol. 1 Ch. 1, Example 7: 15 of 27 credits fails two-thirds', () => {
  const s = { ...blank, attempted: 15, earned: 9, gpa: 3, phase: 'late',
    courses: [{ id: 'a', name: 'A', credits: 6 }, { id: 'b', name: 'B', credits: 3 }, { id: 'c', name: 'C', credits: 3 }] };
  const o = evaluate(s, { drop: ['c'], fail: ['b'] });
  assert.equal(o.pace, 15 / 27);
  assert.equal(tile(o, 'sap').status, 'falls');
});

test('A W only counts after the add/drop deadline', () => {
  const s = { ...blank, attempted: 30, earned: 30 };
  assert.equal(evaluate({ ...s, phase: 'early' }, { drop: ['chem'] }).pace, 1);
  assert.ok(evaluate({ ...s, phase: 'late' }, { drop: ['chem'] }).pace < 1);
});

test('Aid is fully earned only after more than 60% of the term', () => {
  assert.equal(aidEarnedShare(30, 100), 0.3);
  assert.equal(aidEarnedShare(60, 100), 0.6);
  assert.equal(aidEarnedShare(61, 100), 1);
});

test('Going from 16 to 13 credits does not lose any aid', () => {
  const o = analyze(STUDENTS.find((x) => x.id === 'jordan'), { drop: ['art'] });
  for (const id of ['fulltime', 'pell', 'loan', 'award:state', 'sap']) assert.equal(o.tiles.find((x) => x.id === id).status, 'stands', id);
});

test('An F-1 student below 12 credits is flagged, and staying above is not', () => {
  const p = STUDENTS.find((x) => x.id === 'priya');
  assert.equal(evaluate(p, { drop: ['sys'] }).critical, true);
  assert.equal(evaluate(p, { incomplete: ['sys'] }).critical, false);
});

test('Every tile cites a source that exists', () => {
  for (const s of STUDENTS) for (const t of evaluate(s, { drop: s.drop }).tiles) assert.ok(SOURCES[t.source], t.source);
});

// Random students. The seed is fixed so a failure can be repeated.
function* randomStudents(n) {
  let seed = 7;
  const r = (a, b) => { seed = (seed * 48271) % 2147483647; return a + (seed % (b - a + 1)); };
  for (let i = 0; i < n; i++) {
    const courses = Array.from({ length: r(1, 6) }, (_, k) => ({ id: `c${k}`, name: `C${k}`, credits: r(1, 5), needed: r(0, 5) === 0 }));
    const earned = r(0, 100);
    yield {
      ...blank, courses, term: r(0, 1) ? 'fall' : 'spring', phase: ['before', 'early', 'late'][r(0, 2)], aidPaid: r(0, 1) === 1,
      daysDone: r(0, 105), otherTermCredits: r(0, 18), pellYear: r(0, 1) * r(740, 7395), loanYear: r(0, 1) * r(500, 5500), loanLimit: r(5500, 7500),
      earned, attempted: earned + r(0, 40), gpa: r(15, 40) / 10, perCreditBilling: r(0, 1) === 1, refundShare: r(0, 2) / 2, f1: r(0, 4) === 0, lateStartMax: r(0, 4),
      scholarships: Array.from({ length: r(0, 2) }, (_, k) => ({ id: `s${k}`, name: `S${k}`, perYear: r(500, 9000), minCredits: r(0, 1) * 12, minGpa: r(0, 1) * 3, minYearCredits: r(0, 1) * 24, yearsLeft: r(0, 3) })),
      drop: ['c0'],
    };
  }
}

test('3,000 random students: changing nothing costs nothing', () => {
  for (const s of randomStudents(3000)) {
    const o = analyze(s, {});
    assert.equal(o.high.cost, 0); assert.equal(o.high.gap, 0); assert.equal(o.high.falls, 0);
  }
});

test('3,000 random students: ranges are ordered, money is never NaN or negative on a tile', () => {
  for (const s of randomStudents(3000)) {
    const a = analyze(s, { drop: s.drop });
    assert.ok(a.low.cost + a.low.gap <= a.high.cost + a.high.gap);
    for (const t of a.tiles) { assert.ok(Number.isFinite(t.high) && t.low >= 0 && t.low <= t.high, JSON.stringify(t)); }
  }
});

test('3,000 random students: a suggested way out is never worse than just dropping', () => {
  for (const s of randomStudents(3000)) {
    const plain = analyze(s, { drop: s.drop }).high;
    const rank = (o) => (o.critical ? 2 : 0) + (o.atStake ? 1 : 0);
    for (const r of rescues(s, { drop: s.drop })) {
      const h = r.result.high;
      assert.ok(rank(h) < rank(plain) || (rank(h) === rank(plain) && h.cost + h.gap <= plain.cost + plain.gap), r.kind);
    }
  }
});

test('One credit short means a heavier term, not a whole extra one', () => {
  const s = { ...blank, earned: 60, attempted: 60, degreeCredits: 120, creditsPerTerm: 15, maxPerTerm: 16,
    courses: [{ id: 'a', name: 'A', credits: 14 }, { id: 'b', name: 'B', credits: 1 }] };
  assert.equal(evaluate(s, { drop: ['b'] }).extraTerms, 0);
});

test('A class that later classes depend on delays you unless you retake it in summer', () => {
  const maya = STUDENTS[0];
  assert.equal(evaluate(maya, { drop: ['chem'], add: 3 }).extraTerms, 1);
  assert.equal(evaluate(maya, { drop: ['chem'], add: 3, summer: 4 }).extraTerms, 0);
});
