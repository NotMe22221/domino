// The "use your own numbers" form. Reads and writes one student object.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

const NUMBER = (key, label, note, scale = 1) => ({ key, label, note, scale });
const GROUPS = [
  { title: 'This term', select: [
    { key: 'phase', label: 'Where are you in the term?', options: [['before', 'Not started yet'], ['early', 'Before the drop deadline'], ['late', 'After it, so I get a W']] },
  ], number: [NUMBER('otherTermCredits', 'Credits in the other term', 'The fall or spring that is not this one')], check: [['f1', 'I am on an F-1 visa']] },
  { title: 'Federal aid', number: [NUMBER('pellYear', 'Pell Grant for the year'), NUMBER('loanYear', 'Federal loans for the year')] },
  { title: 'Your record and plan', number: [NUMBER('attempted', 'Credits tried so far', 'Include Ws and Fs, not this term'), NUMBER('earned', 'Credits passed'), NUMBER('gpa', 'GPA'), NUMBER('termCost', 'Cost of one extra term', 'Tuition and living costs, after grants')] },
];
// These start at common values, so most people can leave them alone.
const DETAILS = [
  { title: 'Term and loans', select: [{ key: 'term', label: 'Term', options: [['fall', 'Fall'], ['spring', 'Spring']] }],
    number: [NUMBER('daysDone', 'Days of the term done'), NUMBER('daysInTerm', 'Days in the term'), NUMBER('lateStartMax', 'Late-start credits you could add'), NUMBER('loanLimit', 'Your yearly loan limit', 'Dependent students: $5,500, then $6,500, then $7,500')],
    check: [['aidPaid', 'This term\'s aid is already paid out'], ['hasOldLoans', 'I have older federal loans']] },
  { title: 'School rules and prices', number: [NUMBER('minPace', 'Pass rate your school requires, %', 'Often 67%', 100), NUMBER('minGpa', 'GPA your school requires for aid'), NUMBER('degreeCredits', 'Credits for your degree'), NUMBER('creditsPerTerm', 'Credits you plan per term'), NUMBER('maxPerTerm', 'Most credits you could manage'), NUMBER('perCredit', 'Price per credit'), NUMBER('summerPerCredit', 'Summer price per credit'), NUMBER('refundShare', 'Tuition refund if you drop now, %', '', 100)],
    check: [['perCreditBilling', 'My school charges per credit']] },
];

export function drawForm(form, s, changed) {
  const redraw = () => drawForm(form, s, changed);
  const number = (get, set, id, props = {}) => {
    const i = el('input', { type: 'number', min: 0, step: 'any', id, value: get(), ...props });
    i.addEventListener('input', () => { const v = Number(i.value); if (i.value !== '' && v >= 0 && Number.isFinite(v)) { set(v); changed(); } });
    return i;
  };
  const label = (text, input, note) => { const l = el('label', {}, text, input); if (note) l.append(el('small', { textContent: note })); return l; };

  const classes = el('fieldset', {}, el('legend', { textContent: 'Your classes' }));
  s.courses.forEach((c, i) => {
    const name = el('input', { value: c.name, id: `c-name-${i}`, maxLength: 40 });
    name.addEventListener('input', () => { c.name = name.value || 'Class'; changed(); });
    const need = el('input', { type: 'checkbox', checked: c.needed, id: `c-need-${i}` });
    need.addEventListener('change', () => { c.needed = need.checked; changed(); });
    const remove = el('button', { type: 'button', textContent: 'Remove', disabled: s.courses.length === 1 });
    remove.setAttribute('aria-label', `Remove ${c.name}`);
    remove.onclick = () => { s.courses.splice(i, 1); s.drop = s.drop.filter((id) => id !== c.id); changed(); redraw(); };
    const check = el('label', { className: 'check' }, need, 'Later classes need it');
    classes.append(el('div', { className: 'line' }, label('Class', name), label('Credits', number(() => c.credits, (v) => { c.credits = v; }, `c-credits-${i}`, { max: 12 })), check, remove));
  });
  const addClass = el('button', { type: 'button', textContent: 'Add a class' });
  addClass.onclick = () => { s.courses.push({ id: `x${Date.now()}`, name: 'New class', credits: 3, needed: false }); changed(); redraw(); };
  classes.append(addClass);

  const awards = el('fieldset', {}, el('legend', { textContent: 'Scholarships and state grants' }));
  s.scholarships.forEach((a, i) => {
    const name = el('input', { value: a.name, id: `a-name-${i}`, maxLength: 40 });
    name.addEventListener('input', () => { a.name = name.value || 'Scholarship'; changed(); });
    const f = (key, text) => label(text, number(() => a[key], (v) => { a[key] = key === 'yearsLeft' ? Math.floor(v) : v; }, `a-${key}-${i}`));
    const remove = el('button', { type: 'button', textContent: 'Remove' });
    remove.setAttribute('aria-label', `Remove ${a.name}`);
    remove.onclick = () => { s.scholarships.splice(i, 1); changed(); redraw(); };
    awards.append(el('div', { className: 'line award' }, label('Name', name), f('perYear', '$ a year'), f('minCredits', 'Credits a term'), f('minYearCredits', 'Credits a year'), f('minGpa', 'GPA needed'), f('yearsLeft', 'Years left'), remove));
  });
  const addAward = el('button', { type: 'button', textContent: 'Add a scholarship' });
  addAward.disabled = s.scholarships.length >= 5;
  addAward.onclick = () => { s.scholarships.push({ id: `x${Date.now()}`, name: 'Scholarship', perYear: 1000, minCredits: 12, minYearCredits: 0, minGpa: 0, yearsLeft: 1 }); changed(); redraw(); };
  awards.append(addAward);

  const group = (g) => {
    const f = el('fieldset', {}, el('legend', { textContent: g.title }));
    for (const x of g.select ?? []) {
      const pick = el('select', { id: `n-${x.key}` }, ...x.options.map(([value, textContent]) => el('option', { value, textContent, selected: s[x.key] === value })));
      pick.addEventListener('change', () => {
        s[x.key] = pick.value;
        // Keep the day count in step with the answer. It can still be changed under More details.
        if (x.key === 'phase') { s.daysDone = Math.round(s.daysInTerm * { before: 0, early: 0.08, late: 0.52 }[pick.value]); show('daysDone'); }
        changed();
      });
      f.append(label(x.label, pick));
    }
    for (const x of g.number ?? []) f.append(label(x.label, number(() => Math.round(s[x.key] * x.scale * 100) / 100, (v) => {
      // "67%" on a form means two-thirds in the federal examples.
      s[x.key] = x.key === 'minPace' && v === 67 ? 2 / 3 : v / x.scale;
      if (x.key === 'lateStartMax') s[x.key] = Math.min(12, Math.floor(v));
      if (x.key === 'loanYear' && s.loanLimit < v) { s.loanLimit = v; show('loanLimit'); }
    }, `n-${x.key}`), x.note));
    for (const [key, text] of g.check ?? []) {
      const box = el('input', { type: 'checkbox', checked: s[key], id: `n-${key}` });
      box.addEventListener('change', () => { s[key] = box.checked; changed(); });
      f.append(el('label', { className: 'check' }, box, text));
    }
    return f;
  };
  const show = (key) => { const i = form.querySelector(`#n-${key}`); if (i) i.value = s[key]; };
  const wasOpen = form.querySelector('details')?.open ?? false;
  const more = el('details', { open: wasOpen }, el('summary', { textContent: 'More details' }), el('p', { textContent: 'These start at common values. Change them if you know yours.' }), ...DETAILS.map(group));
  const [term, aid, record] = GROUPS.map(group);
  form.replaceChildren(classes, term, aid, awards, record, more);
}
