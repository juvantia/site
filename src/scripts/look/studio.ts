// The studio the things are mirrored in. It never reaches a visitor: scripts/look/air.mjs works it out once, because the
// blurring takes a cold browser more than a second, and src/scripts/look/air.ts reads the result.
import { BackSide, BoxGeometry, Color, DataUtils, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, WebGLRenderer } from 'three';

// The room that the plastic mirrors: soft boxes over and beside the thing in the dark.
export const studio = (renderer: WebGLRenderer) => {
  const room = new Scene();
  const wall = new Mesh(new BoxGeometry(10, 10, 10), new MeshBasicMaterial({ color: 0x0b1212, side: BackSide }));
  room.add(wall);
  const panel = (color: number, level: number, [w, h, d]: number[], [x, y, z]: number[]) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(level) }));
    m.position.set(x, y, z);
    room.add(m);
  };
  panel(0xf4fbf8, 9, [4.6, 0.1, 3.4], [0, 4.6, 0.6]);
  panel(0xf4fbf8, 3.4, [3.4, 1.6, 0.1], [0.6, 1.6, 4.8]);
  panel(0x5dffb8, 1.5, [0.1, 2.6, 3.2], [-4.8, 1.5, -1.6]);
  panel(0x5fdcff, 1.5, [0.1, 2.6, 3.2], [4.8, 1.2, -1.6]);
  panel(0x24302e, 1, [9, 0.1, 9], [0, -4.6, 0]);
  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(room, 0.035, 0.1, 100, { size: 128 });
  maker.dispose();
  room.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return target;
};

// The finished light as plain numbers, red, green and blue of every pixel.
export const bake = () => {
  const renderer = new WebGLRenderer();
  const target = studio(renderer);
  const { width, height } = target;
  const halves = new Uint16Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, halves);
  const list: number[] = [];
  halves.forEach((half, i) => { if (i % 4 < 3) list.push(Number(DataUtils.fromHalfFloat(half).toFixed(4))); });
  renderer.dispose();
  return { width, height, list };
};
