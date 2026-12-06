import {addGroup} from '../geometry.js';

// A broad, asymmetrical willow with a tapered forked trunk and soft trailing
// drapes. The caller owns placement.
export function createWillowModel(THREE,{parent,mesh,matte,round,treeGeo,batchParts=()=>{},name='Movable large willow'}){
  const root=addGroup(THREE,parent,name);
  const wood=matte(0x906640),greens=[0x639c49,0x72ad50,0x83b85d,0x96c96a,0x548e43];
  const trunk=mesh(treeGeo.trunkGeo,wood,-.08,1.30,0,1.25,1.04,1.25,root);
  trunk.rotation.z=.10;
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    const foot=mesh(round,wood,Math.cos(a)*.25,.10,Math.sin(a)*.25,.39,.15,.23,root);
    foot.rotation.y=-a;
  }
  mesh(round,matte(greens[1]),.03,3.25,0,1.48,.83,1.15,root);
  mesh(round,matte(greens[3]),-.28,3.68,-.22,1.13,.56,.89,root);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7+.18,dx=Math.cos(a),dz=Math.sin(a),r=1.16+(i%3)*.12;
    const branch=mesh(treeGeo.branchGeo,wood,dx*.52,2.43,dz*.48,1.04,1.45,1.04,root);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,.65,dz).normalize());
    mesh(round,matte(greens[i%4]),dx*r,3.05+(i%3)*.13,dz*r,.97,.62,.86,root);
    // Overlapping tapered foliage follows the rounded crown downwards;
    // the low clusters are deliberately smaller and irregular in height.
    for(let j=0;j<3;j++){
      const b=a+(j-1)*.21,rx=Math.cos(b),rz=Math.sin(b),dist=r+.54+(j%2)*.09;
      const upper=mesh(round,matte(greens[(i+j+1)%5]),rx*dist,2.58-(j%2)*.15,rz*dist,.40,.62,.38,root);
      upper.rotation.z=rx*.28;upper.rotation.x=-rz*.28;
      const tip=mesh(round,matte(greens[(i+j+2)%5]),rx*(dist-.13),1.93-(i%3)*.13-(j%2)*.10,rz*(dist-.13),.25,.55,.24,root);
      tip.rotation.z=rx*.18;tip.rotation.x=-rz*.18;
    }
  }
  batchParts(root);
  return root;
}

