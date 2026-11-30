import canonical from '../../character-lab/humanoid.json' with { type: 'json' };

function applyTransforms(transforms, overrides) {
  const byId = new Map(transforms.map(transform => [transform.id, transform]));
  for (const [id, override] of Object.entries(overrides)) {
    if (!byId.has(id)) throw new Error(`Unknown humanoid transform "${id}".`);
    for (const [key, value] of Object.entries(override)) {
      if (!['position', 'rotation'].includes(key) || !Array.isArray(value) ||
          value.length !== 3 || !value.every(Number.isFinite)) {
        throw new Error(`Invalid humanoid transform ${id}.${key}.`);
      }
      byId.get(id)[key] = [...value];
    }
  }
}

export function createHumanoidProfile({ id, restPose, dimensions = {}, joints = {}, sockets = {} } = {}) {
  const profile = structuredClone(canonical);
  if (id !== undefined) profile.id = id;
  if (restPose !== undefined) profile.restPose = restPose;
  for (const [key, value] of Object.entries(dimensions)) {
    if (!Object.hasOwn(profile.dimensions, key) || !Number.isFinite(value) || value <= 0) {
      throw new Error(`Invalid humanoid dimension "${key}".`);
    }
    profile.dimensions[key] = value;
  }
  const { height, shoulderWidth, hipWidth, upperArmLength, forearmLength, thighLength, shinLength, footLength } = profile.dimensions;
  const heightScale = height / canonical.dimensions.height;
  for (const joint of profile.joints) {
    const [x, y, z] = joint.position;
    joint.position = [x * heightScale, y * heightScale, z * heightScale];
    const side = joint.id.startsWith('left') ? 1 : -1;
    if (joint.id.endsWith('Shoulder')) joint.position[0] = side * shoulderWidth / 2;
    if (joint.id.endsWith('Hip')) joint.position[0] = side * hipWidth / 2;
    if (joint.id.endsWith('Elbow')) joint.position[1] = -upperArmLength;
    if (joint.id.endsWith('Wrist')) joint.position[1] = -forearmLength;
    if (joint.id.endsWith('Knee')) joint.position[1] = -thighLength;
    if (joint.id.endsWith('Ankle')) joint.position[1] = -shinLength;
  }
  for (const socket of profile.sockets) {
    const [x, y, z] = socket.position;
    const depthScale = socket.id.endsWith('Foot') ? footLength / canonical.dimensions.footLength : heightScale;
    socket.position = [x * heightScale, y * heightScale, z * depthScale];
  }
  applyTransforms(profile.joints, joints);
  applyTransforms(profile.sockets, sockets);
  return profile;
}
