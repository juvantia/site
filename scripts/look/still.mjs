// The still picture of a page with a viewer: the first frame of the same scene, on nothing, so the turning thing takes its
// place without a jump. Run it after any change of the model, the light or the first pose, with `astro dev` running:
//   CHROME_PATH=… node scripts/look/still.mjs http://127.0.0.1:4331 robulus robulus-ls03
//   CHROME_PATH=… node scripts/look/still.mjs http://127.0.0.1:4331 domus domus-vg
// The browser's driver is taken from ../3dpark (playwright-core). A changed picture needs a new version in its address.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [, , site, name, file] = process.argv;
const { chromium } = createRequire(new URL('../../../3dpark/package.json', import.meta.url))('playwright-core');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 700 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
page.on('pageerror', (error) => console.error(error.message));
await page.goto(`${site}/${name}`);
const picture = await page.evaluate(async (subject) => {
  const [{ createStage }, { createSubject }] = await Promise.all([import('/src/scripts/look/stage.ts'), import(`/src/scripts/${subject}/subject.ts`)]);
  const canvas = document.createElement('canvas');
  const stage = await createStage(canvas, window.matchMedia('(prefers-reduced-motion: reduce)'), createSubject);
  stage.resize({ width: 600, height: 480, left: 0, bottom: 0 });
  stage.rest();
  return canvas.toDataURL('image/webp', 0.86);
}, name);
await browser.close();
writeFileSync(new URL(`../../public/images/${file}.webp`, import.meta.url), Buffer.from(picture.split(',')[1], 'base64'));
