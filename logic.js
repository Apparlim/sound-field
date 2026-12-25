// The rules of the game. No sound or drawing here, so it is easy to test.
// Angles are in degrees: 0 is in front of you, 90 is right, 180 is behind, 270 is left.

const ROUNDS = 5;
const LISTENS = 3;   // how many times you may hear each sound

const LEVELS = [
  { id: 'meadow', name: 'Meadow', about: 'Sounds only come from in front', front: true },
  { id: 'forest', name: 'Forest', about: 'Sounds can also come from behind' },
  { id: 'cave', name: 'Cave', about: 'Echoes try to trick you', echo: true },
  { id: 'chase', name: 'Chase', about: 'The animal moves. Where does it stop?', moves: true }
];

const wrap = angle => ((angle % 360) + 360) % 360;

// Shortest distance between two directions, 0 to 180.
function gap(a, b) {
  const d = Math.abs(wrap(a) - wrap(b));
  return Math.min(d, 360 - d);
}

// Within 5 degrees is a perfect 100. At 60 degrees or more it is 0.
function scoreFor(miss) {
  if (miss <= 5) return 100;
  return Math.max(0, Math.round(100 * (60 - miss) / 55));
}

// Front and back are easy to mix up: 30 degrees sounds a lot like 150.
const mirrored = angle => wrap(180 - angle);
function mixedUpFrontAndBack(guess, answer) {
  return gap(guess, answer) > 45 && gap(mirrored(guess), answer) < 25;
}

// Choose where a sound hides. A moving sound also gets the place it starts from.
function newRound(level, random = Math.random) {
  const end = level.front ? wrap(-85 + random() * 170) : wrap(random() * 360);
  let start = end;
  if (level.moves) start = end + (random() < .5 ? -1 : 1) * (100 + random() * 100);
  return { start, end };
}

if (typeof module !== 'undefined') {
  module.exports = { ROUNDS, LISTENS, LEVELS, wrap, gap, scoreFor, mirrored, mixedUpFrontAndBack, newRound };
}
