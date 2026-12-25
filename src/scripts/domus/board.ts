// What stands in the tower: the Juvantia Domus board on the back of the dock wall, the one cable that brings it 48 V and the
// network, the four wires from it to the dock and the wires to every light of the house. The real board is not drawn yet: this
// one follows its plan (158 × 187 mm: the PoE jack and its supply on the right, the processor in the middle, four chargers
// under one heat sink), as in 3dpark. The wires leave through the holes the drawing of the house has for them.
import {
  CanvasTexture, CatmullRomCurve3, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  TubeGeometry, Vector3, type Material,
} from 'three';
import { Parts, type Spot } from '../look/parts';

const W = 0.158;
const H = 0.187;
// The middle of the board in the house; it hangs upright and looks out of the back of the tower.
const AT = { x: 0.05, y: 0.226, z: -0.265 };
const SPACER = 0.0175;
const POLES = [-0.0054, -0.0018, 0.0018, 0.0054];
// The lights of the house, each on its own plug along the top of the board (metres from the middle to the right).
const LIGHTS = ['TOWER', 'ENTRANCE', 'ROOM', 'WINDOW', 'ADDRESS'].map((name, i) => ({ name, at: -0.0135 + i * 0.0115 }));

const plain = (color: number, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const createLooks = () => ({
  mask: plain(0x0d5a43, 0.4),
  dark: plain(0x15181a, 0.42),
  gloss: plain(0x0a0b0c, 0.2),
  tin: plain(0xc9ccca, 0.34, 0.8),
  gold: plain(0xe0b259, 0.32, 0.7),
  metal: plain(0xaab0b3, 0.4, 0.75),
  white: plain(0xf0f0ec, 0.5),
  sink: plain(0x1b1d20, 0.42, 0.55),
  green: plain(0x2f9a5a, 0.45),
  module: plain(0x17324d, 0.42),
  tape: plain(0xd8b13a, 0.4),
  ferrite: plain(0x4b4e52, 0.6, 0.1),
  jacket: plain(0xf08a1c, 0.42),
  red: plain(0xb0241c, 0.42),
  black: plain(0x101214, 0.5),
  plug: new MeshStandardMaterial({ color: 0xcfd9d6, roughness: 0.14, transparent: true, opacity: 0.55 }),
  ledCyan: new MeshBasicMaterial({ color: 0x43e6ff, toneMapped: false }),
  ledGreen: new MeshBasicMaterial({ color: 0x4dff8a, toneMapped: false }),
  ledAmber: new MeshBasicMaterial({ color: 0xffb03a, toneMapped: false }),
});
type Look = keyof ReturnType<typeof createLooks>;

// The face: copper under the mask, the frames and the lettering.
const createFace = async () => {
  await document.fonts.load('600 40px "Barlow Condensed"').catch(() => []);
  const px = 7000;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(W * px), Math.round(H * px)];
  const g = canvas.getContext('2d')!;
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = '#0b4f3b';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.strokeStyle = '#12674c';
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 0.00028 * px;
  // Bundles of traces that bend by 45 degrees.
  for (let i = 0; i < 40; i++) {
    const [x, y, long, down] = [random() * canvas.width, random() * canvas.height, (0.008 + random() * 0.03) * px, random() > 0.5];
    for (let k = 0, lanes = 2 + Math.floor(random() * 5); k < lanes; k++) {
      const o = k * 0.0007 * px;
      const way = down ? [[x + o, y], [x + o, y + long], [x + o + long * 0.4, y + long * 1.4]] : [[x, y + o], [x + long, y + o], [x + long * 1.4, y + o + long * 0.4]];
      g.beginPath();
      way.forEach(([a, b], n) => (n ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.stroke();
    }
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = [random() * canvas.width, random() * canvas.height];
    for (const [r, color] of [[0.0003, '#c9a560'], [0.00014, '#06251c']] as const) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r * px, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = g.strokeStyle = '#e9efe6';
  g.lineWidth = 0.00035 * px;
  const word = (x: number, y: number, size: number, text: string) => {
    g.font = `600 ${size * px}px "Barlow Condensed", sans-serif`;
    g.fillText(text, x * px, y * px);
  };
  word(0.0165, 0.0098, 0.0062, 'JUVANTIA DOMUS');
  word(0.0085, 0.0285, 0.0038, 'STATUS');
  word(0.1145, 0.0208, 0.0048, 'PoE 48 V');
  word(0.0116, 0.083, 0.0038, 'BLUETOOTH');
  LIGHTS.forEach(({ name, at }) => {
    g.textAlign = 'center';
    word(W / 2 + at, H / 2 - 0.0782, 0.0027, name);
  });
  g.textAlign = 'left';
  word(0.048, 0.1005, 0.0046, 'CHARGER 1–4');
  ['ROVER 1', 'ROVER 2', 'ROVER 3', 'ROVER 4'].forEach((text, i) => word(0.0245 + i * 0.0325, 0.1548, 0.0038, text));
  g.strokeRect(0.0445 * px, 0.1025 * px, 0.071 * px, 0.0455 * px);
  g.strokeRect(0.0118 * px, 0.0516 * px, 0.0184 * px, 0.0268 * px);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({ map, roughness: 0.42 });
};

// x to the right as one looks at the board, y up along it, z out of it.
const parts = (looks: Record<Look, Material>, group: Group) => {
  const p = new Parts<Look>();
  const box = (look: Look, at: Spot, size: Spot, r = 0) => p.box(look, at, size, r);
  const pin = (look: Look, x: number, y: number, z0: number, z1: number, r: number, sides = 20) => p.bar(look, [x, y, z0], [x, y, z1], r, r, sides);
  const chip = (x: number, y: number, w: number, d: number, legs: number) => {
    box('dark', [x, y, 0.0011], [w, d, 0.0016]);
    for (let i = 0; i < legs; i++) for (const k of [-1, 1]) box('tin', [x + k * (w / 2 + 0.0006), y + ((i + 0.5) / legs - 0.5) * (d - 0.001), 0.0005], [0.0016, 0.0004, 0.0004]);
  };
  const can = (x: number, y: number, r: number, high: number) => {
    box('dark', [x, y, 0.0006], [r * 2.1, r * 2.1, 0.0012]);
    p.bar('metal', [x, y, 0], [x, y, high], r, r * 0.97, 26);
    pin('dark', x, y, high - 0.0002, high + 0.0001, r * 0.6);
  };
  const [w, h] = [W / 2 - 0.006, H / 2 - 0.006];
  for (const x of [-w, w]) for (const y of [-h, h]) {
    pin('gold', x, y, -0.0066 - SPACER, -0.0016, 0.0032, 6);
    p.bolt('metal', [x, y, 0], [0, 0, 1], 0.0052);
  }
  box('mask', [0, 0, -0.0008], [W, H, 0.0016]);
  // The processor under its shield, memory and flash beside it.
  box('tin', [-0.022, 0.058, 0.0016], [0.0265, 0.0265, 0.0032], 0.0006);
  chip(0.0035, 0.066, 0.0078, 0.0055, 4);
  chip(0.0035, 0.053, 0.0062, 0.0062, 6);
  // A Bluetooth module: its own little board, a shield and a printed aerial.
  box('module', [-0.058, 0.0285, 0.0005], [0.0135, 0.0215, 0.001]);
  box('tin', [-0.058, 0.0245, 0.002], [0.0112, 0.0122, 0.002], 0.0004);
  for (let i = 0; i < 6; i++) box('gold', [-0.0628 + i * 0.0019, 0.0353, 0.00106], [0.0005, 0.0045, 0.0002]);
  for (let i = 0; i < 5; i++) box('gold', [-0.06185 + i * 0.0019, 0.0353 + (i % 2 ? -0.002 : 0.002), 0.00106], [0.0019, 0.0005, 0.0002]);
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) box('gold', [-0.058 + k * 0.0067, 0.0194 + i * 0.0014, 0.0006], [0.0009, 0.0008, 0.0012]);
  // The plugs of the lights: 5 V, data and ground each.
  for (const { at } of LIGHTS) {
    box('white', [at, 0.0862, 0.0035], [0.0098, 0.0058, 0.007], 0.0005);
    box('dark', [at, 0.0862, 0.00715], [0.0074, 0.0034, 0.0006]);
  }
  // PoE: the jack, the transformer in its yellow tape, capacitors, chokes.
  box('tin', [0.047, 0.058, 0.0088], [0.0195, 0.0225, 0.0176], 0.0009);
  box('gloss', [0.047, 0.0575, 0.0177], [0.0135, 0.0135, 0.0007]);
  box('ledGreen', [0.0408, 0.0665, 0.0178], [0.0034, 0.0022, 0.0008]);
  box('ledAmber', [0.0532, 0.0665, 0.0178], [0.0034, 0.0022, 0.0008]);
  box('ferrite', [0.0235, 0.062, 0.0085], [0.0205, 0.0225, 0.006], 0.0012);
  box('tape', [0.0235, 0.062, 0.0085], [0.0178, 0.0165, 0.0142], 0.002);
  box('ferrite', [0.0235, 0.062, 0.0085], [0.0085, 0.0228, 0.0165], 0.0012);
  can(0.0225, 0.0375, 0.0052, 0.0155);
  can(0.0355, 0.0375, 0.0052, 0.0155);
  can(0.0495, 0.0355, 0.0064, 0.0135);
  for (const y of [0.036, 0.0225]) {
    box('ferrite', [0.066, y, 0.0036], [0.0108, 0.0108, 0.0072], 0.0018);
    box('tin', [0.066, y, 0.0004], [0.0125, 0.004, 0.0008]);
  }
  chip(0.066, 0.056, 0.0052, 0.0064, 4);
  chip(0.066, 0.068, 0.0052, 0.0064, 4);
  // The four chargers under one heat sink, a terminal of four poles for each rover: power and data.
  box('sink', [0.0008, -0.0315, 0.0042], [0.069, 0.0435, 0.0052]);
  for (let i = 0; i < 13; i++) box('sink', [-0.0312 + i * 0.00533, -0.0315, 0.0155], [0.0014, 0.0432, 0.0202]);
  for (let i = 0; i < 4; i++) {
    const x = -0.0485 + i * 0.0325;
    box('green', [x, -0.0812, 0.0058], [0.0152, 0.0125, 0.0116], 0.0007);
    box('green', [x, -0.0742, 0.004], [0.0152, 0.004, 0.008]);
    for (const k of POLES) {
      pin('metal', x + k, -0.0812, 0.0116, 0.012, 0.0015, 16);
      box('gloss', [x + k, -0.0812, 0.0121], [0.0024, 0.0005, 0.0002]);
      box('gloss', [x + k, -0.0876, 0.0052], [0.0027, 0.0008, 0.0046]);
    }
    box('white', [x - 0.0035, -0.0645, 0.0016], [0.0062, 0.0028, 0.0028]);
    box('black', [x + 0.0048, -0.0645, 0.0014], [0.0045, 0.0036, 0.0024]);
  }
  // USB, two rows of pins, two buttons, the status lights.
  box('tin', [-0.0725, 0.0025, 0.0055], [0.0145, 0.012, 0.0108], 0.0008);
  box('gloss', [-0.0798, 0.0025, 0.0055], [0.0006, 0.0098, 0.0082]);
  for (const x of [0.0625, 0.0685]) {
    box('black', [x, -0.0205, 0.0013], [0.00254, 0.01524, 0.0026]);
    for (let i = 0; i < 6; i++) box('gold', [x, -0.0205 + (i - 2.5) * 0.00254, 0.00425], [0.00064, 0.00064, 0.0085]);
  }
  for (const y of [-0.0185, -0.0315]) {
    box('tin', [-0.0635, y, 0.0012], [0.0062, 0.0062, 0.0024]);
    pin('black', -0.0635, y, 0, 0.0044, 0.0017);
  }
  (['ledCyan', 'ledGreen', 'ledGreen', 'white'] as const).forEach((look, i) => box(look, [-0.0675 + i * 0.0085, 0.0725, 0.0011], [0.0042, 0.0028, 0.0022]));
  // What stands thick on any board.
  const taken = [
    [-0.022, 0.058, 0.018, 0.018], [0.0035, 0.06, 0.009, 0.013], [-0.0595, 0.029, 0.014, 0.017], [-0.019, -0.0055, 0.0155, 0.0045], [0.0095, 0.084, 0.03, 0.009], [0.037, 0.055, 0.028, 0.029], [0.066, 0.045, 0.01, 0.034],
    [0.0008, -0.0315, 0.038, 0.026], [0, -0.075, 0.08, 0.018], [-0.07, 0, 0.012, 0.04], [0.0655, -0.0205, 0.008, 0.012],
  ];
  for (let i = 0; i < 90; i++) {
    const [x, y] = [(((i * 0.7548776662) % 1) - 0.5) * (W - 0.016), (((i * 0.5698402909) % 1) - 0.5) * (H - 0.03)];
    if (taken.some(([u, v, a, b]) => Math.abs(x - u) < a && Math.abs(y - v) < b)) continue;
    const [a, b] = i % 2 ? [0.0009, 0] : [0, 0.0009];
    box(i % 3 ? 'gloss' : 'tape', [x, y, 0.0005], [0.0016, 0.0016, 0.0009]);
    for (const k of [-1, 1]) box('tin', [x + k * a, y + k * b, 0.0005], [0.0008, 0.0012, 0.001]);
  }
  // The plug of the cable with its latch and boot.
  box('plug', [0.047, 0.0575, 0.0262], [0.0117, 0.0083, 0.0215], 0.0008);
  for (let i = 0; i < 8; i++) box('gold', [0.0434 + i * 0.00102, 0.0603, 0.0195], [0.0004, 0.003, 0.0062]);
  p.bar('jacket', [0.047, 0.0575, 0.0335], [0.047, 0.0575, 0.047], 0.0062, 0.0042, 24);
  p.build(looks, group);
};

const tube = (points: Spot[], r: number, steps: number) => new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal'), steps, r, 12);

// The holes of the drawing: the ceiling wires of the room, the line of light on the tower, the foot of the address.
const CEILING = [-0.07, 0.378];
const CROWN = [0.002, 0.427];
const TIES = [[-0.028, 0.3655, 0.0028, 0.014], [0.0295, 0.3985, 0.009, 0.0028], [-0.09, 0.3345, 0.0028, 0.008], [-0.133, 0.17, 0.008, 0.0028], [-0.133, 0.09, 0.008, 0.0028]];
// Three wires to each light: 5 V, data, ground.
const createLights = (add: (look: Look, geometry: TubeGeometry, inRoom?: boolean) => void) => {
  const top = AT.y + 0.0862;
  const out = AT.z - SPACER - 0.0016 - 0.0065;
  const run = (at: number, way: Spot[], across: (i: number) => [number, number], steps: number) => (['red', 'green', 'white'] as const).forEach((look, i) => {
    const [x, k] = [AT.x - at + (1 - i) * 0.0024, i - 1];
    add(look, tube([
      [x, top, out], [x, top + 0.003, out - 0.006], [x, top + 0.0125, out + 0.001],
      ...way.map(([a, b, c], n): Spot => [a + across(n)[0] * k * 0.0021, b + across(n)[1] * k * 0.0021, c]),
    ], 0.00095, steps));
  });
  const level = (): [number, number] => [0, 1];
  const [tower, entrance, room, window, address] = LIGHTS.map(({ at }) => at);
  run(tower, [[0.0585, 0.351, -0.264], [0.046, 0.381, -0.2628], [0.022, 0.408, -0.2628], [0.006, 0.4255, -0.2628], [CROWN[0], CROWN[1], -0.258], [CROWN[0], CROWN[1], -0.25]], (n) => (n < 3 ? [1, 0.4] : [0, 0.4]), 90);
  [entrance, room, window].forEach((at, i) => {
    const lift = (1 - i) * 0.0042;
    run(at, [[AT.x - at - 0.004, 0.3445 + lift, -0.266], [0.012 - i * 0.006, 0.3585 + lift, -0.2628], [-0.028, 0.3655 + lift, -0.2628], [-0.056, 0.3755 + lift * 0.7, -0.2628], [CEILING[0], CEILING[1] + lift * 0.4, -0.2585], [CEILING[0], CEILING[1] + lift * 0.4, -0.25]], level, 90);
  });
  // The address: along the wall to its foot, where the drawing has a channel.
  run(address, [[0, 0.3355, -0.27], [-0.03, 0.3365, -0.2628], [-0.1, 0.3335, -0.2628], [-0.127, 0.318, -0.2628], [-0.133, 0.282, -0.2628], [-0.133, 0.17, -0.2628], [-0.133, 0.09, -0.2628], [-0.134, 0.045, -0.268], [-0.15, 0.02, -0.31], [-0.172, 0.0168, -0.334], [-0.2, 0.0168, -0.335]],
    (n) => (n < 3 || n > 8 ? [0, 1] : [1, 0.3]), 170);
  // In the room they follow the corner of the ceiling: to the window, to the strip over the entrance and into the front block.
  const corner = -0.079;
  add('white', tube([[CEILING[0], 0.378, -0.249], [corner, 0.381, -0.235], [corner, 0.381, -0.14], [-0.092, 0.3795, -0.126], [-0.1455, 0.327, -0.125], [-0.147, 0.3, -0.125], [-0.147, 0.245, -0.125], [-0.16, 0.24, -0.125]], 0.002, 90), true);
  add('white', tube([[CEILING[0], 0.38, -0.249], [corner + 0.0045, 0.3835, -0.235], [corner + 0.0045, 0.3835, 0.26], [corner, 0.375, 0.271], [corner, 0.334, 0.272]], 0.002, 120), true);
  add('white', tube([[CEILING[0], 0.382, -0.249], [corner + 0.009, 0.3865, -0.235], [corner + 0.009, 0.3865, 0.25], [-0.09, 0.379, 0.268], [-0.105, 0.375, 0.28]], 0.002, 120), true);
};

export const createPower = async () => {
  const looks = createLooks();
  const group = new Group();
  // The wires under the ceiling: without the ceiling they would hang in the air.
  const room = new Group();
  group.add(room);
  const add = (look: Look, geometry: TubeGeometry, inRoom = false) => {
    const mesh = new Mesh(geometry, looks[look]);
    mesh.castShadow = mesh.receiveShadow = true;
    (inRoom ? room : group).add(mesh);
  };
  const board = new Group();
  parts(looks, board);
  const face = new Mesh(new PlaneGeometry(W - 0.0006, H - 0.0006).rotateX(-Math.PI / 2).translate(0, 0.00006, 0), await createFace());
  face.receiveShadow = true;
  board.add(face);
  // Its right is the left of the house, its top stays up, its face looks to the back.
  board.applyMatrix4(new Matrix4().makeBasis(new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)).setPosition(AT.x, AT.y, AT.z - SPACER - 0.0016));
  group.add(board);

  // The cable comes out of the ground beside the house, goes through the gland in the wall and up to the jack.
  const jack = [AT.x - 0.047, AT.y + 0.0575, AT.z - SPACER - 0.0016 - 0.046];
  add('jacket', tube([
    [jack[0], jack[1], jack[2]], [jack[0] - 0.004, jack[1] - 0.003, jack[2] - 0.02], [-0.034, 0.262, -0.3615], [-0.055, 0.205, -0.35], [-0.052, 0.12, -0.335], [-0.02, 0.074, -0.33],
    [0.06, 0.055, -0.334], [0.16, 0.058, -0.34], [0.25, 0.0655, -0.345], [0.285, 0.066, -0.345], [0.312, 0.0655, -0.345], [0.338, 0.05, -0.345], [0.346, 0.024, -0.345], [0.347, 0, -0.345],
  ], 0.0031, 160));
  // From the terminal of the first rover through the wall into the back of the dock.
  const foot = AT.y - H / 2;
  const x = AT.x + 0.0485;
  const z = AT.z - SPACER;
  (['red', 'green', 'white', 'black'] as const).forEach((look, k) => {
    const pole = x - POLES[k];
    const [dx, dy] = [(k % 2 ? 1 : -1) * 0.0014, (k > 1 ? 1 : -1) * 0.0014];
    add(look, tube([
      [pole, foot + 0.007, z - 0.0065], [pole, foot - 0.009, z - 0.009], [pole - 0.005, foot - 0.018 - (3 - k) * 0.002, z - 0.008],
      [AT.x + 0.026, foot - 0.0165 - (3 - k) * 0.0026, z - 0.001], [AT.x + 0.006 + dx, 0.102 + dy, z + 0.009], [AT.x + dx, 0.101 + dy, -0.25],
    ], 0.0013, 70));
  });
  createLights(add);
  const collar = new Parts<Look>();
  // The dock's hole lies under the plate of the board, so the plate has one too.
  collar.ring('black', [AT.x, 0.2652, 0.101], 0.0052, 0.0011);
  for (const [cx, cy, radius] of [[CEILING[0], CEILING[1], 0.0042], [CROWN[0], CROWN[1], 0.0028]]) collar.ring('black', [cx, 0.2602, cy], radius, 0.0009);
  // What holds the bundles to the wall.
  for (const [cx, cy, cw, ch] of TIES) collar.box('black', [cx, 0.2648, cy], [cw, 0.0096, ch], 0.0006);
  collar.bar('black', [0.347, 0.345, 0], [0.347, 0.345, 0.005], 0.0105, 0.0085, 28);
  collar.build(looks, group);
  return { group, room };
};
