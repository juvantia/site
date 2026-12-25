// Which triangles of a drawing can be seen at all: it is looked at from many directions, each a depth map with the
// number of the nearest triangle. The rest never leaves the drawing, so a page does not carry the inside of a wall.
import { IcosahedronGeometry, Vector3 } from 'three';

export const directions = (detail = 2, keep = () => true) => {
  const sphere = new IcosahedronGeometry(1, detail).getAttribute('position');
  const ways = new Map();
  for (let i = 0; i < sphere.count; i++) {
    const way = new Vector3().fromBufferAttribute(sphere, i).normalize();
    ways.set(way.toArray().map((c) => c.toFixed(3)).join(), way);
  }
  return [...ways.values()].filter(keep);
};

// parts: { at: positions, index }. Returns how many pixels each triangle won, a list for every part.
export const visible = (parts, ways, step) => {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const { at } of parts) for (let i = 0; i < at.length; i++) {
    low[i % 3] = Math.min(low[i % 3], at[i]);
    high[i % 3] = Math.max(high[i % 3], at[i]);
  }
  const middle = low.map((a, c) => (a + high[c]) / 2);
  const size = Math.ceil(Math.hypot(...low.map((a, c) => high[c] - a)) / step) + 4;
  const depth = new Float32Array(size * size);
  const who = new Int32Array(size * size);
  const starts = [];
  let total = 0;
  for (const part of parts) {
    starts.push(total);
    total += part.index.length / 3;
  }
  const seen = new Uint32Array(total);
  for (const way of ways) {
    const u = new Vector3(0, 1, 0).cross(way);
    if (u.length() < 0.1) u.set(1, 0, 0);
    u.normalize();
    const v = way.clone().cross(u);
    depth.fill(-Infinity);
    who.fill(-1);
    parts.forEach((part, k) => {
      const count = part.at.length / 3;
      const q = new Float64Array(count * 3);
      for (let i = 0; i < count; i++) {
        const x = part.at[i * 3] - middle[0];
        const y = part.at[i * 3 + 1] - middle[1];
        const z = part.at[i * 3 + 2] - middle[2];
        q[i * 3] = (x * u.x + y * u.y + z * u.z) / step + size / 2;
        q[i * 3 + 1] = (x * v.x + y * v.y + z * v.z) / step + size / 2;
        q[i * 3 + 2] = x * way.x + y * way.y + z * way.z;
      }
      for (let t = 0; t < part.index.length; t += 3) {
        const a = part.index[t] * 3;
        const b = part.index[t + 1] * 3;
        const c = part.index[t + 2] * 3;
        const ax = q[a], ay = q[a + 1], bx = q[b], by = q[b + 1], cx = q[c], cy = q[c + 1];
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(area) < 1e-9) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
        const x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
        const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
        const y1 = Math.min(size - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5;
          const py = y + 0.5;
          const g = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
          const f = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area;
          if (f < 0 || g < 0 || f + g > 1) continue;
          const d = q[a + 2] + f * (q[b + 2] - q[a + 2]) + g * (q[c + 2] - q[a + 2]);
          const spot = y * size + x;
          if (d > depth[spot]) {
            depth[spot] = d;
            who[spot] = starts[k] + t / 3;
          }
        }
      }
    });
    for (const w of who) if (w >= 0) seen[w]++;
  }
  return parts.map((part, k) => seen.subarray(starts[k], starts[k] + part.index.length / 3));
};
