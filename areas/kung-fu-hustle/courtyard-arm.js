// Area-specific arm targeting for the bakery and barber choreography.
// Targets are placement-local, not a shared animation or accessory standard.
export function createCourtyardArm(THREE, placement, rig, side) {
  const shoulder = rig.joints.get(side+'Shoulder');
  const elbow = rig.joints.get(side+'Elbow');
  const wrist = rig.joints.get(side+'Wrist');
  const down = new THREE.Vector3(0,-1,0);
  const start = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3();
  const wristTarget = new THREE.Vector3();
  const segments = [shoulder, elbow].map((joint,i) => ({
    joint, length: i ? rig.spec.dimensions.forearmLength : rig.spec.dimensions.upperArmLength,
    meshes: joint.children.filter(child=>child.isMesh).map(mesh=>({
      mesh, y:mesh.position.y, sy:mesh.scale.y
    }))
  }));
  function aim(segment,a,b) {
    const {joint,length,meshes} = segment;
    start.copy(a); end.copy(b);
    placement.localToWorld(start); placement.localToWorld(end);
    // Solve direction in the parent's frame so joints keep a real hierarchy.
    joint.parent.worldToLocal(start); joint.parent.worldToLocal(end);
    direction.subVectors(end,start);
    const distance = direction.length();
    joint.position.copy(start);
    if(distance>1e-6) joint.quaternion.setFromUnitVectors(down,direction.multiplyScalar(1/distance));
    const stretch = distance/length;
    for(const {mesh,y,sy} of meshes){mesh.position.y=y*stretch;mesh.scale.y=sy*stretch;}
    joint.updateWorldMatrix(true,false);
  }
  return {
    set(a,b,c) {
      // Legacy target c represents the palm, not the wrist pivot.
      direction.subVectors(c,b);
      const length=direction.length();
      wristTarget.copy(c);
      if(length>1e-6) wristTarget.addScaledVector(direction,-Math.min(.045,length*.25)/length);
      aim(segments[0],a,b);
      aim(segments[1],b,wristTarget);
      start.copy(wristTarget);placement.localToWorld(start);wrist.parent.worldToLocal(start);
      wrist.position.copy(start);
      wrist.rotation.set(0,0,0);
      wrist.updateWorldMatrix(true,false);
    }
  };
}
