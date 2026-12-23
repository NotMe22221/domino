// Made-up students. The website uses them as examples and the game uses them as levels.
const base = {
  fullTime: 12, term: 'fall', phase: 'late', daysDone: 55, daysInTerm: 105, aidPaid: true, otherTermCredits: 12,
  pellYear: 0, loanYear: 0, loanLimit: 5500, hasOldLoans: false, scholarships: [],
  attempted: 30, earned: 30, gpa: 3.0, minPace: 2 / 3, minGpa: 2.0,
  degreeCredits: 120, creditsPerTerm: 15, maxPerTerm: 16, termCost: 9800,
  perCreditBilling: false, perCredit: 320, summerPerCredit: 320, refundShare: 0,
  lateStartMax: 3, f1: false, policy: {},
};
const course = (id, name, credits, needed = false) => ({ id, name, credits, needed });

export const STUDENTS = [
  {
    ...base, id: 'maya', name: 'Maya', blurb: 'Second year, Pell Grant, one scholarship',
    courses: [course('chem', 'Organic Chemistry', 4, true), course('stat', 'Statistics', 3), course('hist', 'World History', 3), course('psych', 'Psychology', 3)],
    pellYear: 5200, loanYear: 6500, loanLimit: 6500, otherTermCredits: 13,
    scholarships: [{ id: 'merit', name: 'Merit scholarship', perYear: 3000, minCredits: 12, minGpa: 3.0, minYearCredits: 0, yearsLeft: 2 }],
    attempted: 32, earned: 32, gpa: 3.3, creditsPerTerm: 15, drop: ['chem'],
  },
  {
    ...base, id: 'jordan', name: 'Jordan', blurb: 'First year with a full 16-credit load',
    courses: [course('calc', 'Calculus I', 4), course('eng', 'Writing', 3), course('bio', 'Biology', 3), course('art', 'Drawing', 3), course('soc', 'Sociology', 3)],
    pellYear: 7395, loanYear: 3500, loanLimit: 5500, otherTermCredits: 15, phase: 'early', daysDone: 9,
    scholarships: [{ id: 'state', name: 'State grant', perYear: 2400, minCredits: 12, minGpa: 0, minYearCredits: 24, yearsLeft: 3 }],
    attempted: 0, earned: 0, gpa: 3.0, creditsPerTerm: 15, drop: ['art'],
  },
  {
    ...base, id: 'sam', name: 'Sam', blurb: 'Two hard semesters already behind them',
    courses: [course('phys', 'Physics', 4), course('lab', 'Data Structures', 4), course('econ', 'Economics', 3), course('film', 'Film Studies', 3)],
    pellYear: 6400, loanYear: 5500, loanLimit: 6500, otherTermCredits: 12, attempted: 47, earned: 30, gpa: 2.4,
    creditsPerTerm: 15, drop: ['phys'],
  },
  {
    ...base, id: 'priya', name: 'Priya', blurb: 'International student on an F-1 visa',
    courses: [course('alg', 'Algorithms', 4), course('sys', 'Operating Systems', 4), course('tech', 'Technical Writing', 4)],
    scholarships: [{ id: 'intl', name: 'Global scholarship', perYear: 8000, minCredits: 12, minGpa: 3.2, minYearCredits: 0, yearsLeft: 1 }],
    attempted: 60, earned: 60, gpa: 3.6, creditsPerTerm: 15, f1: true, daysDone: 70, termCost: 16500, drop: ['sys'],
  },
  {
    ...base, id: 'leo', name: 'Leo', blurb: 'Works full time, studies half time, has older loans',
    courses: [course('acct', 'Accounting', 3), course('law', 'Business Law', 3)],
    pellYear: 4200, loanYear: 3000, loanLimit: 7500, otherTermCredits: 6, phase: 'early', daysDone: 8, aidPaid: false, hasOldLoans: true,
    attempted: 72, earned: 66, gpa: 3.1, creditsPerTerm: 6, maxPerTerm: 7, termCost: 2600, perCreditBilling: true, refundShare: 1, drop: ['law'],
  },
  {
    ...base, id: 'ben', name: 'Ben', blurb: 'Nursing student with one tough lab class',
    courses: [course('anat', 'Anatomy', 4, true), course('nutr', 'Nutrition', 3), course('ethic', 'Ethics', 4), course('span', 'Spanish', 4)],
    pellYear: 4800, loanYear: 5500, loanLimit: 5500, otherTermCredits: 15,
    scholarships: [{ id: 'nurse', name: 'Nursing scholarship', perYear: 4000, minCredits: 12, minGpa: 2.5, minYearCredits: 0, yearsLeft: 2 }],
    attempted: 30, earned: 30, gpa: 3.1, drop: ['anat'],
  },
  {
    ...base, id: 'nina', name: 'Nina', blurb: 'First year with a state scholarship',
    courses: [course('chem', 'Chemistry', 4), course('phil', 'Philosophy', 4), course('micro', 'Microeconomics', 4), course('comp', 'Programming', 4)],
    pellYear: 3600, loanYear: 3500, loanLimit: 5500, otherTermCredits: 15, term: 'spring', lateStartMax: 2,
    scholarships: [{ id: 'promise', name: 'Promise scholarship', perYear: 5000, minCredits: 12, minGpa: 2.5, minYearCredits: 30, yearsLeft: 3 }],
    attempted: 15, earned: 15, gpa: 3.2, drop: ['chem'],
  },
];

/** A starting point for someone entering their own numbers: four classes and no aid yet. */
export const BLANK = {
  ...base, id: 'mine', name: 'You',
  courses: [1, 2, 3, 4].map((n) => course(`c${n}`, `Class ${n}`, 3)), drop: ['c1'],
};
