// VG DOMUS v3 for the Domus page: its parts as one drawing, and the light that falls on every one of them, worked out ray by
// ray: the open sky (closed, and with the shell and the cover of the tower off), the warm lamps, the status light round the entrance, the
// lines on the window and the tower. Offline, step 2 of 2 (after parts.py); the results are in the repository.
//   node scripts/domus/house.mjs parts.json ".../vg_domus_v3_reference.step"
// The reader of STEP files is taken from ../3dpark (occt-import-js), as in ../robulus/body.mjs; sharp comes with astro.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { pack } from '../look/pack.mjs';
import { grow, shared, spread } from './trace.mjs';

const [, , sheets, reference] = process.argv;
const out = (name) => new URL(`../../src/scripts/domus/model/${name}`, import.meta.url);
const RAYS = Number(process.env.RAYS ?? 192);
const TEXEL = 6;

// ---- the parts. The drawing: x to the right from the street, y into the plot, z up. The scene: the street at +z.
const place = (x, y, z) => [x - 300, z, 400 - y];
const list = JSON.parse(readFileSync(sheets, 'utf8')).map(({ name, faces }) => ({
  name,
  faces: faces.map(({ at, index, way, ways }) => {
    const points = [];
    const normals = [];
    for (let i = 0; i < at.length; i += 3) {
      points.push(place(at[i], at[i + 1], at[i + 2]));
      const [a, b, c] = way ?? ways.slice(i, i + 3);
      normals.push([a, c, -b]);
    }
    return { points, normals, index, way: way && [way[0], way[2], -way[1]] };
  }),
}));
const box = (name, [x0, x1], [y0, y1], [z0, z1]) => {
  const faces = [];
  for (const axis of [0, 1, 2]) for (const s of [0, 1]) {
    const range = [[x0, x1], [y0, y1], [z0, z1]];
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
    const points = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => {
      const v = [];
      v[axis] = range[axis][s];
      v[b] = range[b][p];
      v[c] = range[c][q];
      return place(...v);
    });
    const n = [0, 0, 0];
    n[axis] = s ? 1 : -1;
    const way = [n[0], n[2], -n[1]];
    faces.push({ points, normals: points.map(() => way), index: s ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], way });
  }
  return { name, faces };
};
// The opal of the number fills its cut-out almost to the face, so that the digits stay whole from the side.
list.push(box('opal_number', [316, 384], [5.6, 6.1], [318, 346]));

// The dock (its springs stay hidden in the housing) and the tag over it, 4.5 mm up in the slots of its ears: the height of the nose of the LS-03.
const occt = createRequire(new URL('../../../3dpark/package.json', import.meta.url))('occt-import-js');
const { meshes } = (await occt()).ReadStepFile(readFileSync(reference), { linearDeflectionType: 'absolute_value', linearDeflection: 0.12, angularDeflection: 0.4 });
const station = meshes.filter(({ name }) => /^dock_v2_(housing|frame|head|carrier)|^White_Frame|^Black_Tag/.test(name));
assert.equal(station.length, 6);
for (const { name, attributes, index, brep_faces: ranges } of station) {
  const rise = name.startsWith('dock') ? 4.5 : 0;
  const [p, n, t] = [attributes.position.array, attributes.normal.array, index.array];
  const faces = ranges.map(({ first, last }) => {
    const map = new Map();
    const face = { points: [], normals: [], index: [] };
    for (let i = first * 3; i < last * 3 + 3; i++) {
      const v = t[i];
      if (!map.has(v)) {
        map.set(v, face.points.length);
        face.points.push(place(p[v * 3], p[v * 3 + 1], p[v * 3 + 2] + rise));
        face.normals.push([n[v * 3], n[v * 3 + 2], -n[v * 3 + 1]]);
      }
      face.index.push(map.get(v));
    }
    const [a, b, c] = face.normals[0];
    if (face.normals.every(([x, y, z]) => x * a + y * b + z * c > 0.9999)) face.way = [a, b, c];
    return face;
  });
  list.push({ name, faces });
}

// What each part is made of, and what is lifted off to look at the dock.
const finishes = [
  ['frame', /^(rib_|plinth_|door_surround|door_spacer|canopy_|fascia_|bay_|totem_plinth|skirting_)/],
  ['floor', /^base$/],
  ['ramp', /^ramp_/],
  ['smoke', /^pane$/],
  ['line', /^opal_(bay|crown)$/],
  ['number', /^opal_number$/],
  ['print', /^(clip_|bracket_|cover_block_|pg9)/],
  ['station', /^dock_v2_(housing|frame)/],
  ['funnel', /^dock_v2_(head|carrier)/],
  ['tag', /^White_Frame/],
  ['ink', /^Black_Tag/],
  ['inner', /^board_plate/],
  ['film', /^(wall_|tower_wall|chamfer_|roof_|cover$|facade|front_|reveal_)/],
];
const shell = /^(wall_left|wall_right|chamfer_hangar|roof_hangar|skirting|rib_|plinth_|facade|front_|reveal_|door_|canopy_|bay_|pane|opal_bay|opal_number|clip_hangar)/;
// The room is left white inside: these faces look into it.
const room = { x: [-150, 250], y: [10, 390], z: [-250, 275] };
// And so is the tower, where the board hangs.
const looksInTower = (part, { way, points }) => {
  if (!/^(wall_dock|tower_wall|chamfer_tower|roof_tower|cover$)/.test(part) || !way) return false;
  const middle = [0, 1, 2].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length);
  return [50, 225, -317].reduce((s, c, i) => s + (c - middle[i]) * way[i], 0) > 40 && Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1])) > 20;
};
const looksIn = (part, { way, points }) => {
  if (!/^(wall_|chamfer_hangar|roof_hangar|front_back)/.test(part) || !way) return false;
  const middle = [0, 1, 2].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length);
  const centre = [50, 200, 12];
  const toCentre = [0, 1, 2].reduce((s, c) => s + (centre[c] - middle[c]) * way[c], 0);
  const wide = Math.max(...[0, 1, 2].map((c) => Math.max(...points.map((p) => p[c])) - Math.min(...points.map((p) => p[c]))));
  // Not the outer faces, not the cut edges.
  return toCentre > 100 && wide > 20 && middle[2] < room.z[1] + 1 && middle[2] > room.z[0] - 1;
};
const albedo = { inner: 0.8, film: 0.5, frame: 0.2, floor: 0.12, ramp: 0.08, tag: 0.8, funnel: 0.2 };

// ---- every flat face gets a sheet of texels, its rim on the middle of the outer ones, so sheets need no gap between them
const charts = [];
for (const part of list) {
  const hits = finishes.filter(([, test]) => test.test(part.name));
  assert.equal(hits.length, 1, part.name);
  part.finish = hits[0][0];
  part.shell = shell.test(part.name);
  for (const face of part.faces) {
    face.finish = looksIn(part.name, face) || looksInTower(part.name, face) ? 'inner' : part.finish;
    if (!face.way) continue;
    // Along its longest edge.
    let along = null;
    let long = 0;
    for (let i = 0; i < face.index.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const [p, q] = [face.points[face.index[i + a]], face.points[face.index[i + b]]];
      const d = q.map((v, c) => v - p[c]);
      // A straight side of the sheet, not a cut across it.
      const straight = d.filter((v) => Math.abs(v) > 0.01).length <= (face.way.filter((v) => Math.abs(v) > 0.01).length > 1 ? 2 : 1);
      const l = Math.hypot(...d) * (straight ? 1 : 0.2);
      if (l > long) [long, along] = [l, d];
    }
    const length = Math.hypot(...along);
    const u = along.map((v) => v / length);
    const w = face.way;
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const [us, vs] = [face.points.map((p) => dot(p, u)), face.points.map((p) => dot(p, v))];
    const range = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    if (Math.min(range[1] - range[0], range[3] - range[2]) < 2.6) continue;
    const small = /^(bracket|clip|cover_block|dock_v2_carrier)/.test(part.name);
    const texel = small ? 10 : TEXEL;
    face.chart = {
      part, face, u, v, range, level: dot(face.points[0], w),
      cols: Math.max(2, Math.round((range[1] - range[0]) / texel) + 1), rows: Math.max(2, Math.round((range[3] - range[2]) / texel) + 1),
    };
    charts.push(face.chart);
  }
}
const GROUND = { half: 1000, n: 168 };
const ground = {
  part: { name: 'ground', shell: false }, face: { way: [0, 1, 0], finish: 'ground' }, u: [1, 0, 0], v: [0, 0, 1], level: -0.2,
  range: [-GROUND.half, GROUND.half, -GROUND.half, GROUND.half], cols: GROUND.n, rows: GROUND.n,
};
charts.push(ground);
for (const chart of charts) chart.flip = chart.rows > chart.cols;
const tall = (c) => (c.flip ? c.cols : c.rows);
const wide = (c) => (c.flip ? c.rows : c.cols);
const WIDTH = 512;
{
  let [x, y, high] = [0, 0, 0];
  for (const chart of [...charts].sort((a, b) => tall(b) - tall(a))) {
    if (x + wide(chart) > WIDTH) [x, y, high] = [0, y + high, 0];
    Object.assign(chart, { x, y });
    x += wide(chart);
    high = Math.max(high, tall(chart));
  }
  charts.height = y + high;
}
const HEIGHT = Math.ceil(charts.height / 4) * 4;
const texels = charts.reduce((s, c) => s + c.cols * c.rows, 0);
console.log(list.length, 'parts', charts.length, 'charts', WIDTH, 'x', HEIGHT, 'texels', texels);

// Where every texel lies.
const spots = shared(texels * 3, Float32Array);
const ways = shared(texels * 3, Float32Array);
const spotOf = new Uint32Array(texels);
let at = 0;
for (const chart of charts) {
  chart.first = at;
  const { u, v, range, cols, rows, face, level } = chart;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    // The outer ones look from just inside the rim.
    const a = Math.min(range[1] - 0.4, Math.max(range[0] + 0.4, range[0] + ((range[1] - range[0]) * i) / (cols - 1)));
    const b = Math.min(range[3] - 0.4, Math.max(range[2] + 0.4, range[2] + ((range[3] - range[2]) * j) / (rows - 1)));
    for (let c = 0; c < 3; c++) {
      spots[at * 3 + c] = u[c] * a + v[c] * b + face.way[c] * level;
      ways[at * 3 + c] = face.way[c];
    }
    spotOf[at] = chart.flip ? (chart.y + i) * WIDTH + chart.x + j : (chart.y + j) * WIDTH + chart.x + i;
    at++;
  }
}

// Any point of a part on the sheet of a face. A broken edge or a round has none of its own: it takes a flat face next to it,
// one for all its corners, and of two the one that sees more of the sky, not the one glued to its neighbour.
const dot = (q, w) => q[0] * w[0] + q[1] * w[1] + q[2] * w[2];
const offset = (chart, p) => {
  const [a, b] = [dot(p, chart.u), dot(p, chart.v)];
  return Math.hypot(Math.max(chart.range[0] - a, a - chart.range[1], 0), Math.max(chart.range[2] - b, b - chart.range[3], 0), dot(p, chart.face.way) - chart.level);
};
const texelOn = (chart, p) => {
  const { range, cols, rows, u, v } = chart;
  const i = Math.min(1, Math.max(0, (dot(p, u) - range[0]) / (range[1] - range[0]))) * (cols - 1);
  const j = Math.min(1, Math.max(0, (dot(p, v) - range[2]) / (range[3] - range[2]))) * (rows - 1);
  return { i, j, x: chart.x + (chart.flip ? j : i), y: chart.y + (chart.flip ? i : j) };
};
const chartOf = (part, face, sky) => {
  if (face.chart) return face.chart;
  const near = part.faces.filter((f) => f.chart).map(({ chart }) => {
    const bright = sky ? face.points.reduce((sum, p) => {
      const { i, j } = texelOn(chart, p);
      return sum + sky[chart.first + Math.round(j) * chart.cols + Math.round(i)];
    }, 0) / face.points.length : 0;
    return { chart, bright, off: Math.max(...face.points.map((p) => offset(chart, p))) };
  });
  const least = Math.min(...near.map(({ off }) => off));
  return near.filter(({ off }) => off < least + 0.6).sort((a, b) => b.bright - a.bright)[0].chart;
};

// ---- the lamps: points along the strips of the drawing. Channels: 0 warm, 1 status, 2 lines.
const lamps = [];
const strip = (from, to, way, power, channel, step = 27) => {
  const [a, b] = [place(...from), place(...to)];
  const n = Math.max(2, Math.round(Math.hypot(...a.map((v, c) => v - b[c])) / step));
  const [wx, wy, wz] = way;
  for (let i = 0; i < n; i++) lamps.push(...a.map((v, c) => v + ((b[c] - v) * (i + 0.5)) / n), wx, wz, -wy, power / n, channel, 0);
};
strip([190, 129, 327], [510, 129, 327], [0, 1, 0], 1, 0);
strip([205, 45, 346], [495, 45, 346], [0, 0, -1], 0.55, 0);
// The status light leaves the gap round the frame of the entrance and glances along the front.
const rim = [[150, 62.5, 12], [150, 62.5, 294], [190, 62.5, 335.5], [510, 62.5, 335.5], [550, 62.5, 294], [550, 62.5, 12]];
rim.slice(1).forEach((b, i) => strip(rim[i], b, [0, 0, 0], Math.hypot(...b.map((v, c) => v - rim[i][c])) / 1000, 1, 14));
for (const z of [215, 221]) strip([94.6, 247, z], [94.6, 543, z], [-1, 0, 0], 0.5, 2);
for (const z of [422, 432]) strip([292, 639.6, z], [408, 639.6, z], [0, -1, 0], 0.2, 2);

// ---- the light
const paint = (keep, withLamps) => {
  const tri = [];
  const tag = [];
  const faces = [];
  for (const part of list) if (keep(part) && !/^opal/.test(part.name)) for (const face of part.faces) {
    // Smoked acrylic lets a third through; here it is simply open.
    if (part.name === 'pane') continue;
    faces.push([part, face]);
    for (const i of face.index) tri.push(...face.points[i]);
    for (let i = 0; i < face.index.length; i += 3) tag.push(faces.length - 1);
  }
  return { tree: grow(Float32Array.from(tri), tag), faces, withLamps };
};
const solve = async (name, keep, withLamps) => {
  const start = Date.now();
  const { tree, faces } = paint(keep, withLamps);
  const sky = shared(texels, Float32Array);
  const hits = shared(texels * RAYS, Int32Array);
  const lit = shared(texels * 3, Float32Array);
  await spread(new URL('./rays.mjs', import.meta.url), { tree, spots, ways, sky, hits, lamps: withLamps ? Float32Array.from(lamps) : null, lit, rays: RAYS, near: 220 }, texels);
  console.log(name, 'rays', ((Date.now() - start) / 1000).toFixed(1), 's');
  // Where each ray ended, as a texel, and how much that face gives back.
  const ends = hits;
  const back = new Uint8Array(hits.length);
  const cache = new Map();
  for (let i = 0; i < hits.length; i++) {
    const h = hits[i];
    if (h < 0) continue;
    const t = h >> 16;
    // A sixteenth of a triangle is fine enough.
    const [u, v] = [((h >> 8) & 255) / 255, (h & 255) / 255];
    const key = t * 256 + Math.round(u * 15) * 16 + Math.round(v * 15);
    let end = cache.get(key);
    if (end === undefined) {
      const [part, face] = faces[tree.tags[t]];
      const p = [0, 1, 2].map((c) => tree.tri[t * 9 + c] * (1 - u - v) + tree.tri[t * 9 + 3 + c] * u + tree.tri[t * 9 + 6 + c] * v);
      const chart = (face.stand ??= chartOf(part, face));
      const { i: a, j: b } = texelOn(chart, p);
      end = [chart.first + Math.round(b) * chart.cols + Math.round(a), Math.round((albedo[face.finish] ?? 0.1) * 255)];
      cache.set(key, end);
    }
    [ends[i], back[i]] = end;
  }
  const bounce = (first) => {
    let light = Float32Array.from(first);
    for (let round = 0; round < 5; round++) {
      const next = Float32Array.from(first);
      for (let i = 0; i < texels; i++) {
        let sum = 0;
        for (let r = i * RAYS; r < (i + 1) * RAYS; r++) if (ends[r] >= 0) sum += light[ends[r]] * back[r];
        next[i] += sum / 255 / RAYS;
      }
      light = next;
    }
    return light;
  };
  const result = [bounce(sky)];
  if (withLamps) for (let c = 0; c < 3; c++) result.push(bounce(Float32Array.from({ length: texels }, (_, i) => lit[i * 3 + c])));
  console.log(name, faces.length, 'faces', tree.tags.length, 'triangles', ((Date.now() - start) / 1000).toFixed(1), 's');
  return result;
};
const [closed, warm, status, lines] = await solve('closed', () => true, true);
const [open] = await solve('open', (part) => !part.shell && part.name !== 'cover', false);

// Softened inside each sheet, then written as one grey picture, the five kinds of light under each other. A byte is the
// root of the light.
const soften = (light) => {
  const next = Float32Array.from(light);
  for (const { first, cols, rows, part } of charts) if (cols > 2 && rows > 2) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let sum = 0;
    let weight = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (i + a < 0 || j + b < 0 || i + a >= cols || j + b >= rows) continue;
      const w = (2 - Math.abs(a)) * (2 - Math.abs(b));
      sum += w * light[first + (j + b) * cols + i + a];
      weight += w;
    }
    next[first + j * cols + i] = sum / weight;
  }
  return next;
};
const layers = { closed, open, warm, status, lines };
const top = {};
const picture = Buffer.alloc(WIDTH * HEIGHT * 5);
Object.entries(layers).forEach(([name, light], k) => {
  const soft = soften(light);
  const sorted = Float32Array.from(soft).sort();
  top[name] = name === 'closed' || name === 'open' ? 1 : sorted[Math.floor(texels * 0.9985)];
  soft.forEach((value, i) => { picture[k * WIDTH * HEIGHT + spotOf[i]] = Math.round(Math.sqrt(Math.min(1, value / top[name])) * 255); });
});
console.log('top', top);
await sharp(picture, { raw: { width: WIDTH, height: HEIGHT * 5, channels: 1 } }).webp({ quality: 88, smartSubsample: false, effort: 6 }).toFile(out('light.webp').pathname);
if (process.env.PREVIEW) await sharp(picture, { raw: { width: WIDTH, height: HEIGHT * 5, channels: 1 } }).png().toFile(process.env.PREVIEW);

// ---- the drawing. Every corner knows its texel (in 32nds) and its part, so the parts can come apart in one mesh.
const names = list.map((part) => part.name);
const groups = [...new Set(list.flatMap((part) => part.faces.map((face) => face.finish)))].sort().map((name) => ({
  name,
  pieces: list.flatMap((part, id) => part.faces.filter((face) => face.finish === name).map((face) => {
    const chart = chartOf(part, face, closed);
    const spot = face.points.map((p) => texelOn(chart, p));
    return {
      at: Float64Array.from(face.points.flat()), normal: Float64Array.from(face.normals.flat()), index: face.index,
      extra: [spot.map((t) => Math.round(t.x * 32)), spot.map((t) => Math.round(t.y * 32)), spot.map(() => id)],
    };
  })),
}));
const { x, y } = ground;
writeFileSync(out('house.json'), `${JSON.stringify({
  ...pack(groups, 20), names, light: { width: WIDTH, height: HEIGHT, top }, ground: { half: GROUND.half / 1000, x, y, n: GROUND.n },
})}\n`);
