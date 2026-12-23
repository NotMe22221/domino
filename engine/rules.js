// Domino's rules engine. No dependencies and no page code, so it can be
// tested alone and reused by the website and the game.
//
//   evaluate(student, choice, policy)  one exact outcome
//   analyze(student, choice)           low-high range when school rules are unknown
//   rescues(student, choice)           other ways out, cheapest first

export const pct = (part, whole) => Math.min(100, Math.round((100 * part) / whole + 1e-9));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const dollars = (n) => Math.round(n + 1e-9);

/** Pell enrollment intensity: credits / full-time, whole percent, never above 100. */
export const pellIntensity = (credits, fullTime = 12) => pct(credits, fullTime);

/** The yearly Direct Loan limit after the cut that began July 1, 2026. */
export const reducedLoanLimit = (limit, creditsInYear, fullTimeYear = 24) =>
  dollars((limit * pct(creditsInYear, fullTimeYear)) / 100);

/** Share of federal aid earned when every class is dropped. After 60% it is all earned. */
export const aidEarnedShare = (daysDone, daysInTerm) =>
  daysDone / daysInTerm > 0.6 ? 1 : Math.max(0, daysDone / daysInTerm);

/** Student loan money received over the whole year, given this term's credits. */
function loanForYear(s, credits, schoolAdjustsPaid) {
  const half = s.loanYear / 2;
  const eligible = Math.min(s.loanYear, reducedLoanLimit(s.loanLimit, credits + s.otherTermCredits, 2 * s.fullTime));
  const halfTime = credits >= s.fullTime / 2;
  const alreadyPaid = (s.term === 'spring' ? half : 0) + (s.aidPaid ? half : 0);
  // Below half-time, nothing more is paid for this term.
  const missedThisTerm = !s.aidPaid && !halfTime ? half : 0;
  const nothingLeftToPay = s.term === 'spring' && s.aidPaid;
  if (nothingLeftToPay) return schoolAdjustsPaid ? eligible : alreadyPaid;
  const payable = Math.min(eligible, s.loanYear - missedThisTerm);
  return schoolAdjustsPaid ? payable : Math.max(alreadyPaid, payable);
}

/** Everything about the term that a choice changes, before any rule is applied. */
function termAfter(s, choice) {
  const dropped = s.courses.filter((c) => choice.drop?.includes(c.id));
  const kept = s.courses.filter((c) => !choice.drop?.includes(c.id));
  const add = choice.add ?? 0;
  const summer = choice.summer ?? 0;
  const failed = sum(kept.filter((c) => choice.fail?.includes(c.id)).map((c) => c.credits));
  const unfinished = sum(kept.filter((c) => choice.incomplete?.includes(c.id)).map((c) => c.credits));
  const enrolled = sum(kept.map((c) => c.credits)) + add;
  const droppedCredits = sum(dropped.map((c) => c.credits));
  const withdrawn = s.phase === 'late' || choice.later ? droppedCredits : 0;
  return {
    dropped, droppedCredits, enrolled, add, summer, failed, withdrawn,
    passed: enrolled - failed - unfinished,
    // An incomplete is expected to be finished, so it still counts toward the degree.
    towardDegree: enrolled - failed + summer,
    missesNeeded: summer === 0 && s.courses.some((c) => c.needed && (choice.drop?.includes(c.id) || choice.fail?.includes(c.id))),
  };
}

const creditsLeft = (s, credits) => Math.max(0, s.degreeCredits - s.earned - credits);

function standing(s, t) {
  const attempted = s.attempted + t.enrolled + t.withdrawn;
  const graded = s.earned + t.passed + t.failed;
  return {
    pace: attempted ? (s.earned + t.passed) / attempted : 1,
    // Assumes the classes you keep earn your current GPA.
    gpa: graded ? (s.gpa * (s.earned + t.passed)) / graded : s.gpa,
  };
}

const brokenRule = (award, t, st, s) => {
  if (award.minCredits && t.enrolled < award.minCredits) return `needs ${award.minCredits} credits a term, and you would have ${t.enrolled}`;
  if (award.minGpa && st.gpa < award.minGpa - 1e-9) return `needs a ${award.minGpa.toFixed(1)} GPA, and yours would be about ${st.gpa.toFixed(2)}`;
  const year = t.passed + t.summer + s.otherTermCredits;
  if (award.minYearCredits && year < award.minYearCredits) return `needs ${award.minYearCredits} credits a year, and you would finish ${year}`;
  return null;
};

/** One exact outcome, with every school policy decided. */
export function evaluate(s, choice, policy = {}) {
  const before = termAfter(s, {});
  const t = termAfter(s, choice);
  const st0 = standing(s, before);
  const st = standing(s, t);
  const full = s.fullTime;
  const tiles = [];
  const add = (tile) => tiles.push({ cost: 0, gap: 0, atStake: 0, status: 'stands', ...tile });

  // 1. Full-time status: the tile that hits most of the others.
  const lostFull = before.enrolled >= full && t.enrolled < full;
  const lostHalf = before.enrolled >= full / 2 && t.enrolled < full / 2;
  add({
    id: 'fulltime', title: 'Full-time status', source: 'pellIntensity', basis: 'federal',
    status: lostFull || lostHalf ? 'falls' : 'stands',
    why: lostHalf ? `${t.enrolled} credits is below half-time, which is ${full / 2}.`
      : t.enrolled < full ? `${t.enrolled} credits is below full-time, which is ${full}.`
        : `${t.enrolled} credits keeps you at or above full-time, which is ${full}.`,
  });

  // 2. Pell Grant.
  if (s.pellYear > 0) {
    const half = s.pellYear / 2;
    const share0 = pellIntensity(before.enrolled, full);
    const share = pellIntensity(t.enrolled, full);
    let cost = 0; let why; let source = 'pellRecalc'; let basis = 'school';
    if (t.enrolled === 0) {
      const kept = s.phase === 'before' ? 0 : aidEarnedShare(s.daysDone, s.daysInTerm);
      cost = dollars(((half * share0) / 100) * (1 - kept));
      source = 'withdrawAll'; basis = 'federal';
      why = kept === 1 ? 'You are past 60% of the term, so this term\'s Pell counts as earned.'
        : `Leaving every class now means you have earned only ${Math.round(kept * 100)}% of this term's Pell.`;
    } else if (share >= share0) {
      why = `Your Pell stays at ${share}% of the full amount.`;
    } else if (s.phase === 'before') {
      cost = dollars((half * (share0 - share)) / 100); basis = 'federal';
      why = `Classes you never start do not count. Your Pell drops from ${share0}% to ${share}%.`;
    } else if (choice.later) {
      why = 'Your school has stopped adjusting Pell for this term, so the amount stays the same.';
    } else if (policy.pellRecalc) {
      cost = dollars((half * (share0 - share)) / 100);
      why = `Your school adjusts Pell at this point in the term, so it drops from ${share0}% to ${share}%.`;
    } else {
      why = 'Your school does not adjust Pell once you have started your classes.';
    }
    add({ id: 'pell', title: 'Pell Grant', source, basis, cost, status: cost > 0 ? 'falls' : 'stands', why });
  }

  // 3. Federal student loan: money you planned on, not money lost.
  if (s.loanYear > 0) {
    const gap = Math.max(0, dollars(loanForYear(s, before.enrolled, policy.loanAdjust) - loanForYear(s, t.enrolled, policy.loanAdjust)));
    const year = t.enrolled + s.otherTermCredits;
    const share = pct(year, 2 * full);
    add({
      id: 'loan', title: 'Student loan', source: lostHalf ? 'halfTime' : 'loanFaq', basis: 'federal', gap,
      status: gap > 0 ? 'falls' : 'stands',
      why: gap > 0
        ? lostHalf && !s.aidPaid ? 'You must be at least half-time when a loan is paid out.'
          : `${year} of ${2 * full} credits this year cuts your yearly limit to ${share}%, or $${reducedLoanLimit(s.loanLimit, year, 2 * full).toLocaleString('en-US')}.`
        : s.term === 'spring' && s.aidPaid ? 'This year\'s loan has already been paid out.'
          : `${year} credits this year still covers the amount you asked for.`,
    });
  }

  // 4. Loans you already have.
  if (s.loanYear > 0 || s.hasOldLoans) {
    add({
      id: 'grace', title: 'Repayment clock', source: 'halfTime', basis: 'federal', status: lostHalf ? 'falls' : 'stands',
      why: lostHalf ? 'Below half-time, the six-month countdown to repaying your federal loans begins.'
        : 'You stay at least half-time, so repayment does not start.',
    });
  }

  // 5. Scholarships.
  for (const award of s.scholarships ?? []) {
    const already = brokenRule(award, before, st0, s);
    const broken = already ? null : brokenRule(award, t, st, s);
    const payments = (s.term === 'fall' ? 1 : 0) + 2 * award.yearsLeft;
    const ends = policy[`ends:${award.id}`];
    const cost = broken ? dollars((award.perYear / 2) * (ends ? payments : Math.min(1, payments))) : 0;
    add({
      id: `award:${award.id}`, title: award.name, source: 'yours', basis: 'award', cost, status: broken ? 'falls' : 'stands',
      why: broken ? `It ${broken}. ${ends ? 'One miss ends it for good.' : 'You miss one payment, then get it back.'}` : 'You still meet its rules.',
    });
  }

  // 6. Satisfactory academic progress.
  const paceOk = st.pace >= s.minPace - 1e-9;
  const gpaOk = st.gpa >= s.minGpa - 1e-9;
  const sapWasOk = st0.pace >= s.minPace - 1e-9 && st0.gpa >= s.minGpa - 1e-9;
  const sapFalls = sapWasOk && (!paceOk || !gpaOk);
  const p = (x) => `${(x * 100).toFixed(1)}%`;
  add({
    id: 'sap', title: 'Aid progress check', source: 'sap', basis: 'federal',
    status: sapFalls ? 'falls' : 'stands',
    atStake: sapFalls ? dollars(s.pellYear + s.loanYear) : 0,
    why: !paceOk ? `You would have passed ${p(st.pace)} of the credits you tried. Your school requires ${p(s.minPace)}.`
      : !gpaOk ? `Your GPA would be about ${st.gpa.toFixed(2)}. Your school requires ${s.minGpa.toFixed(1)}.`
        : t.withdrawn ? `The W counts as tried but not passed. You would be at ${p(st.pace)}, above the ${p(s.minPace)} required.`
          : `You would have passed ${p(st.pace)} of the credits you tried, above the ${p(s.minPace)} required.`,
  });

  // 7. Graduation date.
  // You were on a plan of creditsPerTerm. Later terms can stretch to maxPerTerm before you need another one.
  const planned = Math.ceil(creditsLeft(s, before.towardDegree) / s.creditsPerTerm - 1e-9);
  const left = creditsLeft(s, t.towardDegree);
  const load = planned ? Math.ceil(left / planned - 1e-9) : left;
  const needed = Math.ceil(left / Math.max(s.maxPerTerm, s.creditsPerTerm) - 1e-9);
  const extraTerms = Math.max(0, needed - planned, t.missesNeeded ? 1 : 0);
  add({
    id: 'grad', title: 'Graduation date', source: 'yours', basis: 'plan', cost: extraTerms * s.termCost, status: extraTerms ? 'falls' : 'stands',
    why: t.missesNeeded ? 'A later class depends on this one, so your plan slips by a term.'
      : extraTerms ? `Catching up would take ${load} credits a term, more than the ${s.maxPerTerm} you can manage, so you need another term.`
        : load > s.creditsPerTerm ? `You can still finish on time if you take about ${load} credits a term from now on.`
          : 'You can still finish on time.',
  });

  // 8. Student visa.
  if (s.f1) {
    const falls = before.enrolled >= 12 && t.enrolled < 12;
    add({
      id: 'visa', title: 'F-1 visa status', source: 'visa', basis: 'federal', status: falls ? 'falls' : 'stands', critical: falls,
      why: falls ? 'Dropping below 12 credits without approval from your international office first can end your status.' : 'You stay at 12 credits or more.',
    });
  }

  const refund = s.perCreditBilling && !choice.later ? dollars(t.droppedCredits * s.perCredit * s.refundShare) : 0;
  const fees = dollars((s.perCreditBilling ? t.add * s.perCredit : 0) + t.summer * s.summerPerCredit);
  const cost = sum(tiles.map((x) => x.cost)) + fees - refund;
  return {
    credits: { before: before.enrolled, after: t.enrolled }, tiles, refund, fees, extraTerms,
    cost, gap: sum(tiles.map((x) => x.gap)), atStake: sum(tiles.map((x) => x.atStake)),
    critical: tiles.some((x) => x.critical), falls: tiles.filter((x) => x.status === 'falls').length,
    pace: st.pace, gpa: st.gpa,
  };
}

/** The school and award rules a student may not know yet. */
export function unknowns(s) {
  const list = [];
  const known = s.policy ?? {};
  if (s.pellYear > 0 && s.phase !== 'before') list.push('pellRecalc');
  if (s.loanYear > 0 && s.aidPaid) list.push('loanAdjust');
  for (const a of s.scholarships ?? []) list.push(`ends:${a.id}`);
  return list.filter((key) => typeof known[key] !== 'boolean');
}

const worst = (o) => o.cost + o.gap;

/** Tries every combination of the unknown rules and returns the range. */
export function analyze(s, choice) {
  const open = unknowns(s);
  const runs = [];
  for (let bits = 0; bits < 2 ** open.length; bits++) {
    const policy = { ...s.policy };
    open.forEach((key, i) => { policy[key] = Boolean(bits & (1 << i)); });
    runs.push({ policy, outcome: evaluate(s, choice, policy) });
  }
  const byWorst = [...runs].sort((a, b) => worst(a.outcome) - worst(b.outcome));
  const low = byWorst[0].outcome;
  const high = byWorst.at(-1).outcome;
  const tiles = high.tiles.map((tile) => {
    const all = runs.map((r) => r.outcome.tiles.find((x) => x.id === tile.id));
    const some = (f) => all.some(f);
    const status = !some((x) => x.status === 'falls') ? 'stands' : some((x) => x.status === 'stands') ? 'wobbles' : 'falls';
    const amounts = all.map((x) => x.cost + x.gap);
    return { ...tile, status, low: Math.min(...amounts), high: Math.max(...amounts) };
  });
  // A question is worth the most the answer could change the bill.
  const questions = open.map((key) => {
    const worth = Math.max(...runs.filter((r) => !r.policy[key]).map((r) => {
      const other = evaluate(s, choice, { ...r.policy, [key]: true });
      return Math.abs(worst(other) - worst(r.outcome));
    }));
    return { key, worth };
  }).filter((q) => q.worth > 0).sort((a, b) => b.worth - a.worth);
  return { low, high, tiles, questions };
}

/** Other ways out for the classes in choice.drop, cheapest worst case first. */
export function rescues(s, choice) {
  const drop = choice.drop ?? [];
  if (!drop.length) return [];
  const options = [];
  const push = (kind, c) => options.push({ kind, choice: c });
  const size = sum(s.courses.filter((c) => drop.includes(c.id)).map((c) => c.credits));

  for (let add = 1; add <= (s.lateStartMax ?? 0); add++) push('add', { drop, add });
  push('summer', { drop, summer: size });
  for (let add = 1; add <= (s.lateStartMax ?? 0); add++) push('add-summer', { drop, add, summer: size });
  if (s.phase === 'early') push('later', { drop, later: true });
  // Schools usually grant an incomplete only when most of the work is done.
  if (s.daysDone / s.daysInTerm >= 0.6) push('incomplete', { incomplete: drop });
  if (drop.length === 1) {
    for (const c of s.courses) {
      if (drop.includes(c.id) || c.needed) continue;
      push('swap', { drop: [c.id] });
      for (let add = 1; add <= (s.lateStartMax ?? 0); add++) push('swap-add', { drop: [c.id], add });
    }
  }

  const plain = analyze(s, choice);
  const score = (a) => [a.high.critical ? 1 : 0, a.high.atStake ? 1 : 0, worst(a.high), worst(a.low)];
  const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  // When the cost is the same, the simpler step comes first.
  const effort = { later: 1, add: 2, swap: 2, incomplete: 3, summer: 4, 'swap-add': 5, 'add-summer': 6 };
  const best = {};
  for (const o of options) {
    o.result = analyze(s, o.choice);
    o.saves = worst(plain.high) - worst(o.result.high);
    if (less(score(o.result), score(plain)) >= 0) continue;
    const old = best[o.kind];
    if (!old || less(score(o.result), score(old.result)) < 0) best[o.kind] = o;
  }
  const ranked = Object.values(best).sort((a, b) => less(score(a.result), score(b.result)) || effort[a.kind] - effort[b.kind]);
  // Leave out anything that costs more than dropping, unless it is the only way to avoid a serious risk.
  return ranked.filter((o, i) => i === 0 || o.saves > 0);
}
