// The tracks of the chassis the LS-03 stands on, drawn from its photographs for 3dpark (src/tracks.ts): a rubber belt with
// bars across it, two plain wheels ahead and the driving wheel with ten spokes behind.
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, Path, Vector2, type Group } from 'three';
import { Parts, type Side } from '../look/parts';
import type { Finish, Looks } from './finish';

// The middle of a belt from the middle of the rover, its width, the radius of its outer face on the wheels, the place of the
// first and the last wheel, the bars on one belt, the wheels between the first and the last.
export const track = { x: 0.103, width: 0.044, r: 0.0304, axle: 0.1115, links: 60, between: [0] };
const belt = { thick: 0.0026, bar: 0.0032, teeth: 18 };
export const axleHeight = track.r + belt.bar;
const tau = Math.PI * 2;
const length = 4 * track.axle + tau * track.r;

// A place along the belt, from the top of the front wheel back over the top, and the way it looks.
const onBelt = (s: number) => {
  const { axle, r } = track;
  const round = Math.PI * r;
  let d = ((s % length) + length) % length;
  if (d < 2 * axle) return { y: axle - d, z: axleHeight + r, lean: 0 };
  d -= 2 * axle;
  if (d < round) return { y: -axle - Math.sin(d / r) * r, z: axleHeight + Math.cos(d / r) * r, lean: d / r };
  d -= round;
  if (d < 2 * axle) return { y: -axle + d, z: axleHeight - r, lean: Math.PI };
  const a = (d - 2 * axle) / r;
  return { y: axle + Math.sin(a) * r, z: axleHeight - Math.cos(a) * r, lean: Math.PI + a };
};

type Edge = [x: number, z: number];
const block = (base: Edge[], top: Edge[], h: number, into: number[]) => {
  const low = base.map(([x, z]) => [x, 0, z]);
  const high = top.map(([x, z]) => [x, h, z]);
  base.forEach((_, i) => {
    const j = (i + 1) % base.length;
    into.push(...low[i], ...low[j], ...high[j], ...low[i], ...high[j], ...high[i]);
    if (i > 1) into.push(...high[0], ...high[i - 1], ...high[i]);
  });
};
const oblong = (x0: number, x1: number, d: number): Edge[] => [[x0, d], [x1, d], [x1, -d], [x0, -d]];

// One link: the bar with its thicker ends and middle, and the low pads of the belt behind it.
const link = () => {
  const at: number[] = [];
  const h = track.width / 2;
  const pitch = length / track.links;
  block(oblong(-h, h, 0.0023), oblong(-h, h, 0.0014), belt.bar * 0.86, at);
  for (const s of [-1, 1]) {
    const [a, b] = [s * (h - 0.0052), s * (h + 0.0017)].sort((p, q) => p - q);
    block(oblong(a, b, 0.003), oblong(a + 0.0007, b - 0.0007, 0.002), belt.bar, at);
  }
  block(oblong(-0.0036, 0.0036, 0.0029), oblong(-0.0028, 0.0028, 0.0019), belt.bar, at);
  // The pads lean by turns, as the pattern of the belt does.
  const from = 0.0033;
  const to = pitch - from;
  const step = (2 * h - 0.002) / 3;
  for (let i = 0; i < 3; i++) {
    const c = -h + 0.001 + (i + 0.5) * step;
    const [a, b] = i % 2 ? [step * 0.47, step * 0.3] : [step * 0.3, step * 0.47];
    const ring = (k: number): Edge[] => [[c - b + k, to - k], [c + b - k, to - k], [c + a - k, from + k], [c - a + k, from + k]];
    block(ring(0), ring(0.0004), 0.0011, at);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const circle = (r: number, n: number): Side[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * tau) * r, Math.sin((i / n) * tau) * r]);
const half = track.width / 2;
// A turned part, its places across counted from the outer face of the belt on the side s.
const turned = (parts: Parts<Finish>, finish: Finish, s: number, list: [r: number, x: number][], sides = 32) =>
  parts.lathe(finish, (s > 0 ? list : [...list].reverse()).map(([r, x]) => [r, x * s + s * half]), sides);

const plain = (parts: Parts<Finish>, r: number, s: number) => {
  turned(parts, 'rubber', s, [[r - 0.004, -0.009], [r, -0.009], [r, -0.001], [r - 0.0008, 0], [r - 0.003, 0]]);
  turned(parts, 'wheel', s, [[r - 0.003, -0.0002], [r - 0.0036, 0.0002], [r * 0.42, 0.001], [r * 0.32, 0.001], [r * 0.31, -0.0004], [r * 0.13, -0.0004]]);
  turned(parts, 'metal', s, [[r * 0.13, -0.0006], [r * 0.13, 0.0006], [r * 0.1, 0.0009], [0, 0.0009]], 10);
  for (const q of circle(r * 0.225, 6)) parts.pin('metal', q, s * (half - 0.001), s * (half + 0.0003), r * 0.036, 6);
  turned(parts, 'wheel', -s, [[0, -0.009], [r - 0.0002, -0.009], [r, -0.001], [r - 0.001, 0], [r * 0.3, 0], [0, 0]], 24);
};

const driving = (parts: Parts<Finish>, r: number, s: number) => {
  const rim = Array.from({ length: belt.teeth * 4 }, (_, i) => {
    const k = i % 4;
    const a = ((Math.floor(i / 4) + [0.24, 0.37, 0.63, 0.76][k]) / belt.teeth) * tau;
    const q = k === 1 || k === 2 ? r + 0.0036 : r - 0.0004;
    return new Vector2(Math.cos(a) * q, Math.sin(a) * q);
  });
  const windows = Array.from({ length: 10 }, (_, i) => {
    // A spoke is as wide at the hub as at the rim.
    const at = (q: number, side: number) => {
      const a = ((i + 0.5) / 10) * tau + side * (Math.PI / 10 - 0.0011 / q);
      return new Vector2(Math.cos(a) * q, Math.sin(a) * q);
    };
    const [a, b] = [r * 0.44, r * 0.84];
    return new Path([at(a, -1), at(a, 1), at(b, 1), at(b, 0.34), at(b, -0.34), at(b, -1)].reverse());
  });
  const [x0, x1] = [half - 0.007, half + 0.0006].map((x) => x * s).sort((p, q) => p - q);
  parts.plate('wheel', rim, x0, x1, 0.0004, windows);
  turned(parts, 'wheel', s, [[r * 0.34, 0], [r * 0.34, 0.002], [r * 0.3, 0.0024], [r * 0.19, 0.0024], [r * 0.19, -0.002]], 18);
  turned(parts, 'metal', s, [[r * 0.19, -0.002], [r * 0.19, 0.0004], [0, 0.0004]], 10);
  turned(parts, 'rubber', s, [[r * 0.98, -0.011], [r * 0.34, -0.011]], 18);
  turned(parts, 'wheel', -s, [[r, -0.006], [r, 0], [r * 0.3, 0], [0, 0]], 24);
};

// The belts without their links: a ring over the wheels.
export const bands = (parts: Parts<Finish>) => {
  const ring = (r: number) => [1, -1].flatMap((s) => Array.from({ length: 19 }, (_, i) => {
    const a = (i / 18 - 0.5) * Math.PI;
    return new Vector2(s * (track.axle + Math.cos(a) * r), axleHeight + s * Math.sin(a) * r);
  }));
  for (const s of [-1, 1]) {
    parts.plate('rubber', ring(track.r), s * track.x - half, s * track.x + half, 0.0005, [new Path(ring(track.r - belt.thick).reverse())]);
  }
};

// Links and wheels under them; the function moves both belts by a way, in metres.
export const createTracks = (parent: Group, looks: Looks) => {
  const links = new InstancedMesh(link(), looks.rubber, track.links * 2);
  links.castShadow = links.receiveShadow = true;
  links.frustumCulled = false;
  parent.add(links);
  const wheels = [-1, 1].flatMap((s) => [track.axle, ...track.between, -track.axle].map((y) => {
    const parts = new Parts<Finish>();
    if (y === -track.axle) driving(parts, track.r - belt.thick, s);
    else plain(parts, track.r - belt.thick, s);
    const wheel = parts.build(looks);
    wheel.position.set(s * track.x, axleHeight, -y);
    parent.add(wheel);
    return wheel;
  }));
  const m = new Matrix4();
  const roll = (way: number) => {
    for (let i = 0; i < track.links * 2; i++) {
      // The top of a belt runs ahead: the run on the ground stands still under a rover that drives.
      const p = onBelt(((i % track.links) / track.links) * length - way);
      links.setMatrixAt(i, m.makeRotationX(p.lean).setPosition(i < track.links ? -track.x : track.x, p.z, -p.y));
    }
    links.instanceMatrix.needsUpdate = true;
    for (const wheel of wheels) wheel.rotation.x = -way / track.r;
  };
  roll(0);
  return roll;
};
