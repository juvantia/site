// A value that eases towards its goal without overshoot (critically damped).
export const spring = (value: number, time = 0.34) => {
  let speed = 0;
  const s = {
    value,
    goal: value,
    set: (v: number) => { s.value = s.goal = v; speed = 0; },
    step: (dt: number) => {
      const omega = 2 / time;
      const x = omega * dt;
      const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const gap = s.value - s.goal;
      const push = (speed + omega * gap) * dt;
      speed = (speed - omega * push) * decay;
      s.value = s.goal + (gap + push) * decay;
      return Math.abs(speed) + Math.abs(s.value - s.goal);
    },
  };
  return s;
};
export type Spring = ReturnType<typeof spring>;

export const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
