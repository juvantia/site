// The Robulus for the viewer: the rover, its lamps by day and by night, the dock that comes to its nose, the lid that lifts off.
import { Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, type Object3D } from 'three';
import { airGlow, paint, pool, washGlow } from '../look/paint';
import { ease, spring, type Spring } from '../look/spring';
import type { CreateSubject, MarkPlace, Moment } from '../look/subject';
import type { Dock } from './dock';
import { createNight, DELAYS, type LampId } from './night';
import { MARKS, POSES } from './poses';
import { createRover, LAMP, NOSE } from './rover';

// The nose goes into the dock and out again, over and over: how far its tip is from the contacts `t` seconds after the start.
const APART = 0.062;
const approach = (t: number) => {
  const s = Math.max(0, t - 1.9) % 8.4;
  return APART * (s < 2.4 ? 1 - ease(s / 2.4) : s < 5 ? 0 : ease((s - 5) / 1.8));
};
// It comes in off the middle by this much.
const ASIDE = 0.009;

export const createSubject: CreateSubject = async ({ scene }) => {
  const rover = await createRover();
  // What the two headlights lay on the ground ahead.
  const cones = new MeshBasicMaterial({
    map: paint((ctx, size) => {
      for (const x of [0.37, 0.63]) {
        const g = ctx.createRadialGradient(size * x, size * 0.62, 0, size * x, size * 0.56, size * 0.36);
        g.addColorStop(0, 'rgba(255, 246, 226, 0.78)');
        g.addColorStop(0.4, 'rgba(255, 242, 216, 0.3)');
        g.addColorStop(1, 'rgba(255, 240, 210, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
    }),
    transparent: true, depthWrite: false, toneMapped: false, opacity: 0,
  });
  const road = new Mesh(new PlaneGeometry(0.46, 0.62).rotateX(-Math.PI / 2).translate(0, 0.0008, -0.42), cones);
  road.renderOrder = -1;
  // The air round a lit headlight.
  const halo = new SpriteMaterial({
    map: pool([[0, 'rgba(255, 250, 236, 0.95)'], [0.16, 'rgba(255, 246, 224, 0.5)'], [0.45, 'rgba(255, 240, 206, 0.13)'], [1, 'rgba(255, 236, 196, 0)']]),
    transparent: true, depthWrite: false, toneMapped: false, opacity: 0,
  });
  for (const x of [-LAMP.x, LAMP.x]) {
    const sprite = new Sprite(halo);
    sprite.position.set(x, LAMP.height, -LAMP.ahead - 0.012);
    sprite.scale.setScalar(0.15);
    rover.root.add(sprite);
  }
  const night = createNight(rover.looks, rover.root, scene, airGlow(), washGlow());

  const lift = spring(0, 0.5);
  // Each lamp of the rover has its own switch.
  const lamps = Object.fromEntries(Object.keys(DELAYS).map((id) => [id, spring(id === 'head' ? 0 : 1, 0.22)])) as Record<LampId, Spring>;
  // The dock comes from the left and goes back there.
  const away = spring(1, 0.5);
  let dock: Dock | null = null;
  let board: Object3D | null = null;
  // Seconds in front of the dock: they count from its arrival when it is still on its way.
  let clock = 0;
  let docked = false;
  let reached = APART;
  let way = 0;
  // The colours of the addressable lights begin at cyan.
  let time = 3.5;

  // Where the dock stands, and the belts that bring the rover to it.
  const drive = (part: string, still: boolean) => {
    if (!dock) return;
    const gap = still ? APART * 0.75 : approach(clock);
    if (part === 'dock' && docked) rover.roll(way += reached - gap);
    reached = gap;
    docked = part === 'dock';
    dock.place(-NOSE.ahead, gap + away.value * 0.4, ASIDE * (1 - away.value));
  };

  const marks: Record<string, MarkPlace> = Object.fromEntries(Object.entries(MARKS).map(([id, { lid, ...mark }]) => [id, lid ? { ...mark, by: rover.lid.position } : mark]));

  return {
    root: rover.root,
    ground: [road],
    scale: 1,
    rims: 1,
    poses: POSES,
    marks,
    springs: [...Object.values(lamps), lift, away],
    points: night.points,
    sweep: (since) => 89 + 51 * Math.cos(Math.max(0, since - 2) * 0.24),
    calm: () => {
      lift.goal = lamps.head.goal = 0;
      away.goal = 1;
      for (const [id, lamp] of Object.entries(lamps)) if (id !== 'head') lamp.goal = 1;
    },
    show: (part, still) => {
      clock = 0;
      if (part === 'inside') lift.goal = 1;
      if (part === 'headlights') lamps.head.goal = 1;
      if (part === 'dock') {
        away.goal = 0;
        if (still) away.set(0);
      }
      if (part === 'lights') for (const lamp of Object.values(lamps)) lamp.goal = still ? 1 : 0;
    },
    step: ({ dt, since, part }, still) => {
      clock += dt;
      let moving = false;
      if (part === 'tracks' && !still) {
        rover.roll(way += dt * 0.055);
        moving = true;
      }
      if (part === 'lights') {
        // One after another.
        for (const id of Object.keys(DELAYS) as LampId[]) lamps[id].goal = since > DELAYS[id] ? 1 : 0;
        if (!still) time += dt;
        moving = !still;
      }
      if (dock && (part === 'dock' || away.value < 0.985)) {
        drive(part, still);
        moving = true;
      }
      return moving;
    },
    draw: ({ dark, turn }: Moment) => {
      const head = lamps.head.value;
      rover.lid.position.y = 0.19 * lift.value;
      rover.lid.position.z = 0.05 * lift.value;
      rover.looks.lamp.emissiveIntensity = 0.5 * (1 - 0.9 * dark) + head * 2.4;
      halo.opacity = head * (dark > 0.004 ? Math.min(1, Math.max(0, -Math.cos(turn)) * 2) : 1);
      cones.opacity = 0.16 * (1 - dark) + head * 0.74;
      night.set(dark, Object.fromEntries(Object.entries(lamps).map(([id, s]) => [id, s.value])) as Record<LampId, number>, time, turn);
      // What nobody can see is not drawn.
      if (board) board.visible = lift.value > 0.001;
      if (dock) dock.group.visible = away.value < 0.985;
    },
    load: (part, prepare) => {
      if (part === 'inside') return rover.loadBoard(prepare).then((group) => { board = group; });
      if (part === 'dock') {
        return rover.loadDock(prepare).then((ready) => {
          if (dock) return;
          dock = ready;
          scene.add(dock.group);
          clock = 0;
          drive('dock', false);
        });
      }
      return undefined;
    },
  };
};
