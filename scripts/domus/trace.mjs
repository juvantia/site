// Rays through a drawing: a tree of boxes over its triangles, shared between threads.
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

const share = (list, Kind) => {
  const out = new Kind(new SharedArrayBuffer(list.length * Kind.BYTES_PER_ELEMENT));
  out.set(list);
  return out;
};

// tri: nine numbers a triangle; `tag` gives each triangle a number that comes back with a hit.
export const grow = (tri, tag) => {
  const count = tri.length / 9;
  const middle = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) for (let c = 0; c < 3; c++) middle[t * 3 + c] = (tri[t * 9 + c] + tri[t * 9 + 3 + c] + tri[t * 9 + 6 + c]) / 3;
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  const boxes = [];
  const links = [];
  const build = (from, to) => {
    const id = links.length / 2;
    links.push(0, 0);
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) for (let k = 0; k < 9; k++) {
      const v = tri[order[i] * 9 + k];
      box[k % 3] = Math.min(box[k % 3], v);
      box[(k % 3) + 3] = Math.max(box[(k % 3) + 3], v);
    }
    boxes.push(...box);
    if (to - from <= 4) {
      links[id * 2] = -from - 1;
      links[id * 2 + 1] = to - from;
      return id;
    }
    const size = [0, 1, 2].map((c) => box[c + 3] - box[c]);
    const axis = size.indexOf(Math.max(...size));
    order.subarray(from, to).sort((a, b) => middle[a * 3 + axis] - middle[b * 3 + axis]);
    const half = (from + to) >> 1;
    links[id * 2] = build(from, half);
    links[id * 2 + 1] = build(half, to);
    return id;
  };
  build(0, count);
  const sorted = new Float32Array(count * 9);
  const tags = new Int32Array(count);
  order.forEach((t, i) => {
    sorted.set(tri.subarray(t * 9, t * 9 + 9), i * 9);
    tags[i] = tag[t];
  });
  return { boxes: share(boxes, Float32Array), links: share(links, Int32Array), tri: share(sorted, Float32Array), tags: share(tags, Int32Array) };
};

// The nearest hit along a ray that is shorter than `far`: [distance, triangle, u, v] in `out`, or false.
export const tracer = ({ boxes, links, tri }) => {
  const stack = new Int32Array(64);
  return (ox, oy, oz, dx, dy, dz, far, out) => {
    const [ix, iy, iz] = [1 / dx, 1 / dy, 1 / dz];
    let top = 1;
    let hit = false;
    stack[0] = 0;
    while (top) {
      const n = stack[--top];
      const b = n * 6;
      const x0 = (boxes[b] - ox) * ix, x1 = (boxes[b + 3] - ox) * ix;
      const y0 = (boxes[b + 1] - oy) * iy, y1 = (boxes[b + 4] - oy) * iy;
      const z0 = (boxes[b + 2] - oz) * iz, z1 = (boxes[b + 5] - oz) * iz;
      const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
      if (near > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), far)) continue;
      const a = links[n * 2];
      if (a >= 0) {
        // The nearer half first: the other one is then often behind the hit.
        const other = links[n * 2 + 1];
        const c = ((boxes[a * 6] + boxes[a * 6 + 3] - boxes[other * 6] - boxes[other * 6 + 3]) * dx
          + (boxes[a * 6 + 1] + boxes[a * 6 + 4] - boxes[other * 6 + 1] - boxes[other * 6 + 4]) * dy
          + (boxes[a * 6 + 2] + boxes[a * 6 + 5] - boxes[other * 6 + 2] - boxes[other * 6 + 5]) * dz);
        stack[top++] = c > 0 ? a : other;
        stack[top++] = c > 0 ? other : a;
        continue;
      }
      for (let t = -a - 1, end = t + links[n * 2 + 1]; t < end; t++) {
        const i = t * 9;
        const e1x = tri[i + 3] - tri[i], e1y = tri[i + 4] - tri[i + 1], e1z = tri[i + 5] - tri[i + 2];
        const e2x = tri[i + 6] - tri[i], e2y = tri[i + 7] - tri[i + 1], e2z = tri[i + 8] - tri[i + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-9) continue;
        const inv = 1 / det;
        const sx = ox - tri[i], sy = oy - tri[i + 1], sz = oz - tri[i + 2];
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const d = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (d > 1e-4 && d < far) {
          far = d;
          hit = true;
          out[0] = d;
          out[1] = t;
          out[2] = u;
          out[3] = v;
        }
      }
    }
    return hit;
  };
};

// The same job for every part of a range, on all the cores but two.
export const spread = (file, data, count) => {
  const threads = Math.max(1, Math.min(12, availableParallelism() - 2));
  return Promise.all(Array.from({ length: threads }, (_, k) => new Promise((resolve, reject) => {
    const worker = new Worker(file, { workerData: { ...data, count, k, threads } });
    worker.on('error', reject);
    worker.on('exit', resolve);
  })));
};
export const shared = (length, Kind) => new Kind(new SharedArrayBuffer(length * Kind.BYTES_PER_ELEMENT));
