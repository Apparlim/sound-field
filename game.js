{
  const $ = id => document.getElementById(id);
  const names = Object.keys(ANIMALS), CHASE_SECONDS = 3.6;
  let world;

  // If 3D won't start or crashes, the sounds, the map and the buttons still work.
  function no3D() {
    world = null;
    $('view').style.visibility = 'hidden';
    $('title').querySelector('p').textContent = "The 3D field couldn't start. Close and reopen your browser to bring it back. You can still play with the sounds and the map.";
  }
  $('view').addEventListener('webglcontextlost', () => {
    try { localStorage.setItem('sound-field-lite', '1'); } catch {}   // use the simpler field next time
    no3D();
  });
  try { world = makeWorld($('view')); } catch (e) { console.error(e); no3D(); }

  let speaker = null;
  const getSpeaker = () => speaker ??= new Speaker();
  let screen = 'title', level = LEVELS[0], round = 0, scores = [], misses = [], hidden = null, listens = 0;
  let guessing = false, yaw = 0, turning = 0, facing = null, answer = null;

  /* ---- best scores, kept in this browser only ---- */
  const readBest = () => { try { return JSON.parse(localStorage.getItem('sound-field-best')) || {}; } catch { return {}; } };
  function saveBest(id, score) {
    const all = readBest();
    if (score <= (all[id] ?? -1)) return false;
    all[id] = score;
    try { localStorage.setItem('sound-field-best', JSON.stringify(all)); } catch {}
    return true;
  }

  /* ---- words on screen ---- */
  const icon = name => `<svg viewBox="-64 -62 128 124">${ANIMALS[name].art}</svg>`;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const say = text => { $('line').textContent = text; };
  let noticeTimer;
  function notice(text) {
    $('notice').textContent = text;
    $('notice').classList.add('on');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $('notice').classList.remove('on'), 3500);
  }
  function setScreen(name) {
    screen = name;
    document.body.className = 'on-' + name;
    $('result').hidden = name !== 'result';
  }

  /* ---- round map ---- */
  const spot = (angle, r) => [Math.sin(angle * Math.PI / 180) * r, -Math.cos(angle * Math.PI / 180) * r];
  $('map').innerHTML = `<defs><clipPath id="disc"><circle r="50"/></clipPath></defs>
    <circle r="57" fill="#17241a"/><circle r="54" fill="#ffd23f"/><circle r="50" fill="#8fc15a"/>
    <g clip-path="url(#disc)"><path d="M-60 24Q-20 6 4 28T60 20V60H-60Z" fill="#7bb04a"/>
    ${(world?.trees || []).map(([x, z]) => `<circle cx="${(x * .95).toFixed(1)}" cy="${(z * .95).toFixed(1)}" r="4.500" fill="#4f8a35"/>`).join('')}<g id="mapAnswer"></g></g>
    <circle r="50" fill="none" stroke="#17241a" stroke-width="2"/>
    ${[0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M-4-57L0-49 4-57Z" fill="#17241a"/>`).join('')}
    <g id="mapYou"><path d="M0 0L-19-46A50 50 0 0 1 19-46Z" fill="#fff" opacity=".38"/><path d="M0-9L7 7 0 3-7 7Z" fill="#e4633f" stroke="#17241a" stroke-width="2" stroke-linejoin="round"/></g>`;

  function mapAnswer(guess) {
    if (guess == null) { $('mapAnswer').innerHTML = ''; return; }
    const [x, y] = spot(hidden.end, 36), [gx, gy] = spot(guess, 48);
    let trail = '';
    if (level.moves) trail = `<path fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3" d="M${Array.from({ length: 31 }, (_, i) => spot(hidden.start + (hidden.end - hidden.start) * i / 30, 36).map(v => v.toFixed(1)).join(' ')).join('L')}"/>`;
    $('mapAnswer').innerHTML = `${trail}<path d="M0 0L${gx} ${gy}" stroke="#e4633f" stroke-width="3" stroke-dasharray="4 3"/>
      <circle cx="${x}" cy="${y}" r="12" fill="#fff"/><g transform="translate(${x} ${y}) scale(.17)">${ANIMALS[hidden.animal].art}</g>`;
  }

  /* ---- playing ---- */
  function showListens() {
    $('listenText').textContent = guessing ? `Listen again (${listens})` : 'Hear it again';
    $('listen').disabled = guessing && listens < 1;
  }
  function listen() {
    if (!hidden) return;
    if (guessing) { if (listens < 1) return; listens--; }
    showListens();
    const { start, end, animal } = hidden, length = VOICES[animal].length;
    if (world) world.sounding = true;
    getSpeaker().play(animal, {
      direction: t => start + (end - start) * Math.min(1, t / CHASE_SECONDS) - yaw,
      times: level.moves ? Math.ceil((CHASE_SECONDS + 1.6) / length) : Math.ceil(4.5 / length),
      echo: level.echo,
      done: () => { if (world) world.sounding = false; }
    });
  }

  function startRound() {
    let animal;
    do animal = pick(names); while (hidden && animal === hidden.animal);
    hidden = { ...newRound(level), animal };
    guessing = true; listens = LISTENS; yaw = 0; facing = null; turning = 0;
    document.body.classList.remove('answered');
    world?.hideAnimal();
    mapAnswer(null);
    $('quest').textContent = `Find the hidden animal! ${round + 1}/${ROUNDS}`;
    $('pointText').textContent = "It's this way!";
    say(level.moves ? 'It\'s moving! Turn to where it stops, then point.'
      : round === 0 ? 'Shh… hear that? Turn until it sounds straight ahead, then point.'
      : pick(['There! Another one. Where is it?', 'I hear something new…', 'Listen… it\'s close.', 'Okay, which way this time?']));
    listen();
  }

  function startLevel(l) {
    level = l; round = 0; scores = []; misses = [];
    $('log').replaceChildren();
    setScreen('play');
    $('view').focus({ preventScroll: true });
    startRound();
  }

  function guess() {
    guessing = false; turning = 0;
    getSpeaker().stop();
    if (world) world.sounding = false;
    document.body.classList.add('answered');
    const at = wrap(yaw), miss = gap(at, hidden.end), points = scoreFor(miss), who = ANIMALS[hidden.animal].name;
    scores.push(points); misses.push(miss);
    world?.showAnimal(hidden.animal, hidden.end);
    mapAnswer(at);
    facing = hidden.end;
    const row = document.createElement('div');
    row.innerHTML = `${icon(hidden.animal)}<b></b><span></span>`;
    row.children[1].textContent = who[4].toUpperCase() + who.slice(5);
    row.children[2].textContent = '+' + points;
    $('log').append(row);
    say(points === 100 ? `Perfect! ${who[0].toUpperCase() + who.slice(1)} was right there!`
      : mixedUpFrontAndBack(at, hidden.end) ? `Oh! It was ${who}, ${gap(hidden.end, 0) > 90 ? 'behind' : 'in front of'} us. Turn a little while it calls and you can tell.`
      : points >= 60 ? `So close! We found ${who}, only ${Math.round(miss)}° off.`
      : points > 0 ? `There's ${who}! We were ${Math.round(miss)}° off.`
      : `Whoa, ${who} was way over here, ${Math.round(miss)}° away!`);
    $('quest').textContent = `You found ${who}!`;
    $('pointText').textContent = round === ROUNDS - 1 ? 'See my score' : 'Keep going';
    showListens();
  }

  function finish() {
    getSpeaker().stop();
    if (world) world.sounding = false;
    const sum = list => list.reduce((a, b) => a + b, 0), total = sum(scores);
    $('resultLevel').textContent = level.name + ' complete!';
    $('total').textContent = total;
    $('resultText').textContent = `${total >= 425 ? 'You have ears like an owl.' : total >= 250 ? 'Good hunting.' : 'Tricky! Try turning slowly while the sound plays.'} Average miss: ${Math.round(sum(misses) / ROUNDS)}°.`;
    $('onward').hidden = level === LEVELS.at(-1);
    setScreen('result');
    $('again').focus({ preventScroll: true });
    if (saveBest(level.id, total)) notice(`Your best score for ${level.name} has been updated!`);
  }

  function act() {
    if (screen !== 'play') return;
    if (guessing) return guess();
    round++;
    round < ROUNDS ? startRound() : finish();
  }

  function toTitle() {
    speaker?.stop();
    hidden = null; guessing = false; turning = 0; facing = null;
    if (world) world.sounding = false;
    world?.hideAnimal();
    $('log').replaceChildren();
    const best = readBest();
    $('levels').replaceChildren(...LEVELS.map(l => {
      const b = document.createElement('button');
      b.innerHTML = `${l.name}<small>${l.about}</small><i></i>`;
      b.lastElementChild.textContent = best[l.id] == null ? '' : 'Best ' + best[l.id];
      b.onclick = () => startLevel(l);
      return b;
    }));
    setScreen('title');
  }

  /* ---- turning: drag, arrow keys or the two buttons ---- */
  let dragX = null;
  const view = $('view');
  view.addEventListener('pointerdown', e => { dragX = e.clientX; facing = null; try { view.setPointerCapture(e.pointerId); } catch {} });
  view.addEventListener('pointermove', e => {
    if (dragX == null || screen !== 'play') return;
    yaw -= (e.clientX - dragX) * 150 / Math.max(480, innerWidth);
    dragX = e.clientX;
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, () => { dragX = null; });

  const way = { ArrowLeft: -1, a: -1, q: -1, ArrowRight: 1, d: 1, e: 1 };
  const keyOf = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  addEventListener('keydown', e => {
    if (screen !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = keyOf(e);
    if (way[k]) { turning = way[k]; facing = null; e.preventDefault(); }
    else if (e.repeat) return;
    else if (k === ' ' || (k === 'Enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); act(); }
    else if (k === 'r') listen();
    else if (k === 'Escape') toTitle();
  });
  // Space acts on keydown, so stop a focused button from also being clicked when it lifts
  addEventListener('keyup', e => { if (e.key === ' ' && screen === 'play') e.preventDefault(); if (way[keyOf(e)] === turning) turning = 0; });
  addEventListener('blur', () => { turning = 0; });
  for (const [id, w] of [['left', -1], ['right', 1]]) {
    $(id).addEventListener('pointerdown', () => { turning = w; facing = null; });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) $(id).addEventListener(t, () => { if (turning === w) turning = 0; });
    $(id).addEventListener('contextmenu', e => e.preventDefault());
    $(id).addEventListener('click', e => { if (e.detail === 0) yaw += w * 10; });
  }

  $('testLeft').onclick = () => getSpeaker().play('duck', { direction: () => 270, times: 1 });
  $('testRight').onclick = () => getSpeaker().play('duck', { direction: () => 90, times: 1 });
  $('listen').onclick = listen;
  $('point').onclick = act;
  $('quit').onclick = $('toTitle').onclick = toTitle;
  $('again').onclick = () => startLevel(level);
  $('onward').onclick = () => startLevel(LEVELS[LEVELS.indexOf(level) + 1]);

  let last = performance.now();
  function tick(now) {
    if (now - last < 14) return requestAnimationFrame(tick);   // 60 pictures a second is plenty, even on fast screens
    const dt = Math.min(.1, Math.max(0, now - last) / 1000);
    last = now;
    yaw += turning * dt * 80;
    if (facing != null) {                                    // look round at the animal
      let d = wrap(facing - yaw);
      if (d > 180) d -= 360;
      yaw += STILL ? d : d * Math.min(1, dt * 5);
      if (Math.abs(d) < .2) facing = null;
    }
    if (screen === 'title' && !STILL) yaw += dt * 1.5;
    $('mapYou').setAttribute('transform', `rotate(${yaw.toFixed(1)})`);
    if (world) { world.yaw = yaw; world.draw(dt, screen === 'title'); }
    requestAnimationFrame(tick);
  }
  toTitle();
  requestAnimationFrame(tick);

  // On claude.ai a new version reloads the page. This keeps a game in progress.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ playing: screen === 'play', level: level.id, scores, misses }));
  hot?.ready?.(d => {
    const saved = d?.playing && LEVELS.find(l => l.id === d.level);
    if (!saved || d.scores.length >= ROUNDS) return;
    level = saved; scores = d.scores; misses = d.misses; round = scores.length;
    setScreen('play');
    startRound();
  });
}
