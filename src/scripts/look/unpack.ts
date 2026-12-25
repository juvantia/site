// Reads a model written by scripts/look/pack.mjs: one geometry for every name, in metres. The lists that come
// with every corner beside its place and normal stand in the attribute `extra`.
import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Packed {
  unit: number;
  head: (string | number)[][];
  data: string;
}

export const inflate = async (data: string): Promise<Uint8Array> => {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

export const unpack = async ({ unit, head, data }: Packed): Promise<Map<string, BufferGeometry>> => {
  const bytes = await inflate(data);
  const pieces = new Map<string, BufferGeometry[]>();
  let from = 0;
  for (const entry of head) {
    const [name, verts, tris, more = 0] = entry as [string, number, number, number?];
    const at = new Float32Array(verts * 3);
    const normal = new Float32Array(verts * 3);
    for (let c = 0; c < 3; c++) {
      let value = 0;
      for (let i = 0; i < verts; i++) {
        const code = bytes[from + c * 2 * verts + i] | (bytes[from + (c * 2 + 1) * verts + i] << 8);
        value = ((value + ((code >>> 1) ^ -(code & 1))) << 16) >> 16;
        at[i * 3 + c] = value / unit / 1000;
      }
    }
    for (let i = 0; i < verts; i++) {
      // The normal lies folded on an octahedron, a byte each way.
      let x = (bytes[from + 6 * verts + i] - 127) / 127;
      let y = (bytes[from + 7 * verts + i] - 127) / 127;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      const l = Math.hypot(x, y, z);
      normal.set([x / l, y / l, z / l], i * 3);
    }
    from += verts * 8;
    const extra = new Uint16Array(verts * more);
    for (let c = 0; c < more; c++) {
      let value = 0;
      for (let i = 0; i < verts; i++) {
        const code = bytes[from + c * 2 * verts + i] | (bytes[from + (c * 2 + 1) * verts + i] << 8);
        value = (value + ((code >>> 1) ^ -(code & 1))) & 0xffff;
        extra[i * more + c] = value;
      }
    }
    from += verts * more * 2;
    const index = verts > 65535 ? new Uint32Array(tris) : new Uint16Array(tris);
    let high = 0;
    for (let i = 0; i < tris; i++) {
      const back = bytes[from + i] | (bytes[from + tris + i] << 8);
      index[i] = high - back;
      if (!back) high++;
    }
    from += tris * 2;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(at, 3));
    geometry.setAttribute('normal', new BufferAttribute(normal, 3));
    if (more) geometry.setAttribute('extra', new BufferAttribute(extra, more));
    geometry.setIndex(new BufferAttribute(index, 1));
    pieces.set(name, [...(pieces.get(name) ?? []), geometry]);
  }
  return new Map([...pieces].map(([name, list]) => [name, list.length > 1 ? mergeGeometries(list) : list[0]]));
};
