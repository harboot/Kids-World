// Small numeric helpers shared by scenes, models and animation. Pure and allocation-free.

// Clamp to [min, max]; the defaults give the common unit interval.
export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

export const lerp = (a, b, t) => a + (b - a) * t;

// Smoothstep easing. The input is clamped, so progress that overshoots stays at 0 or 1.
export const smooth = t => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
