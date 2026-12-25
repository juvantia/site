// Parts drawn in code: x to the right, y ahead, z up, metres, as in 3dpark/src/workshop.ts. Every finish becomes one mesh.
import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, Path, Quaternion, Shape,
  TorusGeometry, Vector2, Vector3, type BufferGeometry, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Side = [y: number, z: number];
export type Spot = [x: number, y: number, z: number];
const at = ([x, y, z]: Spot) => new Vector3(x, z, -y);
const one = new Vector3(1, 1, 1);
// A side view is drawn in y and z and cut along x.
const sideways = new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(0, 1, 0), new Vector3(1, 0, 0));
const across = new Matrix4().makeRotationZ(-Math.PI / 2);

export class Parts<Finish extends string> {
  private list = new Map<Finish, BufferGeometry[]>();

  add(finish: Finish, geometry: BufferGeometry, matrix?: Matrix4) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    if (matrix) g.applyMatrix4(matrix);
    if (!this.list.has(finish)) this.list.set(finish, []);
    this.list.get(finish)!.push(g);
  }

  box(finish: Finish, centre: Spot, [w, d, h]: Spot, r = 0) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.49, d * 0.49, h * 0.49)) : new BoxGeometry(w, h, d);
    this.add(finish, g, new Matrix4().setPosition(at(centre)));
  }

  // The outline of a side view between two planes across the thing.
  plate(finish: Finish, outline: Side[] | Vector2[], x0: number, x1: number, bevel: number, holes: Path[] = []) {
    const shape = new Shape(outline.map((p) => (p instanceof Vector2 ? p : new Vector2(...p))));
    shape.holes.push(...holes);
    const b = Math.min(bevel, (x1 - x0) / 2.5);
    const g = new ExtrudeGeometry(shape, {
      depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 10,
    });
    this.add(finish, g, sideways.clone().setPosition(x0 + b, 0, 0));
  }

  bar(finish: Finish, a: Spot, b: Spot, r: number, r1 = r, sides = 20) {
    const from = at(a);
    const to = at(b);
    const d = to.clone().sub(from);
    const g = new CylinderGeometry(r1, r, d.length(), sides);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    this.add(finish, g, new Matrix4().compose(from.add(to).multiplyScalar(0.5), turn, one));
  }

  // A pin across the thing.
  pin(finish: Finish, [y, z]: Side, x0: number, x1: number, r: number, sides = 20) {
    this.bar(finish, [x0, y, z], [x1, y, z], r, r, sides);
  }

  ring(finish: Finish, centre: Spot, r: number, tube: number) {
    this.add(finish, new TorusGeometry(r, tube, 10, 32), new Matrix4().setPosition(at(centre)));
  }

  // A socket-head bolt with its washer; the normal is where the head looks.
  bolt(finish: Finish, centre: Spot, normal: Spot, d = 0.005) {
    const n = at(normal).normalize();
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), n);
    for (const [r, h, up, sides] of [[d * 0.78, 0.0006, 0.0003, 18], [d / 2, d * 0.5, d * 0.25 + 0.0006, 14]]) {
      this.add(finish, new CylinderGeometry(r * 0.94, r, h, sides), new Matrix4().compose(at(centre).addScaledVector(n, up), turn, one));
    }
  }

  // A turned part about an axis across the thing.
  lathe(finish: Finish, points: [r: number, x: number][], sides = 32) {
    this.add(finish, new LatheGeometry(points.map(([r, x]) => new Vector2(r, x)), sides).applyMatrix4(across));
  }

  build(looks: Record<Finish, Material>, parent = new Group()) {
    for (const [finish, list] of this.list) {
      const mesh = new Mesh(mergeGeometries(list), looks[finish]);
      mesh.castShadow = mesh.receiveShadow = !(looks[finish] instanceof MeshBasicMaterial);
      parent.add(mesh);
    }
    this.list.clear();
    return parent;
  }
}
