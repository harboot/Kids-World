import { MathUtils } from '../../vendor/three.module.min.js';

const { clamp } = MathUtils;
const fullTurn = 2 * Math.PI;

function clampAngle(angle, [min, max]) {
  const middle = (min + max) / 2;
  const equivalent = angle + fullTurn * Math.round((middle - angle) / fullTurn);
  return clamp(equivalent, min, max);
}

// The hip frame has +Y up, +Z forward, and both segments extend along -Y.
// Positive knee rotation folds the shin back.
export function createSagittalIK({
  upperLength, lowerLength,
  hipLimits = [-Math.PI, Math.PI],
  kneeLimits = [0, Math.PI],
  ankleLimits = [-Math.PI, Math.PI],
}) {
  if (!Number.isFinite(upperLength) || upperLength <= 0 || !Number.isFinite(lowerLength) || lowerLength <= 0) {
    throw new Error('Sagittal IK requires positive, finite segment lengths.');
  }
  for (const [min, max] of [hipLimits, kneeLimits, ankleLimits]) {
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
      throw new Error('Sagittal IK requires ordered, finite joint limits.');
    }
  }
  if (kneeLimits[0] < 0 || kneeLimits[1] > Math.PI) throw new Error('Sagittal IK requires a positive knee bend.');
  const scale = Math.max(upperLength, lowerLength);
  const upper = upperLength / scale, lower = lowerLength / scale;
  const nearest = Math.abs(upper - lower);
  const farthest = upper + lower;
  const squaredLengths = upper * upper + lower * lower;
  const twiceProduct = 2 * upper * lower;
  if (twiceProduct === 0) throw new Error('Sagittal IK segment lengths are too disproportionate.');

  return function solve(y, z, angles, footPitch = 0) {
    if (!Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(footPitch)) {
      throw new Error('Sagittal IK requires a finite target and foot pitch.');
    }
    const distance = clamp(Math.hypot(y / scale, z / scale), nearest, farthest);
    const knee = clamp(Math.acos(clamp((distance * distance - squaredLengths) / twiceProduct, -1, 1)),
      kneeLimits[0], kneeLimits[1]);
    const pointing = y === 0 && z === 0 ? 0 : Math.atan2(-z, -y);
    const bend = Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee));
    const hip = clampAngle(pointing - bend, hipLimits);
    angles[0] = hip;
    angles[1] = knee;
    angles[2] = clampAngle(footPitch - hip - knee, ankleLimits);
    return angles;
  };
}
