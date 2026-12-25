// JUVANTIA's phalera as Fabrica prints it (fabrica/docs/phalera-step.md): 40 x 40 x 6 mm, a black backing of 4 mm and 2 mm of
// the picture, flat on top. The socket of the cowl is 4 mm deep, so 2 mm stand out of the body. The picture is the registered one, 64 x 64 (C:\\Startup\\CJD\\Logo\\phalerae): a dot is the backing, g, w and b the filaments.
import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ROWS = [
  '............g...........gg..............gg..gg...g....g.........',
  '............g............g..............g...g...gg...g..........',
  '............gg............g............gg..gg...g...gg..........',
  '.............g............gg..........gg...g...gg...g...........',
  '.............g.............gg........gg...g....g...gg...........',
  '.............g..............g.......gg...gg...g....g............',
  '.............g...............gg...ggg....g...gg...gg............',
  '.............g................ggggg.....g....g....g.............',
  '.............g..............................gg....g.............',
  '............gg...........wwwwwwwwwwwwwwww...g.....g.............',
  '...........gg..............wwwwwwwwwwww.....g.....gg............',
  '..........gg.................wwwwwwww.......g.......bbbbbbb.....',
  '.........gg......ggggg.......gggggggg.......g.............bbb...',
  '........gg....gggg...gg......wwwwwwww.......g................bb.',
  'g......gg....gg.......gg.....wwwwwwww.......g.................bb',
  'ggg....g...gg...........gg...wwwwwwww.......gg.................b',
  '..gg...g...g.............ggg.gggggggg........g..................',
  '...g...g..gg.................wwwwwwww.........bb................',
  '....g..g..g..................wwwwwwww..........bbbb.............',
  'g...g..g..gg.................wwwwwwww............bbbbb..........',
  '.gg..g.gg..g.................gggggggg................bb.........',
  '..g..gg.g..g.................wwwwwwww.................bb........',
  '...g..g.gg..g................wwwwwwww..................b........',
  '...gg.gg.g..gg...............wwwwwwww..................bb.......',
  '....g..g..g..gg..............gggggggg...................bb......',
  '.....g.gg.gg...gg............wwwwwwww....................bb.....',
  '.....gg.gg.gg...gggg.........wwwwwwww.....................bbbbbb',
  '......g..g..g......ggg.......wwwwwwww..bbbbb....................',
  '......g..gg..g.......gg......ggggggbb.bb....bb..................',
  '......gg..g...gg.......gg....wwwwwwww........bb.................',
  '.......g..gg...gg.......g....wwwwwwww.........bb................',
  '.......g...g....gg.......g...wwwwwwww..........bb...............',
  '......gg...g......gg.....gg..ggbbbbbb...........b...............',
  '......g....gg......g.....gg..wwwwwwww............b...........bbb',
  '.....gg.....g.......g....gg..wwwwwwww............bb.......bbbb..',
  '...gg.......g.......g....gg..wwwwwwww.............bbbbbbbbb....b',
  '..gg.......gg.......g....g...bbbbbbbb................bb.......bb',
  '.gg.......gg........g....g...wwwwwwww........................bb.',
  'gg......gg..........g....b...wwwwwwww........................b..',
  'g......gg...........g...bb...wwwwwwww.......................bb..',
  'g.....gg............g...b....bbbbbbbb.......................bb..',
  '......g.............g...b....wwwwwwww.......................bb..',
  '.....gg.............g...b....wwwwwwww...........bbbb........b...',
  '.....g.............gb..bb....wwwwwwww......bbbbbbbbbbb.....bb...',
  '.....g.............b...b.....bbbbbbbb....bbbb.........bbbbbb....',
  '.....g............bb...b....wwwwwwwww.bbb...............bb......',
  '.....g............b....b....wwwwwwww..b.........................',
  '.....g............b....b....wwwwwwww.b..........................',
  '.....g............b....b...bbbbbbbb..b.........................b',
  '.....g...........bb....b..wwwwwwwww.b.......bbbb..............bb',
  '.....g............b......wwwwwwwww..b......b....b............b..',
  '.....g............b....wwwwwwwwww...b......b.....b.........bb...',
  '.....g............b..bbbbbbbbbb.....b......b.....bb.......bb...b',
  '.....g............b.wwwwwwwww....b..b......bb.....b......bb...b.',
  '.....g...........................b..bb......bb....b.....bb...bb.',
  '.....g.............b.....b.......b...b.......bb...bb...bb....b..',
  'gggggg.............b.....bb......b...b........bbb..bbbb......b..',
  '.ggg..............bb......b......b...bb.........bb...........bbb',
  '..................b.......b......b....b...........b............b',
  '.................bb........b...bb.....b...........b.............',
  '................bb..........bbbb......b...........b.............',
  '..............bb.....................bb...........b.............',
  '.............bb.....................bb............b.............',
  '............bb....................bbb.............bb............',
];

export type Filament = 'dark' | 'green' | 'white' | 'blue';
const FILAMENTS: Record<string, Filament> = { '.': 'dark', g: 'green', w: 'white', b: 'blue' };
const side = 0.04;
const thick = 0.006;
// The colours lie flush in the black; a hair keeps the two apart for the eye of the card.
const hair = 0.00004;

// It lies in the x, y plane and looks along +z, its back at z = 0. Neighbours of one colour in a row are one bar.
export const phaleraParts = (): [Filament, BufferGeometry][] => {
  const parts = new Map<Filament, BufferGeometry[]>([['dark', [new BoxGeometry(side, side, thick).translate(0, 0, thick / 2)]]]);
  const dot = side / ROWS.length;
  ROWS.forEach((row, y) => {
    for (const run of row.matchAll(/g+|w+|b+/g)) {
      const width = run[0].length * dot;
      const filament = FILAMENTS[run[0][0]];
      const bar = new BoxGeometry(width, dot, 0.0004).translate(run.index * dot + width / 2 - side / 2, side / 2 - (y + 0.5) * dot, thick + hair - 0.0002);
      if (!parts.has(filament)) parts.set(filament, []);
      parts.get(filament)!.push(bar);
    }
  });
  return [...parts].map(([filament, list]) => [filament, mergeGeometries(list)]);
};
