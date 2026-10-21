#!/usr/bin/env node
/**
 * Generates the Active Focus centerpiece animation as a Lottie (bodymovin 5.7)
 * JSON file: src/assets/animations/focus-session-scene.json
 *
 *   node scripts/generate-focus-scene.mjs
 *
 * The scene is authored procedurally (seeded PRNG, so output is stable) rather
 * than exported from After Effects, so every visual knob lives in CONFIG below.
 * Everything animates on one 8s loop: all keyframed values return to their
 * frame-0 value at frame OP, so the loop is seamless.
 *
 * Only Lottie features supported by lottie-ios' Core Animation engine and
 * lottie-android are used: shape layers, ellipses/paths, solid + gradient
 * fills/strokes (with opacity stops), and layer transform/opacity keyframes.
 * Shapes themselves are static except the wave paths (vertex-count-stable morphs).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/assets/animations/focus-session-scene.json');

// ---------------------------------------------------------------------------
// Config — comp space is in points at the 430pt baseline width.
// ---------------------------------------------------------------------------
const CONFIG = {
  w: 430,
  h: 620,
  fps: 30,
  op: 240, // 8s loop
  center: [215, 190],
  ringRadius: 86.5,
  bandRadius: 106,
  horizonY: 234,
  bg: hex('#080B0E'),
  lime: hex('#B9F246'),
  limeBright: hex('#D6F46A'),
  limeDeep: hex('#86BC3C'),
  gold: hex('#E2CB6A'),
  teal: hex('#5E9C8A'),
};

const { w: W, h: H, op: OP, center: C } = CONFIG;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => +v.toFixed(4));
}

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260807);
const gauss = () => {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const r2 = (n) => Math.round(n * 100) / 100;
const st = (k) => ({ a: 0, k });

const EASE = { o: { x: [0.42], y: [0] }, i: { x: [0.58], y: [1] } };
const LINEAR = { o: { x: [0.33], y: [0.33] }, i: { x: [0.67], y: [0.67] } };

/** Keyframes from explicit [frame, value] pairs, eased in/out between each. */
function keys(pairs, ease = EASE) {
  return {
    a: 1,
    k: pairs.map(([t, v], idx) => {
      const s = Array.isArray(v) ? v : [v];
      return idx === pairs.length - 1 ? { t, s } : { t, s, ...ease };
    }),
  };
}

/** Seamless sine loop: value(t) = base + amp * sin(2π·cycles·t/OP + phase). */
function sineLoop(base, amp, { cycles = 1, phase = 0, step = 20, dims = 1 } = {}) {
  const pairs = [];
  for (let t = 0; t <= OP; t += step) {
    const v = base + amp * Math.sin((2 * Math.PI * cycles * t) / OP + phase);
    pairs.push([t, dims === 1 ? r2(v) : Array(dims).fill(r2(v))]);
  }
  return keys(pairs, LINEAR);
}

/** 2D sine drift for positions: [x0 + ax·sin, y0 + ay·cos]. */
function driftLoop([x0, y0], [ax, ay], { cycles = 1, phase = 0, step = 20 } = {}) {
  const pairs = [];
  for (let t = 0; t <= OP; t += step) {
    const a = (2 * Math.PI * cycles * t) / OP + phase;
    pairs.push([t, [r2(x0 + ax * Math.sin(a)), r2(y0 + ay * Math.cos(a)), 0]]);
  }
  return keys(pairs, LINEAR);
}

function transform({ p = [0, 0], a = [0, 0], s = [100, 100], r = 0, o = 100 } = {}) {
  return { ty: 'tr', p: st(p), a: st(a), s: st(s), r: st(r), o: st(o), sk: st(0), sa: st(0), nm: 'Transform' };
}

const group = (nm, items, tr = {}) => ({ ty: 'gr', nm, it: [...items, transform(tr)] });
const ellipse = ([x, y], [w, h]) => ({ ty: 'el', d: 1, p: st([r2(x), r2(y)]), s: st([r2(w), r2(h)]) });
const rect = ([x, y], [w, h]) => ({ ty: 'rc', d: 1, p: st([x, y]), s: st([w, h]), r: st(0) });
const fill = (c, o = 100) => ({ ty: 'fl', c: st([...c, 1]), o: typeof o === 'number' ? st(o) : o, r: 1 });
const stroke = (c, width, o = 100) => ({
  ty: 'st',
  c: st([...c, 1]),
  o: typeof o === 'number' ? st(o) : o,
  w: st(width),
  lc: 2,
  lj: 2,
  ml: 4,
});

/**
 * Gradient stops: colors [[offset, rgb]], alphas [[offset, alpha]].
 * type 1 = linear (s→e), 2 = radial (s = center, e = point on the radius).
 */
function gradientData(colors, alphas) {
  const k = [];
  for (const [off, c] of colors) k.push(off, ...c);
  for (const [off, a] of alphas) k.push(off, a);
  return { p: colors.length, k: st(k) };
}
function gradFill(type, s, e, colors, alphas, o = 100) {
  return { ty: 'gf', o: st(o), r: 1, t: type, s: st(s), e: st(e), g: gradientData(colors, alphas), h: st(0), a: st(0) };
}
function gradStroke(type, s, e, colors, alphas, width, o = 100) {
  return {
    ty: 'gs',
    o: typeof o === 'number' ? st(o) : o,
    t: type,
    s: st(s),
    e: st(e),
    g: gradientData(colors, alphas),
    w: st(width),
    lc: 2,
    lj: 2,
    ml: 4,
    h: st(0),
    a: st(0),
  };
}

/** Smooth open/closed bezier through points (Catmull-Rom → cubic tangents). */
function smoothPath(points, { closedTail = null, tension = 1 } = {}) {
  const v = [];
  const iT = [];
  const oT = [];
  const n = points.length;
  for (let k = 0; k < n; k++) {
    const prev = points[Math.max(0, k - 1)];
    const next = points[Math.min(n - 1, k + 1)];
    const tx = ((next[0] - prev[0]) / 6) * tension;
    const ty = ((next[1] - prev[1]) / 6) * tension;
    v.push([r2(points[k][0]), r2(points[k][1])]);
    iT.push([r2(-tx), r2(-ty)]);
    oT.push([r2(tx), r2(ty)]);
  }
  if (closedTail) {
    for (const p of closedTail) {
      v.push(p);
      iT.push([0, 0]);
      oT.push([0, 0]);
    }
  }
  return { i: iT, o: oT, v, c: !!closedTail };
}

const pathShape = (shape) => ({ ty: 'sh', d: 1, ks: st(shape) });
const pathAnim = (pairs) => ({ ty: 'sh', d: 1, ks: keys(pairs.map(([t, sh]) => [t, [sh]])) });

/** Circular arc as cubic beziers (angles in radians, 0 = 12 o'clock, clockwise). */
function arcPath([cx, cy], r, a0, a1, segments = 4) {
  const pt = (a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const tan = (a) => [Math.cos(a), Math.sin(a)];
  const step = (a1 - a0) / segments;
  const kLen = (4 / 3) * Math.tan(step / 4) * r;
  const v = [];
  const iT = [];
  const oT = [];
  for (let s = 0; s <= segments; s++) {
    const a = a0 + s * step;
    const [x, y] = pt(a);
    const [tx, ty] = tan(a);
    v.push([r2(x), r2(y)]);
    iT.push(s === 0 ? [0, 0] : [r2(-tx * kLen), r2(-ty * kLen)]);
    oT.push(s === segments ? [0, 0] : [r2(tx * kLen), r2(ty * kLen)]);
  }
  return { i: iT, o: oT, v, c: false };
}

let layerIndex = 0;
function layer(nm, shapes, ks = {}) {
  layerIndex += 1;
  return {
    ddd: 0,
    ind: layerIndex,
    ty: 4,
    nm,
    sr: 1,
    ks: {
      o: ks.o ?? st(100),
      r: ks.r ?? st(0),
      p: ks.p ?? st([0, 0, 0]),
      a: ks.a ?? st([0, 0, 0]),
      s: ks.s ?? st([100, 100, 100]),
    },
    ao: 0,
    shapes,
    ip: 0,
    op: OP,
    st: 0,
    bm: 0,
  };
}

/** Layer transform pivoting around the ring center (position == anchor == C). */
const aroundCenter = (extra = {}) => ({ p: st([...C, 0]), a: st([...C, 0]), ...extra });

// ---------------------------------------------------------------------------
// 1. Atmosphere behind the ring
// ---------------------------------------------------------------------------
const backHalo = layer(
  'Back halo',
  [
    group('halo', [
      ellipse(C, [520, 520]),
      gradFill(2, C, [C[0] + 260, C[1]], [[0, CONFIG.teal], [0.5, CONFIG.limeDeep], [1, CONFIG.bg]], [[0, 0.07], [0.45, 0.045], [1, 0]]),
    ]),
  ],
  aroundCenter({ o: sineLoop(85, 15) }),
);

// Soft luminous annulus underneath the particle band (the "energy glow").
const bandGlow = layer(
  'Band glow',
  [
    group('glow', [
      ellipse(C, [320, 320]),
      gradFill(
        2,
        C,
        [C[0] + 160, C[1]],
        [[0, CONFIG.lime], [0.55, CONFIG.lime], [0.68, CONFIG.limeBright], [0.82, CONFIG.lime], [1, CONFIG.lime]],
        [[0, 0], [0.5, 0], [0.585, 0.06], [0.665, 0.16], [0.75, 0.07], [0.86, 0.02], [1, 0]],
      ),
    ]),
  ],
  aroundCenter({ s: sineLoop(100, 4.5, { dims: 3, cycles: 2 }), o: sineLoop(75, 25, { cycles: 2, phase: Math.PI / 3 }) }),
);

// Dim inner disc so the inside of the ring reads as a deep, slightly lit void.
const innerHalo = layer('Inner halo', [
  group('inner', [
    ellipse(C, [2 * CONFIG.ringRadius, 2 * CONFIG.ringRadius]),
    gradFill(
      2,
      [C[0], C[1] + 30],
      [C[0] + CONFIG.ringRadius + 20, C[1] + 30],
      [[0, CONFIG.limeDeep], [0.7, CONFIG.teal], [1, CONFIG.lime]],
      [[0, 0.07], [0.6, 0.015], [0.88, 0.02], [1, 0.08]],
    ),
  ]),
]);

// ---------------------------------------------------------------------------
// 2. Particle band — dense speckled dust ring, split into groups that each
//    sway/twinkle slightly out of phase.
// ---------------------------------------------------------------------------
const PARTICLE_GROUPS = [
  { color: CONFIG.limeBright, opacity: 95, sway: 9, twinkle: 0.5 },
  { color: CONFIG.lime, opacity: 85, sway: -7, twinkle: 0.55 },
  { color: CONFIG.lime, opacity: 70, sway: 12, twinkle: 0.6 },
  { color: CONFIG.limeDeep, opacity: 75, sway: -10, twinkle: 0.5 },
  { color: CONFIG.limeDeep, opacity: 55, sway: 6, twinkle: 0.7 },
  { color: CONFIG.limeBright, opacity: 60, sway: -13, twinkle: 0.7 },
  { color: CONFIG.lime, opacity: 45, sway: 8, twinkle: 0.8 },
  { color: CONFIG.gold, opacity: 55, sway: -6, twinkle: 0.7 },
];
const particleDots = PARTICLE_GROUPS.map(() => []);

const TOTAL_PARTICLES = 1150;
let placed = 0;
while (placed < TOTAL_PARTICLES) {
  const theta = rand() * Math.PI * 2; // 0 = top, clockwise
  const side = Math.abs(Math.sin(theta)); // 1 at 3/9 o'clock
  const lower = Math.cos(theta) < 0 ? -Math.cos(theta) : 0;
  // Denser on the flanks and upper shoulders, sparser on top, little below horizon.
  let weight = 0.5 + 0.5 * side;
  const outlier = rand() < 0.16;
  const radius = outlier
    ? CONFIG.bandRadius + 6 + Math.abs(gauss()) * 18
    : CONFIG.bandRadius + gauss() * (6 + 3 * (1 - side)) - 2 * side;
  const x = C[0] + radius * Math.sin(theta);
  const y = C[1] - radius * Math.cos(theta);
  if (y > CONFIG.horizonY + 14) weight *= 0.12;
  if (lower > 0.85) weight *= 0.5;
  if (rand() > weight) continue;

  const d = 0.7 + Math.pow(rand(), 2.2) * (outlier ? 1.2 : 1.9);
  // Flank/shoulder particles skew towards the bright groups, matching the reference.
  const brightBias = side * 0.6 + (outlier ? -0.3 : 0);
  let gIdx = Math.floor(rand() * PARTICLE_GROUPS.length);
  if (rand() < brightBias) gIdx = Math.floor(rand() * 3);
  if (y > C[1] + 10 && rand() < 0.3) gIdx = 7; // warm tint near the horizon light
  particleDots[gIdx].push(ellipse([x, y], [d, d]));
  placed += 1;
}

const particleLayers = PARTICLE_GROUPS.map((g, idx) =>
  layer(
    `Particles ${idx + 1}`,
    [group(`dots ${idx + 1}`, [...particleDots[idx], fill(g.color)])],
    aroundCenter({
      r: sineLoop(0, g.sway, { phase: idx * 0.9 }),
      s: sineLoop(100, 3 + (idx % 3), { dims: 3, cycles: 2, phase: idx * 1.1 }),
      o: sineLoop(g.opacity * (1 - g.twinkle / 2), g.opacity * (g.twinkle / 2), { cycles: idx % 2 ? 2 : 1, phase: idx * 1.7 }),
    }),
  ),
);

// Sparse free-floating motes drifting slowly around the ring.
const motes = [];
for (let m = 0; m < 8; m++) {
  const dots = [];
  for (let k = 0; k < 10; k++) {
    const theta = rand() * Math.PI * 2;
    const radius = CONFIG.bandRadius - 10 + rand() * 75;
    const x = C[0] + radius * Math.sin(theta);
    const y = C[1] - radius * Math.cos(theta);
    if (y > CONFIG.horizonY) continue;
    const d = 1 + rand() * 1.4;
    dots.push(ellipse([x, y], [d, d]));
  }
  motes.push(
    layer(`Motes ${m + 1}`, [group('motes', [...dots, fill(CONFIG.limeBright)])], {
      p: driftLoop([0, 0], [10 + m * 2, 14 - m], { cycles: 1 + (m % 2), phase: m * 1.3 }),
      o: sineLoop(55, 40, { cycles: 2 + (m % 2), phase: m }),
    }),
  );
}

// ---------------------------------------------------------------------------
// 3. Thin focus ring (+ soft glow stroke), pulsing in luminosity
// ---------------------------------------------------------------------------
const ringDiameter = 2 * CONFIG.ringRadius;
const ring = layer(
  'Focus ring',
  [
    group('ring glow', [ellipse(C, [ringDiameter, ringDiameter]), stroke(CONFIG.lime, 7, 9)]),
    group('ring glow tight', [ellipse(C, [ringDiameter, ringDiameter]), stroke(CONFIG.lime, 3.2, 18)]),
    group('ring', [ellipse(C, [ringDiameter, ringDiameter]), stroke(hex('#CDEB72'), 1.4, 82)]),
  ],
  aroundCenter({ o: sineLoop(75, 25, { cycles: 2, phase: -Math.PI / 2 }), s: sineLoop(100, 2, { dims: 3, cycles: 2, phase: Math.PI / 3 }) }),
);

// Lower arc of the ring re-drawn faintly over the terrain, so the ring reads
// as a portal standing in the landscape rather than being cut off by it.
const horizonAngle = Math.acos((CONFIG.horizonY - C[1]) / CONFIG.ringRadius);
const ringFront = layer(
  'Focus ring (front arc)',
  [
    group('front arc', [
      pathShape(arcPath(C, CONFIG.ringRadius, Math.PI - horizonAngle, Math.PI + horizonAngle)),
      gradStroke(
        1,
        [C[0], CONFIG.horizonY - 4],
        [C[0], C[1] + CONFIG.ringRadius],
        [[0, CONFIG.lime], [1, CONFIG.teal]],
        [[0, 0.55], [1, 0.12]],
        1.2,
      ),
    ]),
  ],
  aroundCenter({ o: sineLoop(84, 16, { phase: -Math.PI / 2 }) }),
);

// ---------------------------------------------------------------------------
// 4. Terrain — layered dunes with lit top edges and fine contour strands
// ---------------------------------------------------------------------------
const X0 = -50;
const X1 = W + 50;

/** Top edge points for a dune line; `phase` shifts its undulation for morphing. */
function duneEdge(baseY, amps, phase, count = 9) {
  const pts = [];
  for (let k = 0; k < count; k++) {
    const x = X0 + ((X1 - X0) * k) / (count - 1);
    const u = k / (count - 1);
    let y = baseY;
    amps.forEach(([amp, freq, off], j) => {
      y += amp * Math.sin(2 * Math.PI * freq * u + off + phase * (j + 1));
    });
    pts.push([x, y]);
  }
  return pts;
}

/** A centered horizontal gradient: dark at the edges, lit where the ring glow falls. */
function litEdge(width, peak, color = CONFIG.lime, edgeColor = CONFIG.teal, spread = 0.3) {
  return gradStroke(
    1,
    [X0 + 40, 0],
    [X1 - 40, 0],
    [[0, edgeColor], [0.5, color], [1, edgeColor]],
    [[0, 0], [0.5 - spread * 1.6, peak * 0.22], [0.5 - spread * 0.5, peak * 0.75], [0.5, peak], [0.5 + spread * 0.5, peak * 0.75], [0.5 + spread * 1.6, peak * 0.22], [1, 0]],
    width,
  );
}

function dune({ nm, baseY, amps, morph, top, bottom, edgePeak, edgeWidth = 1.2, strands = [], fillAlpha = 1, drift = 0, cycles = 1 }) {
  const tail = [
    [X1, H + 10],
    [X0, H + 10],
  ];
  // Rolling waves: the undulation phase sweeps a full 2π over the loop
  // (`morph` = how many loops' worth of rolling), so the morph is seamless.
  const STEPS = 12;
  const rolling = (dy, ampsFor, closed) =>
    pathAnim(
      Array.from({ length: STEPS + 1 }, (_, k) => {
        const ph = (2 * Math.PI * morph * k) / STEPS;
        return [(OP * k) / STEPS, smoothPath(duneEdge(baseY + dy, ampsFor, ph), closed ? { closedTail: tail } : {})];
      }),
    );
  const morphKeys = (a) => a;
  const shapeA = rolling(0, amps, true);
  const edgeA = rolling(0, amps, false);

  const items = [
    group(`${nm} body`, [
      morphKeys(shapeA),
      gradFill(1, [0, baseY - 12], [0, baseY + 150], [[0, top], [1, bottom]], [[0, fillAlpha], [1, fillAlpha]]),
    ]),
    group(`${nm} edge`, [morphKeys(edgeA), litEdge(edgeWidth, edgePeak)]),
  ];
  strands.forEach(([dy, peak, sMorph, widthPx], idx) => {
    const sAmps = amps.map(([amp, freq, off]) => [amp * 0.85, freq, off + 0.35 * (idx + 1)]);
    void sMorph;
    items.push(group(`${nm} strand ${idx + 1}`, [rolling(dy, sAmps, false), litEdge(widthPx ?? 0.7, peak, hex('#9CCB7A'), CONFIG.teal, 0.3)]));
  });

  return layer(nm, items, drift ? { p: driftLoop([0, 0], [drift, 0], { cycles, phase: baseY * 0.01 }) } : {});
}

const terrainBack = dune({
  nm: 'Terrain far hills',
  baseY: CONFIG.horizonY - 2,
  amps: [
    [11, 0.9, 2.6],
    [7, 2.3, 0.4],
  ],
  morph: 1,
  top: hex('#141C1F'),
  bottom: hex('#0A0E10'),
  edgePeak: 0.5,
  edgeWidth: 1,
  fillAlpha: 0.94,
});

const terrainLayers = [
  dune({
    nm: 'Terrain dune 1',
    baseY: CONFIG.horizonY + 14,
    amps: [
      [10, 1.2, 0.2],
      [7, 2.6, 1.1],
    ],
    morph: 1,
    top: hex('#1A2523'),
    bottom: hex('#0A0F11'),
    edgePeak: 0.9,
    strands: [
      [13, 0.48, 0.2],
      [22, 0.35, 0.18],
    ],
    fillAlpha: 0.9,
    drift: 5.0,
  }),
  dune({
    nm: 'Terrain dune 2',
    baseY: CONFIG.horizonY + 44,
    amps: [
      [12, 0.8, 1.6],
      [8, 2.1, 0.3],
    ],
    morph: 1,
    top: hex('#18221F'),
    bottom: hex('#090D0F'),
    edgePeak: 0.72,
    strands: [
      [14, 0.44, 0.22],
      [25, 0.31, 0.2],
      [37, 0.22, 0.24],
    ],
    fillAlpha: 0.92,
    drift: 8.8,
  }),
  dune({
    nm: 'Terrain dune 3',
    baseY: CONFIG.horizonY + 86,
    amps: [
      [13, 0.95, 3.0],
      [8, 1.9, 2.2],
    ],
    morph: 2,
    top: hex('#151E1C'),
    bottom: hex('#080C0E'),
    edgePeak: 0.54,
    strands: [
      [16, 0.33, 0.25],
      [30, 0.22, 0.22],
      [46, 0.18, 0.28],
    ],
    fillAlpha: 0.94,
    drift: 12.5,
  }),
  dune({
    nm: 'Terrain dune 4',
    baseY: CONFIG.horizonY + 140,
    amps: [
      [14, 0.6, 0.9],
      [9, 1.7, 1.9],
    ],
    morph: 2,
    top: hex('#121A19'),
    bottom: hex('#080B0E'),
    edgePeak: 0.36,
    strands: [
      [18, 0.22, 0.25],
      [36, 0.15, 0.25],
    ],
    fillAlpha: 0.96,
    drift: 17.5,
  }),
  dune({
    nm: 'Terrain dune 5',
    baseY: CONFIG.horizonY + 205,
    amps: [
      [15, 0.85, 2.1],
      [9, 2.0, 0.6],
    ],
    morph: 2,
    top: hex('#101716'),
    bottom: hex('#080B0E'),
    edgePeak: 0.23,
    strands: [[16, 0.15, 0.25]],
    fillAlpha: 0.97,
    drift: 22.5,
  }),
];

// Light pooling on the terrain beneath the ring.
const terrainLight = layer(
  'Terrain light',
  [
    group('pool', [
      ellipse([C[0], CONFIG.horizonY + 30], [380, 150]),
      gradFill(2, [C[0], CONFIG.horizonY + 30], [C[0] + 190, CONFIG.horizonY + 30], [[0, CONFIG.lime], [1, CONFIG.teal]], [[0, 0.09], [0.5, 0.035], [1, 0]]),
    ]),
  ],
  { o: sineLoop(85, 15, { phase: Math.PI / 4 }) },
);

// Warm glowing mound the sprout grows from.
const moundY = C[1] + 40;
const mound = layer(
  'Mound',
  [
    group('mound glow', [
      ellipse([C[0], moundY + 2], [190, 30]),
      gradFill(2, [C[0], moundY + 2], [C[0] + 95, moundY + 2], [[0, CONFIG.gold], [0.6, hex('#B7B04E')], [1, CONFIG.limeDeep]], [[0, 0.55], [0.45, 0.22], [1, 0]]),
    ]),
    group('mound body', [
      pathShape(
        smoothPath(
          [
            [C[0] - 70, moundY + 7],
            [C[0] - 34, moundY + 1],
            [C[0], moundY - 2],
            [C[0] + 34, moundY + 1],
            [C[0] + 70, moundY + 7],
          ],
          { closedTail: [[C[0] + 70, moundY + 16], [C[0] - 70, moundY + 16]] },
        ),
      ),
      gradFill(1, [0, moundY - 3], [0, moundY + 14], [[0, hex('#4A4524')], [1, hex('#121614')]], [[0, 0.95], [1, 0]]),
    ]),
    group('mound rim', [
      pathShape(
        smoothPath([
          [C[0] - 70, moundY + 7],
          [C[0] - 34, moundY + 1],
          [C[0], moundY - 2],
          [C[0] + 34, moundY + 1],
          [C[0] + 70, moundY + 7],
        ]),
      ),
      gradStroke(1, [C[0] - 70, 0], [C[0] + 70, 0], [[0, CONFIG.gold], [0.5, hex('#F0DD86')], [1, CONFIG.gold]], [[0, 0], [0.5, 0.75], [1, 0]], 1.1),
    ]),
  ],
  { o: sineLoop(90, 10, { phase: Math.PI / 4 }) },
);

// ---------------------------------------------------------------------------
// 5. Sprout — stem + two leaves, with a barely-there sway and breath
// ---------------------------------------------------------------------------
const base = [C[0], moundY - 1];
const leafJoin = [C[0] + 0.5, C[1] - 1];

function leaf(dir, len, lift, width) {
  // dir: -1 left, 1 right. Leaf from the join out to a tip, as a closed teardrop.
  const [jx, jy] = leafJoin;
  const tip = [jx + dir * len, jy - lift];
  const mid = [(jx + tip[0]) / 2, (jy + tip[1]) / 2];
  const nx = (tip[1] - jy) / len; // perpendicular-ish
  const ny = -(tip[0] - jx) / len;
  const up = [mid[0] + nx * width * dir * -1, mid[1] + ny * width * dir * -1];
  const down = [mid[0] - nx * width * dir * -1, mid[1] - ny * width * dir * -1];
  const shape = {
    v: [
      [jx, jy],
      [r2(up[0]), r2(up[1])],
      [r2(tip[0]), r2(tip[1])],
      [r2(down[0]), r2(down[1])],
    ],
    i: [
      [r2(-dir * 4), 3],
      [r2(-dir * len * 0.22), r2(lift * 0.2 + 2)],
      [r2(dir * 1), r2(-3)],
      [r2(dir * len * 0.24), r2(-lift * 0.16)],
    ],
    o: [
      [r2(dir * 2), r2(-5)],
      [r2(dir * len * 0.22), r2(-lift * 0.2 - 2)],
      [r2(-dir * 4), r2(5)],
      [r2(-dir * len * 0.24), r2(lift * 0.16)],
    ],
    c: true,
  };
  return group(dir < 0 ? 'leaf left' : 'leaf right', [
    pathShape(shape),
    gradFill(1, [jx, jy], tip, [[0, hex('#8FB83C')], [0.55, hex('#C5E35E')], [1, hex('#DDF07A')]], [[0, 1], [1, 1]]),
    group('vein', [
      pathShape({ v: [[jx, jy], [r2(jx + dir * len * 0.78), r2(jy - lift * 0.82)]], i: [[0, 0], [r2(-dir * 6), 2]], o: [[r2(dir * 6), -1], [0, 0]], c: false }),
      stroke(hex('#7FA634'), 0.6, 55),
    ]),
  ]);
}

const sprout = layer(
  'Sprout',
  [
    group('sprout glow', [
      ellipse([C[0], C[1] + 2], [96, 70]),
      gradFill(2, [C[0], C[1] + 2], [C[0] + 48, C[1] + 2], [[0, CONFIG.limeBright], [1, CONFIG.lime]], [[0, 0.16], [0.55, 0.05], [1, 0]]),
    ]),
    leaf(1, 22, 15, 6.8),
    leaf(-1, 20, 13, 6.2),
    group('stem', [
      pathShape({ v: [base, leafJoin], i: [[0, 0], [1.6, 12]], o: [[-1.4, -14], [0, 0]], c: false }),
      gradStroke(1, base, leafJoin, [[0, hex('#7A9A34')], [1, hex('#B5D857')]], [[0, 1], [1, 1]], 2.1),
    ]),
  ],
  {
    p: st([...base, 0]),
    a: st([...base, 0]),
    r: sineLoop(0, 3, { cycles: 2 }),
    s: sineLoop(100, 2.5, { dims: 3, phase: Math.PI / 2 }),
  },
);

// ---------------------------------------------------------------------------
// 6. Bottom fade into the screen background
// ---------------------------------------------------------------------------
const bottomFade = layer('Bottom fade', [
  group('fade', [
    rect([W / 2, (H + 470) / 2], [W + 120, H - 470]),
    gradFill(1, [0, 470], [0, H], [[0, CONFIG.bg], [1, CONFIG.bg]], [[0, 0], [0.55, 0.7], [1, 1]]),
  ]),
]);

// ---------------------------------------------------------------------------
// Assemble — first layer in the array renders on top.
// ---------------------------------------------------------------------------
const layers = [
  bottomFade,
  sprout,
  mound,
  ringFront,
  terrainLight,
  ...terrainLayers.slice().reverse(),
  terrainBack,
  ring,
  innerHalo,
  ...motes,
  ...particleLayers,
  bandGlow,
  backHalo,
];

const animation = {
  v: '5.7.4',
  fr: CONFIG.fps,
  ip: 0,
  op: OP,
  w: W,
  h: H,
  nm: 'Flip2Focus · Focus Session Scene',
  ddd: 0,
  assets: [],
  markers: [],
  layers,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(animation));
console.log(`Wrote ${OUT} (${(JSON.stringify(animation).length / 1024).toFixed(1)} KB, ${layers.length} layers, ${placed} particles)`);
