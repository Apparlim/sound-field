// Shows the field. Everything here is a ready-made picture on a plain 2D canvas,
// so it doesn't need WebGL or a strong graphics chip. The pictures come from art/.
//
// Positions use "slope": how far something is sideways or up, divided by how far away it is.
// The eye is 2.35 m above the ground, so ground that is d metres away sits at -2.35 / d.

const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TREES = [[6,-11],[6,14],[-33,7],[-37,-6],[15,-39],[10,23],[21,13],[5,-21],[-22,25],[19,-44],[-22,34],[-26,-45],[-48,-35],[-30,43],[-9,24],[-10,-14],[-10,9],[-45,17],[35,20],[-10,-24],[-31,-14],[-31,20],[37,41],[36,-13],[-8,35],[14,2],[-18,-2],[-44,10],[18,36],[0,-41],[49,-18],[4,39],[38,2],[27,-23],[42,14],[-15,-32]];

function makeView(canvas, animals) {
  const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true });   // drawn without the graphics chip
  const EYE = 2.35, FIELD = { top: .55, bottom: -1 };
  const MIRA = { left: -.16, right: .16, top: -.1, bottom: -.55, feet: -EYE / 4.6 };
  const ANIMAL_AWAY = 8.5, TURN = Math.PI * 2;

  const pictures = {};
  const load = name => {
    const img = pictures[name] = new Image();
    img.src = `pictures/${name}.webp`;
  };
  ['field', 'mira-title-body', 'mira-title-scarf', 'mira-back-body', 'mira-back-scarf', 'grass-0', 'grass-1', 'grass-2', ...animals].forEach(load);
  const ready = img => img.complete && img.naturalWidth > 0;

  // Sunlight from the top left and a darker bottom edge. Painted once, very small, then stretched:
  // a full-size CSS gradient here halved the speed on a laptop without a working graphics chip.
  const light = document.createElement('canvas');
  light.width = 160; light.height = 90;
  {
    const l = light.getContext('2d'), sun = l.createRadialGradient(0, 0, 0, 0, 0, 1), low = l.createLinearGradient(0, 65, 0, 90);
    low.addColorStop(0, '#0a1a0c00'); low.addColorStop(1, '#0a1a0c66');
    l.fillStyle = low; l.fillRect(0, 0, 160, 90);
    sun.addColorStop(0, '#fff3b8b0'); sun.addColorStop(.62, '#fff3b800');
    l.setTransform(144, 0, 0, 72, 19, -7);
    l.fillStyle = sun; l.fillRect(-1, -1, 3, 3);
  }

  // Loose tufts of grass that sway in front of the painted field, furthest first
  let seed = 5;
  const rand = (a, b) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);
  const tufts = Array.from({ length: 170 }, () => ({ angle: rand(0, TURN), away: rand(2.6, 7), size: rand(.75, 1.15), kind: Math.floor(rand(0, 3)) }))
    .sort((a, b) => b.away - a.away);
  const atFeet = Array.from({ length: 16 }, (_, i) => ({ x: (i / 15 - .5) * .84 + rand(-.03, .03), away: rand(4.15, 4.5), size: rand(.6, .85), kind: i % 3 }));
  const specks = Array.from({ length: 26 }, () => ({ angle: rand(0, TURN), y: rand(-.35, .25), size: rand(.003, .008), pace: rand(.4, 1) }));

  let W = 0, H = 0, unit = 1, time = 0, shown = null, born = 0, aside = 0, detail = 1, spent = 0, frames = 0;

  function resize() {
    const w = innerWidth, h = innerHeight;
    const scale = detail * Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.2e6 / (w * h)));
    W = canvas.width = Math.max(1, Math.round(w * scale));
    H = canvas.height = Math.max(1, Math.round(h * scale));
  }

  const lean = (x, away) => Math.sin(time * 1.6 + x * 5 + away) * .1 + Math.sin(time * 3.7 + x * 11) * .035;
  function drawTuft(kind, x, y, size, bend) {
    const img = pictures['grass-' + kind];
    if (!ready(img)) return;
    g.setTransform(1, 0, -bend, 1, x, y);              // keep the roots still and slide the tips
    g.drawImage(img, -size / 2, -size * .97, size, size);
  }

  return {
    trees: TREES, yaw: 0, sounding: false,
    showAnimal(name, angle) { shown = { name, angle }; born = time; },
    hideAnimal() { shown = null; },

    draw(dt, title) {
      if (!W) resize();
      const tall = innerHeight > innerWidth, phone = innerWidth <= 620;
      if (!STILL) time += dt;
      const half = tall ? .6 : .445, middle = title && phone ? -.36 : -.13;
      unit = H / 2 / half;                              // pixels per unit of slope
      const X = s => W / 2 + s * unit, Y = s => H / 2 - (s - middle) * unit;
      const yaw = ((this.yaw * Math.PI / 180) % TURN + TURN) % TURN;
      const turnTo = a => ((a - yaw + Math.PI) % TURN + TURN) % TURN - Math.PI;

      // field
      g.setTransform(1, 0, 0, 1, 0, 0);
      const field = pictures.field;
      if (ready(field)) {
        const wide = TURN * unit, top = Y(FIELD.top), high = (FIELD.top - FIELD.bottom) * unit;
        for (let x = W / 2 - yaw * unit - wide; x < W; x += wide) if (x + wide > 0) g.drawImage(field, x, top, wide + 1, high);
      } else {
        g.fillStyle = '#7fb24a';
        g.fillRect(0, 0, W, H);
      }

      // the animal you found
      if (shown && ready(pictures[shown.name])) {
        const age = STILL ? 1 : Math.min(1, (time - born) / .5), pop = Math.max(.01, 1 + 2.7 * (age - 1) ** 3 + 1.7 * (age - 1) ** 2);
        const size = 1.6 * 1.6 / ANIMAL_AWAY * unit, x = X(turnTo(shown.angle * Math.PI / 180));
        const ground = Y((.12 - EYE) / ANIMAL_AWAY), hop = Math.abs(Math.sin(time * 3.4)) * size * .06;
        g.fillStyle = '#1f4a1a55';
        g.beginPath(); g.ellipse(x, ground, size * .3 * pop, size * .06 * pop, 0, 0, TURN); g.fill();
        g.setTransform(pop, 0, 0, pop, x, ground - hop);
        g.drawImage(pictures[shown.name], -size / 2, -size * .92, size, size);
      }

      // Mira. When an animal appears she steps aside so you can see it.
      aside += ((shown ? 1 : 0) - aside) * (STILL ? 1 : Math.min(1, dt * 4));
      const grow = title ? (phone ? 1.05 : 1.45) : 1;
      const home = title && !phone ? W * (W > H * 1.3 ? .72 : .8) : X(-aside * Math.min(.2, W / unit * .23));
      const feet = title && !phone ? H * .97 : Y(MIRA.feet), pose = title ? 'title' : 'back';
      const body = pictures[`mira-${pose}-body`], scarf = pictures[`mira-${pose}-scarf`];
      for (const t of tufts) if (t.away >= 4.6) loose(t);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#1f4a1a66';
      g.beginPath(); g.ellipse(home + .02 * unit * grow, feet, .1 * unit * grow, .022 * unit * grow, 0, 0, TURN); g.fill();
      if (this.sounding) for (const k of STILL ? [.4] : [time * .7 % 1, (time * .7 + .5) % 1]) {
        g.strokeStyle = `rgba(255,248,205,${(1 - k) * .9})`;
        g.lineWidth = .006 * unit;
        g.beginPath(); g.ellipse(home, feet - .1 * unit, (.09 + k * .36) * unit, (.035 + k * .14) * unit, 0, 0, TURN); g.stroke();
      }
      const breathe = 1 + .006 * Math.sin(time * 2.2);
      const part = (img, angle) => {
        if (!ready(img)) return;
        const px = .02 * unit, py = -.25 * unit;         // the scarf turns around her neck
        g.setTransform(grow, 0, 0, grow * breathe, home, feet);
        if (angle) { g.translate(px, py); g.rotate(angle); g.translate(-px, -py); }
        g.drawImage(img, MIRA.left * unit, (MIRA.feet - MIRA.top) * unit, (MIRA.right - MIRA.left) * unit, (MIRA.top - MIRA.bottom) * unit);
      };
      part(body, 0);
      part(scarf, Math.sin(time * 2.6) * .09 + .02);
      for (const t of atFeet) drawTuft(t.kind, home + t.x * .32 * unit * grow, feet + (EYE / t.away + MIRA.feet) * unit * .8, t.size * .7 / t.away * unit * grow, lean(t.x * 3, t.away));
      for (const t of tufts) if (t.away < 4.6) loose(t);

      function loose(t) {
        const x = X(turnTo(t.angle)), size = t.size * .7 / t.away * unit;
        if (x > -size && x < W + size) drawTuft(t.kind, x, Y(-EYE / t.away), size, lean(t.angle, t.away));
      }

      // specks of sunlight
      g.setTransform(1, 0, 0, 1, 0, 0);
      for (const s of specks) {
        const x = X(turnTo(s.angle + Math.sin(time * .25 * s.pace) * .12)), y = Y(s.y + Math.sin(time * .5 * s.pace + s.angle) * .05), r = s.size * unit;
        g.fillStyle = '#fff7c84d'; g.beginPath(); g.arc(x, y, r * 1.9, 0, TURN); g.fill();
        g.fillStyle = '#fffbe3dd'; g.beginPath(); g.arc(x, y, r * .8, 0, TURN); g.fill();
      }

      g.drawImage(light, 0, 0, W, H);

      // slow computer? draw a smaller picture
      spent += dt * 1000;
      if (++frames === 40) {
        if (spent / frames > 32 && detail > .6) { detail -= .15; resize(); }
        spent = frames = 0;
      }
    },
    resize
  };
}
