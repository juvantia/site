// The Domus for the viewer: the house with its lamps, the rover that comes home into the dock, the shell that goes away to show
// the dock, the cover of the tower, and the whole house in its parts.
import {
  BoxGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight,
  SRGBColorSpace, Sprite, SpriteMaterial, type Object3D,
} from 'three';
import { airGlow, washGlow } from '../look/paint';
import { ease, spring, type Spring } from '../look/spring';
import type { CreateSubject } from '../look/subject';
import { leds } from '../robulus/finish';
import { createRover, NOSE } from '../robulus/rover';
import { HOLD, howFar, moveOf, ROUND } from './build';
import { createHouse, HOME, NAMES, OUT, WARM } from './house';
import { MARKS, POSES } from './poses';

// The house is shown at this part of its size, so that the studio of the rover fits it.
const SCALE = 0.38;
const FLOOR = 0.01;
// The middle of the entrance and of the dock, and the face of the dock.
const AXIS = 0.05;
const BERTH = -0.188 + NOSE.ahead;

// ENTRANCE: the rover leaves, stays out for a while and comes home. How far it stands from the dock, metres.
const TRIP = 0.84;
const trip = (t: number) => {
  const s = Math.max(0, t - 1.2) % 15;
  return TRIP * (s < 4 ? ease(s / 4) : s < 6 ? 1 : 1 - ease((s - 6) / 4.4));
};
// DOCK: only the last bit of the way, again and again.
const LAST = 0.14;
const berth = (t: number) => {
  const s = Math.max(0, t - 0.2) % 8.6;
  return LAST * (s < 1.8 ? ease(s / 1.8) : s < 2.4 ? 1 : s < 5 ? 1 - ease((s - 2.4) / 2.6) : 0);
};
// The floor is 10 mm up, and the ramp in its front edge is 45 mm long.
const ground = (z: number) => FLOOR * Math.min(1, Math.max(0, (0.4 - z) / 0.045));

type LampId = 'warm' | 'status' | 'lines' | 'totem' | 'rover';
const DELAYS: Record<LampId, number> = { warm: 0.9, status: 1.7, lines: 2.5, totem: 3.2, rover: 3.8 };

// The address in clear acrylic, lit green from its foot: the light runs up the sheet and comes out at the engraving and the edges.
const createTotem = async () => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [270, 876];
  const ctx = canvas.getContext('2d')!;
  await document.fonts.load('600 200px "Barlow Condensed"').catch(() => []);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 200px "Barlow Condensed", sans-serif';
  ctx.fillText('14', 135, 178);
  ctx.translate(135, 573);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '600 88px "Barlow Condensed", sans-serif';
  ctx.letterSpacing = '5px';
  ctx.fillText('SARAH CONNOR', 0, 4);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const group = new Group();
  const words = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false });
  const edge = new MeshBasicMaterial({ transparent: true, toneMapped: false });
  const sheet = new MeshBasicMaterial({ color: HOME, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false });
  const shine = new Mesh(new PlaneGeometry(0.09, 0.292), sheet);
  shine.geometry.setAttribute('color', new Float32BufferAttribute([0.03, 0.03, 0.34, 0.34].flatMap((a) => [1, 1, 1, a]), 4));
  const blade = new Mesh(new BoxGeometry(0.09, 0.292, 0.005), new MeshStandardMaterial({ color: 0xbfe3ec, roughness: 0.05, transparent: true, opacity: 0.13, depthWrite: false }));
  const text = new Mesh(new PlaneGeometry(0.09, 0.292).translate(0, 0, 0.0027), words);
  text.renderOrder = 1;
  group.add(blade, shine, text);
  for (const [x, y, w, h] of [[-0.045, 0, 0.0009, 0.292], [0.045, 0, 0.0009, 0.292], [0, 0.146, 0.09, 0.0009]]) {
    const line = new Mesh(new BoxGeometry(w, h, 0.0052), edge);
    line.position.set(x, y, 0);
    group.add(line);
  }
  group.position.set(-0.24, 0.166, -0.335);
  const dull = new Color(0x59625f);
  return {
    group,
    set: (on: number, dark: number) => {
      words.color.copy(dull).lerp(ADDRESS, on);
      edge.color.copy(dull).lerp(green, on);
      edge.opacity = 0.3 + 0.55 * on;
      sheet.opacity = on * (0.75 + 0.25 * dark);
    },
  };
};

export const createSubject: CreateSubject = async ({ air }) => {
  const [house, rover, totem] = await Promise.all([createHouse(), createRover(), createTotem()]);
  const root = new Group();
  root.add(house.root, house.ground, rover.root, totem.group);

  // The shell keeps the light of the studio off the rover: its materials get their own share of it.
  const plastics = Object.values(rover.looks).filter((look) => look instanceof MeshStandardMaterial);
  for (const look of plastics) look.envMap = air;
  const lamp = (color: number, x: number, y: number, z: number, reach: number) => {
    const light = new PointLight(color, 0, reach * SCALE, 2);
    light.position.set(x, y, z);
    root.add(light);
    return light;
  };
  const inside = lamp(WARM, AXIS, 0.33, 0.13, 1.2);
  const door = lamp(HOME, AXIS, 0.24, 0.33, 0.7);

  // What the rover takes from the light of the floor it stands on.
  const under = new Mesh(new PlaneGeometry(0.36, 0.42).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: washGlow(), color: 0, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 }));
  under.renderOrder = 1;
  root.add(under);
  const glow = airGlow();
  const halo = (color: number, x: number, y: number, z: number, w: number, h: number) => {
    const sprite = new Sprite(new SpriteMaterial({ map: glow, color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0 }));
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    root.add(sprite);
    return sprite;
  };
  const halos = {
    number: halo(WARM, AXIS, 0.33, 0.41, 0.24, 0.17),
    totem: halo(HOME, -0.24, 0.2, -0.32, 0.22, 0.42),
  };

  const moves = NAMES.map((name) => ({ move: moveOf(name), shell: isShell(name), cover: name === 'cover' }));
  // How far the shell and the cover of the tower are gone, and how far the house may come apart.
  const shell = spring(0, 0.55);
  const cover = spring(0, 0.5);
  const apart = spring(0, 0.5);
  const lamps = Object.fromEntries(Object.keys(DELAYS).map((id) => [id, spring(1, 0.26)])) as Record<LampId, Spring>;
  const far = spring(0, 0.6);
  const home = spring(1, 0.2);
  let clock = 0;
  // Where the assembly stands, seconds; it waits there while the house closes for another part.
  let round = 0;
  let time = 3.5;
  let stood = 0;
  let way = 0;
  let power: { group: Object3D; room: Object3D } | null = null;

  // The rover on its way: it climbs the ramp, and its belts turn as far as it goes.
  const drive = () => {
    const d = far.value;
    rover.roll(way += stood - d);
    stood = d;
    const z = BERTH + d;
    const [ahead, behind] = [ground(z - 0.1), ground(z + 0.1)];
    rover.root.position.set(AXIS, (ahead + behind) / 2, z);
    rover.root.rotation.x = Math.atan2(ahead - behind, 0.2);
    under.position.set(AXIS, ground(z) + 0.0012, z);
  };
  drive();

  return {
    root,
    ground: [],
    scale: SCALE,
    rims: 0.3,
    poses: POSES,
    marks: MARKS,
    springs: [...Object.values(lamps), shell, cover, apart, home],
    sweep: (since) => 316 + 40 * Math.sin(Math.max(0, since - 2) * 0.24),
    calm: () => {
      shell.goal = cover.goal = apart.goal = 0;
      for (const one of Object.values(lamps)) one.goal = 1;
    },
    show: (part, still) => {
      clock = 0;
      if (part === 'dock') shell.goal = 1;
      if (part === 'power') cover.goal = 1;
      if (part === 'build') {
        if (still) round = HOLD;
        else if (apart.value < 0.02) round = 0;
        apart.goal = 1;
      }
      if (part === 'lights') for (const one of Object.values(lamps)) one.goal = still ? 1 : 0;
    },
    step: ({ dt, since, part }, still) => {
      clock += dt;
      if (part === 'build' && !still) round = (round + dt) % ROUND;
      let moving = false;
      if (part === 'lights') {
        for (const id of Object.keys(DELAYS) as LampId[]) lamps[id].goal = since > DELAYS[id] ? 1 : 0;
        if (!still) time += dt;
        moving = !still;
      }
      if (part === 'entrance' && !still) far.set(trip(clock));
      else if (part === 'dock' && !still) far.set(berth(clock));
      else {
        // Home again, whatever it was doing.
        far.goal = 0;
        if (still) far.set(0);
        else if (far.step(dt) > 0.0002) moving = true;
      }
      if (part === 'entrance' || part === 'dock') moving = !still;
      home.goal = far.value < 0.004 ? 1 : 0;
      drive();
      return moving || (part === 'build' && !still);
    },
    draw: ({ dark, air: studio, turn }) => {
      const open = shell.value;
      let bare = open;
      const pulled = apart.value;
      const t = round;
      moves.forEach(({ move, shell: isOff, cover: isCover }, i) => {
        const at = house.parts[i].set(0, 0, 0, 1);
        if (!move) return;
        if (pulled > 0.0005) {
          const k = pulled * howFar(move.turn, t);
          at.set(move.way[0] * k, move.way[1] * k, move.way[2] * k, 1);
        }
        if (isOff && open > 0.0005) {
          at.y += 0.16 * open;
          at.w = 1 - ease(open * 1.15);
        }
        if (isCover && cover.value > 0.0005) {
          at.z -= 0.16 * cover.value;
          at.w = 1 - ease(cover.value * 1.15);
        }
      });
      if (pulled > 0.0005) bare = Math.max(bare, pulled * howFar(0.4, t));
      const on = Object.fromEntries(Object.entries(lamps).map(([id, s]) => [id, s.value])) as Record<LampId, number>;
      // A strip that is not in its place yet lights nothing round it.
      const falls = (turn: number) => 1 - pulled * howFar(turn, t);
      house.set(on, { warm: falls(0.65), status: falls(0.58), lines: falls(0.92) }, home.value, dark, bare, Math.max(bare, cover.value));

      // The deeper in the closed house, the less of the studio reaches the rover.
      const depth = Math.min(1, Math.max(0, (0.42 - rover.root.position.z) / 0.4)) * (1 - bare);
      for (const look of plastics) {
        look.envMapIntensity = studio * (1 - 0.5 * depth);
        look.envMapRotation.y = turn;
      }
      inside.intensity = 0.036 * on.warm * (1 - bare) * (0.8 + 0.3 * dark);
      door.color.set(OUT).lerp(green, home.value);
      door.intensity = 0.008 * on.status * (1 - bare) * (0.6 + 0.6 * dark);
      leds.time.value = time;
      leds.night.value = dark;
      leds.beacon.value = leds.grille.value = on.rover;
      rover.looks.tube.color.set(0x9ffff2).multiplyScalar(0.05 + 0.95 * on.rover);
      rover.looks.tail.color.set(0xff3723).multiplyScalar(0.05 + 0.95 * on.rover);
      totem.set(on.totem, dark);
      const front = Math.max(0, Math.cos(turn));
      halos.number.material.opacity = 0.36 * on.warm * dark * front;
      halos.totem.material.opacity = on.totem * (0.09 + 0.2 * dark) * front;
      if (power) {
        power.group.visible = cover.value > 0.001 || pulled > 0.001;
        power.room.visible = pulled < 0.001;
      }
    },
    load: (part, prepare) => {
      if (part !== 'power' && part !== 'build') return undefined;
      return import('./board').then(async ({ createPower }) => {
        const made = await createPower();
        if (power) return;
        await prepare(made.group);
        if (power) return;
        power = made;
        root.add(made.group);
      });
    },
  };
};
const green = new Color(HOME);
// An engraving is rough and scatters: its green is lighter than that of the bare strip.
const ADDRESS = new Color(0x5dffa0);
const isShell = (name: string) => /^(wall_left|wall_right|chamfer_hangar|roof_hangar|skirting|rib_|plinth_|facade|front_|reveal_|door_|canopy_|bay_|pane|opal_bay|opal_number|clip_hangar)/.test(name);
