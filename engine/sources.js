// Every rule in rules.js points at one of these pages.
const H = 'https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027';

export const SOURCES = {
  pellIntensity: { label: 'FSA Handbook, Vol. 7 Ch. 3: Pell enrollment intensity', url: `${H}/vol7/ch3-pell-grant-enrollment-intensity-and-cost-attendance` },
  pellRecalc: { label: 'FSA Handbook, Vol. 7 Ch. 7: Pell recalculation', url: `${H}/vol7/ch7-initial-calculations-recalculations-and-overawards` },
  loanReduction: { label: 'FSA Handbook, Vol. 8 Ch. 4: reduced annual loan limits', url: `${H}/vol8/ch4-annual-aggregate-and-lifetime-loan-limits` },
  loanFaq: { label: 'Education Department FAQ on reduced loan limits, July 2026', url: 'https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf' },
  halfTime: { label: 'FSA Handbook, Vol. 8 Ch. 1: half-time enrollment for loans', url: `${H}/vol8/ch1-student-and-parent-eligibility-direct-loans` },
  sap: { label: 'FSA Handbook, Vol. 1 Ch. 1: satisfactory academic progress', url: `${H}/vol1/ch1-school-determined-requirements` },
  withdrawAll: { label: 'FSA Handbook, Vol. 5: withdrawals and the return of federal aid', url: `${H}/vol5/ch1-general-requirements-withdrawals-and-return-title-iv-funds` },
  visa: { label: 'Study in the States: full course of study', url: 'https://studyinthestates.dhs.gov/students/study/full-course-of-study' },
  yours: { label: 'Your own award terms and degree plan', url: null },
};
