// The explorer and the animals, built from simple rounded shapes with a dark outline.

THREE.ColorManagement.legacyMode = false;   // treat colours the way screens do, so they stay rich
const toonSteps = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
toonSteps.needsUpdate = true;
const outlineMaterial = new THREE.MeshBasicMaterial({ color: '#1d2a1c', side: THREE.BackSide });
outlineMaterial.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec3 outward = normalize(normalMatrix * normal);
    gl_Position.xy += normalize(outward.xy + 1e-5) * .0032 * gl_Position.w * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.);`);
};
const paints = {};
const paint = color => paints[color] ??= new THREE.MeshToonMaterial({ color, gradientMap: toonSteps });
const ball = new THREE.SphereGeometry(1, 28, 20);

function part(group, geometry, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0], line = true) {
  const m = new THREE.Mesh(geometry, paint(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  if (line) m.add(new THREE.Mesh(geometry, outlineMaterial));
  group.add(m);
  return m;
}
const blob = (g, color, at, size, turn, line) => part(g, ball, color, at, size, turn, line);
const tube = (g, color, points, r) =>
  part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 20, r, 10), color, [0, 0, 0]);
const cone = (g, color, at, r, h, turn, line) => part(g, new THREE.ConeGeometry(r, h, 16), color, at, [1, 1, 1], turn, line);

function eyes(g, x, y, z, r) {
  for (const s of [-1, 1]) {
    blob(g, '#1b1b22', [s * x, y, z], [r, r * 1.15, r * .6], undefined, false);
    blob(g, '#ffffff', [s * x + r * .3, y + r * .4, z + r * .5], [r * .33, r * .33, r * .2], undefined, false);
  }
}

// Mira looks toward -Z, so we see her back.
function makeHero() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    tube(g, '#4a5a78', [[s * .11, .62, 0], [s * .12, .4, .01], [s * .12, .16, 0]], .085);
    blob(g, '#8a4b2c', [s * .12, .09, -.04], [.1, .1, .16]);
    tube(g, '#e4633f', [[s * .2, 1.0, 0], [s * .34, .84, .03], [s * .33, .68, -.07]], .072);
    blob(g, '#f0b98f', [s * .33, .63, -.09], [.065, .07, .065]);
    blob(g, '#2f9c95', [s * .275, 1.39, .0], [.07, .125, .125]);
    blob(g, '#f7efd8', [s * .325, 1.39, .0], [.03, .07, .07], undefined, false);
  }
  const coat = new THREE.LatheGeometry([[0, .52], [.29, .53], [.27, .7], [.225, .9], [.2, 1.04], [.09, 1.11], [0, 1.11]].map(p => new THREE.Vector2(...p)), 24);
  part(g, coat, '#e4633f', [0, 0, 0], [1, 1, .84]);
  blob(g, '#a86a3a', [0, .85, .22], [.2, .23, .13]);
  blob(g, '#c58a4e', [0, .93, .265], [.18, .11, .11]);
  blob(g, '#f7d774', [0, .855, .375], [.03, .035, .015], undefined, false);
  part(g, new THREE.CylinderGeometry(.07, .07, .44, 14), '#6f9fb8', [0, 1.1, .235], [1, 1, 1], [0, 0, Math.PI / 2]);
  blob(g, '#f0b98f', [0, 1.37, -.02], [.23, .24, .22]);
  blob(g, '#8c3f27', [0, 1.42, .035], [.265, .26, .25]);
  for (const [x, y, z, sx, sy, r] of [[-.17, 1.24, .1, .1, .14, .3], [0, 1.2, .14, .13, .14, 0], [.17, 1.24, .1, .1, .14, -.3], [.06, 1.67, .02, .06, .1, -.7]])
    blob(g, '#8c3f27', [x, y, z], [sx, sy, .1], [0, 0, r]);
  part(g, new THREE.TorusGeometry(.29, .03, 10, 32, Math.PI), '#f7efd8', [0, 1.41, 0]);
  g.scarf = tube(g, '#f7d774', [[.08, 1.11, .15], [.26, 1.06, .27], [.42, .95, .33], [.6, .97, .35]], .05);
  blob(g.scarf, '#f7d774', [.6, .97, .35], [.03, .06, .06], undefined, false);
  part(g, new THREE.TorusGeometry(.14, .055, 10, 24), '#f7d774', [0, 1.13, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  return g;
}

// Animals look toward +Z and stand about one unit tall.
const MODELS = {
  owl(g) {
    blob(g, '#8d6145', [0, .52, 0], [.4, .52, .36]);
    blob(g, '#ecd2a8', [0, .4, .16], [.27, .34, .23], undefined, false);
    for (const s of [-1, 1]) {
      blob(g, '#6b4632', [s * .37, .48, -.02], [.1, .34, .24], [0, 0, s * .14]);
      cone(g, '#6b4632', [s * .24, 1.02, 0], .1, .26, [0, 0, -s * .35]);
      blob(g, '#fff4d8', [s * .15, .76, .27], [.16, .16, .07]);
      blob(g, '#e59a35', [s * .13, .03, .18], [.09, .05, .12]);
    }
    eyes(g, .14, .76, .335, .08);
    cone(g, '#eba23b', [0, .65, .37], .05, .13, [Math.PI * .8, 0, 0]);
  },
  frog(g) {
    blob(g, '#69b04a', [0, .34, 0], [.46, .33, .4]);
    blob(g, '#dcebaa', [0, .26, .12], [.35, .23, .31], undefined, false);
    for (const s of [-1, 1]) {
      blob(g, '#549a3c', [s * .43, .2, -.04], [.17, .2, .27]);
      blob(g, '#549a3c', [s * .4, .06, .23], [.17, .06, .15]);
      blob(g, '#69b04a', [s * .22, .64, .12], [.16, .16, .15]);
      blob(g, '#fff8dd', [s * .22, .66, .22], [.11, .11, .07], undefined, false);
    }
    eyes(g, .22, .66, .28, .065);
    const smile = new THREE.TorusGeometry(.2, .014, 8, 24, Math.PI * .7);
    part(g, smile, '#2d5a2a', [0, .55, .345], [1, .6, 1], [-.35, 0, Math.PI * 1.15], false);
  },
  duck(g) {
    blob(g, '#fbf6e6', [0, .32, -.1], [.33, .29, .46]);
    cone(g, '#fbf6e6', [0, .48, -.52], .13, .3, [-.9, 0, 0]);
    for (const s of [-1, 1]) {
      blob(g, '#e4dbc2', [s * .31, .36, -.12], [.07, .18, .3]);
      blob(g, '#ef8b34', [s * .13, .03, .08], [.1, .035, .15]);
    }
    tube(g, '#fbf6e6', [[0, .42, .16], [0, .62, .2], [0, .8, .18]], .13);
    blob(g, '#3f8f6a', [0, .86, .2], [.21, .21, .21]);
    part(g, new THREE.TorusGeometry(.14, .03, 8, 24), '#ffffff', [0, .67, .19], [1, 1, 1], [Math.PI / 2, 0, 0], false);
    blob(g, '#f3a53a', [0, .82, .43], [.13, .045, .16]);
    eyes(g, .115, .93, .37, .042);
  },
  dog(g) {
    blob(g, '#c98a50', [0, .42, -.14], [.25, .25, .42]);
    for (const [x, z] of [[-.15, .12], [.15, .12], [-.15, -.4], [.15, -.4]]) tube(g, '#c98a50', [[x, .36, z], [x, .2, z], [x, .05, z + .03]], .075);
    tube(g, '#c98a50', [[0, .52, -.5], [.04, .74, -.66], [.16, .86, -.6]], .06);
    blob(g, '#c98a50', [0, .82, .18], [.27, .25, .24]);
    blob(g, '#f7e7c8', [0, .74, .36], [.15, .12, .15]);
    blob(g, '#f7e7c8', [0, .48, .18], [.17, .2, .13], undefined, false);
    blob(g, '#1b1b22', [0, .81, .49], [.055, .04, .03], undefined, false);
    for (const s of [-1, 1]) blob(g, '#7c4b2b', [s * .26, .82, .13], [.08, .22, .13], [0, 0, s * .22]);
    eyes(g, .115, .89, .385, .043);
    part(g, new THREE.TorusGeometry(.19, .032, 8, 24), '#d8483b', [0, .6, .12], [1, 1, 1], [1.25, 0, 0]);
  },
  bird(g) {
    blob(g, '#4f97d6', [0, .44, 0], [.33, .34, .34]);
    blob(g, '#ffd0a3', [0, .35, .11], [.24, .24, .25], undefined, false);
    blob(g, '#3a78b5', [0, .44, -.42], [.1, .05, .26], [.45, 0, 0]);
    for (const s of [-1, 1]) {
      blob(g, '#3a78b5', [s * .32, .42, -.05], [.06, .18, .25], [.3, 0, s * .15]);
      tube(g, '#eba23b', [[s * .1, .14, 0], [s * .1, .02, .03]], .022);
    }
    eyes(g, .15, .56, .285, .05);
    cone(g, '#f3a53a', [0, .5, .41], .06, .18, [Math.PI / 2, 0, 0]);
    cone(g, '#3a78b5', [0, .83, -.02], .06, .2, [-.5, 0, 0]);
  },
  bee(g) {
    const b = new THREE.Group();
    b.position.y = .55;
    g.add(b);
    blob(b, '#ffce3a', [0, 0, 0], [.29, .28, .4]);
    for (const [z, r] of [[-.24, .232], [-.02, .29]]) part(b, new THREE.TorusGeometry(r, .045, 10, 28), '#33262a', [0, 0, z], [1, .97, 1.3], [0, 0, 0], false);
    cone(b, '#33262a', [0, 0, -.44], .045, .16, [-Math.PI / 2, 0, 0]);
    g.wings = [-1, 1].map(s => blob(b, '#eefaff', [s * .26, .34, -.04], [.25, .03, .16], [0, 0, s * .55]));
    for (const s of [-1, 1]) {
      tube(b, '#33262a', [[s * .08, .22, .28], [s * .13, .38, .38], [s * .17, .4, .48]], .015);
      blob(b, '#33262a', [s * .17, .4, .49], [.04, .04, .04], undefined, false);
    }
    eyes(b, .115, .06, .35, .055);
  }
};
function makeAnimal(name) {
  const g = new THREE.Group();
  MODELS[name](g);
  return g;
}
