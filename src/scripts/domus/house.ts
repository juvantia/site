// VG DOMUS v3 from its drawing (scripts/domus): one mesh for every finish, in which each part can leave its place, and the light
// that was worked out for it beforehand: the open sky, the warm lamps, the status light round the entrance, the lines of
// light on the window and the tower. The street is at +z, the origin on the ground in the middle of the plot, metres.
import {
  BoxGeometry, BufferAttribute, Color, CustomBlending, DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshDepthMaterial,
  MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, RedFormat, RGBADepthPacking, RGBAFormat, ShaderChunk,
  ShaderMaterial, UnsignedByteType, Vector4, type BufferGeometry, type Material, type WebGLProgramParametersWithUniforms,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { unpack, type Packed } from '../look/unpack';
import drawing from './model/house.json';
import picture from './model/light.webp?url';

export const NAMES = drawing.names;
const { width, height, top } = drawing.light;

export const WARM = 0xffb877;
export const HOME = 0x00ff6a;
export const OUT = 0x00c8ff;

// The five kinds of light lie under each other in one grey picture.
const loadLight = async () => {
  const image = new Image();
  image.src = picture;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height * 5;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height * 5);
  const size = width * height;
  const first = new Uint8Array(size * 4);
  const last = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < 4; k++) first[i * 4 + k] = data[(k * size + i) * 4];
    last[i] = data[(4 * size + i) * 4];
  }
  return [new DataTexture(first, width, height, RGBAFormat, UnsignedByteType), new DataTexture(last, width, height, RedFormat, UnsignedByteType)].map((texture) => {
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    return texture;
  });
};

interface Shares { warm: number; status: number; lines: number }

export const createHouse = async () => {
  const [[first, last], shapes] = await Promise.all([loadLight(), unpack(drawing as unknown as Packed)]);
  // Where each part has gone, and how much of it is there.
  const parts = NAMES.map(() => new Vector4(0, 0, 0, 1));
  const light = {
    partAt: { value: parts },
    lightA: { value: first },
    lightB: { value: last },
    // 1 when the shell is off: the sky then falls into the room.
    opened: { value: 0 },
    // The same for the tower and its cover.
    lifted: { value: 0 },
    night: { value: 0 },
    warm: { value: new Color(WARM) },
    status: { value: new Color(HOME) },
    lines: { value: new Color() },
  };
  // The lines run from green at the street to cyan at the back.
  const [green, cyan] = [new Color(HOME), new Color(OUT)];

  const place = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, light);
    shader.vertexShader = `attribute vec3 extra;
uniform vec4 partAt[${NAMES.length}];
varying vec2 lightUv;
varying vec2 loose;
varying vec3 lies;
${shader.vertexShader.replace('#include <begin_vertex>', `vec4 gone = partAt[int(extra.z + .5)];
vec3 transformed = position + gone.xyz;
lies = position;
lightUv = (extra.xy / 32. + .5) / vec2(${width.toFixed(1)}, ${height.toFixed(1)});
loose = vec2(smoothstep(.0, .06, length(gone.xyz)), gone.w);`)}`;
    // A part that leaves goes grain by grain.
    shader.fragmentShader = `varying vec2 lightUv;
varying vec2 loose;
varying vec3 lies;
${shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (loose.y < .999 && loose.y <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;`)}`;
  };
  const moving = <M extends Material>(material: M, more?: (shader: WebGLProgramParametersWithUniforms) => void, key = '') => {
    material.onBeforeCompile = (shader) => {
      place(shader);
      more?.(shader);
    };
    material.customProgramCacheKey = () => `domus${key}`;
    return material;
  };
  const falls = `
uniform sampler2D lightA, lightB;
uniform float opened;
uniform vec3 warm, status, lines;
// x: the sky; the lamps in \`shine\`.
float fallen(vec2 at, float open, out vec3 shine) {
  vec4 a = texture2D(lightA, at);
  a *= a;
  float b = texture2D(lightB, at).r;
  shine = (warm * a.b + status * a.a) * (1. - open) + lines * b * b;
  return mix(a.r, a.g, open);
}`;
  // A face of the house: vinyl film or bare Formex in the light that was worked out for it.
  const sheet = (color: number, roughness: number, gloss = 0.05) => moving(new MeshStandardMaterial({ color, roughness }), (shader) => {
    shader.fragmentShader = `uniform float lifted, night;\n${falls}\n${shader.fragmentShader
      // The lamps for the rover do not count twice.
      .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )'))
      .replace('#include <aomap_fragment>', `
      vec3 shine;
      float sky = mix(fallen(lightUv, lies.z < -.2495 ? lifted : opened, shine), 1., loose.x);
      shine *= 1. - loose.x;
      // The walls would take the colour of the studio's side lamps: most of it is taken back. By night a little of the air stays.
      const vec3 grey = vec3(.2126, .7152, .0722);
      reflectedLight.indirectDiffuse = mix(vec3(dot(reflectedLight.indirectDiffuse, grey)), reflectedLight.indirectDiffuse, .35) * sky * (1. + 3. * night);
      reflectedLight.indirectSpecular = mix(vec3(dot(reflectedLight.indirectSpecular, grey)), reflectedLight.indirectSpecular, .35) * sky * sky;
      reflectedLight.directDiffuse *= smoothstep(.1, .62, sky);
      reflectedLight.directSpecular *= smoothstep(.2, .7, sky);
      // A satin film gives back a little of any light, however dark it is.
      totalEmissiveRadiance += shine * (diffuseColor.rgb + ${gloss.toFixed(2)});`)}`;
  }, `sheet${gloss}`);

  const depth = moving(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  const looks: Record<string, Material> = {
    film: sheet(0xdfe1dc, 0.42),
    frame: sheet(0x1a1d1f, 0.4),
    inner: sheet(0xf0efe9, 0.62),
    floor: sheet(0x363a3c, 0.6, 0.13),
    ramp: sheet(0x17191b, 0.5, 0.13),
    print: sheet(0x17191b, 0.5),
    station: sheet(0x7e858c, 0.5),
    funnel: sheet(0x3d6f9e, 0.42),
    tag: sheet(0xf1f2ee, 0.6),
    ink: sheet(0x08090a, 0.6),
    smoke: moving(new MeshStandardMaterial({ color: 0x0c1418, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.3 })),
    number: moving(new MeshBasicMaterial({ color: WARM, toneMapped: false })),
    line: moving(new MeshBasicMaterial({ toneMapped: false }), (shader) => {
      shader.uniforms.lineLevel = level.lines;
      shader.fragmentShader = `uniform float lineLevel;\n${shader.fragmentShader.replace('#include <color_fragment>', `
        float along = lies.y > .4 ? .5 - (lies.x - .05) / .12 : .5 - (lies.z - .005) / .3;
        diffuseColor.rgb = mix(vec3(${green.toArray()}), vec3(${cyan.toArray()}), clamp(along, 0., 1.)) * lineLevel;`)}`;
    }, 'line'),
    ring: moving(new MeshBasicMaterial({ toneMapped: false })),
  };
  const level = { lines: { value: 1 } };

  const root = new Group();
  const meshes = new Map<string, Mesh>();
  const add = (name: string, geometry: BufferGeometry) => {
    const mesh = new Mesh(geometry, looks[name]);
    const solid = !(mesh.material instanceof MeshBasicMaterial) && name !== 'smoke';
    mesh.castShadow = mesh.receiveShadow = solid;
    mesh.customDepthMaterial = depth;
    // The parts go further than the box round their drawing.
    mesh.frustumCulled = false;
    meshes.set(name, mesh);
    root.add(mesh);
  };
  for (const [name, geometry] of shapes) add(name, geometry);

  // The strip of the status light, seen in the gap under the frame of the entrance.
  const rim = [[-0.1465, 0.0125], [-0.1465, 0.2925], [-0.1075, 0.3315], [0.2075, 0.3315], [0.2465, 0.2925], [0.2465, 0.0125]];
  const strips = rim.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = rim[i];
    const long = Math.hypot(x1 - x0, y1 - y0);
    return new BoxGeometry(long, 0.0012, 0.0046).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0.3375);
  });
  const ring = mergeGeometries(strips);
  ring.deleteAttribute('uv');
  const who = NAMES.indexOf('door_spacer');
  ring.setAttribute('extra', new BufferAttribute(Float32Array.from({ length: ring.attributes.position.count * 3 }, (_, i) => (i % 3 === 2 ? who : 0)), 3));
  add('ring', ring);

  // The ground under it: its shadow, and the light that leaves the house.
  const { half, x, y, n } = drawing.ground;
  const ground = new Mesh(new PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2).translate(0, 0.0006, 0), new ShaderMaterial({
    uniforms: { ...light, shade: { value: 1 }, strength: { value: 1 } },
    vertexShader: `varying vec2 at;
    void main() {
      at = (vec2(${x.toFixed(1)}, ${y.toFixed(1)}) + .5 + (position.xz / ${(half * 2).toFixed(3)} + .5) * ${(n - 1).toFixed(1)}) / vec2(${width.toFixed(1)}, ${height.toFixed(1)});
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
    fragmentShader: `${falls}
    varying vec2 at;
    uniform float shade, strength;
    void main() {
      vec3 shine;
      float sky = fallen(at, opened, shine);
      // Nothing is left of either where the picture ends.
      vec2 rim = abs(at * vec2(${width.toFixed(1)}, ${height.toFixed(1)}) - vec2(${(x + n / 2).toFixed(1)}, ${(y + n / 2).toFixed(1)})) / ${(n / 2).toFixed(1)};
      float fade = 1. - smoothstep(.45, .96, length(rim));
      gl_FragColor = vec4(shine * strength * fade, 1.);
      #include <colorspace_fragment>
      gl_FragColor.a = (1. - sky) * .6 * shade * fade;
    }`,
    transparent: true, depthWrite: false, toneMapped: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  }));
  ground.renderOrder = -1;

  return {
    root,
    ground,
    parts,
    looks: looks as Record<string, MeshStandardMaterial>,
    // How strong the lamps shine and how much of that falls on the house, 0…1 each; the colour of the status goes from cyan to green as the rover comes home.
    set: (on: Shares, falls: Shares, home: number, dark: number, opened: number, lifted: number) => {
      light.opened.value = opened;
      light.lifted.value = lifted;
      light.night.value = dark;
      light.warm.value.set(WARM).multiplyScalar(on.warm * falls.warm * (1.5 + 0.2 * dark));
      const color = light.status.value.set(OUT).lerp(green, home);
      (looks.ring as MeshBasicMaterial).color.copy(color).multiplyScalar(0.06 + 0.94 * on.status);
      color.multiplyScalar(on.status * falls.status * (0.7 + 0.9 * dark));
      light.lines.value.copy(cyan).lerp(green, 0.45).multiplyScalar(on.lines * falls.lines * (0.5 + 1.1 * dark));
      level.lines.value = 0.07 + 0.93 * on.lines;
      (looks.number as MeshBasicMaterial).color.set(WARM).multiplyScalar(0.12 + 1.1 * on.warm);
      const { shade, strength } = (ground.material as ShaderMaterial).uniforms;
      shade.value = 1 - 0.4 * dark;
      strength.value = 0.22 + 0.78 * dark;
    },
  };
};
export type House = Awaited<ReturnType<typeof createHouse>>;
