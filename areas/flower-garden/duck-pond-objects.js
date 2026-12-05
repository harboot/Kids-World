import { addGroup } from '../../core/geometry.js';
import { buildMeadowTree,meadowTreeTrunkRadius } from '../../core/objects/trees.js';
import { createPondAnimalGeometries,createDuckModel,createFrogModel } from '../../core/objects/pond-animals.js';

function createWillow(THREE,{scene,mesh,matte,round,treeGeo,batchParts}){
  const root=addGroup(THREE,scene,'Willow tree');
  const trunk=mesh(treeGeo.trunkGeo,matte(0x906640),0,1.23,0,1.15,.98,1.15,root);
  trunk.rotation.z=-.09;
  const wood=matte(0x855f43),leafColors=[0x65a94c,0x82b94f,0x97c864,0x559745];
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    const foot=mesh(round,wood,Math.cos(a)*.22,.10,Math.sin(a)*.22,.32,.14,.21,root);
    foot.rotation.y=-a;
  }
  // Sweeping canopy with drooping, tapered foliage at multiple elevations.
  mesh(round,matte(leafColors[2]),0,3.25,-.1,1.02,.68,1.02,root);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a),r=i%2===0?.93:1.09;
    const branch=mesh(treeGeo.branchGeo,wood,dx*.48,2.22,dz*.48,.98,1.35,.98,root);
    branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,.62,dz).normalize());
    mesh(round,matte(leafColors[i%4]),dx*r,2.92+(i%3)*.10,dz*r,.83,.59,.77,root);
    for(let j=0;j<3;j++){
      const b=a+(j-1)*.23,rx=Math.cos(b),rz=Math.sin(b),dist=r+.44+(j===1?.12:0);
      const low=mesh(round,matte(leafColors[(i+j+1)%4]),rx*dist,2.18-(j===1?.23:0),rz*dist,.32,.86+(j===1?.15:0),.33,root);
      low.rotation.z=-rx*.13;low.rotation.x=rz*.13;
      mesh(round,matte(leafColors[(i+j+2)%4]),rx*(dist-.07),1.63-(i%2)*.16,rz*(dist-.07),.23,.55,.25,root);
    }
  }
  batchParts(root);root.scale.setScalar(.85);
  return root;
}

function createLilyGeometries(THREE){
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
function createLily(THREE,{scene,mesh,matte,round,box,geometries,batchParts,name,color,innerColor}){
  const root=addGroup(THREE,scene,name);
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
function createBench(THREE,{scene,mesh,matte,box,batchParts}){
  const root=addGroup(THREE,scene,'Wooden park bench');
  const wood=[matte(0xc58d55),matte(0xdbaa70)],metal=matte(0x3f625a);
  // Rounded proportions, five seat boards and three separate backrest slats.
  for(let i=0;i<5;i++)mesh(box,wood[i%2],0,.45,-.19+i*.105,1.42,.075,.092,root);
  for(let i=0;i<3;i++){
    const slat=mesh(box,wood[i%2],0,.66+i*.115,-.235-i*.026,1.42,.095,.07,root);
    slat.rotation.x=-.16;
  }
  for(const side of [-1,1]){
    const x=side*.55;
    for(const z of [-.2,.19])mesh(box,metal,x,.21,z,.085,.42,.085,root);
    mesh(box,metal,x,.39,0,.095,.08,.53,root);
    const back=mesh(box,metal,x,.65,-.27,.086,.56,.083,root);back.rotation.x=-.16;
    mesh(box,metal,side*.70,.55,.14,.075,.22,.075,root);
    mesh(box,wood[1],side*.70,.67,-.015,.12,.065,.43,root);
  }
  mesh(box,metal,0,.21,-.19,1.12,.072,.065,root);
  batchParts(root);
  return root;
}

// Scene-specific inventory composition. Models are assembled first for export
// and the future intro, then the existing queue hides unplaced items in play.
export function addDuckPondObjects(THREE,{scene,mesh,matte,round,box,treeGeo,batchParts,placementSurface,surfacePlacement}){
  const common={scene,mesh,matte,round,box,treeGeo,batchParts},actorsGeo=createPondAnimalGeometries(THREE);
  const animalOptions={parent:scene,mesh,matte,batchParts,...actorsGeo};
  const targets=[],records=[];
  function add(id,object,allowed,footprint,x,z,{margin,arenaMargin,positionOffset=0,yaw=0}={}){
    object.rotation.y=yaw;
    const target=surfacePlacement.createTarget({id,sceneId:'duck-pond',object,surface:placementSurface,
      allowed,footprint,margin,arenaMargin,positionOffset});
    if(!target.place(new THREE.Vector3(x,0,z)))throw new Error('No valid Duck Pond home for '+id);
    targets.push(target);records.push({target,home:object.position.clone(),yaw});
    return target;
  }
  const willow=createWillow(THREE,common);
  add('pond-willow',willow,['land','shore'],.42,5.35,-3.7,{arenaMargin:.85,yaw:.15});
  const tree=addGroup(THREE,scene,'Meadow tree');tree.scale.setScalar(.92);
  buildMeadowTree(tree,{mesh,matte,round,...treeGeo,batchParts});
  add('pond-tree',tree,['land','shore'],meadowTreeTrunkRadius(.92),-5.6,-1.9,{arenaMargin:.75,yaw:-.35});

  const mother=createDuckModel(THREE,{...animalOptions,name:'Mother duck',scale:1.13});
  add('pond-mother-duck',mother.root,'water',.65,1.20,-.95,{yaw:.55});
  const ducklings=[[.0,-1.22],[-.05,.02],[1.06,.40]].map(([x,z],i)=>{
    const duck=createDuckModel(THREE,{...animalOptions,name:'Duckling '+(i+1),duckling:true,scale:.73});
    add('pond-duckling-'+(i+1),duck.root,'water',.43,x,z,{yaw:.45+i*.13});
    return duck;
  });
  const frog=createFrogModel(THREE,{...animalOptions,name:'Pond frog',scale:.98});
  add('pond-frog',frog.root,'shore',.42,3.75,.95,{margin:.34,positionOffset:.015,yaw:-.55});

  const lilyGeo=createLilyGeometries(THREE);
  const lilies=[[0xe784b3,0xffc3dc,2.95,-.85],[0xf7e4cc,0xfff7e8,2.28,.85],[0xb07bde,0xe2bcf4,-.06,-2.30]].map(([color,innerColor,x,z],i)=>{
    const lily=createLily(THREE,{...common,geometries:lilyGeo,name:'Water lily '+(i+1),color,innerColor});
    add('pond-lily-'+(i+1),lily.root,'water',.38,x,z,{positionOffset:.025,yaw:i*1.15});
    return lily;
  });
  const bench=createBench(THREE,common);
  add('pond-bench',bench,['land','shore'],.83,2.6,3.25,{yaw:-.35});
  const dropZone=surfacePlacement.createDropZone({id:'duck-pond-drop',sceneId:'duck-pond',surface:placementSurface,targets});
  return {
    dragTargets:targets,dropZones:[dropZone],order:targets.map(t=>t.id),
    mother,ducklings,frog,lilies,
    reset(){for(const {target,home,yaw} of records){target.object.position.copy(home);target.object.rotation.y=yaw;target.object.updateMatrixWorld(true);}},
  };
}
