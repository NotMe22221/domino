// Turns engine results into sentences.
export const money = (n) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const range = (a, b) => (a === b ? money(a) : `${money(a)} to ${money(b)}`);
const credits = (n) => `${n} credit${n === 1 ? '' : 's'}`;

export function names(s, ids = []) {
  const list = s.courses.filter((c) => ids.includes(c.id)).map((c) => c.name);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0] ?? '';
}

export function describeWay(s, way) {
  const n = names(s, way.choice.drop ?? way.choice.incomplete);
  const { add, summer } = way.choice;
  switch (way.kind) {
    case 'add': return { title: `Drop ${n} and add a late-start class`, body: `Add at least ${credits(add)} that start later this term. Ask your registrar which classes are still open.` };
    case 'summer': return { title: `Drop ${n} and retake it in summer`, body: `Making up ${credits(summer)} in summer protects your graduation date.` };
    case 'add-summer': return { title: `Drop ${n}, add a late-start class, retake it in summer`, body: `The ${credits(add)} you add now protect your aid. The ${credits(summer)} in summer protect your graduation date.` };
    case 'later': return { title: `Drop ${n} after your school locks in Pell`, body: 'Your Pell stays whole this term, but you will get a W and may lose any tuition refund. Ask for the Pell recalculation date.' };
    case 'incomplete': return { title: `Ask for an incomplete in ${n}`, body: 'You stay enrolled and finish the work later. Your instructor has to agree.' };
    case 'swap': return { title: `Drop ${n} instead`, body: `You keep ${names(s, s.drop)} and drop the one that costs you less.` };
    case 'swap-add': return { title: `Drop ${n} instead and add a late-start class`, body: `You keep ${names(s, s.drop)}, and the ${credits(add)} you add keep your aid in place.` };
    default: return { title: way.kind, body: '' };
  }
}

export function describeQuestion(s, key) {
  if (key === 'pellRecalc') return { ask: 'If I drop now, will my Pell Grant for this term be reduced?', yes: 'It gets reduced', no: 'It stays the same' };
  if (key === 'loanAdjust') return { ask: 'If I drop now, will you change the loan already paid to me this term?', yes: 'They change it', no: 'They leave it' };
  const award = s.scholarships.find((a) => `ends:${a.id}` === key);
  return { ask: `If I miss a rule for my ${award.name} once, do I lose it for good?`, yes: 'Gone for good', no: 'I can get it back' };
}

export function email(s, keys) {
  const now = s.courses.reduce((n, c) => n + c.credits, 0);
  const gone = s.courses.filter((c) => s.drop.includes(c.id)).reduce((n, c) => n + c.credits, 0);
  const always = ['Is there a late-start class I could still add so I stay on track?', 'Is there anything else on my account that would change if I drop?'];
  const list = [...keys.map((k) => describeQuestion(s, k).ask), ...always];
  return `Hello,

I am thinking about dropping ${names(s, s.drop)}. I have ${credits(now)} now and would have ${now - gone}. Before I decide, could you tell me:

${list.map((q, i) => `${i + 1}. ${q}`).join('\n')}

Thank you,
[Your name and student ID]`;
}
