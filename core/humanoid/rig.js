import { Group } from '../../vendor/three.module.min.js';

function applyRestTransform(group, transform, order) {
  group.position.fromArray(transform.position);
  group.rotation.set(...transform.rotation, order);
}

export function createRig(spec) {
  const joints = new Map();
  const sockets = new Map();
  for (const joint of spec.joints) {
    const group = new Group();
    group.name = joint.id;
    applyRestTransform(group, joint, spec.coordinates.rotationOrder);
    if (joint.parent !== null) joints.get(joint.parent).add(group);
    joints.set(joint.id, group);
  }
  for (const socket of spec.sockets) {
    const group = new Group();
    group.name = socket.id;
    applyRestTransform(group, socket, spec.coordinates.rotationOrder);
    joints.get(socket.joint).add(group);
    sockets.set(socket.id, group);
  }
  return {
    spec,
    root: joints.get('root'),
    joints,
    sockets,
    reset() {
      for (const joint of spec.joints) applyRestTransform(joints.get(joint.id), joint, spec.coordinates.rotationOrder);
    },
  };
}
