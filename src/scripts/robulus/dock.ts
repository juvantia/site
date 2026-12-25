// The other half of the dock nose, from the lead's dock v2 (C:\\Startup\\CJD\\Docking\\cad\\dock-v2, drawn in code for 3dpark):
// a funnel with the sprung contacts on soft springs, in a housing on a panel. It is cut open at the height of the contacts and
// its upper half is left out, so one sees the wedge find its way. The face of the connector is the origin and looks back at
// the rover; the parts are drawn with x to the right, y ahead, z up, metres.
import {
  BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, Group, Matrix4, Path, Shape, ShapeGeometry,
  TubeGeometry, Vector2, Vector3,
} from 'three';
import type { Finish, Looks } from './finish';
import { Parts, type Spot } from '../look/parts';

const mouth = 0.02;
const frame = 0.012;
const wall = 0.062;
const half = 0.059;
const tall = 0.039;
const base = 0.058;
const back = 0.008;
// The pins of the housing stand higher than those of the plate: this carries the weight of the funnel.
const sag = 0.004;
const height = 0.0955;

// The lower half of a rectangle across the way of the rover, with a window in it or without.
const plate = (w: number, h: number, window?: [w: number, h: number]) => {
  const shape = new Shape();
  shape.moveTo(-w, 0).lineTo(-w, -h).lineTo(w, -h).lineTo(w, 0);
  if (window) shape.lineTo(window[0], 0).lineTo(window[0], -window[1]).lineTo(-window[0], -window[1]).lineTo(-window[0], 0);
  shape.closePath();
  return shape;
};
const hole = (x: number, z: number, r: number) => {
  const path = new Path();
  path.absarc(x, z, r, 0, Math.PI * 2, true);
  return path;
};
const sides = [-1, 1];
// A sheet across the way of the rover, from y0 to y1.
const sheet = (parts: Parts<Finish>, finish: Finish, outline: Shape, y0: number, y1: number, b = 0) => parts.add(finish, new ExtrudeGeometry(outline, {
  depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 10,
}).translate(0, 0, b - y1));

const stadium = (grow = 0) => {
  const shape = new Shape();
  shape.absarc(0.007, 0, 0.002 + grow, -Math.PI / 2, Math.PI / 2, false);
  shape.absarc(-0.007, 0, 0.002 + grow, Math.PI / 2, (Math.PI * 3) / 2, false);
  shape.closePath();
  return shape;
};
// The lower half of a ring round the funnel, its corners cut.
const ring = ([y, w, h]: Spot, c = 0.0005): Spot[] => [[w, y, 0], [w, y, c - h], [w - c, y, -h], [c - w, y, -h], [-w, y, c - h], [-w, y, 0]];
// Flat faces between such rings.
const skin = (rings: Spot[][]) => {
  const list: number[] = [];
  rings.slice(1).forEach((b, i) => rings[i].slice(1).forEach((_, k) => {
    const a = rings[i];
    for (const [x, y, z] of [a[k], b[k + 1], a[k + 1], a[k], b[k], b[k + 1]]) list.push(x, z, -y);
  }));
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(list, 3));
  g.computeVertexNormals();
  return g;
};

const housing = (looks: Looks) => {
  const parts = new Parts<Finish>();
  const front = plate(half, tall, [0.0485, 0.0205]);
  for (const s of sides) {
    front.holes.push(hole(s * 0.054, -0.033, 0.0035));
    parts.bar('metal', [s * 0.054, 0, -0.033], [s * 0.054, -0.005, -0.033], 0.00275, 0.00275, 18);
    parts.bar('frame', [s * 0.03, base, sag - 0.022], [s * 0.03, base - 0.01, sag - 0.022], 0.0026, 0.0021, 12);
  }
  sheet(parts, 'frame', front, -frame, 0.002, 0.0006);
  sheet(parts, 'frame', plate(half, tall, [0.056, 0.036]), 0.0016, base);
  sheet(parts, 'frame', plate(half, tall), base, wall, 0.0004);
  // The panel it hangs on stands on the ground.
  sheet(parts, 'formex', plate(0.1, height), wall, wall + 0.01, 0.0006);
  return parts.build(looks);
};

const funnel = (looks: Looks) => {
  const parts = new Parts<Finish>();
  const rim = 0.0008 - mouth;
  // Outside, over the rim and down to the contacts: ahead, half as wide, half as high.
  const profile: Spot[] = [
    [0.004, 0.0305, 0.0145], [rim, 0.0305, 0.0145], [-mouth, 0.0297, 0.0137], [-mouth, 0.0283, 0.0123],
    [rim, 0.02694, 0.0115], [-0.005, 0.017, 0.0115], [0, 0.0135, 0.0065],
  ];
  parts.add('funnel', skin(profile.map((p) => ring(p))));
  parts.box('funnel', [0, 0.002, -0.00325], [0.027, 0.0036, 0.0065]);
  // The cut itself.
  for (const s of sides) {
    const cut = [...profile.map(([y, w]) => new Vector2(s * w, y)), new Vector2(s * 0.008, 0), new Vector2(s * 0.008, 0.004)];
    parts.add('funnel', new ShapeGeometry(new Shape(cut)).rotateX(-Math.PI / 2));
  }
  // The connector is left whole: two magnets and four sprung pins.
  sheet(parts, 'rubber', stadium(), -0.0002, 0.0017);
  for (const s of sides) parts.bar('metal', [s * 0.007, 0.0004, 0], [s * 0.007, -0.0003, 0], 0.0015, 0.00138, 28);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) parts.bar('gold', [i * 0.00254, 0, 0], [i * 0.00254, -0.0011, 0], 0.00055, 0.0004, 14);
  // The plate that carries it on the springs.
  sheet(parts, 'funnel', plate(0.034, 0.0295), 0.004, back, 0.0003);
  for (const s of sides) parts.bar('funnel', [s * 0.03, back, -0.022], [s * 0.03, back + 0.01, -0.022], 0.0026, 0.0021, 12);
  return parts.build(looks);
};

// The two lower ones of its four compression springs, of 0.5 mm wire. They are leaned as a whole when the funnel goes aside.
const springs = (looks: Looks) => {
  const parts = new Parts<Finish>();
  const turns = 12;
  for (const s of sides) {
    const [x, z] = [s * 0.03, -0.022];
    const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
      const t = i / (turns * 10);
      const a = t * turns * Math.PI * 2;
      return new Vector3(x + 0.00275 * Math.cos(a), z + sag * t + 0.00275 * Math.sin(a), -(back + (base - back) * t));
    });
    parts.add('spring', new TubeGeometry(new CatmullRomCurve3(points), turns * 10, 0.00025, 5));
  }
  return parts.build(looks);
};

// How far the funnel lets a nose stand aside when its tip is still `gap` away from the contacts.
const play = (gap: number) => (gap >= mouth ? 1 : 0.0005 + gap * 0.7);

export const createDock = (looks: Looks) => {
  const group = new Group();
  const head = funnel(looks);
  const wires = springs(looks);
  wires.matrixAutoUpdate = false;
  group.add(housing(looks), head, wires);
  const lean = new Matrix4();
  return {
    group,
    // The tip of the nose stands at `tip`; the dock comes to it, `aside` from its middle, and the funnel gives way.
    place: (tip: number, gap: number, aside: number) => {
      group.position.set(aside, height, tip - gap);
      const shift = -Math.max(0, aside - play(gap));
      head.position.x = shift;
      // x moves by the whole shift at the plate and by nothing at the back of the housing.
      const k = shift / (base - back);
      wires.matrix.copy(lean.set(1, 0, k, k * base, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
      wires.matrixWorldNeedsUpdate = true;
    },
  };
};
export type Dock = ReturnType<typeof createDock>;
