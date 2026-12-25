// The Juvantia PCB for the Robulus page: its parts as they stand on the board, and the face of the board (copper under the
// mask, open pads, print) as one picture. Offline; the results are in the repository.
//   kicad-cli pcb export glb --subst-models -o board.glb robulus-p4.kicad_pcb
//   kicad-cli pcb export svg --mode-multi -l F.Cu,F.Mask,F.SilkS --page-size-mode 2 --exclude-drawing-sheet --black-and-white --drill-shape-opt 0 -o svg robulus-p4.kicad_pcb
//   node scripts/robulus/board.mjs board.glb svg/robulus-p4
// The browser that draws the picture is taken from ../3dpark (playwright-core), CHROME_PATH names it.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BoxGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { directions, visible } from '../look/visible.mjs';
import { pack } from '../look/pack.mjs';

const [, , glb, svg] = process.argv;
const size = { x: 110, z: 90, thick: 1.6 };
const out = (name) => new URL(`../../src/scripts/robulus/model/${name}`, import.meta.url);

// ---- the parts
const file = readFileSync(glb);
const headLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + headLength).toString());
const bin = file.subarray(28 + headLength);
const read = (id) => {
  const { bufferView, byteOffset = 0, componentType, count, type } = gltf.accessors[id];
  const view = gltf.bufferViews[bufferView];
  const width = { SCALAR: 1, VEC3: 3 }[type];
  const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[componentType];
  const take = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[componentType];
  const list = new Float64Array(count * width);
  for (let i = 0; i < count; i++) for (let c = 0; c < width; c++) {
    list[i * width + c] = bin[take]((view.byteOffset ?? 0) + byteOffset + i * (view.byteStride ?? width * bytes) + c * bytes);
  }
  return list;
};
// KiCad gives every model its own near-copies of a few colours.
const finishOf = ([r, g, b]) => {
  if (r > 0.75) return 'white';
  if (r > 0.69) return 'gold';
  if (r > 0.6) return 'tin';
  if (r > 0.4) return 'tin';
  if (g > 0.4) return 'terminal';
  if (r > 0.1) return 'ceramic';
  return 'dark';
};
const parts = [];
const walk = (id, above) => {
  const node = gltf.nodes[id];
  const local = node.matrix
    ? new Matrix4().fromArray(node.matrix)
    : new Matrix4().compose(new Vector3(...(node.translation ?? [0, 0, 0])), new Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new Vector3(...(node.scale ?? [1, 1, 1])));
  const world = above.clone().multiply(local);
  if (node.mesh !== undefined && !/_PCB$/.test(gltf.meshes[node.mesh].name)) {
    for (const { attributes, indices, material } of gltf.meshes[node.mesh].primitives) {
      const at = read(attributes.POSITION);
      const normal = read(attributes.NORMAL);
      const turn = new Matrix4().extractRotation(world);
      const v = new Vector3();
      for (let i = 0; i < at.length; i += 3) {
        v.fromArray(at, i).applyMatrix4(world).multiplyScalar(1000).toArray(at, i);
        v.fromArray(normal, i).applyMatrix4(turn).toArray(normal, i);
      }
      const color = gltf.materials[material].pbrMetallicRoughness.baseColorFactor;
      const mesh = gltf.meshes[node.mesh].name;
      // The bodies of the plugs are white plastic, those of the capacitors bare metal: the same grey in the drawing.
      const finish = /^JST/.test(mesh) && color[0] > 0.6 ? (color[0] > 0.7 ? 'tin' : 'white') : finishOf(color);
      parts.push({ finish, at, normal, index: Uint32Array.from(read(indices)) });
    }
  }
  for (const child of node.children ?? []) walk(child, world);
};
for (const id of gltf.scenes[gltf.scene ?? 0].nodes) walk(id, new Matrix4());

// What KiCad draws as plain blocks only for its own renderer, or has no model of: x, z, turn, then blocks of
// [finish, middle across, middle along, foot, width, depth, height], millimetres.
const block = (x, z, turn, list) => {
  const place = new Matrix4().makeRotationY((turn * Math.PI) / 180).setPosition(x, size.thick, z);
  for (const [finish, a, b, foot, w, d, h] of list) {
    const g = new BoxGeometry(w, h, d).translate(a, foot + h / 2, b).applyMatrix4(place);
    parts.push({ finish, at: Float64Array.from(g.getAttribute('position').array), normal: Float64Array.from(g.getAttribute('normal').array), index: Uint32Array.from(g.index.array) });
  }
};
const socket = [['dark', 0, 0, 0, 17.2, 5.8, 4.6], ['ceramic', 0, 0, 4.6, 15.8, 1.4, 0.5]];
block(52, 48, 0, [['dark', 0, 0, 0, 10, 10, 0.85]]);
block(24, 56.5, 0, [['module', 0, -0.6, 0, 13.2, 12.5, 0.8], ['tin', 0, -1.62, 0.8, 12.2, 9.45, 1.6], ['gold', 4.4, 4.5, 0.8, 2, 1.8, 1.25]]);
block(56, 86.25, 0, socket);
block(3.75, 71, -90, socket);
block(91.6, 74.5, 180, [['white', 0, 0, 0, 6.1, 2.69, 2.69], ['tin', -2.7, 0, 0, 1.2, 2.8, 2.8], ['tin', 2.7, 0, 0, 1.2, 2.8, 2.8]]);
block(98.8, 74.5, -90, [['battery', -2.5, -8.6, 0, 12.6, 8.6, 5.2]]);
block(35.5, 47.5, 90, [['dark', 0, 0, 0, 3, 3, 0.8]]);
block(53.9, 60, 180, [['dark', 0, 0, 0, 2.5, 2.5, 0.6]]);

// The face hides what lies under it.
const slab = new BoxGeometry(size.x, size.thick, size.z).translate(size.x / 2, size.thick / 2, size.z / 2);
const face = { at: Float64Array.from(slab.getAttribute('position').array), index: Uint32Array.from(slab.index.array) };
const keep = visible([...parts, face], directions(2, (way) => way.y > -0.05), 0.1);
const names = [...new Set(parts.map((part) => part.finish))].sort();
const groups = names.map((name) => ({ name, pieces: parts.map((part, k) => ({ ...part, keep: keep[k] })).filter((part) => part.finish === name) }));
writeFileSync(out('board.json'), `${JSON.stringify(pack(groups, 200))}\n`);

// ---- the face
const { chromium } = createRequire(new URL('../../../3dpark/package.json', import.meta.url))('playwright-core');
const layer = (name) => `data:image/svg+xml;base64,${readFileSync(`${svg}-${name}.svg`).toString('base64')}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
const page = await browser.newPage();
const picture = await page.evaluate(async ({ copper, mask, print, size: { x, z } }) => {
  const scale = 14;
  const [w, h] = [x * scale, z * scale];
  const canvas = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
  // A plotted layer as ink of one colour. The plots are black on nothing.
  const ink = async (src, color) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const c = canvas();
    const ctx = c.getContext('2d');
    ctx.drawImage(image, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    return c;
  };
  const c = canvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d2a1d';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(await ink(copper, '#15402b'), 0, 0);
  // Bare copper only where the mask is open.
  const open = await ink(mask, '#d9b45c');
  const pads = open.getContext('2d');
  pads.globalCompositeOperation = 'destination-in';
  pads.drawImage(await ink(copper, '#000'), 0, 0);
  ctx.drawImage(open, 0, 0);
  ctx.drawImage(await ink(print, '#eef3ef'), 0, 0);
  ctx.fillStyle = '#020504';
  for (const [a, b] of [[4, 4], [106, 4], [4, 86], [106, 86]]) {
    ctx.beginPath();
    ctx.arc(a * scale, b * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  return c.toDataURL('image/webp', 0.82);
}, { copper: layer('F_Cu'), mask: layer('F_Mask'), print: layer('F_Silkscreen'), size });
await browser.close();
writeFileSync(out('board.webp'), Buffer.from(picture.split(',')[1], 'base64'));
