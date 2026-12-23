import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLevels, toLua } from '../scripts/build-levels.mjs';

test('the game file matches the rules engine', () => {
  const saved = readFileSync(new URL('../game/main/levels.lua', import.meta.url), 'utf8');
  assert.equal(saved, toLua(buildLevels()), 'run: node scripts/build-levels.mjs');
});

test('every level can be solved with a plan that loses nothing', () => {
  for (const level of buildLevels()) assert.equal(level.best, 0, level.name);
});

test('the levels do not all have the same answer', () => {
  const answers = buildLevels().map((l) => Object.entries(l.outcomes)
    .filter(([, o]) => o.damage === l.best && o.calls === l.bestCalls).map(([bits]) => bits).join());
  assert.ok(new Set(answers).size >= 4, answers.join(' | '));
});
