import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

// The gallery uses larger, storybook portraits and authored costumes. Keep
// their original local landmarks while sharing the canonical joint topology
// and the body geometry wherever the costume allows it.
export function createGalleryHumanoid(THREE, actor, {
  id, skin, top='#b0a0b0', bottom='#61586c', shoes='#463b50',
  height=2.1, hip=[0,1.0,0], head=[0,2,0], shoulder=[.30,1.58,0],
  upper=.32, fore=.23, thigh=.45, shin=.45, legX=.15, legY=hip[1], legZ=0,
  sharedArms=false, sharedLegs=false, hands=true, handSize=1, armThickness=.9,
  legThickness=1, topStyle='long_sleeve_shirt', bottomStyle='trousers',
  spineAtHip=false, elbowZ=0, handZ=0, footwear='shoes',
  sharedTorso=false, sharedHead=false, headSize=1, handPose='relaxed', face={}, hair={style:'short',color:'#392826'},
}){
  const [hx,hy,hz]=hip;
  const chestY=shoulder[1]-.13;
  const spineY=spineAtHip?hy:hy+(chestY-hy)*.48;
  const neckY=head[1]-.12;
  const joints={
    hips:{position:[hx,hy,hz]},spine:{position:[-hx,spineY-hy,-hz]},
    chest:{position:[0,chestY-spineY,0]},neck:{position:[head[0],neckY-chestY,head[2]]},
    head:{position:[0,.12,0]},
  };
  for(const side of ['left','right']){
    const sign=side==='left'?1:-1;
    joints[side+'Shoulder']={position:[sign*shoulder[0],.13,shoulder[2]]};
    joints[side+'Elbow']={position:[0,-upper,elbowZ]};
    joints[side+'Wrist']={position:[0,-fore,handZ]};
    joints[side+'Hip']={position:[sign*legX-hx,legY-hy,legZ-hz]};
  }
  const skip=()=>{};
  const parts={};
  if(!sharedTorso)Object.assign(parts,{hips:skip,torso:skip,neck:skip});
  if(!sharedHead)Object.assign(parts,{head:skip,hair:skip});
  if(!sharedArms)parts.arm=skip;
  if(!sharedLegs){parts.leg=skip;parts.foot=skip;}
  if(!hands)parts.hand=skip;
  const rig=createHumanoidCharacter({
    id, body:{preset:'slim',height,shoulderWidth:Math.max(.28,Math.min(.75,shoulder[0]*2)),
      hipWidth:Math.max(.14,Math.min(.46,legX*2)),armThickness,legThickness,handSize,headSize,handPose},
    skin:{color:skin},face,hair,clothing:{top:{style:topStyle,color:top},bottom:{style:bottomStyle,color:bottom},footwear:{style:footwear,color:shoes}}
  },{profile:{dimensions:{upperArmLength:upper,forearmLength:fore,thighLength:thigh,shinLength:shin},joints},hooks:{parts}});
  actor.add(rig.root);
  rig.root.userData.humanoidRigVersion=rig.spec.version;
  rig.root.userData.humanoidId=rig.spec.id;
  for(const [id,joint] of rig.joints)joint.userData.humanoidJointId=id;
  // Keep legacy scene lookup names on the actual joints; canonical IDs stay
  // in rig.joints and rig.spec. No duplicate animation skeleton.
  function named(id,name){const joint=rig.joints.get(id);if(name)joint.name=name;return joint;}
  function arm(side,shoulderName,elbowName){
    const key=side>0?'left':'right';
    return {shoulder:named(key+'Shoulder',shoulderName),elbow:named(key+'Elbow',elbowName),wrist:rig.joints.get(key+'Wrist')};
  }
  // Mount geometry authored in the original actor coordinate system without
  // baking the scene placement or changing the dress/hair silhouettes.
  function costume(parent=rig.joints.get('hips'),name='',origin=hip){
    const group=new THREE.Group();group.name=name;
    group.position.set(-origin[0],-origin[1],-origin[2]);parent.add(group);return group;
  }
  return {rig,named,arm,costume,spineY};
}

// Static book-holding / greeting poses: landmarks are actor-local. The
// authored sleeves and gloves remain local geometry while hands use the
// shared builder. This is not a shared animation controller.
export function poseGalleryArm(THREE, actor, model, side, shoulder, elbow, palm){
  const joints=model.arm(side);
  const a=new THREE.Vector3(...shoulder), b=new THREE.Vector3(...elbow), c=new THREE.Vector3(...palm);
  const direction=new THREE.Vector3().subVectors(c,b).normalize();
  // The shared palm is below the wrist pivot.
  c.addScaledVector(direction,-.052);
  const down=new THREE.Vector3(0,-1,0);
  function aim(joint,start,end){
    const p=actor.localToWorld(start.clone()),q=actor.localToWorld(end.clone());
    joint.parent.worldToLocal(p);joint.parent.worldToLocal(q);
    joint.position.copy(p);
    const delta=q.sub(p);const length=delta.length();
    if(length>1e-6)joint.quaternion.setFromUnitVectors(down,delta.multiplyScalar(1/length));
    joint.updateWorldMatrix(true,false);
    return length;
  }
  const upper=aim(joints.shoulder,a,b),fore=aim(joints.elbow,b,c);
  const wrist=actor.localToWorld(c.clone());joints.wrist.parent.worldToLocal(wrist);
  joints.wrist.position.copy(wrist);joints.wrist.rotation.set(0,0,0);
  return {...joints,upper,fore};
}
