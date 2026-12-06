import {addGroup} from '../geometry.js';

export function createLilyGeometries(THREE){
  // A wedge is removed from the floating leaf rather than painted onto it.
  const shape=new THREE.Shape();shape.moveTo(0,0);
  const steps=32;
  for(let i=0;i<=steps;i++){
    const a=.25+(Math.PI*2-.5)*i/steps;
    shape.lineTo(Math.cos(a),Math.sin(a));
  }
  shape.closePath();
  return {leaf:new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false}).rotateX(-Math.PI/2),
    petal:new THREE.IcosahedronGeometry(1,1)};
}
export function createWaterLilyModel(THREE,{parent,mesh,matte,round,box,geometries,batchParts=()=>{},name='Water lily',color=0xe784b3,innerColor=0xffc3dc}){
  const root=addGroup(THREE,parent,name);
  mesh(geometries.leaf,matte(0x58a95b),0,0,0,.37,1,.37,root);
  // Delicate raised leaf veins along its own surface plane.
  for(const angle of [.66,1.48,2.30,3.14,4.0,4.84,5.68]){
    const vein=mesh(box,matte(0x81c37b),Math.cos(angle)*.19,.031,-Math.sin(angle)*.19,.006,.006,.28,root);
    vein.rotation.y=angle-Math.PI/2;
  }
  const blossom=addGroup(THREE,root,'Lily blossom',-.065,.035,.025);
  mesh(round,matte(0xa4c966),0,.035,0,.12,.052,.12,blossom);
  const petals=[];
  for(let ring=0;ring<2;ring++){
    const count=ring===0?7:5;
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+ring*.35,r=ring===0?.075:.037;
      const pivot=addGroup(THREE,blossom,'Lily petal',Math.sin(a)*r,.045,Math.cos(a)*r,a);
      pivot.rotation.x=ring===0?.30:.12;
      mesh(geometries.petal,matte(ring===0?color:innerColor),0,ring===0?.115:.105,.004,
        ring===0?.067:.054,ring===0?.145:.13,.048,pivot);
      petals.push({pivot,closed:pivot.rotation.x,open:ring===0?1.16:.87});
    }
  }
  mesh(round,matte(0xffcf48),0,.13,0,.055,.065,.055,blossom);
  batchParts(root);
  return {root,blossom,petals};
}
