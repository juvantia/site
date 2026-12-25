// Where one stands to look at the Domus and at each of its parts: 0 is in the street in front of the entrance, 270 on the side of
// the window, 180 behind the tower.
import type { MarkPlace, Pose } from '../look/subject';

export type PartId = 'whole' | 'entrance' | 'dock' | 'power' | 'window' | 'lights' | 'address' | 'build';

export const POSES: Record<PartId, Pose> = {
  whole: { turn: 326, down: 72, far: 1.98, at: [0, 0.185, 0], room: 1.35 },
  entrance: { turn: 24, down: 76, far: 2.2, at: [0.03, 0.165, 0.27], room: 1.3 },
  dock: { turn: 322, down: 58, far: 1.5, at: [-0.02, 0.13, -0.06], room: 1.25 },
  power: { turn: 170, down: 76, far: 1.25, at: [0.05, 0.215, -0.3], room: 1.2 },
  window: { turn: 284, down: 80, far: 1.02, at: [-0.15, 0.17, 0], room: 1.25 },
  lights: { turn: 316, down: 74, far: 2.05, at: [0, 0.185, 0], room: 1.35 },
  address: { turn: 338, down: 80, far: 0.95, at: [-0.2, 0.19, -0.3], room: 1 },
  build: { turn: 322, down: 66, far: 2.85, at: [0.02, 0.23, 0.05], room: 1.35 },
};

export const MARKS: Record<Exclude<PartId, 'whole'>, MarkPlace> = {
  entrance: { at: [0.215, 0.327, 0.351], way: [0, 0, 1], gone: ['dock', 'build'] },
  dock: { at: [0.05, 0.4, -0.02], way: [0, 1, 0], gone: ['dock', 'build'] },
  power: { at: [0.05, 0.25, -0.382], way: [0, 0, -1], gone: ['power', 'build'] },
  window: { at: [-0.205, 0.135, 0.005], way: [-1, 0, 0], gone: ['dock', 'build'] },
  lights: { at: [0.05, 0.427, -0.238], way: [0, 0.2, 0.98], gone: ['build'] },
  address: { at: [-0.24, 0.312, -0.335], way: [0, 0, 1], gone: ['build'] },
  build: { at: [0.276, 0.25, 0.02], way: [1, 0, 0], gone: ['dock', 'build'] },
};
