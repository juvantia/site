// A model in a few hundred kilobytes: positions in whole units, normals folded onto an octahedron, everything as small
// differences, byte by byte, deflated. src/scripts/look/unpack.ts reads it back.
import { deflateRawSync } from 'node:zlib';

const fold = (x, y, z) => {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let a = x / l;
  let b = y / l;
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
  return [Math.round(a * 127) + 127, Math.round(b * 127) + 127];
};
const zigzag = (n) => ((n << 1) ^ (n >> 31)) & 0xffff;

// groups: { name, pieces: [{ at, normal, index, keep, extra }] }; `unit` is how many steps one millimetre has. `extra` is any
// number of lists with one whole number (16 bits) for every corner.
export const pack = (groups, unit) => {
  const head = [];
  const body = [];
  for (const { name, pieces } of groups) {
    let map = new Map();
    let verts = [];
    let tris = [];
    const flush = () => {
      if (!tris.length) return;
      const more = verts[0].length - 5;
      const planes = Array.from({ length: 8 + more * 2 }, () => []);
      const last = [0, 0, 0, ...Array(more).fill(0)];
      for (const [x, y, z, a, b, ...extra] of verts) {
        [x, y, z].forEach((c, i) => {
          const d = zigzag(((c - last[i]) << 16) >> 16);
          last[i] = c;
          planes[i * 2].push(d & 255);
          planes[i * 2 + 1].push(d >> 8);
        });
        planes[6].push(a);
        planes[7].push(b);
        extra.forEach((c, i) => {
          const d = zigzag(((c - last[i + 3]) << 16) >> 16);
          last[i + 3] = c;
          planes[8 + i * 2].push(d & 255);
          planes[9 + i * 2].push(d >> 8);
        });
      }
      // A vertex that comes for the first time is 0, an old one is how far back it lies.
      const near = [];
      const far = [];
      let high = 0;
      for (const i of tris) {
        near.push((high - i) & 255);
        far.push((high - i) >> 8);
        if (i === high) high++;
      }
      head.push(more ? [name, verts.length, tris.length, more] : [name, verts.length, tris.length]);
      body.push(...planes.map((plane) => Buffer.from(plane)), Buffer.from(near), Buffer.from(far));
      map = new Map();
      verts = [];
      tris = [];
    };
    for (const { at, normal, index, keep, extra = [] } of pieces) for (let t = 0; t < index.length; t += 3) {
      if (keep && !keep[t / 3]) continue;
      if (verts.length > 65000) flush();
      const corners = [0, 1, 2].map((i) => {
        const j = index[t + i] * 3;
        return [0, 1, 2].map((c) => Math.round(at[j + c] * unit)).concat(fold(normal[j], normal[j + 1], normal[j + 2]), extra.map((one) => one[index[t + i]]));
      });
      const [p, q, r] = corners.map((corner) => corner.slice(0, 3).join());
      if (p === q || q === r || r === p) continue;
      for (const corner of corners) {
        const key = corner.join();
        if (!map.has(key)) {
          map.set(key, verts.length);
          verts.push(corner);
        }
        tris.push(map.get(key));
      }
    }
    flush();
  }
  const raw = Buffer.concat(body);
  const data = deflateRawSync(raw, { level: 9 });
  const count = head.reduce((sum, [, , n]) => sum + n / 3, 0);
  console.log(count, 'triangles', raw.length, 'bytes', data.length, 'deflated');
  return { unit, head, data: data.toString('base64') };
};
