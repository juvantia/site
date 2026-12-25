// The LS-03 Vanguard for the Robulus page: the printed body from its drawing, in two pieces that come apart, the hull on
// its platform and the lid with all that stands on it. Offline; the result is in the repository.
//   node scripts/robulus/body.mjs LS03_Vanguard_R14.step
// The reader of STEP files is not a dependency of the site: it is taken from ../3dpark (occt-import-js).
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { directions, visible } from '../look/visible.mjs';
import { pack } from '../look/pack.mjs';

const occt = createRequire(new URL('../../../3dpark/package.json', import.meta.url))('occt-import-js');
const { meshes } = (await occt()).ReadStepFile(readFileSync(process.argv[2]), {
  linearDeflectionType: 'absolute_value',
  linearDeflection: 0.12,
  angularDeflection: 0.42,
});
// The rover's middle plane, and the height of the body on its tracks (3dpark/scripts/ls03.mjs).
const middle = 470.23595;
const rise = 83;
const finishes = {
  black: /^(01_Hull|02_Lid|05_Dock|17_Louvres|18_Heel|19_Stripe|27_Beacon_base|30_Beacon_cap|32_Pin|42_Rear)/,
  lime: /^(04_Dock|12_Deck_rail|13_Lamp|16_Cowl|24_Rear_frame|37_Tail)/,
  white: /^(10_Bonnet|31_LS03|34_Hatch|38_Tube_cap)/,
  tray: /^00_/,
  camera: /^06_/,
  tube: /^22_/,
  tail: /^25_/,
  state: /^29_/,
  glow: /^41_/,
  // Behind a lens: the strips, their plates and the ring of the beacon only hide what is behind them.
  inside: /^(23_|26_|28_|39_|40_)/,
};
// What rises with the lid. The Lid stands on the hull at 72 mm of the drawing.
const lid = /^(02_|10_|12_|22_|27_|28_|29_|30_|31_|32_|34_|38_)/;
const parts = meshes.map((mesh) => {
  const hits = Object.keys(finishes).filter((finish) => finishes[finish].test(mesh.name));
  assert.equal(hits.length, 1, mesh.name);
  const at = Float64Array.from(mesh.attributes.position.array);
  const normal = Float64Array.from(mesh.attributes.normal.array);
  for (let i = 0; i < at.length; i += 3) {
    // The drawing: x ahead, y to the left, z up. The scene: x to the right, y up, the nose at −z.
    const [x, y, z] = at.subarray(i, i + 3);
    const [a, b, c] = normal.subarray(i, i + 3);
    at.set([middle - y, z + rise, -x], i);
    normal.set([-b, c, -a], i);
  }
  return { name: mesh.name, finish: hits[0], piece: lid.test(mesh.name) ? 'lid' : 'hull', at, normal, index: mesh.index.array };
});
assert.equal(parts.length, 57);
// The plate of the chassis hides the platform from below.
const plate = { finish: 'inside', at: Float64Array.from([-91, 68, -118, 91, 68, -118, 91, 68, 114, -91, 68, 114]), index: [0, 1, 2, 0, 2, 3] };
const keep = new Map(parts.map((part) => [part, new Uint8Array(part.index.length / 3)]));
const look = (list) => visible(list, directions(), 0.5).forEach((seen, k) => {
  const kept = keep.get(list[k]);
  if (kept) seen.forEach((pixels, t) => { if (pixels) kept[t] = 1; });
});
// Closed, then the open hull, then the lid in the air.
look([...parts, plate]);
look([...parts.filter((part) => part.piece === 'hull'), plate]);
look(parts.filter((part) => part.piece === 'lid'));
const groups = [];
for (const piece of ['hull', 'lid']) for (const finish of Object.keys(finishes)) {
  if (finish === 'inside') continue;
  const pieces = parts.filter((part) => part.piece === piece && part.finish === finish).map((part) => ({ ...part, keep: keep.get(part) }));
  if (pieces.length) groups.push({ name: `${piece}:${finish}`, pieces });
}
writeFileSync(new URL('../../src/scripts/robulus/model/body.json', import.meta.url), `${JSON.stringify(pack(groups, 50))}\n`);
