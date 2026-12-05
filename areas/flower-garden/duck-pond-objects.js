import {addPondExtras,createPondDragonfly} from './duck-pond-extras.js';
import {buildMeadowTree,meadowTreeTrunkRadius} from '../../core/objects/trees.js';
import { addGroup } from '../../core/geometry.js';
import { createPondAnimalGeometries,createDuckModel,createFrogModel } from '../../core/objects/pond-animals.js';

// A broad, asymmetrical willow with a tapered forked trunk and soft trailing
// drapes. Movable within the land and shore placement bounds.
export function createPondWillow(THREE,{scene,mesh,matte,round,treeGeo,batchParts}){
  const root=addGroup(THREE,scene,'Movable large willow');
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
// and the intro, then the existing queue hides unplaced items in play.
export function addDuckPondObjects(THREE,{scene,mesh,matte,round,box,treeGeo,batchParts,placementSurface,surfacePlacement,water,ripples,playCue,reducedMotion,arenaContains}){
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
  const mother=createDuckModel(THREE,{...animalOptions,name:'Mother duck',scale:1.13});
  add('pond-mother-duck',mother.root,'water',.65,1.75,.75,{yaw:1.35});
  const ducklings=[[.43,.75],[-.73,.75]].map(([x,z],i)=>{
    const duck=createDuckModel(THREE,{...animalOptions,name:'Duckling '+(i+1),duckling:true,scale:.73});
    add('pond-duckling-'+(i+1),duck.root,'water',.43,x,z,{yaw:1.35+i*.08});
    return duck;
  });
  const frog=createFrogModel(THREE,{...animalOptions,name:'Pond frog',scale:.98});
  add('pond-frog',frog.root,'shore',.42,6.94,.0,{margin:.34,positionOffset:.015,yaw:-.55});

  const lilyGeo=createLilyGeometries(THREE),lilyGroup=addGroup(THREE,scene,'Two lilies and dragonfly');
  const lilies=[[0xe784b3,0xffc3dc,-.52,0],[0xf7e4cc,0xfff7e8,.52,.12]].map(([color,innerColor,x,z],i)=>{
    const lily=createLily(THREE,{...common,scene:lilyGroup,geometries:lilyGeo,name:'Water lily '+(i+1),color,innerColor});
    lily.root.position.set(x,0,z);return lily;
  });
  const dragonfly=createPondDragonfly(THREE,{parent:lilyGroup,mesh,matte,round});
  add('pond-lily-1',lilyGroup,'water',.98,-1.8,2.6,{positionOffset:.025});
  const bench=createBench(THREE,common);
  add('pond-bench',bench,['land','shore'],.83,4.7,-3.55,{yaw:-.35});
  const willow=createPondWillow(THREE,common);willow.scale.setScalar(.90);
  add('pond-willow',willow,['land','shore'],.49,3.1,-5.25,{arenaMargin:.6,yaw:.12});
  for(const [i,x,z] of [[1,-3.5,-5.25],[2,6.7,-4.6]]){
    const tree=addGroup(THREE,scene,'Movable meadow tree '+i);tree.scale.setScalar(.83);
    buildMeadowTree(tree,{mesh,matte,round,...treeGeo,batchParts});
    add('pond-tree-'+i,tree,['land','shore'],meadowTreeTrunkRadius(.83),x,z,{arenaMargin:.45,yaw:i*.4});
  }
  const extras=addPondExtras(THREE,{...common,add,water,ripples,playCue,reducedMotion,arenaContains,surfacePlacement});
  const dropZone=surfacePlacement.createDropZone({id:'duck-pond-drop',sceneId:'duck-pond',surface:placementSurface,targets});
  return {
    dragTargets:targets,dropZones:[dropZone],order:targets.map(t=>t.id),
    mother,ducklings,frog,lilies,lilyGroup,dragonfly,willow,extras,
    reset(){for(const {target,home,yaw} of records){target.object.position.copy(home);target.object.rotation.y=yaw;target.object.updateMatrixWorld(true);}},
  };
}
