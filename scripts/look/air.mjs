// The light of the studio round the things (src/scripts/look/studio.ts), blurred for every roughness as three.js does it,
// as bytes for src/scripts/look/air.ts. Run it after a change of the studio, with `astro dev` running:
//   CHROME_PATH=… node scripts/look/air.mjs http://127.0.0.1:4331
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateRawSync } from 'node:zlib';

const { chromium } = createRequire(new URL('../../../3dpark/package.json', import.meta.url))('playwright-core');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
const page = await browser.newPage({ reducedMotion: 'reduce' });
await page.goto(`${process.argv[2]}/robulus`);
const { width, height, list } = await page.evaluate(async () => {
  const { bake } = await import('/src/scripts/look/studio.ts');
  return bake();
});
await browser.close();
const top = Math.max(...Array.from({ length: Math.ceil(list.length / 1e4) }, (_, i) => Math.max(...list.slice(i * 1e4, (i + 1) * 1e4))));
const bytes = Buffer.alloc(width * height * 3);
for (let c = 0; c < 3; c++) {
  let last = 0;
  for (let i = 0; i < width * height; i++) {
    const value = Math.round(Math.sqrt(Math.max(0, list[i * 3 + c]) / top) * 255);
    bytes[c * width * height + i] = (value - last) & 255;
    last = value;
  }
}
const data = deflateRawSync(bytes, { level: 9 });
console.log(width, height, 'top', top, data.length, 'bytes');
writeFileSync(new URL('../../src/scripts/look/model/air.json', import.meta.url), `${JSON.stringify({ width, height, top, data: data.toString('base64') })}\n`);
