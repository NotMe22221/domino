import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STUDENTS } from '../engine/students.js';
import { buildLevels, toLua } from '../scripts/build-levels.mjs';

test('the game file matches the rules engine', () => {
  const saved = readFileSync(new URL('../game/main/levels.lua', import.meta.url), 'utf8');
  assert.equal(saved, toLua(buildLevels()), 'run: node scripts/build-levels.mjs');
});

test('every student is in the game once', () => {
  assert.deepEqual(buildLevels().map((l) => l.id).sort(), STUDENTS.map((s) => s.id).sort());
});

test('good calls always beat bad ones', () => {
  for (const level of buildLevels()) assert.ok(level.plain === 0 || level.best <= level.plain / 4, level.name);
});

test('the levels do not all have the same answer', () => {
  const answers = buildLevels().map((l) => Object.entries(l.outcomes)
    .filter(([, o]) => o.damage === l.best && o.calls === l.bestCalls).map(([bits]) => bits).join());
  assert.ok(new Set(answers).size >= 6, answers.join(' | '));
});
