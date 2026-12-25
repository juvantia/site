// The battery in the bay of the platform: nine 18650 cells, three in series by three in parallel, 12.6 V when full, as the
// contacts of the dock give it. The cells stand; the bay is 78 x 65 mm inside and its floor lies at 73 mm.
import { CatmullRomCurve3, ExtrudeGeometry, Group, Path, Shape, TubeGeometry, Vector3 } from 'three';
import type { Finish, Looks } from './finish';
import { Parts, type Spot } from '../look/parts';

const cell = { r: 0.0092, long: 0.065, pitch: 0.0202 };
const at = { x: 0.0023, y: -0.0729, floor: 0.0735 };
const half = cell.pitch * 1.5;
const steps = [-1, 0, 1];

// A holder: a square plate with nine round windows, over the ends of the cells.
const holder = (z: number) => {
  const plate = new Shape();
  plate.moveTo(-half, -half).lineTo(half, -half).lineTo(half, half).lineTo(-half, half).closePath();
  for (const x of steps) for (const y of steps) {
    const window = new Path();
    window.absarc(x * cell.pitch, y * cell.pitch, 0.0079, 0, Math.PI * 2, true);
    plate.holes.push(window);
  }
  return new ExtrudeGeometry(plate, { depth: 0.0066, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelOffset: -0.0004, bevelSegments: 1, curveSegments: 14 })
    .rotateX(-Math.PI / 2).translate(at.x, z, -at.y);
};

// The plug on the board's battery socket, where the two wires end (src/scripts/robulus/model/board.json).
const socket: Spot = [-0.0295, -0.0148, 0.0954];

export const createBattery = (looks: Looks) => {
  const parts = new Parts<Finish>();
  const top = at.floor + 0.001 + cell.long;
  parts.add('rubber', holder(at.floor));
  parts.add('rubber', holder(top - 0.0056));
  for (const row of steps) for (const x of steps) {
    const [cx, cy] = [at.x + x * cell.pitch, at.y + row * cell.pitch];
    parts.bar('cell', [cx, cy, at.floor + 0.001], [cx, cy, top], cell.r, cell.r, 24);
    // The rows turn over in between: a button is a plus, a flat end a minus.
    if (row === 0) parts.bar('tin', [cx, cy, top], [cx, cy, top + 0.0002], 0.0074, 0.0074, 24);
    else {
      parts.bar('white', [cx, cy, top], [cx, cy, top + 0.0002], 0.0072, 0.0072, 24);
      parts.bar('tin', [cx, cy, top], [cx, cy, top + 0.0012], 0.0031, 0.0028, 18);
    }
  }
  // Nickel: the plus of the front row by itself, the other two rows joined.
  const strip = (y: number, deep: number) => parts.box('tin', [at.x, y, top + 0.0014], [cell.pitch * 2 + 0.009, deep, 0.0003]);
  strip(at.y + cell.pitch, 0.0055);
  strip(at.y, 0.0055);
  strip(at.y - cell.pitch, 0.0055);
  for (const x of steps) parts.box('tin', [at.x + x * cell.pitch, at.y - cell.pitch / 2, top + 0.0014], [0.0055, cell.pitch, 0.0003]);
  // Two wires over the edge of the bay to the board.
  const wire = (finish: 'red' | 'rubber', points: Spot[]) => parts.add(
    finish,
    new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, z, -y))), 40, 0.0014, 8),
  );
  const [sx, sy, sz] = socket;
  parts.box('battery', [sx, sy, sz + 0.004], [0.0056, 0.0104, 0.008], 0.0008);
  const front = at.y + cell.pitch;
  const edge = at.y + half;
  wire('red', [
    [at.x - cell.pitch - 0.003, front, top + 0.002], [at.x - half - 0.0012, front + 0.004, top + 0.0024], [sx - 0.004, edge + 0.004, top - 0.008],
    [sx - 0.001, edge + 0.008, sz + 0.024], [sx, sy - 0.0024, sz + 0.0145], [sx, sy - 0.0024, sz + 0.006],
  ]);
  wire('rubber', [
    [at.x - half + 0.004, edge - 0.001, at.floor + 0.012], [at.x - half + 0.002, edge + 0.0032, at.floor + 0.022], [sx + 0.003, edge + 0.005, sz + 0.017],
    [sx, sy + 0.0024, sz + 0.0165], [sx, sy + 0.0024, sz + 0.006],
  ]);
  return parts.build(looks, new Group());
};
