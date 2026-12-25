// The night of the LIGHTS view: the lamps of the studio go down, the rover's own lights come up one after another and fall on
// its body and on the ground round it. The colours of the addressable ones are in finish.ts.
import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Sprite, SpriteMaterial, type Object3D, type Texture } from 'three';
import { BEACON, ledColor, leds, type Looks } from './finish';

export type LampId = 'beacon' | 'tube' | 'grille' | 'tail' | 'under' | 'head';
// When each of them comes on, seconds after the dark has begun.
export const DELAYS: Record<LampId, number> = { beacon: 0.9, tube: 1.5, grille: 2.1, tail: 2.7, under: 2.1, head: 3.4 };
const TUBE = 0x9ffff2;
const TAIL = 0xff3723;
const UNDER = 0x2f7dff;

export const createNight = (looks: Looks, body: Object3D, ground: Object3D, soft: Texture, wash: Texture) => {
  // The point lights exist only at night: by day the programs of the materials know nothing of them.
  const points = new Group();
  points.visible = false;
  body.add(points);
  const point = (color: number, x: number, y: number, z: number, reach: number) => {
    const light = new PointLight(color, 0, reach, 2);
    light.position.set(x, y, z);
    points.add(light);
    return light;
  };
  const lights = {
    beacon: point(0xffffff, 0, BEACON.height + 0.006, -BEACON.ahead, 0.34),
    tube: point(TUBE, 0, 0.187, -0.106, 0.22),
    grille: point(0xffffff, 0.1, 0.118, 0, 0.12),
    side: point(0xffffff, 0.16, 0.085, 0, 0.2),
    tailLeft: point(TAIL, -0.0746, 0.118, 0.152, 0.16),
    tailRight: point(TAIL, 0.0746, 0.118, 0.152, 0.16),
    under: point(UNDER, -0.128, 0.083, 0, 0.16),
  };

  // What falls on the ground: the land is the page's and takes no light by itself.
  // A lamp on a side lights only the ground beyond its belt: `side` keeps that half, no longer than the belt.
  const decal = (color: number, x: number, z: number, w: number, d: number, side = 0) => {
    const material = new MeshBasicMaterial({ map: wash, color, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
    const sheet = new PlaneGeometry(side ? w / 2 : w, d).rotateX(-Math.PI / 2).translate(x + (side * w) / 4, 0.001, z);
    const { uv } = sheet.attributes;
    if (side) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + (side > 0 ? 0.5 : 0));
    const plane = new Mesh(sheet, material);
    plane.renderOrder = -1;
    plane.visible = false;
    ground.add(plane);
    return plane;
  };
  const spots = {
    beacon: decal(0xffffff, 0, 0.02, 0.95, 0.95),
    grille: decal(0xffffff, 0.11, 0, 0.5, 0.31, 1),
    tail: decal(TAIL, 0, 0.17, 0.44, 0.42),
    under: decal(UNDER, -0.11, 0, 0.46, 0.31, -1),
  };

  // The air round a lamp.
  const air = (color: number, x: number, y: number, z: number, w: number, h: number, depthTest = true) => {
    const sprite = new Sprite(new SpriteMaterial({ map: soft, color, transparent: true, depthWrite: false, depthTest, toneMapped: false, opacity: 0 }));
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    sprite.visible = false;
    body.add(sprite);
    return sprite;
  };
  const halos = {
    beacon: air(0xffffff, 0, BEACON.height, -BEACON.ahead, 0.3, 0.2, false),
    tube: air(TUBE, 0, 0.18, -0.108, 0.11, 0.07),
    tailLeft: air(TAIL, -0.0746, 0.118, 0.134, 0.1, 0.17),
    tailRight: air(TAIL, 0.0746, 0.118, 0.134, 0.1, 0.17),
  };
  // The grille is long and flat, and so is its glow.
  const veil = new Mesh(
    new PlaneGeometry(0.2, 0.09).rotateY(Math.PI / 2).translate(0.1115, 0.118, 0),
    new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }),
  );
  veil.visible = false;
  body.add(veil);

  const day = { tube: new Color(TUBE), tail: new Color(TAIL), glow: new Color(UNDER) };
  const shown = [...Object.values(spots), ...Object.values(halos), veil];
  const mixed = new Color();
  const led = (t: number) => mixed.setRGB(...ledColor(t));

  return {
    points,
    // `night` is how dark it is, `on` how far each lamp has come up, `time` moves the colours; the eye stands at `turn`.
    set: (night: number, on: Record<LampId, number>, time: number, turn: number) => {
      const dark = night > 0.004;
      points.visible = dark;
      shown.forEach((o) => { o.visible = dark; });
      leds.time.value = time;
      leds.night.value = night;
      leds.beacon.value = on.beacon;
      leds.grille.value = on.grille;
      // An unlit lens is not black.
      looks.tube.color.copy(day.tube).multiplyScalar(0.05 + 0.95 * on.tube);
      looks.tail.color.copy(day.tail).multiplyScalar(0.05 + 0.95 * on.tail);
      looks.glow.color.copy(day.glow).multiplyScalar(0.05 + 0.95 * on.under);
      if (!dark) return;
      const run = time * BEACON.speed;
      const beacon = night * on.beacon;
      const grille = night * on.grille;
      const tail = night * on.tail;
      const under = night * on.under;
      const tube = night * on.tube;
      // The brightest diodes of the beacon run round its ring, and their light runs over the deck.
      led(run / (Math.PI * 2) + time * 0.07);
      lights.beacon.color.copy(mixed);
      lights.beacon.position.set(Math.cos(run) * 0.034, BEACON.height + 0.006, -BEACON.ahead + Math.sin(run) * 0.034);
      lights.beacon.intensity = 0.016 * beacon;
      halos.beacon.material.color.copy(mixed);
      halos.beacon.material.opacity = 0.4 * beacon;
      spots.beacon.material.color.copy(mixed);
      spots.beacon.material.opacity = 0.09 * beacon;
      lights.tube.intensity = 0.006 * tube;
      led(time * 0.07);
      for (const light of [lights.grille, lights.side]) light.color.copy(mixed);
      lights.grille.intensity = 0.003 * grille;
      lights.side.intensity = 0.0035 * grille;
      spots.grille.material.color.copy(mixed);
      spots.grille.material.opacity = 0.3 * grille;
      veil.material.color.copy(mixed);
      veil.material.opacity = 0.3 * grille;
      lights.tailLeft.intensity = lights.tailRight.intensity = 0.006 * tail;
      spots.tail.material.opacity = 0.32 * tail;
      lights.under.intensity = 0.004 * under;
      spots.under.material.opacity = 0.32 * under;
      // The glow of a lamp fades as the eye goes round to its back.
      const ahead = Math.max(0, -Math.cos(turn));
      const behind = Math.max(0, Math.cos(turn));
      halos.tube.material.opacity = 0.55 * tube * Math.min(1, ahead * 2);
      halos.tailLeft.material.opacity = halos.tailRight.material.opacity = 0.6 * tail * Math.min(1, behind * 2);
    },
  };
};
