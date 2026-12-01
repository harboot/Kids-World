import * as THREE from '../../vendor/three.module.min.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

const hex=n=>'#'+n.toString(16).padStart(6,'0');

export function createFamilyPerson(builder,parent,name,{x,y=0,z,skin,hair,shirt,pants,
  height=1.70,preset='normal',face='oval',hairstyle='short',facialHair='none',
  headSize=1.28,armLength=1,handPose='relaxed',apron=false}){
  const root=builder.group(name,x,y,z,parent);
  const rig=createHumanoidCharacter({
    id:'house-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    body:{height,preset,headSize,armLength,handPose},
    skin:{color:hex(skin)},hair:{style:hairstyle,color:hex(hair)},
    face:{preset:face,expression:'smile',facialHair,eyeSize:1.12},
    clothing:{top:{style:'long_sleeve_shirt',color:hex(shirt),trimColor:hex(shirt)},
      bottom:{style:'trousers',color:hex(pants)},footwear:{style:'shoes',color:'#79523f',trimColor:'#624535'}}
  });
  root.add(rig.root);
  root.userData.humanoidRigVersion=rig.spec.version;
  for(const [id,joint] of rig.joints)joint.userData.humanoidJointId=id;
  const head=rig.joints.get('head');head.name=name+' head';
  const arms=['right','left'].map(side=>rig.joints.get(side+'Shoulder'));
  const elbows=['right','left'].map(side=>rig.joints.get(side+'Elbow'));
  const wrists=['right','left'].map(side=>rig.joints.get(side+'Wrist'));
  const legs=['right','left'].map(side=>rig.joints.get(side+'Hip'));
  const knees=['right','left'].map(side=>rig.joints.get(side+'Knee'));
  const ankles=['right','left'].map(side=>rig.joints.get(side+'Ankle'));
  // Preserve the scene's original lookup names without adding duplicate rigs.
  arms.forEach(j=>j.name=name+' arm');legs.forEach(j=>j.name=name+' leg');
  const eyes=rig.meshes.filter(m=>m.parent===head&&['eye','iris','cream'].includes(m.name))
    .map(mesh=>({mesh,scale:mesh.scale.y,y:mesh.position.y}));
  const eyeY=.116*height/1.82*headSize;
  function setEyes(open){
    const p=.10+.90*open;
    for(const {mesh,scale,y} of eyes){
      mesh.scale.y=scale*p;
      mesh.position.y=eyeY+(y-eyeY)*p;
      mesh.visible=mesh.name==='eye'||open>.15;
    }
  }
  if(apron){
    // A thin curved front panel, fitted to the shared shirt rather than a
    // thick ball/box floating over the chest. Mother stays at the stove.
    const h=height/1.82,depth=rig.config.body.chestDepth*h;
    const rows=[[-.225,.163,.114],[-.09,.166,.122],[.035,.151,.121],[.145,.123,.130],[.29,.103,.137]];
    const pos=[],indices=[];
    for(const [y,w,d] of rows){
      for(const side of [-1,0,1])pos.push(side*w*h,y*h,(d-(side===0?0:.025))*depth+.009);
    }
    for(let row=0;row<rows.length-1;row++)for(let i=0;i<2;i++){
      const a=row*3+i,b=a+1,c=a+3,d=c+1;indices.push(a,b,c,b,d,c);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();
    const fabric=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xfff6df,side:THREE.DoubleSide,roughness:.96,flatShading:true}));
    fabric.name='Mother fitted apron';rig.joints.get('spine').add(fabric);
  }
  return {root,rig,head,arms,elbows,wrists,legs,knees,ankles,setEyes};
}

// Solve a local two-link arm. The hand remains attached to the canonical
// wrist; never clear shoulder children or replace the animated limb meshes.
export function createFamilyArmIK(person,index){
  const {root,rig}=person, shoulder=person.arms[index],elbow=person.elbows[index],wrist=person.wrists[index];
  const {upperArmLength:u,forearmLength:l}=rig.spec.dimensions;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),axis=new THREE.Vector3(),pole=new THREE.Vector3();
  const start=new THREE.Vector3(),end=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0);
  const actorQ=new THREE.Quaternion(),parentQ=new THREE.Quaternion();
  function aim(joint,from,to){
    root.localToWorld(start.copy(from));root.localToWorld(end.copy(to));
    joint.parent.worldToLocal(start);joint.parent.worldToLocal(end);
    joint.quaternion.setFromUnitVectors(down,end.sub(start).normalize());
    joint.updateWorldMatrix(true,false);
  }
  return (target,orientation)=>{
    root.worldToLocal(shoulder.getWorldPosition(a));
    axis.subVectors(target,a);
    const d=THREE.MathUtils.clamp(axis.length(),Math.abs(u-l)+.0001,u+l-.0001);
    axis.normalize();c.copy(a).addScaledVector(axis,d);
    const along=(u*u-l*l+d*d)/(2*d);
    pole.set(index===1?1:-1,-.72,-.15);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    b.copy(a).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
    aim(shoulder,a,b);aim(elbow,b,c);
    // Hold the spoon in actor-local orientation independently of the elbow.
    root.getWorldQuaternion(actorQ);wrist.parent.getWorldQuaternion(parentQ);
    wrist.quaternion.copy(parentQ.invert().multiply(actorQ));
    if(orientation)wrist.quaternion.multiply(orientation);
  };
}

export function groundSeatedFamilyPerson(person,floor){
  person.root.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(person.root);
  person.root.position.y+=floor+.006-bounds.min.y;
}
