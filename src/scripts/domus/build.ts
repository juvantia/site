// How the house comes apart and goes together again: for every part of the drawing the way it leaves and its turn in the
// assembly, after the list of steps in the README of the drawing.
import { ease } from '../look/spring';

type Way = [x: number, y: number, z: number];
const STEPS: [turn: number, RegExp, Way | ((left: number) => Way)][] = [
  // The walls of the room and of the tower, their joints.
  [0, /^wall_dock$/, [0, 0, -0.03]],
  [0.05, /^front_back$/, [0, 0, 0.08]],
  [0.1, /^wall_(left|right)$/, (s) => [s * 0.2, 0, 0]],
  [0.14, /^skirting/, (s) => [s * 0.07, 0.02, 0]],
  [0.14, /^bracket_/, [0, 0, -0.09]],
  [0.16, /^tower_wall/, (s) => [s * 0.13, 0, -0.12]],
  // The roofs.
  [0.24, /^clip_/, (s) => [s * 0.1, 0.1, 0]],
  [0.28, /^chamfer_hangar/, (s) => [s * 0.15, 0.17, 0]],
  [0.3, /^chamfer_tower/, (s) => [s * 0.11, 0.17, -0.12]],
  [0.36, /^roof_hangar$/, [0, 0.27, 0]],
  [0.38, /^roof_tower$/, [0, 0.24, -0.12]],
  // The front block and the entrance.
  [0.44, /^front_(side|chamfer)/, (s) => [s * 0.1, 0.02, 0.13]],
  [0.46, /^front_roof$/, [0, 0.12, 0.13]],
  [0.48, /^reveal_/, [0, 0, 0.13]],
  [0.52, /^facade$/, [0, 0, 0.18]],
  [0.56, /^door_spacer$/, [0, 0, 0.225]],
  [0.58, /^door_surround$/, [0, 0, 0.265]],
  [0.62, /^canopy_(plate|cheek)/, [0, 0.06, 0.31]],
  [0.65, /^(canopy_backer|opal_number)$/, [0, 0.06, 0.345]],
  [0.67, /^canopy_fascia$/, [0, 0.06, 0.38]],
  // The ribs, the plinth, the window.
  [0.7, /^rib_._leg/, (s) => [s * 0.3, 0, 0]],
  [0.73, /^rib_._head/, [0, 0.36, 0]],
  [0.75, /^plinth_/, [0.34, 0.03, 0]],
  [0.8, /^bay_(end|sill)/, [-0.28, 0, 0]],
  [0.82, /^bay_front$/, [-0.35, 0, 0]],
  [0.84, /^(pane|bay_retainer)$/, [-0.31, 0, 0]],
  [0.86, /^opal_bay$/, [-0.4, 0, 0]],
  [0.88, /^bay_roof$/, [-0.33, 0.12, 0]],
  // The tower.
  [0.9, /^fascia_(left|right)/, (s) => [s * 0.12, 0, 0.04]],
  [0.92, /^(fascia_crown|opal_crown)$/, [0, 0.33, 0]],
  [0.96, /^cover_block/, [0, 0, -0.18]],
  [1, /^cover$/, [0, 0, -0.3]],
];

export interface Move { way: Way; turn: number }
export const moveOf = (name: string): Move | null => {
  const step = STEPS.find(([, test]) => test.test(name));
  if (!step) return null;
  const [turn, , way] = step;
  const side = /left|_low_l|leg_l/.test(name) ? -1 : 1;
  return { turn, way: typeof way === 'function' ? way(side) : way };
};

// Seconds: everything flies apart, hangs there, goes together piece by piece, stands.
const APART = 1.5;
export const HOLD = 2.8;
const PIECE = 0.95;
const TOGETHER = 8.4;
export const ROUND = HOLD + TOGETHER + PIECE + 3.4;
// How far a part is from its place `t` seconds after the start, 0…1.
export const howFar = (turn: number, t: number) => (t < HOLD ? ease((t - 0.35 * (1 - turn)) / (APART - 0.35)) : 1 - ease((t - HOLD - turn * TOGETHER) / PIECE));
