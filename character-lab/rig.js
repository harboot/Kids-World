import { Group } from '../vendor/three.module.min.js';

export function createRig(spec) {
  const joints = new Map();
  const sockets = new Map();
  for (const joint of spec.joints) {
    const group = new Group();
    group.name = joint.id;
    group.position.fromArray(joint.position);
    group.rotation.set(...joint.rotation, spec.coordinates.rotationOrder);
    if (joint.parent !== null) joints.get(joint.parent).add(group);
    joints.set(joint.id, group);
  }
  for (const socket of spec.sockets) {
    const group = new Group();
    group.name = socket.id;
    group.position.fromArray(socket.position);
    group.rotation.set(...socket.rotation, spec.coordinates.rotationOrder);
    joints.get(socket.joint).add(group);
    sockets.set(socket.id, group);
  }
  return { spec, root: joints.get('root'), joints, sockets };
}
