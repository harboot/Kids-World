import { MathUtils } from '../../vendor/three.module.min.js';

const { clamp } = MathUtils;

export function createProceduralPose(rig, { pelvisLimits } = {}) {
  const channels = new Map(rig.spec.joints.map(joint => [joint.id, joint]));
  const pelvis = rig.joints.get('hips').position;
  const pelvisRest = channels.get('hips').position;

  return {
    rotate(id, x, y = 0, z = 0) {
      const channel = channels.get(id);
      if (!channel || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new Error(`Invalid humanoid rotation for "${id}".`);
      }
      const { rotation: rest, rotationLimits: limits } = channel;
      rig.joints.get(id).rotation.set(
        rest[0] + clamp(x, limits[0][0], limits[0][1]),
        rest[1] + clamp(y, limits[1][0], limits[1][1]),
        rest[2] + clamp(z, limits[2][0], limits[2][1]),
      );
    },
    offsetPelvis(y, z) {
      if (!pelvisLimits || !Number.isFinite(y) || !Number.isFinite(z)) {
        throw new Error('Procedural pelvis offsets require finite values and explicit limits.');
      }
      pelvis.y = pelvisRest[1] + clamp(y, pelvisLimits.y[0], pelvisLimits.y[1]);
      pelvis.z = pelvisRest[2] + clamp(z, pelvisLimits.z[0], pelvisLimits.z[1]);
    },
  };
}
