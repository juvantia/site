// Where one stands to look at the rover and at each of its parts: 180 is in front of the nose, 270 on its left.
import type { MarkPlace, Pose } from '../look/subject';

export type PartId = 'whole' | 'camera' | 'headlights' | 'lights' | 'dock' | 'phalera' | 'tracks' | 'inside';

export const POSES: Record<PartId, Pose> = {
  whole: { turn: 212, down: 72, far: 0.77, at: [0, 0.079, 0], room: 1.3 },
  camera: { turn: 197, down: 79, far: 0.54, at: [0, 0.13, -0.1] },
  headlights: { turn: 166, down: 77, far: 0.68, at: [0, 0.105, -0.11] },
  // From the front right, where the beacon, the tube and the grille show; the eye then goes on to the tail lamps.
  lights: { turn: 140, down: 69, far: 0.82, at: [0, 0.085, 0.01], room: 1.3 },
  // From above, with the nose on the right and the opened dock on the left.
  dock: { turn: 268, down: 40, far: 0.5, at: [0, 0.09, -0.19], room: 1.25 },
  phalera: { turn: 254, down: 79, far: 0.62, at: [-0.09, 0.112, 0.012] },
  tracks: { turn: 292, down: 82, far: 0.76, at: [-0.05, 0.07, 0.01] },
  inside: { turn: 246, down: 39, far: 0.6, at: [0, 0.112, -0.024], room: 1.12 },
};

// The marks on the body; `lid` for those that rise with it.
export const MARKS: Record<Exclude<PartId, 'whole'>, MarkPlace & { lid?: boolean }> = {
  camera: { at: [0, 0.1398, -0.126], way: [0, 0, -1] },
  headlights: { at: [-0.0695, 0.119, -0.108], way: [0, 0, -1] },
  lights: { at: [0, 0.205, -0.0195], way: [0, 0.35, -0.94], lid: true },
  dock: { at: [0, 0.0955, -0.147], way: [0, 0, -1] },
  phalera: { at: [-0.111, 0.1135, -0.0014], way: [-1, 0, 0] },
  tracks: { at: [-0.127, 0.036, -0.1115], way: [-1, 0, 0] },
  inside: { at: [0.043, 0.174, -0.07], way: [0, 0.8, -0.6], lid: true },
};
