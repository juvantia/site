// What the stage shows: the thing itself, where one stands to look at its parts, and what moves in it. Each page that has a
// viewer brings one: robulus/subject.ts, domus/subject.ts. Metres; angles in degrees.
import type { Object3D, PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer } from 'three';
import type { Spring } from './spring';

// `turn` goes round the thing: 0 looks at its south side (+z), 90 at its right, 180 at the far side, 270 at its left. `down`
// counts from straight above.
export interface Pose {
  turn: number;
  down: number;
  far: number;
  at: [x: number, y: number, z: number];
  // How much wider than high the part is: a narrow window steps back for it.
  room?: number;
}
// A mark on the body: a place and the way its surface looks; `by` moves it with the piece it sits on, `gone` names the parts
// that take this piece away.
export interface MarkPlace {
  at: [number, number, number];
  way: [number, number, number];
  by?: Vector3;
  gone?: string[];
}

// How things stand at this frame.
export interface Moment {
  dt: number;
  // Seconds since the part was chosen, and the part.
  since: number;
  part: string;
  // How dark the studio is, and what is left of its air.
  dark: number;
  air: number;
  // Where the eye stands, in radians.
  turn: number;
}

export interface Subject {
  root: Object3D;
  // What lies on the ground and does not cast a shadow.
  ground: Object3D[];
  // The stage is made for a thing 0.4 m across: a bigger one is shown smaller.
  scale: number;
  // How much of the green and the cyan lamp behind it the thing takes: a big white one needs less.
  rims: number;
  poses: Record<string, Pose>;
  marks: Record<string, MarkPlace>;
  springs: Spring[];
  // Lamps that exist only in the dark: by day the programs of the materials know nothing of them.
  points?: Object3D;
  // The part is chosen; `calm` goes before it and takes everything back.
  show: (part: string, still: boolean) => void;
  calm: () => void;
  // One step of what moves by itself. True while something does.
  step: (moment: Moment, still: boolean) => boolean;
  draw: (moment: Moment) => void;
  // How the eye goes round in the dark, in degrees.
  sweep: (since: number) => number;
  // What comes only when a part is asked for.
  load?: (part: string, prepare: (what: Object3D) => Promise<unknown>) => Promise<unknown> | undefined;
}
export interface Studio {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  air: Texture;
}
export type CreateSubject = (studio: Studio) => Promise<Subject>;
