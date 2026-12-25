// The thing on the land: one renderer whose canvas stands in the page's head and moves into the viewer when it opens. The eye
// goes round it on springs, and the lamps of the studio go with it: green from the left, cyan from the right, as the two
// carriers of light behind every page. What stands there is a subject (subject.ts).
import {
  DirectionalLight, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  ShadowMaterial, Sprite, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { loadAir } from './air';
import { pool as light } from './paint';
import { spring } from './spring';
import type { CreateSubject, Moment, Pose } from './subject';

const FOV = 26;
const rad = Math.PI / 180;

export interface Mark { id: string; x: number; y: number; seen: boolean }
export interface Frame { width: number; height: number; left: number; bottom: number }

export const createStage = async (canvas: HTMLCanvasElement, reduced: MediaQueryList, createSubject: CreateSubject) => {
  // No call for the strongest card: waking it takes a cold browser 0.4 s, and the scene is small.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0, 0);

  const scene = new Scene();
  const air = await loadAir();
  scene.environment = air;
  scene.environmentIntensity = 0.9;
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 6);
  // The lamps turn with the eye.
  const rig = new Group();
  scene.add(rig);
  const beam = (color: number, level: number, x: number, y: number, z: number) => {
    const light = new DirectionalLight(color, level);
    light.position.set(x, y, z);
    rig.add(light, light.target);
    light.target.position.set(0, 0.09, 0);
    return light;
  };
  const key = beam(0xfff6ea, 2.1, 0.35, 1.25, 0.75);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.36, bottom: -0.3, near: 0.4, far: 2.4 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.0012;
  key.shadow.radius = 4;
  const rims = [beam(0x00ff88, 0.55, -1.1, 0.5, -0.9), beam(0x00d4ff, 0.55, 1.1, 0.42, -0.9)];

  // The ground takes a pool of light and the shadow; the land itself is the page's.
  const pool = new Mesh(
    new PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: light([[0, 'rgba(196, 232, 222, 0.24)'], [0.32, 'rgba(150, 205, 196, 0.15)'], [0.66, 'rgba(110, 180, 180, 0.045)'], [1, 'rgba(90, 160, 170, 0)']]),
      transparent: true, depthWrite: false, toneMapped: false,
    }),
  );
  pool.renderOrder = -3;
  const shade = new Mesh(new PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).translate(0, 0.0004, 0), new ShadowMaterial({ opacity: 0.62, depthWrite: false }));
  shade.receiveShadow = true;
  shade.renderOrder = -2;
  scene.add(pool, shade);

  const subject = await createSubject({ renderer, scene, camera, air });
  subject.root.scale.setScalar(subject.scale);
  scene.add(subject.root, ...subject.ground);
  const poses = Object.fromEntries(Object.entries(subject.poses).map(([id, pose]) => [id, {
    ...pose, far: pose.far * subject.scale, at: pose.at.map((c) => c * subject.scale) as Pose['at'],
  }]));

  // The card prepares its programs aside, so the page does not stand still meanwhile.
  await renderer.compileAsync(scene, camera);

  const prepareNight = (what: Object3D) => {
    const { points } = subject;
    if (!points) return Promise.resolve();
    const { visible } = points;
    points.visible = true;
    const ready = renderer.compileAsync(what, camera, scene);
    points.visible = visible;
    return ready;
  };
  const prepare = async (what: Object3D) => {
    await renderer.compileAsync(what, camera, scene);
    await prepareNight(what);
  };

  // ---- the eye
  const start = poses.whole;
  const eye = {
    turn: spring(start.turn * rad, 0.42),
    down: spring(start.down * rad, 0.42),
    far: spring(start.far, 0.42),
    x: spring(start.at[0], 0.42),
    y: spring(start.at[1], 0.42),
    z: spring(start.at[2], 0.42),
    // Where the thing stands on the canvas, in pixels from its middle.
    right: spring(0, 0.42),
    up: spring(0, 0.42),
  };
  // The studio goes dark.
  const dark = spring(0, 0.5);
  const all = [...Object.values(eye), dark, ...subject.springs];
  let since = 0;
  let sweeping = false;
  // Whole turns the eye has made round the thing.
  let rounds = 0;
  let part = 'whole';
  let open = false;
  let spinning = !reduced.matches;
  let size = { width: 1, height: 1 };
  let free = { left: 0, bottom: 0 };
  let onMarks: ((marks: Mark[]) => void) | null = null;
  let dirty = true;
  let closer = 1;
  // How many pixels the card is asked for: fewer when it cannot keep up.
  let budget = 2.6e6;
  let slow = 0;

  // A narrow window needs more room round the same part.
  const fit = () => {
    const width = Math.max(1, size.width - free.left);
    const height = Math.max(1, size.height - free.bottom);
    return (size.height / height) * Math.max(1, ((poses[part].room ?? 1.05) * height) / width);
  };
  const aim = (pose: Pose, turnToo: boolean) => {
    if (turnToo) {
      const goal = pose.turn * rad;
      const round = Math.PI * 2;
      rounds = Math.round((eye.turn.value - goal) / round) * round;
      eye.turn.goal = goal + rounds;
    }
    eye.down.goal = pose.down * rad;
    eye.far.goal = pose.far * fit() * closer;
    [eye.x.goal, eye.y.goal, eye.z.goal] = pose.at;
    eye.right.goal = free.left / 2;
    eye.up.goal = free.bottom / 2;
  };
  // Everything back as it is by day.
  const calm = () => {
    dark.goal = 0;
    sweeping = false;
    subject.calm();
  };
  const jump = () => {
    all.forEach((s) => s.set(s.goal));
  };
  const moment = (dt = 0): Moment => ({ dt, since, part, dark: dark.value, air: scene.environmentIntensity, turn: eye.turn.value });

  const spot = new Vector3();
  const normal = new Vector3();
  const sight = new Vector3();
  const draw = () => {
    const { turn, down, far, x, y, z, right, up } = eye;
    camera.position.set(
      x.value + far.value * Math.sin(down.value) * Math.sin(turn.value),
      y.value + far.value * Math.cos(down.value),
      z.value + far.value * Math.sin(down.value) * Math.cos(turn.value),
    );
    camera.lookAt(x.value, y.value, z.value);
    camera.aspect = size.width / size.height;
    camera.setViewOffset(size.width, size.height, -right.value, up.value, size.width, size.height);
    rig.rotation.y = turn.value;
    scene.environmentRotation.y = turn.value;
    const deep = dark.value;
    key.intensity = 2.1 * (1 - 0.985 * deep);
    rims.forEach((rim) => { rim.intensity = 0.55 * subject.rims * (1 - 0.84 * deep); });
    scene.environmentIntensity = 0.9 * (1 - 0.968 * deep);
    pool.material.opacity = 1 - deep;
    shade.material.opacity = 0.62 * (1 - 0.9 * deep);
    subject.draw(moment());
    renderer.render(scene, camera);
    if (!onMarks) return;
    camera.updateMatrixWorld();
    onMarks(Object.entries(subject.marks).map(([id, mark]) => {
      spot.fromArray(mark.at);
      if (mark.by) spot.add(mark.by);
      spot.multiplyScalar(subject.scale);
      const facing = normal.fromArray(mark.way).dot(sight.copy(camera.position).sub(spot).normalize());
      spot.project(camera);
      return { id, x: ((spot.x + 1) / 2) * size.width, y: ((1 - spot.y) / 2) * size.height, seen: facing > 0.2 && !mark.gone?.includes(part) };
    }));
  };

  const fitPixels = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (size.width * size.height))));
    renderer.setSize(size.width, size.height, false);
  };

  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // A frame that started before `run` was called would turn the time back.
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    let moving = 0;
    if (spinning) {
      const step = (dt * Math.PI * 2) / 46;
      eye.turn.goal += step;
      moving = 1;
    }
    for (const s of all) moving += s.step(dt);
    since += dt;
    if (subject.step(moment(dt), reduced.matches)) moving = 1;
    if (sweeping) eye.turn.goal = subject.sweep(since) * rad + rounds;
    if (moving > 0.0002 || dirty) {
      dirty = false;
      draw();
      // A second of late frames in all, each forgiven by two good ones.
      slow = Math.max(0, slow + (dt > 0.024 ? 1 : -0.5));
      if (slow > 30 && budget > 0.7e6) {
        slow = 0;
        budget *= 0.7;
        fitPixels();
        draw();
      }
    }
  };

  // ---- the hand
  const fingers = new Map<number, { x: number; y: number }>();
  const nearest = () => poses[part].far * fit() * 0.45;
  const farthest = () => poses.whole.far * fit() * 1.5;
  const zoom = (by: number) => {
    eye.far.goal = Math.max(nearest(), Math.min(farthest(), eye.far.goal * by));
  };
  const down = (event: PointerEvent) => {
    if (!open) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-held');
    spinning = sweeping = false;
  };
  const move = (event: PointerEvent) => {
    const from = fingers.get(event.pointerId);
    if (!from) return;
    const before = [...fingers.values()];
    const gap = before.length > 1 ? Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y) : 0;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    from.x = event.clientX;
    from.y = event.clientY;
    if (gap) {
      const [a, b] = [...fingers.values()];
      zoom(gap / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)));
      return;
    }
    eye.turn.goal -= dx * 0.0062;
    eye.down.goal = Math.max(18 * rad, Math.min(88 * rad, eye.down.goal - dy * 0.005));
  };
  const up = (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    if (!fingers.size) canvas.classList.remove('is-held');
  };
  const wheel = (event: WheelEvent) => {
    if (!open) return;
    event.preventDefault();
    spinning = sweeping = false;
    zoom(Math.exp(event.deltaY * (event.deltaMode ? 0.03 : 0.0011)));
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });

  const resize = ({ width, height, left, bottom }: Frame) => {
    if (!width || !height) return;
    free = { left, bottom };
    if (width !== size.width || height !== size.height) {
      size = { width, height };
      // A canvas that changes its size is empty until it is drawn again.
      fitPixels();
      aim(poses[part], false);
      draw();
      return;
    }
    aim(poses[part], false);
    dirty = true;
  };

  return {
    canvas,
    resize,
    // The thing in the page's head keeps its size and place when the viewer opens round it, then comes forward.
    enter: (from: DOMRect, frameNow: Frame) => {
      const scale = frameNow.height / from.height;
      const [far, x, y] = [eye.far.value * scale, from.left + from.width / 2 - frameNow.width / 2, frameNow.height / 2 - (from.top + from.height / 2)];
      open = true;
      closer = 0.92;
      resize(frameNow);
      if (reduced.matches) return jump();
      eye.far.set(far);
      eye.right.set(x + eye.right.value * scale);
      eye.up.set(y + eye.up.value * scale);
      aim(poses.whole, false);
    },
    leave: (frameNow: Frame) => {
      open = false;
      part = 'whole';
      closer = 1;
      fingers.clear();
      calm();
      onMarks = null;
      resize(frameNow);
      aim(poses.whole, true);
      jump();
      spinning = !reduced.matches;
    },
    show: (id: string) => {
      part = id;
      spinning = false;
      calm();
      since = 0;
      if (id === 'lights') {
        dark.goal = 1;
        sweeping = !reduced.matches;
        // Without motion all the lamps are simply on.
        if (reduced.matches) since = 60;
      }
      subject.show(id, reduced.matches);
      if (id === 'whole') spinning = !reduced.matches && open;
      aim(poses[id], true);
      if (reduced.matches) {
        subject.step(moment(), true);
        jump();
      }
      dirty = true;
    },
    marks: (listener: (marks: Mark[]) => void) => {
      onMarks = listener;
      dirty = true;
    },
    // The arrow keys turn the thing as a hand does.
    nudge: (turn: number, tilt: number) => {
      spinning = sweeping = false;
      eye.turn.goal += turn * rad;
      eye.down.goal = Math.max(18 * rad, Math.min(88 * rad, eye.down.goal + tilt * rad));
      dirty = true;
    },
    // What comes only when a part is asked for.
    load: async (id: string) => {
      await subject.load?.(id, prepare);
      dirty = true;
    },
    // The programs that know the night, before anybody asks for it.
    prepareNight: () => prepareNight(scene),
    run: (on: boolean) => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!on) return;
      last = performance.now();
      dirty = true;
      frame = requestAnimationFrame(tick);
    },
    // The state at rest, drawn at once: the still picture of the page is made with it (scripts/look/still.mjs).
    rest: (turn = poses.whole.turn) => {
      spinning = false;
      jump();
      eye.turn.set(turn * rad);
      draw();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (!(o instanceof Mesh || o instanceof Sprite)) return;
        o.geometry.dispose();
        for (const material of [o.material].flat()) material.dispose();
      });
      air.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};
export type Stage = Awaited<ReturnType<typeof createStage>>;
