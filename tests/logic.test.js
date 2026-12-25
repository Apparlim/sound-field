// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const g = require('../logic.js');
const { VOICES, synth } = require('../sounds.js');

test('gap goes the short way round', () => {
  assert.equal(g.gap(350, 10), 20);
  assert.equal(g.gap(0, 180), 180);
  assert.equal(g.gap(-90, 270), 0);
});

test('closer guesses never score less', () => {
  assert.equal(g.scoreFor(0), 100);
  assert.equal(g.scoreFor(5), 100);
  assert.equal(g.scoreFor(60), 0);
  assert.equal(g.scoreFor(180), 0);
  for (let m = 0; m < 180; m++) assert.ok(g.scoreFor(m) >= g.scoreFor(m + 1));
});

test('spots a front and back mix-up', () => {
  assert.equal(g.mixedUpFrontAndBack(30, 150), true);
  assert.equal(g.mixedUpFrontAndBack(30, 210), false);
  assert.equal(g.mixedUpFrontAndBack(85, 95), false);
});

test('rounds follow the rules of each level', () => {
  for (const level of g.LEVELS) for (let i = 0; i < 2000; i++) {
    const { start, end } = g.newRound(level);
    if (level.front) assert.ok(g.gap(end, 0) <= 85.001);
    const travel = Math.abs(end - start);
    level.moves ? assert.ok(travel >= 99.9 && travel <= 200.1) : assert.equal(travel, 0);
  }
});

test('every animal makes a clean sound', () => {
  for (const name of Object.keys(VOICES)) {
    const s = synth(name, 44100);
    assert.ok(s.every(Number.isFinite), name);
    const peak = s.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
    assert.ok(peak > .2 && peak <= .951, `${name} peak ${peak}`);
  }
});
