// 단어 지렁이 3D — the word-worm game (game.js: rules, input, words, ranking, unchanged) drawn as a paper diorama.
// The 80 x 80 play field is a felt mat on a paper meadow; letters are paper standees that fold up when they appear,
// the worm is a train of paper tiles with a googly-eyed head. game.js keeps every rule; this file only looks.
// Built on the xikhar/papercraft kit (MIT): harness.js + lib/ + examples/ as they are.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { boxHouse } from 'papercraft/examples/built-ground.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';

const SG = window.SnakeGame;
const WORLD = SG.WORLD, HALF = WORLD / 2;
const toX = (x) => x - HALF, toZ = (y) => y - HALF;          // game (x, y) -> diorama (x, z); y down the screen = +z
const C = {
  ground: '#c9c89a', meadowA: '#b8c08e', meadowB: '#c8c79c', mat: '#e8dcb8', matB: '#ddd0a8', matEdge: '#a8835a', stitch: '#8a6a44',
  leafA: '#7ea05a', leafB: '#a7b45a', leafC: '#d0913a', pine: '#3f6a4c', pineB: '#56794a', bush: '#4f8a6a', bushB: '#93a356',
  trunk: '#6e4429', ink: '#3a2412', stone: '#b8a68a', barn: '#b9443a', teal: '#3f7a78', cream: '#fff6e2',
  flowerA: '#e9c446', flowerB: '#e27a8a',
};
const MAT = 41.5;                                               // the felt mat's half size (the field is +-40)

const H = createHarness({
  ground: C.ground, autoOpen: false, roam: true, crossTurn: 24,
  view: { pitch: 56, dist: 120, target: [0, 0, 0] },
  bounds: { x0: -120, x1: 120, z0: -110, z1: 90 },
  lens: { maxBlur: 2.5, focusBand: 0.6 },
});
const THREE = H.THREE;

// ---- the printed ground: meadow, the felt play mat with a stitched edge --------------------------------------------
const rectPts = (h, step = 1) => { const p = []; for (let t = -h; t < h; t += step) p.push([t, -h]); for (let t = -h; t < h; t += step) p.push([h, t]); for (let t = h; t > -h; t -= step) p.push([t, h]); for (let t = h; t > -h; t -= step) p.push([-h, t]); return p; };
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, drifts }) => {
  washes([C.meadowA, C.meadowA, C.meadowB, C.meadowB, '#c9c08e']);
  torn(rectPts(MAT + 1.6), P2.rgba(C.matEdge, 0.95));
  torn(rectPts(MAT), C.mat, 'rgba(255,248,228,0.6)');
  // felt mottling and the faint dot grid of the original board
  for (let k = 0; k < 900; k++) { const x = (r() - 0.5) * 2 * MAT, z = (r() - 0.5) * 2 * MAT; g.fillStyle = P2.rgba(r() < 0.5 ? C.matB : '#f2e8cc', 0.5); g.beginPath(); g.ellipse(X(x), Z(z), (0.6 + r()) * ppu, (0.4 + r() * 0.6) * ppu, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = P2.rgba(C.stitch, 0.28);
  for (let x = 5; x < WORLD; x += 10) for (let y = 5; y < WORLD; y += 10) { g.beginPath(); g.arc(X(toX(x)), Z(toZ(y)), 0.32 * ppu, 0, 7); g.fill(); }
  // a stitched seam just inside the edge
  g.strokeStyle = P2.rgba(C.stitch, 0.7); g.lineWidth = 0.22 * ppu; g.lineCap = 'round';
  const s = MAT - 1.2;
  for (const [ax, az, bx, bz] of [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]]) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 1.6);
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = t0 + 0.55 / n; g.beginPath(); g.moveTo(X(ax + (bx - ax) * t0), Z(az + (bz - az) * t0)); g.lineTo(X(ax + (bx - ax) * t1), Z(az + (bz - az) * t1)); g.stroke(); }
  }
  drifts((px, py) => {
    const x = px / ppu + H.bounds.x0, z = py / ppu + H.bounds.z0;
    if (Math.abs(x) < MAT + 2.5 && Math.abs(z) < MAT + 2.5) return;
    if (r() < 0.25) { g.fillStyle = [C.flowerA, C.flowerB, '#f3e6c8'][Math.floor(r() * 3)]; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(px + Math.cos(t) * 2.2, py + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } return; }
    g.strokeStyle = P2.rgba(r() < 0.5 ? '#6c7c4a' : '#8d9a58', 0.75); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 3, py - 5 - r() * 5); g.stroke();
  }, { n: 26000 });
});

// ---- the scenery around the mat (as the road trip's) ----------------------------------------------------------------
let rnd = P2.rng(31);
const between = (a, b) => a + rnd() * (b - a);
const D2 = P2.draw2;
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.15, bumps = 0) => { const p = [[w / 2, 0]]; for (let i = 1; i < 36; i++) { const t = i / 36, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.5)) * (0.94 + 0.06 * Math.sin(t * 13 + bumps))]); } p.push([-w / 2, 0]); return p; };
const sheep = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#3a2c26'); for (const x of [-0.6, -0.3, 0.35, 0.6]) D2.rect(g, x - 0.08, 0, 0.16, 0.7, 0.05);
  g.fillStyle = ink('#f1e8d6'); D2.ell(g, 0, 1.0, 0.85, 0.5); D2.ell(g, -0.6, 1.08, 0.38, 0.38); D2.ell(g, -0.1, 1.32, 0.45, 0.32); D2.ell(g, 0.42, 1.12, 0.4, 0.38);
  g.fillStyle = ink('#3a2c26'); D2.ell(g, 0.95, 1.18, 0.3, 0.22, -0.4); D2.ell(g, 0.78, 1.38, 0.16, 0.08, 0.4);
  g.fillStyle = ink('#f3ead6', 'print'); D2.ell(g, 1.02, 1.24, 0.05, 0.05);
}, { w: 2.6, h: 1.9, name: 'sheep' });
const rabbit = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#a88a6e'); D2.ell(g, 0, 0.35, 0.42, 0.33); D2.ell(g, 0.32, 0.65, 0.2, 0.18); D2.ell(g, 0.22, 1.0, 0.07, 0.26, 0.2); D2.ell(g, 0.36, 1.0, 0.07, 0.26, -0.15);
  g.fillStyle = ink('#f3ead6'); D2.ell(g, -0.42, 0.42, 0.11, 0.11);
  g.fillStyle = ink('#2a1608', 'print'); D2.ell(g, 0.38, 0.7, 0.04, 0.04);
}, { w: 1.2, h: 1.4, name: 'rabbit' });
const K = {
  tree: () => { const h = between(9, 12), w = h * between(0.74, 0.86); return [P2.roughen(EX.shape.tree(rnd, { w, h, lobes: 7 + Math.floor(rnd() * 3), canopy: 0.74, trunk: 0.24 }), rnd), EX.paintTree({ leaf: [C.leafA, C.leafB, C.leafA, C.leafC][Math.floor(rnd() * 4)], trunk: C.trunk, ink: C.ink }, { trunkTop: 0.26 })]; },
  pine: () => { const h = between(10, 14); return [P2.roughen(EX.shape.pine(rnd, { w: h * 0.56, h }), rnd), EX.paintPine({ leaf: rnd() < 0.6 ? C.pine : C.pineB, trunk: C.trunk, ink: C.ink })]; },
  bush: () => { const w = between(4, 5.5), col = rnd() < 0.55 ? C.bush : C.bushB; return [P2.roughen(mound(w, w * 0.58, 8, 0.14), rnd), EX.paintBush({ leaf: col }, { bands: 2 })]; },
  flowers: () => [P2.roughen(mound(5, 1.6, 11, 0.25), rnd), EX.paintBush({ leaf: '#6f8f5a' }, { bands: 0, flowers: true, motifs: false })],
  tuft: () => [P2.shape.mound(rnd, { w: 3.2, h: 1.9, lobes: 7, depth: 0.42 }), EX.paintBush({ leaf: '#8f9c5c' }, { bands: 2, flowers: false, motifs: false })],
  rock: () => { const w = between(3.2, 4.6); return [P2.roughen(mound(w, w * 0.5, 4, 0.1), rnd), EX.paintRock({ stone: C.stone, ink: C.ink })]; },
  mushroom: () => [EX.props.mushroom(between(1.8, 2.3)), EX.paintMushroom()],
  fence: () => [EX.shape.fence({ w: 5.4, h: 1.5, pickets: 6 }), EX.paintWood({ wood: '#b07a48' }, { planks: 1 })],
  sheep, rabbit,
};
const CROSS = { tree: true, pine: true };
const SWAY = { tree: 0.8, pine: 0.5, bush: 0.5, flowers: 0.6, tuft: 0.6 };
const N_VAR = { tree: 6, pine: 5, bush: 4, flowers: 3, tuft: 3, rock: 3, mushroom: 2, fence: 2, sheep: 2, rabbit: 2 };
const LIB = {};
for (const [k, n] of Object.entries(N_VAR)) LIB[k] = Array.from({ length: n }, () => { const [pts, paint] = K[k](); return { pts, paint, mat: H.printed(pts, paint, { cross: !!CROSS[k] }) }; });
const place = (k, x, z, o = {}) => {
  const v = LIB[k][Math.floor(rnd() * LIB[k].length)];
  const yaw = o.yaw ?? (CROSS[k] ? (rnd() < 0.5 ? -1 : 1) * between(0.36, 0.52) : (rnd() - 0.5) * 0.4);
  return H.popup(v.pts, v.paint, { x, z, materials: v.mat, cross: CROSS[k] || false, scale: o.scale ?? between(0.86, 1.12), sway: o.sway ?? SWAY[k] ?? 0, yaw });
};
// a fence along the far edge, low tufts and flowers down the sides and the near edge (nothing tall in front of the mat)
for (let x = -MAT + 2.7; x < MAT; x += 5.4) place('fence', x, -MAT - 2.2, { yaw: (rnd() - 0.5) * 0.08, scale: 1 });
for (let z = -MAT + 3; z < MAT; z += between(4.5, 6.5)) for (const s of [-1, 1]) place(rnd() < 0.5 ? 'tuft' : (rnd() < 0.5 ? 'flowers' : 'bush'), s * (MAT + between(3, 5)), z, { scale: between(0.7, 0.9) });
for (let x = -MAT; x < MAT; x += between(5, 7)) place(rnd() < 0.6 ? 'flowers' : 'tuft', x, MAT + between(3, 4.5), { scale: between(0.6, 0.8) });
// farmhouses and trees behind, woods to the sides, a few animals
const house = (x, z, dims, cols, seed, yaw = 0) => {
  const node = boxHouse({ ...dims, colors: { window: '#ffd27a', ink: C.ink, ...cols }, paper: H.paper, seed, print: H.cardOpts(x, z) });
  H.glowing(H.popup(null, null, { node, height: dims.wallH + dims.roofH, x, z, yaw }).group);
};
house(-28, -60, { w: 9, d: 6.5, wallH: 5.5, roofH: 4.2, windows: 1 }, { wall: C.barn, roof: '#6e5a4a', door: '#f0e2c4' }, 71, 0.12);
house(30, -64, { w: 7.5, d: 6, wallH: 5, roofH: 3.8 }, { wall: '#ecd9b4', roof: C.teal, door: '#b9443a' }, 73, -0.15);
const hillStack = (x, z, w, h, col) => { for (let k = 0; k < 3; k++) H.popup(P2.roughen(peak(w * (1 - k * 0.14), h * (1 - k * 0.2), 0.12 + (k % 2 ? 0.1 : -0.05), k * 2 + x), rnd), EX.paintHill({ ground: P2.shade(col, -0.16 + k * 0.12), accent: '#f3e6c8', ink: C.ink }), { x: x + (k - 1) * w * 0.12, z: z + k * 1.4, yaw: (rnd() - 0.5) * 0.1 }); };
for (const [x, z, w, h] of [[-75, -88, 34, 20], [-30, -96, 30, 18], [10, -92, 36, 22], [52, -94, 32, 19], [88, -86, 30, 18], [-100, -70, 26, 15], [104, -62, 26, 15]]) hillStack(x, z, w, h, ['#86a07f', '#93a87d', '#7f9c7a'][Math.floor(rnd() * 3)]);
const taken = [[-28, -60, 9], [30, -64, 8]];
const ok = (x, z, m) => taken.every(([tx, tz, r]) => Math.hypot(x - tx, z - tz) > r + m);
for (let z = -82; z < 80; z += 4.2) for (let x = -116; x < 116; x += 4.2) {
  const jx = x + (rnd() - 0.5) * 3, jz = z + (rnd() - 0.5) * 3, edge = Math.max(Math.abs(jx) - MAT, Math.abs(jz) - MAT);
  if (edge < 7) continue;                                   // keep the mat's surroundings open
  if (jz > MAT + 3) { if (rnd() < 0.35 && ok(jx, jz, 2)) { place(['tuft', 'flowers', 'rock', 'rabbit', 'mushroom'][Math.floor(rnd() * 5)], jx, jz, { scale: between(0.7, 0.95) }); taken.push([jx, jz, 2]); } continue; }   // low in front
  const lush = 0.5 + 0.3 * Math.sin(jx * 0.09 + 1.2) * Math.sin(jz * 0.11 + 0.4) + 0.2 * Math.sin(jx * 0.17 + jz * 0.07);
  if (!ok(jx, jz, 2.5)) continue;
  if (lush > 0.55 && rnd() < 0.75) { place(jz < -50 || Math.abs(jx) > 75 ? 'pine' : 'tree', jx, jz, { scale: between(0.9, 1.2) }); taken.push([jx, jz, 3.2]); }
  else if (rnd() < 0.4) { place(['bush', 'tuft', 'flowers', 'rock', 'sheep', 'mushroom'][Math.floor(rnd() * 6)], jx, jz, { scale: between(0.8, 1.05) }); taken.push([jx, jz, 2.4]); }
}

// ---- the game's pieces: paper tiles printed per letter, pooled (one cut, many prints) -------------------------------
const PAL = {
  item: (ch) => { const h = SG.hue(ch); return { fill: `hsl(${h},48%,52%)`, edge: `hsl(${h},45%,32%)`, text: C.cream }; },
  body: () => ({ fill: '#4f9a63', edge: '#2f6e44', text: C.cream }),
  head: () => ({ fill: '#5fb070', edge: '#e0a63c', text: C.cream }),
};
const TILE = 6.2;
const tileDraw = (ch, pal, head = false) => (g, ink) => {
  const s = TILE, r = 1.5;
  if (head) {                                                 // googly eyes on top of the head tile (part of its cut)
    g.fillStyle = ink('#f8f3e6'); D2.ell(g, -1.35, s + 0.15, 1.05, 1.05); D2.ell(g, 1.35, s + 0.15, 1.05, 1.05);
    g.fillStyle = ink('#2a1608', 'print'); D2.ell(g, -1.2, s + 0.1, 0.48, 0.48); D2.ell(g, 1.5, s + 0.1, 0.48, 0.48);
    g.fillStyle = ink('#ffffff', 'print'); D2.ell(g, -1.05, s + 0.3, 0.16, 0.16); D2.ell(g, 1.65, s + 0.3, 0.16, 0.16);
  }
  g.fillStyle = ink(pal.edge); D2.rect(g, -s / 2, 0, s, s, r);
  g.fillStyle = ink(pal.fill); D2.rect(g, -s / 2 + 0.38, 0.38, s - 0.76, s - 0.76, r - 0.3);
  g.fillStyle = ink(P2.shade(pal.fill, 0.18), 'print'); D2.rect(g, -s / 2 + 0.8, s - 1.5, s - 1.6, 0.5, 0.25);
  if (ch) {
    g.font = '900 4.3px "Arial Black", "Noto Sans KR", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = ink(pal.edge, 'print'); g.fillText(ch.toUpperCase(), 0.12, s * 0.47 - 0.14);
    g.fillStyle = ink(pal.text, 'print'); g.fillText(ch.toUpperCase(), 0, s * 0.47);
  }
};
const tilePts = P2.drawnPiece(tileDraw('', PAL.body()), { w: TILE + 0.4, h: TILE + 0.4, name: 'tile' })[0];
const headPts = P2.drawnPiece(tileDraw('', PAL.head(), true), { w: TILE + 0.4, h: TILE + 2.0, name: 'head' })[0];
const heartPts = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#9c2f2a'); heartPath(g, 2.9); g.fill(); }, { w: 6.4, h: 6.2, name: 'heart' })[0];
function heartPath(g, s) { g.beginPath(); g.moveTo(0, 0.2); g.bezierCurveTo(-s * 1.1, s * 0.9, -s * 0.9, s * 2.0, 0, s * 1.55); g.bezierCurveTo(s * 0.9, s * 2.0, s * 1.1, s * 0.9, 0, 0.2); g.closePath(); }
const heartMat = H.printed(heartPts, P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#9c2f2a'); heartPath(g, 2.9); g.fill();
  g.fillStyle = ink('#e0503f'); g.save(); g.translate(0, 0.45); g.scale(0.86, 0.86); heartPath(g, 2.9); g.fill(); g.restore();
  g.fillStyle = ink('#f7b0a0', 'print'); D2.ell(g, -1.3, 3.6, 0.55, 0.35, 0.6);
}, { w: 6.4, h: 6.2 })[1]);
const mats = { item: {}, body: {}, head: {} };
const matFor = (kind, ch) => mats[kind][ch] || (mats[kind][ch] = H.printed(kind === 'head' ? headPts : tilePts, P2.drawnPiece(tileDraw(ch, PAL[kind](ch), kind === 'head'), { w: TILE + 0.4, h: TILE + (kind === 'head' ? 2.0 : 0.4) })[1]));
// print the alphabet in the background, a few letters a frame, so no word ever waits on a print
const ABC = 'abcdefghijklmnopqrstuvwxyz';
const printQueue = []; for (const kind of ['item', 'body', 'head']) for (const ch of ABC) printQueue.push([kind, ch]);
const meshOf = (o) => { let m = null; o.traverse((c) => { if (!m && c.isMesh) m = c; }); return m; };
const newCard = (pts, materials, seed) => {
  const holder = new THREE.Group(), tilt = new THREE.Group(), card = makeCard(pts, { paper: H.paper, materials, thickness: 0.09, edgeWidth: 0.07, seed, folds: [] });
  tilt.add(card); holder.add(tilt); holder.visible = false; H.scene.add(holder);
  return { holder, tilt, card, mesh: meshOf(card), key: null, out: 0 };
};
const LEAN = -0.62;                                           // tiles lean back so their face meets the camera above
const pool = (n, pts) => Array.from({ length: n }, (_, i) => newCard(pts, matFor(pts === headPts ? 'head' : 'body', 'a'), 700 + i));
const itemPool = pool(44, tilePts), bodyPool = pool(14, tilePts), headCard = pool(1, headPts)[0];
const heartPool = Array.from({ length: 2 }, (_, i) => newCard(heartPts, heartMat, 760 + i));
const setLetter = (c, kind, ch) => { const k = kind + ch; if (c.key !== k) { c.key = k; c.mesh.material = matFor(kind, ch); } };
const LOOK = 1.15;                                            // tiles a little larger than their touch radius: easier to read
const placeCard = (c, x, y, s, lift = 0) => {                 // stand a card over game point (x, y), its foot a little in front
  s *= LOOK;
  c.holder.position.set(toX(x), lift, toZ(y) + TILE * 0.5 * Math.sin(-LEAN) * s * 0.55);
  c.holder.scale.setScalar(s); c.tilt.rotation.x = LEAN; c.holder.visible = true;
};
// the head's pointer: a small paper arrow lying on the mat, and gold rings under the next letter in practice mode
const pointer = new THREE.Mesh(new THREE.CircleGeometry(0.9, 3), new THREE.MeshStandardMaterial({ color: '#e0a63c', roughness: 1 }));
pointer.rotation.x = -Math.PI / 2; pointer.position.y = 0.06; pointer.receiveShadow = true; H.scene.add(pointer);
const rings = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(SG.R_ITEM + 0.6, SG.R_ITEM + 1.3, 40), new THREE.MeshBasicMaterial({ color: '#f0b429', transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = false; H.scene.add(m); return m; });

// ---- life and bursts --------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 23, wind: [0.94, 0.34] });
life.flock({ size: 5, height: 9, colors: ['#f6f1e6', '#e9e2d4'] });
life.cloudShadows({ count: 3 });
const sparkle = life.bursts({ capacity: 90, cut: 'confetti', colors: ['#e6b23c', '#f6d978', '#7ec27a', '#f6efe3'] });
const dust = life.bursts({ capacity: 60, cut: 'confetti', colors: ['#b8a68a', '#8f8270', '#efe4cc'], gravity: 2.2 });
const party = life.bursts({ capacity: 120, cut: 'confetti', colors: ['#e27a8a', '#e9c446', '#6fa3a6', '#7ea05a', '#d9583b', '#f6efe3'] });
const hearts = life.bursts({ capacity: 30, cut: 'confetti', colors: ['#e0503f', '#f7b0a0', '#fff6e2'] });
let shake = 0;
const P3 = (at, y = 2) => [toX(at.x), y, toZ(at.y)];

// ---- every step: mirror game.js's state onto the paper pieces --------------------------------------------------------
const live = new Map();                                       // game item -> card
const free = (c) => { c.out = 0.001; };                       // folds flat, then hides
H.onStep((t, dt) => {
  for (let k = 0; k < 2 && printQueue.length; k++) { const [kind, ch] = printQueue.shift(); matFor(kind, ch); }
  for (const c of [...itemPool, ...heartPool, ...bodyPool, headCard]) if (c.out > 0) {      // folding away
    c.out += dt / 0.18; c.tilt.rotation.x = LEAN - (Math.PI / 2 + LEAN) * Math.min(1, c.out);
    if (c.out >= 1) { c.out = 0; c.holder.visible = false; c.busy = false; }
  }
  const G = SG.state, w = G && G.w;
  if (!w || G.over && !document.getElementById('over').hidden || document.getElementById('play').hidden) {
    for (const [it, c] of live) { free(c); live.delete(it); }
    for (const c of [...bodyPool, headCard]) if (c.holder.visible && !c.out) free(c);
    pointer.visible = false; rings.forEach((r) => (r.visible = false));
    return;
  }
  // loose letters and hearts
  const seen = new Set(), hint = G.mode === 'practice' ? w.word[w.got] : null; let ri = 0;
  for (const it of w.items) {
    seen.add(it);
    let c = live.get(it);
    if (!c) {
      const P = it.heart ? heartPool : itemPool;
      c = P.find((q) => !q.busy); if (!c) continue;
      c.busy = true; c.out = 0; live.set(it, c);
      if (!it.heart) setLetter(c, 'item', it.ch);
    }
    const pop = Math.min(1, it.age / 0.28), grow = pop < 1 ? Math.sin(pop * Math.PI / 2) * (1 + 0.18 * Math.sin(pop * Math.PI)) : 1;
    placeCard(c, it.x, it.y, (SG.R_ITEM * 2 / TILE) * (it.heart ? 0.95 : 1), 0.25 + 0.25 * Math.sin(t * 4.5 + it.x));
    c.tilt.rotation.x = LEAN - (Math.PI / 2 + LEAN) * (1 - grow);          // folds up from the mat as it appears
    c.holder.visible = !(it.heart && it.age > 6 && Math.floor(t * 6.6) % 2 === 0);
    if (hint && it.ch === hint && ri < rings.length) { const r = rings[ri++]; r.visible = true; r.position.x = toX(it.x); r.position.z = toZ(it.y); r.material.opacity = 0.45 + 0.4 * Math.sin(t * 6.5); }
  }
  for (; ri < rings.length; ri++) rings[ri].visible = false;
  for (const [it, c] of live) if (!seen.has(it)) { free(c); live.delete(it); }
  // the worm: head + body tiles along its path, newest letter at the head
  const segs = SG.segs(), blink = w.now < w.safeUntil && Math.floor(performance.now() / 90) % 2 === 0;
  for (let i = 0; i < bodyPool.length; i++) {
    const c = bodyPool[i], s = segs[i + 1];
    if (!s) { if (c.holder.visible && !c.out) free(c); continue; }
    c.out = 0; c.busy = true; setLetter(c, 'body', w.word[Math.max(0, w.got - 2 - i)]);
    placeCard(c, s.x, s.y, SG.R_SEG * 2 / TILE, 0.05 + 0.18 * Math.max(0, Math.sin(t * 9 - i * 0.8)));
    c.holder.visible = !blink;
  }
  headCard.out = 0; setLetter(headCard, 'head', w.word[w.got - 1]);
  placeCard(headCard, w.head.x, w.head.y, SG.R_HEAD * 2 / TILE, 0.12 + 0.12 * Math.sin(t * 9));
  headCard.holder.rotation.z = Math.cos(w.ang) * -0.08;                   // leans a little into the way it goes
  headCard.holder.visible = !blink;
  pointer.visible = !blink;
  pointer.position.x = toX(w.head.x) + Math.cos(w.ang) * (SG.R_HEAD + 1.8); pointer.position.z = toZ(w.head.y) + Math.sin(w.ang) * (SG.R_HEAD + 1.8);
  pointer.rotation.z = -w.ang;
  if (G.boostT > 0 && Math.random() < 0.5) sparkle.spawn(P3(w.head, 0.6), { count: 2, speed: [0.4, 1] });
});
H.onStep((t, dt) => life.update(dt, H.target));

// ---- the camera: the whole mat fitted into the page's square field, wherever layout puts it ---------------------------
const field = document.querySelector('.field');
const corners = []; for (const x of [-MAT - 1, MAT + 1]) for (const z of [-MAT - 2, MAT + 1]) for (const y of [0, 5]) corners.push(new THREE.Vector3(x, y, z));
const v3 = new THREE.Vector3();
let fitKey = '', fitDist = 120, sway = 0;
const placeCam = (cam, d, pitch, yaw) => {
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
  cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
};
const ndcBox = (cam) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of corners) { v3.copy(c).project(cam); x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y); } return [x0, x1, y0, y1]; };
H.setCameraController((t, dt, ctx) => {
  const cam = ctx.camera, cv = H.renderer.domElement.getBoundingClientRect();
  const playing = !document.getElementById('play').hidden;
  let r = playing ? field.getBoundingClientRect() : null;
  if (!r || r.width < 40) { const m = Math.min(cv.width, cv.height) * 0.9; r = { left: cv.left + (cv.width - m) / 2, top: cv.top + (cv.height - m) * 0.45, width: m, height: m }; }
  const pitch = 56 * Math.PI / 180;
  sway = playing ? sway * Math.max(0, 1 - dt * 3) : Math.sin(t * 0.12) * 0.22;
  const key = [Math.round(r.width), Math.round(r.height), Math.round(cv.width), Math.round(cv.height), playing].join();
  if (key !== fitKey || !playing) {                           // the distance that fits the mat into the field
    let lo = 40, hi = 600;
    for (let i = 0; i < 22; i++) {
      const d = (lo + hi) / 2; placeCam(cam, d, pitch, sway);
      const [x0, x1, y0, y1] = ndcBox(cam);
      if ((x1 - x0) / 2 * cv.width <= r.width && (y1 - y0) / 2 * cv.height <= r.height) hi = d; else lo = d;
    }
    fitDist = hi; fitKey = key;
  }
  const sh = shake > 0 ? Math.sin(t * 70) * shake * 0.5 : 0; shake = Math.max(0, shake - dt);
  placeCam(cam, fitDist, pitch, sway);
  cam.position.x += sh; cam.updateMatrixWorld();
  // lens shift: the mat's centre onto the field's centre
  const [x0, x1, y0, y1] = ndcBox(cam);
  const wantX = ((r.left + r.width / 2 - cv.left) / cv.width) * 2 - 1, wantY = -(((r.top + r.height / 2 - cv.top) / cv.height) * 2 - 1);
  const e = cam.projectionMatrix.elements; e[8] -= wantX - (x0 + x1) / 2; e[9] -= wantY - (y0 + y1) / 2;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  ctx.target.set(0, 0, 0); ctx.setFocus(0, 2, 0); ctx.fitShadow(ctx.lights, ctx.target);
  const G = SG.state;
  H.mixMood('day', G && G.w && G.w.boss && playing ? 'dusk' : 'golden', G && G.w && G.w.boss && playing ? 0.55 : 0.25);
});

H.cue(0.25, () => H.setOpen(true));
H.start();

window.Worm3D = {
  fx(kind, at) {
    if (kind === 'eat') sparkle.spawn(P3(at, 2.5), { count: 12, speed: [1, 2.2] });
    else if (kind === 'hit') { dust.spawn(P3(at, 1.5), { count: 16, speed: [1, 2.2] }); shake = 0.35; }
    else if (kind === 'bounce') dust.spawn(P3(at, 1.5), { count: 8, speed: [1, 2] });
    else if (kind === 'heart') hearts.spawn(P3(at, 3), { count: 16, speed: [1, 2.2] });
    else if (kind === 'word') party.spawn(P3(at, 4), { count: 50, speed: [2, 4] });
  },
  project(at) {
    v3.set(toX(at.x), 3, toZ(at.y)).project(H.camera);
    const cv = H.renderer.domElement.getBoundingClientRect();
    return { x: cv.left + (v3.x + 1) / 2 * cv.width, y: cv.top + (1 - v3.y) / 2 * cv.height };
  },
};
document.getElementById('load3d').classList.add('done');
