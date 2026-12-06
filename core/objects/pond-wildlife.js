import {addGroup} from '../geometry.js';

// Reusable models expose independent rig pivots; no behavior or placement.
export function createTurtleModel(THREE,{parent,mesh,matte,round,facet=round,batchParts=()=>{},name='Large turtle'}){
  const turtle=addGroup(THREE,parent,name),green=matte(0x76a851),shell=matte(0x526d36);
  mesh(round,matte(0xb49b59),0,.19,0,.65,.19,.78,turtle);
  mesh(round,shell,0,.37,0,.62,.42,.74,turtle);
  // Broad flattened scutes follow the dome, with a distinct central plate.
  mesh(facet,matte(0x879e4d),0,.73,0,.25,.065,.30,turtle);
  for(let i=0;i<8;i++){
    const a=i*Math.PI*2/8,x=Math.cos(a),z=Math.sin(a);
    const plate=mesh(facet,matte(i%2?0x829746:0x95a85c),x*.38,.59,z*.46,.20,.065,.23,turtle);
    plate.rotation.z=-x*.40;plate.rotation.x=z*.40;plate.rotation.y=-a;
  }
  const limbs=addGroup(THREE,turtle,'Turtle retractable limbs');
  mesh(round,green,0,.22,.67,.13,.14,.28,limbs);
  mesh(round,green,0,.27,.85,.25,.23,.30,limbs);
  mesh(round,matte(0xc2cb79),0,.17,.92,.20,.09,.22,limbs);
  for(const side of [-1,1]){
    mesh(round,matte(0xf9f8e6),side*.15,.35,1.01,.077,.084,.065,limbs);
    mesh(round,matte(0x26342a),side*.15,.35,1.06,.036,.046,.029,limbs);
    for(const z of [-.44,.38]){
      const leg=mesh(round,green,side*.49,.13,z,.28,.135,.20,limbs);leg.rotation.y=side*(z>0?-.35:.35);
      for(let i=0;i<3;i++)mesh(round,matte(0xd1c58b),side*(.69+i*.025),.075,z+(i-1)*.09,.045,.035,.055,limbs);
    }
  }
  mesh(round,green,0,.12,-.73,.09,.075,.25,limbs);
  batchParts(turtle);return {root:turtle,limbs};

}

export function createKoiModel(THREE,{parent,mesh,matte,round,batchParts=()=>{},name='Koi',x=0,y=0,z=0,color=0xf4ebdf,spotColor=0xdf6737,yaw=0}){
    const root=addGroup(THREE,parent,name,x,y,z);
    const c=matte(color),spot=matte(spotColor);
    mesh(round,c,0,0,0,.15,.15,.35,root);
    mesh(round,c,0,-.01,.23,.145,.13,.17,root);
    mesh(round,c,0,0,-.24,.10,.10,.22,root);
    for(const [px,pz,sx] of [[-.035,.16,.115],[.045,-.065,.10],[-.025,-.23,.075]])
      mesh(round,spot,px,.105,pz,sx,.055,.12,root);
    mesh(round,matte(0xd66e38),0,.145,-.07,.035,.085,.19,root);
    const tail=addGroup(THREE,root,'Koi tail',0,0,-.37);
    for(const side of [-1,1]){
      const fin=mesh(round,matte(0xe9ad67),side*.09,0,-.13,.12,.035,.21,tail);fin.rotation.y=-side*.55;
      mesh(round,matte(0x302b29),side*.13,.045,.27,.030,.030,.032,root);
      const pectoral=mesh(round,matte(0xe8ab65),side*.17,-.025,.06,.19,.027,.105,root);pectoral.rotation.y=side*.4;
    }
    mesh(round,matte(0xe9a16a),0,-.015,.385,.075,.035,.028,root);
    batchParts(root);root.rotation.y=yaw;return {root,tail};
}

export function createDragonflyModel(THREE,{parent,mesh,matte,round,name='Lily dragonfly',x=0,y=.45,z=0}){
  const root=addGroup(THREE,parent,name,x,y,z);
  mesh(round,matte(0x358bad),0,0,0,.065,.06,.25,root);
  mesh(round,matte(0x398d62),0,.02,.21,.10,.085,.10,root);
  const wings=[];
  for(const s of [-1,1])for(const z of [-.10,.10]){
    const pivot=addGroup(THREE,root,'Dragonfly wing',0,0,z);
    const wing=mesh(round,matte(0xc9eef1),s*.20,0,0,.24,.024,.08,pivot);wing.rotation.y=s*z*2;
    wings.push({pivot,s});
  }
  return {root,wings};
}
