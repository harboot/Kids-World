// Local two-handed mopping choreography. The floor head and shaft have
// separate pivots so the pad stays flat even while the handle tilts.
export function createJanitorMop(THREE,actor,rig,parts,palette,assemble){
  const {part,beam}=parts,{leather,trim,linen,fabricMesh}=palette;
  const mop=new THREE.Group();mop.name='Janitor mop';actor.add(mop);
  const shaft=new THREE.Group();shaft.name='Janitor mop handle';mop.add(shaft);
  const pad=new THREE.Group();pad.name='Janitor mop head';mop.add(pad);
  const handleParts=new THREE.Group(),padParts=new THREE.Group();
  const length=1.45;
  beam(handleParts,leather,[0,0,0],[0,length,0],.036);
  part(padParts,'box',trim,0,.055,0,.24,.055,.15);
  for(let i=0;i<9;i++)part(padParts,'box',linen,(i-4)*.026,.023,0,.026,.046,.20);
  assemble(THREE,handleParts,shaft,fabricMesh);assemble(THREE,padParts,pad,fabricMesh);
  const up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0);
  const direction=new THREE.Vector3(),top=new THREE.Vector3(),base=new THREE.Vector3();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),delta=new THREE.Vector3(),pole=new THREE.Vector3();
  const v=new THREE.Vector3(),w=new THREE.Vector3(),target=new THREE.Vector3();
  const q=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),actorQ=new THREE.Quaternion();
  const {upperArmLength:u,forearmLength:l}=rig.spec.dimensions;
  const chest=rig.joints.get('chest'),head=rig.joints.get('head');
  const arms=['right','left'].map(side=>({
    sign:side==='left'?1:-1, shoulder:rig.joints.get(side+'Shoulder'),
    elbow:rig.joints.get(side+'Elbow'),wrist:rig.joints.get(side+'Wrist')
  }));
  function aim(joint,start,end){
    v.copy(start);w.copy(end);actor.localToWorld(v);actor.localToWorld(w);
    joint.parent.worldToLocal(v);joint.parent.worldToLocal(w);
    joint.quaternion.setFromUnitVectors(down,w.sub(v).normalize());
    joint.updateWorldMatrix(true,false);
  }
  function grip(arm,gripHeight){
    // Shoulder stays attached to the body. Solve a two-link arm with an
    // outward/downward elbow pole, then orient the palm along the shaft.
    const {shoulder,elbow,wrist,sign}=arm;
    actor.worldToLocal(shoulder.getWorldPosition(a));
    target.copy(base).addScaledVector(direction,gripHeight/direction.y);
    c.copy(target).addScaledVector(direction,.052);
    delta.subVectors(c,a);const distance=Math.max(.0001,Math.min(u+l-.0001,delta.length()));
    delta.normalize();c.copy(a).addScaledVector(delta,distance);
    const along=(u*u-l*l+distance*distance)/(2*distance);
    pole.set(sign,-.55,-.22);pole.addScaledVector(delta,-pole.dot(delta)).normalize();
    b.copy(a).addScaledVector(delta,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
    aim(shoulder,a,b);aim(elbow,b,c);
    actor.getWorldQuaternion(actorQ);wrist.parent.getWorldQuaternion(parentQ);
    q.setFromUnitVectors(up,direction);
    wrist.quaternion.copy(parentQ.invert().multiply(actorQ).multiply(q));
  }
  return (time,still)=>{
    const wave=still?0:Math.sin(time*2.65);
    const sweep=still?0:Math.sin(time*1.325);
    base.set(.16*sweep,.065,.58+.105*wave);
    top.set(.045*sweep,1.40,.035);
    direction.subVectors(top,base).normalize();
    mop.position.set(base.x,0,base.z);shaft.position.y=base.y;
    shaft.quaternion.setFromUnitVectors(up,direction);
    pad.rotation.y=.27*sweep;
    chest.rotation.set(.065,.055*sweep,.025*sweep);
    head.rotation.set(.23,.09*sweep,0);
    actor.updateWorldMatrix(true,false);
    grip(arms[0],1.06-base.y);
    grip(arms[1],.96-base.y);
  };
}
