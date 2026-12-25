// One thread of the light of house.mjs: from every texel it looks at the sky and at the strips of light.
import { workerData } from 'node:worker_threads';
import { tracer } from './trace.mjs';

const { tree, spots, ways, sky, hits, lamps, lit, rays, count, k, threads, near } = workerData;
const trace = tracer(tree);
const out = [0, 0, 0, 0];
// The same evenly spread points for all, turned by another angle on every texel.
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = k; i < count; i += threads) {
  const [x, y, z] = spots.subarray(i * 3, i * 3 + 3);
  const [nx, ny, nz] = ways.subarray(i * 3, i * 3 + 3);
  const [ox, oy, oz] = [x + nx * 0.3, y + ny * 0.3, z + nz * 0.3];
  const s = nz >= 0 ? 1 : -1;
  const a = -1 / (s + nz);
  const b = nx * ny * a;
  const [tx, ty, tz] = [1 + s * nx * nx * a, s * b, -s * nx];
  const [ux, uy, uz] = [b, s + ny * ny * a, -ny];
  const turn = ((i * 0.754877666) % 1) * Math.PI * 2;
  let open = 0;
  let reach = 0;
  for (let r = 0; r < rays; r++) {
    // Even over the cosine, so every ray weighs the same.
    const q = (r + 0.5) / rays;
    const sin = Math.sqrt(q);
    const cos = Math.sqrt(1 - q);
    const p = r * golden + turn;
    const [c, d] = [Math.cos(p) * sin, Math.sin(p) * sin];
    const dx = c * tx + d * ux + cos * nx;
    const dy = c * ty + d * uy + cos * ny;
    const dz = c * tz + d * uz + cos * nz;
    let h = -1;
    if (trace(ox, oy, oz, dx, dy, dz, 4000, out)) {
      reach += out[0];
      h = (out[1] << 16) | (Math.round(out[2] * 255) << 8) | Math.round(out[3] * 255);
    } else if (dy < 0) {
      // The ground: dark close by, as good as the open sky further off.
      const far = -oy / dy;
      open += Math.min(1, far / near);
    } else open++;
    hits[i * rays + r] = h;
  }
  sky[i] = open / rays;
  // Where two sheets are glued together no lamp shines.
  if (!lamps || (!open && reach < rays * 4)) continue;
  for (let l = 0; l < lamps.length; l += 9) {
    // A point of a strip: place, the way it shines (nothing: all round), its share, its channel.
    const dx = lamps[l] - ox, dy = lamps[l + 1] - oy, dz = lamps[l + 2] - oz;
    const d2 = dx * dx + dy * dy + dz * dz;
    const far = Math.sqrt(d2);
    const cos = (dx * nx + dy * ny + dz * nz) / far;
    if (cos <= 0) continue;
    const [wx, wy, wz] = [lamps[l + 3], lamps[l + 4], lamps[l + 5]];
    const shine = wx || wy || wz ? -(dx * wx + dy * wy + dz * wz) / far : 0.5;
    if (shine <= 0) continue;
    if (trace(ox, oy, oz, dx / far, dy / far, dz / far, far - 0.4, out)) continue;
    // No strip is a point: its light does not grow without end close by.
    lit[i * 3 + lamps[l + 7]] += (cos * shine * lamps[l + 6]) / (d2 + 60);
  }
}
