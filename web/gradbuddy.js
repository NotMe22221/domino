// GradBuddy Plan API: https://plan.gradbuddy.io/openapi.yaml (no key needed)
const API = 'https://plan.gradbuddy.io/v1';

async function call(path, body) {
  let res;
  try {
    res = await fetch(API + path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('GradBuddy could not be reached. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!data) throw new Error(`GradBuddy is having trouble right now${res.ok ? '' : ` (error ${res.status})`}. Try again in a minute.`);
  if (!res.ok) {
    if (res.status === 429) throw new Error('GradBuddy is busy right now. Try again in a minute.');
    const why = data.message ?? data.error?.message ?? (typeof data.error === 'string' ? data.error : '');
    if (why.startsWith('person.college')) throw new Error("GradBuddy doesn't know that college. Check the state, then pick a college from the list.");
    if (why.startsWith('person.major')) throw new Error("GradBuddy doesn't list that major at this college. Pick one from the list.");
    throw new Error(why || `GradBuddy answered with an error (${res.status}).`);
  }
  return data;
}

export const colleges = (state) => call(`/colleges?state=${encodeURIComponent(state)}`);
export const majors = (id) => call(`/colleges/${encodeURIComponent(id)}/majors?view=families`).then((d) => d.majors);

/**
 * Plans the same student twice: as things are, and with `extra` dollars to cover.
 * GradBuddy grows yearly costs, so the extra is split to add up to the right total.
 */
export async function compare(who, extra) {
  const partner = 'domino-app';
  const first = await call('/plan', { partner, person: who });
  const p = first.person;
  const growth = 1 + p.tuition_increase_rate;
  let years = 0;
  for (let y = 0; y < p.graduation_time; y++) years += growth ** y;
  const second = await call('/plan', { partner, person: { ...who, scholarships: p.scholarships, other_expenses: p.other_expenses + extra / years } });
  return { before: read(first), after: read(second) };
}

const read = (d) => ({
  ok: d.outcome.kind === 'plan',
  repaid: d.result?.total_cost ?? 0,
  borrowed: d.result?.total_borrowed ?? 0,
  title: d.explanation.title,
  fixes: d.explanation.fixes ?? [],
  link: d.link?.url,
  private: (d.headline?.breakdown?.loans ?? []).filter((x) => x.name.startsWith('Private')).reduce((n, x) => n + x.borrowed, 0),
  privateRate: d.person.loan_offers[0]?.rate,
});
