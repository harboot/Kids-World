// Area-specific arm targeting for the bakery and barber choreography.
// Targets are placement-local, not a shared animation or accessory standard.
export function createCourtyardArm(THREE, placement, rig, side) {
  const shoulder = rig.joints.get(side+'Shoulder');
  const elbow = rig.joints.get(side+'Elbow');
  const wrist = rig.joints.get(side+'Wrist');
  const down = new THREE.Vector3(0,-1,0);
  const start = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3();
  const wristTarget = new THREE.Vector3();
  const worldRotation=new THREE.Quaternion(), parentRotation=new THREE.Quaternion(), localRotation=new THREE.Quaternion(), euler=new THREE.Euler();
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
    set(a,b,c,rotation=null) {
      // Legacy target c represents the palm, not the wrist pivot.
      direction.subVectors(c,b);
      const length=direction.length();
      wristTarget.copy(c);
      if(length>1e-6) wristTarget.addScaledVector(direction,-Math.min(.045,length*.25)/length);
      aim(segments[0],a,b);
      aim(segments[1],b,wristTarget);
      start.copy(wristTarget);placement.localToWorld(start);wrist.parent.worldToLocal(start);
      wrist.position.copy(start);
      if(rotation){
        placement.getWorldQuaternion(worldRotation);
        localRotation.setFromEuler(euler.set(rotation[0],rotation[1],rotation[2]));
        wrist.parent.getWorldQuaternion(parentRotation);
        wrist.quaternion.copy(parentRotation.invert().multiply(worldRotation).multiply(localRotation));
      }else wrist.rotation.set(0,0,0);
      wrist.updateWorldMatrix(true,false);
    }
  };
}

// Drives a two-segment leg using authored placement-local hip, knee and ankle
// targets. Joint hierarchy remains intact; only the mesh length is adjusted.
export function createCourtyardLeg(THREE, placement, rig, side) {
  const ids=['Hip','Knee','Ankle'].map(part=>side+part);
  const [hip,knee,ankle]=ids.map(id=>rig.joints.get(id));
  const down=new THREE.Vector3(0,-1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3();
  const targetRotation=new THREE.Quaternion(), parentRotation=new THREE.Quaternion();
  const segments=[hip,knee].map((joint,i)=>({
    joint,length:i?rig.spec.dimensions.shinLength:rig.spec.dimensions.thighLength,
    meshes:joint.children.filter(m=>m.isMesh).map(mesh=>({mesh,y:mesh.position.y,sy:mesh.scale.y}))
  }));
  function aim({joint,length,meshes},start,end){
    a.copy(start);b.copy(end);placement.localToWorld(a);placement.localToWorld(b);
    joint.parent.worldToLocal(a);joint.parent.worldToLocal(b);
    d.subVectors(b,a);const len=d.length();joint.position.copy(a);
    if(len>1e-6)joint.quaternion.setFromUnitVectors(down,d.multiplyScalar(1/len));
    for(const {mesh,y,sy} of meshes){mesh.position.y=y*len/length;mesh.scale.y=sy*len/length;}
    joint.updateWorldMatrix(true,false);
  }
  const yawAxis=new THREE.Vector3(0,1,0),yawRotation=new THREE.Quaternion();
  return {set(start,middle,end,yaw=0){
    aim(segments[0],start,middle);aim(segments[1],middle,end);
    a.copy(end);placement.localToWorld(a);ankle.parent.worldToLocal(a);ankle.position.copy(a);
    placement.getWorldQuaternion(targetRotation);yawRotation.setFromAxisAngle(yawAxis,yaw);targetRotation.multiply(yawRotation);
    ankle.parent.getWorldQuaternion(parentRotation);ankle.quaternion.copy(parentRotation.invert().multiply(targetRotation));
    ankle.updateWorldMatrix(true,false);
  }};
}
