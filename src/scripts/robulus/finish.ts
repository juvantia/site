// What the rover is made of. The printed parts are PETG: a glossy plastic laid down in layers of 0.4 mm, whose beads catch
// the light where the screen can draw them and leave a satin sheen where it cannot (from 3dpark/src/petg.ts).
import { MeshBasicMaterial, MeshStandardMaterial } from 'three';

const layer = 0.0004;
const line = 0.00045;

const petg = (color: number, roughness = 0.42) => {
  const material = new MeshStandardMaterial({ color, roughness });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 printAt, printNormal, printAxis, printSkin;\n${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      printAt = position;
      printNormal = objectNormal;
      printAxis = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz);
      printSkin = normalize((modelViewMatrix * vec4(.7071, 0., .7071, 0.)).xyz);`,
    )}`;
    shader.fragmentShader = `varying vec3 printAt, printNormal, printAxis, printSkin;\n${shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      {
        // Every bead bulges: its face turns down at its foot and up at its top, a groove lies between two beads.
        float along = printAt.y / ${layer};
        float wall = smoothstep(.15, .6, 1. - abs(normalize(printNormal).y));
        float seen = 1. - smoothstep(.22, .5, fwidth(along));
        float f = fract(along);
        normal = normalize(normal + (printAxis - normal * dot(normal, printAxis)) * (f * 2. - 1.) * .4 * wall * seen);
        float groove = smoothstep(0., .2, f) * smoothstep(1., .8, f);
        diffuseColor.rgb *= 1. - (1. - groove) * .16 * wall * seen;
        // Too fine to draw, the beads still spread the highlight.
        roughnessFactor = min(1., roughnessFactor + .13 * wall * (1. - seen));
        // The top skin is laid at 45 degrees.
        float run = dot(printAt, vec3(.7071, 0., .7071)) / ${line};
        float top = (1. - wall) * (1. - smoothstep(.3, .65, fwidth(run)));
        normal = normalize(normal + (printSkin - normal * dot(normal, printSkin)) * (fract(run) * 2. - 1.) * .18 * top);
      }`,
    )}`;
  };
  material.customProgramCacheKey = () => 'petg';
  return material;
};

// The addressable lights: a colour for each diode, green to cyan to violet and back, moving with the time. `night` is how
// dark the scene is; by day they only show that they are on.
export const leds = { time: { value: 0 }, night: { value: 0 }, beacon: { value: 1 }, grille: { value: 1 } };
const PALETTE = [[0, 1, 0.246], [0, 0.658, 1], [0.2, 0.07, 1], [0, 0.658, 1]];
export const ledColor = (t: number): [number, number, number] => {
  const at = (t - Math.floor(t)) * 4;
  const [a, b] = [PALETTE[Math.floor(at)], PALETTE[(Math.floor(at) + 1) % 4]];
  const k = at % 1;
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as [number, number, number];
};
const LED = `
uniform float ledTime, ledNight, ledLevel;
varying vec3 ledAt;
vec3 ledColor(float t) {
  float at = fract(t) * 4.;
  vec3 g = vec3(${PALETTE[0]}), c = vec3(${PALETTE[1]}), v = vec3(${PALETTE[2]});
  return at < 1. ? mix(g, c, at) : at < 2. ? mix(c, v, at - 1.) : at < 3. ? mix(v, c, at - 2.) : mix(c, g, at - 3.);
}`;
const addressable = <M extends MeshStandardMaterial | MeshBasicMaterial>(material: M, name: 'beacon' | 'grille', chunk: string, code: string): M => {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { ledTime: leds.time, ledNight: leds.night, ledLevel: leds[name] });
    shader.vertexShader = `varying vec3 ledAt;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nledAt = position;')}`;
    shader.fragmentShader = `${LED}\n${shader.fragmentShader.replace(chunk, `${chunk}\n${code}`)}`;
  };
  material.customProgramCacheKey = () => name;
  return material;
};
// The middle of the beacon's ring, metres ahead of the middle of the rover.
export const BEACON = { ahead: -0.0189, height: 0.2026, speed: 1.9 };

const plain = (color: number, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const light = (color: number) => new MeshBasicMaterial({ color, toneMapped: false });

export const createLooks = () => ({
  // The body, in the lead's colours of LS03_Vanguard_R14.
  black: petg(0x1b1d1f, 0.46),
  lime: petg(0xa7ea21),
  white: petg(0xeef0ec),
  tray: petg(0x393f46, 0.5),
  camera: petg(0xff5c17),
  tube: light(0x9ffff2),
  tail: light(0xff3723),
  // The ring of the beacon is a lit diffuser, brighter where the lamps of the scene fall on it.
  // At night its 16 diodes run round.
  state: addressable(
    new MeshStandardMaterial({ color: 0x17b89c, roughness: 0.35, emissive: 0x18e0be, emissiveIntensity: 0.62 }), 'beacon',
    '#include <emissivemap_fragment>', `{
      float a = atan(ledAt.z + ${BEACON.ahead.toFixed(4)}, ledAt.x);
      float run = pow(.5 + .5 * cos(a - ledTime * ${BEACON.speed.toFixed(2)}), 2.);
      vec3 lit = ledColor(a / 6.28318 + ledTime * .07) * (.3 + 1.1 * run) * (.86 + .14 * cos(a * 16.));
      totalEmissiveRadiance = mix(totalEmissiveRadiance, lit * ledLevel, ledNight);
      diffuseColor.rgb *= 1. - .85 * ledNight;
    }`,
  ),
  // The strip behind the grille of the right cowl.
  grille: addressable(new MeshBasicMaterial({ toneMapped: false }), 'grille', '#include <color_fragment>', `{
      float run = .5 + .5 * cos(ledAt.z * 52. - ledTime * 2.4);
      float dot16 = .78 + .22 * cos(ledAt.z * 1047.);
      diffuseColor.rgb = ledColor(ledAt.z * 4.2 + ledTime * .07) * mix(.42, (.45 + .55 * run) * dot16, ledNight) * ledLevel;
    }`),
  glow: light(0x2f7dff),
  // The chassis and what is bought.
  rubber: plain(0x1b1c1e, 0.88),
  wheel: plain(0x68707f, 0.55, 0.05),
  metal: plain(0xaab0b3, 0.4, 0.75),
  motor: plain(0x8b9194, 0.42, 0.7),
  glass: plain(0x0a1216, 0.07, 0.55),
  lamp: new MeshStandardMaterial({ color: 0x8f8a7c, roughness: 0.14, emissive: 0xfff0d2, emissiveIntensity: 0.5 }),
  // The board and its parts.
  board: plain(0x0d2a1d, 0.6),
  dark: plain(0x151718, 0.5),
  ceramic: plain(0x6e4a37, 0.6),
  tin: plain(0xc9c8c0, 0.34, 0.75),
  gold: plain(0xf0cb74, 0.34, 0.6),
  module: plain(0x1a3a72, 0.5),
  terminal: plain(0x4fae6c, 0.5),
  battery: plain(0xe8b83c, 0.5),
  // The battery and its wires.
  cell: plain(0x2a6fae, 0.32),
  red: plain(0xb32a22, 0.5),
  // The dock: two printed plastics of the drawing, the springs and the panel it hangs on.
  frame: petg(0x7e858c, 0.5),
  funnel: petg(0x3d6f9e),
  spring: plain(0xc9a227, 0.35, 0.7),
  formex: plain(0xc4cac8, 0.82),
  // The filaments of the phalera.
  green: plain(0x00a850, 0.45),
  blue: plain(0x00a0f0, 0.45),
});
export type Looks = ReturnType<typeof createLooks>;
export type Finish = keyof Looks;
