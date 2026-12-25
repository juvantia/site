// The LS-03 of the Robulus page: its printed body from the drawing in two pieces, the hull and the lid, on the tracked
// chassis drawn for 3dpark, with what the drawing leaves empty: the lens, the lamps, the charging contacts, the phalera.
// The nose looks at −z, the origin is on the ground between the tracks, metres.
import {
  BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Shape, SphereGeometry, TextureLoader,
  ExtrudeGeometry, type BufferGeometry,
} from 'three';
import body from './model/body.json';
import boardFace from './model/board.webp?url';
import { createLooks, type Finish, type Looks } from './finish';
import { Parts } from '../look/parts';
import { phaleraParts } from './phalera';
import { axleHeight, bands, createTracks, track } from './tracks';
import { unpack, type Packed } from '../look/unpack';
import type { Dock } from './dock';

const under = 0.067;
export const NOSE = { ahead: 0.1465, height: 0.0955 };
const lens = { ahead: 0.1236, height: 0.1398 };
export const LAMP = { x: 0.0695, ahead: 0.1045, height: 0.119 };

const mesh = (geometry: BufferGeometry, looks: Looks, finish: Finish) => {
  const m = new Mesh(geometry, looks[finish]);
  m.castShadow = m.receiveShadow = !(looks[finish] instanceof MeshBasicMaterial);
  return m;
};

// The aluminium: the plate the body stands on, a side plate behind each belt, the gear motors of the driving wheels.
const chassis = (parts: Parts<Finish>) => {
  parts.box('metal', [0, 0.003, under + 0.001], [0.15, 0.23, 0.002], 0.0006);
  for (const s of [-1, 1]) {
    const [a, b] = [s * 0.0765, s * 0.0783].sort((p, q) => p - q);
    parts.plate('metal', [
      [-0.122, 0.022], [-0.116, 0.016], [0.116, 0.016], [0.122, 0.022], [0.122, 0.052], [0.108, 0.0655], [-0.108, 0.0655], [-0.122, 0.052],
    ], a, b, 0.0004);
    for (const y of [-0.066, 0.066]) {
      parts.box('metal', [s * 0.0745, y, 0.0585], [0.0034, 0.022, 0.017], 0.0008);
      parts.bolt('metal', [s * 0.0725, y, 0.057], [-s, 0, 0]);
    }
    for (const y of [track.axle, ...track.between]) {
      parts.pin('metal', [y, axleHeight], s * 0.07, s * (track.x + 0.004), 0.003, 12);
      parts.pin('metal', [y, axleHeight], s * 0.0715, s * 0.0765, 0.0055, 6);
    }
    parts.pin('motor', [-track.axle, axleHeight], s * 0.024, s * 0.0765, 0.0185, 28);
    parts.pin('rubber', [-track.axle, axleHeight], s * 0.018, s * 0.0245, 0.0165, 24);
    parts.pin('metal', [-track.axle, axleHeight], s * 0.0765, s * (track.x + 0.004), 0.004, 12);
  }
  bands(parts);
};

const fittings = (parts: Parts<Finish>) => {
  const dome = (r: number, deep: number, x: number, y: number, z: number) =>
    new SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, deep / r, 1).rotateX(-Math.PI / 2).translate(x, z, -y);
  // The camera's lens in its barrel.
  parts.bar('rubber', [0, 0.108, lens.height], [0, lens.ahead - 0.0022, lens.height], 0.0079, 0.0074, 32);
  parts.ring('metal', [0, lens.ahead - 0.0021, lens.height], 0.0066, 0.0004);
  parts.add('glass', dome(0.0061, 0.0022, 0, lens.ahead - 0.0022, lens.height));
  // The lamps: an aluminium can of 23.5 mm with a glass.
  for (const s of [-1, 1]) {
    parts.bar('metal', [s * LAMP.x, 0.088, LAMP.height], [s * LAMP.x, LAMP.ahead, LAMP.height], 0.01175, 0.01175, 32);
    parts.ring('metal', [s * LAMP.x, LAMP.ahead, LAMP.height], 0.0106, 0.0011);
    parts.add('lamp', dome(0.0098, 0.0032, s * LAMP.x, LAMP.ahead, LAMP.height));
  }
  // The flat half of the 4-pin magnetic connector: two magnets on the round ends, four contacts between them.
  const { ahead, height } = NOSE;
  const face = new Shape();
  face.absarc(0.007, 0, 0.0019, -Math.PI / 2, Math.PI / 2, false);
  face.absarc(-0.007, 0, 0.0019, Math.PI / 2, (Math.PI * 3) / 2, false);
  parts.add('rubber', new ExtrudeGeometry(face, { depth: 0.0014, bevelEnabled: false, curveSegments: 14 }).translate(0, height, -(ahead - 0.0003)));
  for (const s of [-1, 1]) parts.bar('metal', [s * 0.007, ahead - 0.001, height], [s * 0.007, ahead - 0.0001, height], 0.0015, 0.00138, 32);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    parts.bar('gold', [i * 0.00254, ahead - 0.001, height], [i * 0.00254, ahead - 0.0001, height], 0.0008, 0.00072, 24);
  }
};

// The board is 110 × 90 mm. It lies in the free place of the platform ahead of the battery bay, its cameras' edge ahead.
const boardAt = { x: 0.045, y: 0.0885, z: -0.084 };
const board = async (looks: Looks) => {
  const [{ default: packed }, picture, { createBattery }] = await Promise.all([
    import('./model/board.json'), new TextureLoader().loadAsync(boardFace), import('./battery'),
  ]);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  const group = new Group();
  const edge = looks.board;
  const face = new MeshStandardMaterial({ map: picture, roughness: 0.52 });
  const slab = new Mesh(new BoxGeometry(0.11, 0.0016, 0.09).translate(0.055, 0.0008, 0.045), [edge, edge, face, edge, edge, edge]);
  slab.receiveShadow = true;
  group.add(slab);
  for (const [finish, geometry] of await unpack(packed as Packed)) group.add(mesh(geometry, looks, finish as Finish));
  // Its four spacers on the platform.
  const parts = new Parts<Finish>();
  for (const [x, z] of [[0.004, 0.004], [0.106, 0.004], [0.004, 0.086], [0.106, 0.086]]) {
    parts.bar('gold', [x, -z, -0.0152], [x, -z, 0], 0.0026, 0.0026, 6);
    parts.bolt('metal', [x, -z, 0.0016], [0, 0, 1], 0.0052);
  }
  parts.build(looks, group);
  group.rotation.y = -Math.PI / 2;
  group.position.set(boardAt.x, boardAt.y, boardAt.z);
  return new Group().add(group, createBattery(looks));
};

export const createRover = async () => {
  const looks = createLooks();
  const root = new Group();
  const lid = new Group();
  root.add(lid);
  for (const [name, geometry] of await unpack(body as Packed)) {
    const [piece, finish] = name.split(':') as [string, Finish];
    (piece === 'lid' ? lid : root).add(mesh(geometry, looks, finish));
  }
  const parts = new Parts<Finish>();
  chassis(parts);
  fittings(parts);
  parts.build(looks, root);
  const roll = createTracks(root, looks);
  // The phalera stands on the floor of the square socket in the left cowl.
  const seat = new Matrix4().makeRotationY(-Math.PI / 2).setPosition(-0.1052, 0.1135, -0.0014);
  for (const [filament, geometry] of phaleraParts()) root.add(mesh(geometry.applyMatrix4(seat), looks, filament));
  // The strip of diodes behind the grille of the right cowl.
  root.add(mesh(new PlaneGeometry(0.0966, 0.0178).rotateY(Math.PI / 2).translate(0.1026, 0.118, -0.004), looks, 'grille'));
  let inside: Promise<Group> | null = null;
  let station: Promise<Dock> | null = null;
  return {
    root,
    lid,
    looks,
    roll,
    // The board comes only when somebody looks inside.
    loadBoard: (prepare: (group: Group) => Promise<unknown>) => (inside ??= board(looks).then(async (group) => {
      await prepare(group);
      root.add(group);
      return group;
    })),
    // And the dock only when somebody asks for the nose.
    loadDock: (prepare: (group: Group) => Promise<unknown>) => (station ??= import('./dock').then(async ({ createDock }) => {
      const dock = createDock(looks);
      await prepare(dock.group);
      return dock;
    })),
  };
};
export type Rover = Awaited<ReturnType<typeof createRover>>;
