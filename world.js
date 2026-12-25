// The field: hills, grass that moves in the wind, trees, flowers and sunlight.
// Angles: 0 is where you start looking (-Z) and they grow clockwise.

const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

const localFlag = key => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };

function makeWorld(canvas) {
  const lite = localFlag('sound-field-lite');         // set after a crash, for a simpler field
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#cfe3a0', 30, 150);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
  const time = { value: 0 };
  const small = matchMedia('(pointer: coarse)').matches || innerWidth < 600;

  let seed = 11;
  const rand = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);
  const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const height = (x, z) => {
    const r = Math.hypot(x, z);
    return smooth(r, 14, 80) * (9 + 7 * Math.sin(x * .045 + 1) * Math.cos(z * .038)) + smooth(r, 4, 18) * .35 * Math.sin(x * .31) * Math.cos(z * .27);
  };

  /* light */
  scene.add(new THREE.HemisphereLight('#dcebff', '#7f9a4a', .95));
  const sun = new THREE.DirectionalLight('#ffe7ab', 1.75);
  sun.position.set(-34, 46, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 5, far: 130 });
  sun.shadow.bias = -.0012;
  sun.shadow.normalBias = .05;
  scene.add(sun);

  /* sky, with painted clouds */
  const sky = document.createElement('canvas');
  sky.width = 2048; sky.height = 512;
  const s = sky.getContext('2d'), blue = s.createLinearGradient(0, 0, 0, 512);
  blue.addColorStop(0, '#3f92d8'); blue.addColorStop(.32, '#8cc8ec'); blue.addColorStop(.5, '#eaf4cf'); blue.addColorStop(1, '#d5e7ae');
  s.fillStyle = blue; s.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 15; i++) {
    const x = rand(150, 1900), y = rand(110, 200), w = rand(60, 140);
    for (let k = 0; k < 16; k++) {
      const u = rand(-1, 1), r = w * .3 * (1.15 - Math.abs(u)) + 6;
      s.fillStyle = k < 6 ? '#dcebf4' : '#ffffff';
      s.beginPath(); s.ellipse(x + u * w, y - r * .45 + (k < 6 ? 5 : 0), r, r * .62, 0, 0, 7); s.fill();
    }
  }
  const skyMap = new THREE.CanvasTexture(sky);
  skyMap.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.BackSide, fog: false })));

  /* ground */
  const land = new THREE.PlaneGeometry(260, 260, 150, 150).rotateX(-Math.PI / 2), lp = land.attributes.position, lc = [];
  const dark = new THREE.Color('#4f8a2b'), light = new THREE.Color('#93bd48'), mix = new THREE.Color();
  const tint = (x, z) => .5 + .28 * Math.sin(x * .17 + Math.sin(z * .11) * 2) + .22 * Math.sin(z * .23 + x * .07);
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i);
    lp.setY(i, height(x, z));
    mix.copy(dark).lerp(light, tint(x, z));
    lc.push(mix.r, mix.g, mix.b);
  }
  land.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  land.computeVertexNormals();
  const ground = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  // Leaves and grass are flat cards. This lights both sides the same and bends them in the wind.
  const windy = (material, bend) => {
    material.onBeforeCompile = p => {
      p.uniforms.time = time;
      p.vertexShader = 'uniform float time;\n' + p.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 w = instanceMatrix[3].xyz; float gust = sin(time * 1.6 + w.x * .35 + w.z * .25) + .45 * sin(time * 3.7 + w.x * 1.3 + position.y * 3.);
          ${bend} }`);
      p.fragmentShader = p.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
    };
    return material;
  };
  const place = new THREE.Object3D();

  /* grass: each tuft is five curved blades */
  const gp = [], gn = [], gc = [];
  for (let b = 0; b < 5; b++) {
    const a = b * 2.4, x = Math.cos(a) * .1, z = Math.sin(a) * .1, h = .3 + (b * 37 % 5) * .055, lean = .1 + b % 3 * .05;
    const side = [-Math.sin(a) * .02, Math.cos(a) * .02], out = [Math.cos(a), Math.sin(a)];
    const at = (t, w) => [x + out[0] * lean * t * t + side[0] * w, h * t, z + out[1] * lean * t * t + side[1] * w];
    const quad = [[0, -1], [0, 1], [.55, .75], [0, -1], [.55, .75], [.55, -.75], [.55, -.75], [.55, .75], [1, 0]];
    for (const [t, w] of quad) { gp.push(...at(t, w)); gn.push(out[0] * .2, 1, out[1] * .2); const v = .42 + .72 * t; gc.push(v, v * (1 + t * .04), v * .85); }
  }
  const tuft = new THREE.BufferGeometry();
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  tuft.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3));
  tuft.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
  const count = lite ? 6000 : small ? 14000 : 30000, GRASS_START = Math.min(count, 10000);
  const grass = new THREE.InstancedMesh(tuft, windy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'transformed.xz += vec2(.16, .07) * gust * position.y * position.y * 2.;'), count);
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2), r = .25 + 34 * Math.pow(rand(), .78), x = Math.sin(a) * r, z = Math.cos(a) * r;
    place.position.set(x, height(x, z) - .02, z);
    place.rotation.set(0, rand(0, 6.28), 0);
    const size = rand(.7, 1.25) * (1 + r * .022) * (r < 1 ? .6 : 1);
    place.scale.set(size * 1.25, size, size * 1.25);
    place.updateMatrix();
    grass.setMatrixAt(i, place.matrix);
    grass.setColorAt(i, mix.copy(dark).lerp(light, Math.min(1, tint(x, z) + rand(-.12, .3))).multiplyScalar(1.2));
  }
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  scene.add(grass);

  /* flowers in loose patches */
  const petals = [];
  for (let k = 0; k < 5; k++) petals.push(new THREE.CircleGeometry(.045, 7).rotateX(-1.25).translate(0, .012, .05).rotateY(k * Math.PI * .4));
  const flower = join(petals), n = small ? 260 : 520;
  const flowers = new THREE.InstancedMesh(flower, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n);
  const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 8, 6), new THREE.MeshLambertMaterial({ color: '#f2b52f' }), n);
  let px = 0, pz = 0, pc = '#ffffff';
  for (let i = 0; i < n; i++) {
    if (i % 13 === 0) { const a = rand(0, 6.28), r = rand(3, 26); px = Math.sin(a) * r; pz = Math.cos(a) * r; pc = ['#ffffff', '#9fc3ff', '#ffc2cf', '#fff0a0'][i / 13 % 4]; }
    const x = px + rand(-1.1, 1.1), z = pz + rand(-1.1, 1.1);
    place.position.set(x, height(x, z) + rand(.34, .5), z);
    place.rotation.set(rand(-.3, .5), rand(0, 6), 0);
    place.scale.setScalar(rand(1, 1.7));
    place.updateMatrix();
    flowers.setMatrixAt(i, place.matrix); hearts.setMatrixAt(i, place.matrix);
    flowers.setColorAt(i, mix.set(pc));
  }
  scene.add(flowers, hearts);

  /* trees: a bent trunk and many small cards of painted leaves */
  function join(list) {
    const out = new THREE.BufferGeometry(), all = list.map(g => g.index ? g.toNonIndexed() : g);
    for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2]]) out.setAttribute(k, new THREE.Float32BufferAttribute(all.flatMap(g => [...g.attributes[k].array]), size));
    return out;
  }
  const leafArt = document.createElement('canvas');
  leafArt.width = leafArt.height = 256;
  const l = leafArt.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = rand(0, 6.28), r = 92 * Math.sqrt(rand()), v = Math.round(rand(165, 255));
    l.save(); l.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); l.rotate(rand(0, 6.28));
    l.fillStyle = `rgb(${v},${v},${v})`;
    l.beginPath(); l.moveTo(-23, 0); l.quadraticCurveTo(0, -17, 23, 0); l.quadraticCurveTo(0, 17, -23, 0); l.fill(); l.restore();
  }
  const leafMap = new THREE.CanvasTexture(leafArt);
  leafMap.encoding = THREE.sRGBEncoding;

  const spots = [];
  const trees = [];
  const fits = (x, z, d) => spots.every(p => Math.hypot(p[0] - x, p[1] - z) > d);
  for (const [a, r, k] of [[.5, 13, 1.15], [-.62, 17, 1], [1.7, 14, 1.1], [2.75, 15, 1.2], [-2.3, 13.5, 1.05], [-1.45, 18, 1.2]]) spots.push([Math.sin(a) * r, -Math.cos(a) * r, k]);
  for (let tries = 0; spots.length < (lite ? 24 : small ? 34 : 46) && tries < 900; tries++) {
    const a = rand(0, 6.28), r = rand(20, 88), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (fits(x, z, 6)) spots.push([x, z, rand(.8, 1.5)]);
  }
  for (let kind = 0; kind < 3; kind++) {
    const mine = spots.filter((_, i) => i % 3 === kind);
    const bend = rand(-.5, .5), curve = new THREE.CatmullRomCurve3([[0, -.4, 0], [bend * .3, 1.3, 0], [bend, 2.8, .1], [bend * .8, 4.5, 0]].map(p => new THREE.Vector3(...p)));
    const trunk = new THREE.TubeGeometry(curve, 12, 1, 9), tp = trunk.attributes.position, mid = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) {
      const t = Math.floor(i / 10) / 12, w = .4 * Math.pow(1 - t, 2) + .17 + .2 * Math.pow(1 - t, 9);
      curve.getPointAt(t, mid);
      tp.setXYZ(i, mid.x + (tp.getX(i) - mid.x) * w, mid.y + (tp.getY(i) - mid.y) * w, mid.z + (tp.getZ(i) - mid.z) * w);
    }
    const cards = [], clumps = Array.from({ length: 9 }, (_, i) => i ? [bend + Math.cos(i * 2.4) * rand(.9, 1.8), rand(3.6, 5.6), Math.sin(i * 2.4) * rand(.9, 1.8), rand(1, 1.45)] : [bend, 5.6, 0, 1.6]);
    for (const [cx, cy, cz, cr] of clumps) for (let i = 0; i < 18; i++) {
      const y = 1 - 2 * (i + .5) / 18, q = i * 2.399, rr = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(q) * rr, y, Math.sin(q) * rr);
      const card = new THREE.PlaneGeometry(1.6, 1.6);
      place.position.set(cx + d.x * cr * .8, cy + d.y * cr * .7, cz + d.z * cr * .8);
      place.lookAt(place.position.x + d.x + rand(-.5, .5), place.position.y + d.y + rand(-.5, .5), place.position.z + d.z + rand(-.5, .5));
      place.scale.setScalar(1); place.updateMatrix();
      card.applyMatrix4(place.matrix);
      const v = new THREE.Vector3((place.position.x - bend) * .5, (place.position.y - 4) * .6, place.position.z * .5).add(d).normalize();
      card.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [v.x, v.y, v.z]), 3));
      cards.push(card);
    }
    const wood = new THREE.InstancedMesh(trunk, new THREE.MeshLambertMaterial({ color: '#7a5636' }), mine.length);
    const leaves = new THREE.InstancedMesh(join(cards), windy(new THREE.MeshLambertMaterial({ map: leafMap, alphaTest: .5, side: THREE.DoubleSide }), 'transformed.xyz += vec3(.045, .02, .03) * gust;'), mine.length);
    mine.forEach(([x, z, k], i) => {
      place.position.set(x, height(x, z), z); place.rotation.set(0, rand(0, 6.28), 0); place.scale.setScalar(k * 1.05); place.updateMatrix();
      wood.setMatrixAt(i, place.matrix); leaves.setMatrixAt(i, place.matrix);
      leaves.setColorAt(i, mix.set(['#6fa833', '#8abf3f', '#5c9a3a', '#a4c647'][(i + kind) % 4]));
      trees.push([x, z]);
    });
    for (const m of [wood, leaves]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  }

  /* rocks */
  const stone = new THREE.IcosahedronGeometry(1, 1), sp = stone.attributes.position;
  for (let i = 0; i < sp.count; i++) { const k = 1 + .2 * Math.sin(sp.getX(i) * 7 + sp.getY(i) * 5) * Math.cos(sp.getZ(i) * 6); sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) * k * .75, sp.getZ(i) * k); }
  stone.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(stone, new THREE.MeshLambertMaterial({ color: '#a5aa98', flatShading: true }), 36);
  for (let i = 0; i < 36; i++) {
    const big = i < 14, a = big ? .95 + i * .06 : rand(0, 6.28), r = big ? 44 + rand(-4, 4) : rand(6, 40), x = Math.sin(a) * r, z = -Math.cos(a) * r, k = big ? rand(4, 8) : rand(.3, .9);
    place.position.set(x, height(x, z) + (big ? k * .3 : 0), z); place.rotation.set(rand(-.3, .3), rand(0, 6), 0); place.scale.set(k, k * (big ? 1.4 : .8), k); place.updateMatrix();
    rocks.setMatrixAt(i, place.matrix);
  }
  rocks.castShadow = rocks.receiveShadow = true; rocks.frustumCulled = false;
  scene.add(rocks);

  /* drifting specks of sunlight */
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const dg = dot.getContext('2d'), glow = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#fffbe0'); glow.addColorStop(.25, '#ffe99acc'); glow.addColorStop(1, '#ffe99a00');
  dg.fillStyle = glow; dg.fillRect(0, 0, 64, 64);
  const specks = new THREE.BufferGeometry(), home = Array.from({ length: 80 }, () => [rand(-13, 13), rand(.6, 5), rand(-13, 13)]);
  specks.setAttribute('position', new THREE.Float32BufferAttribute(home.flat(), 3));
  scene.add(new THREE.Points(specks, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: .2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 })));

  /* people and animals */
  const hero = makeHero();
  scene.add(hero);
  const rings = [0, .5].map(delay => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .022, 8, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c9', transparent: true, depthWrite: false }));
    m.delay = delay; m.visible = false; scene.add(m);
    return m;
  });
  let animal = null, born = 0;

  let aside = 0;
  const world = {
    trees, sounding: false, yaw: 0,
    showAnimal(name, angle) {
      this.hideAnimal();
      const a = angle * Math.PI / 180, x = Math.sin(a) * 6.5, z = -Math.cos(a) * 6.5;
      animal = makeAnimal(name);
      animal.position.set(x, height(x, z) + .3, z);
      animal.rotation.y = -a;
      born = time.value;
      scene.add(animal);
    },
    hideAnimal() { if (animal) scene.remove(animal); animal = null; },
    resize() {
      const w = innerWidth, h = innerHeight;
      // never draw more than about a million pixels, however big the screen is
      renderer.setPixelRatio(sharp * Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.1e6 / (w * h))));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 62 : 48;
      camera.updateProjectionMatrix();
    },
    draw(dt, title) {
      time.value += STILL ? 0 : dt;
      const t = time.value, a = this.yaw * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a);
      hero.rotation.y = -a + (title ? .35 : 0);
      hero.position.y = height(0, 0);
      hero.scale.set(1, 1 + .008 * Math.sin(t * 2.2), 1);
      hero.scarf.rotation.y = .12 * Math.sin(t * 2.6);
      // on the title screen Mira stands to the right, beside the menu
      aside += ((animal ? 1 : 0) - aside) * (STILL ? 1 : Math.min(1, dt * 4));
      const wide = innerWidth > 620, shift = title ? (wide ? -1.25 : 0) : aside * (wide ? 1.25 : .75), far = title ? 4 : 4.6;
      camera.position.set(-dx * far + Math.cos(a) * shift, title ? 1.7 : 2.35, -dz * far + Math.sin(a) * shift);
      camera.lookAt(dx * 6 + Math.cos(a) * shift, title ? (wide ? 1.5 : -1.9) : .95, dz * 6 + Math.sin(a) * shift);
      for (const r of rings) {
        r.visible = this.sounding;
        const k = STILL ? .4 : (t * .7 + r.delay) % 1;
        r.scale.setScalar(.5 + k * 1.9);
        r.position.y = .5;
        r.material.opacity = (1 - k) * .85;
      }
      if (animal) {
        const age = STILL ? 1 : Math.min(1, (t - born) / .5), k = 1.5 * (1 + 2.7 * (age - 1) ** 3 + 1.7 * (age - 1) ** 2);
        animal.scale.setScalar(Math.max(.01, k));
        animal.children[0].parent.position.y = height(animal.position.x, animal.position.z) + .3 + Math.abs(Math.sin(t * 3.4)) * .12;
        animal.wings?.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.45 + .4 * Math.sin(t * 45)); });
      }
      const p = specks.attributes.position;
      for (let i = 0; i < home.length; i++) p.setXYZ(i, home[i][0] + Math.sin(t * .3 + i) * .9, home[i][1] + Math.sin(t * .5 + i * 2) * .5, home[i][2] + Math.cos(t * .27 + i) * .9);
      p.needsUpdate = true;
      renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = false;           // trees don't move, so their shadows are drawn once
      watchSpeed(dt);
    }
  };

  // Start light. Add grass and sharpness only while the computer has time to spare,
  // because too much at once can crash a small graphics chip.
  let sharp = lite ? .5 : .75, slow = 0, frames = 0, settled = false;
  grass.count = GRASS_START;
  function watchSpeed(dt) {
    slow += dt;
    if (++frames < 40) return;
    const average = slow / frames;
    slow = frames = 0;
    if (average > .027) {
      settled = true;                                  // found the limit, so stop adding
      if (sharp > .5) sharp -= .15; else grass.count = Math.max(4000, Math.floor(grass.count * .6));
      world.resize();
    } else if (average < .019 && !settled && !lite) {
      if (grass.count < count) grass.count = Math.min(count, grass.count + 4000);
      else if (sharp < 1) { sharp = Math.min(1, sharp + .1); world.resize(); }
    }
  }
  world.resize();
  addEventListener('resize', () => world.resize());
  return world;
}
