import {buildFlowerCluster} from '../../core/objects/vegetation.js';
import {pondPoint,POND_Z_OFFSET,POND_WIDTH_SCALE} from './duck-pond-terrain.js';
import {createSakuraEffects} from './duck-pond-sakura.js';
import {addPondExtras} from './duck-pond-extras.js';
import {createWillowModel} from '../../core/objects/willow.js';
import {createLilyGeometries,createWaterLilyModel} from '../../core/objects/water-lily.js';
import {createParkBenchModel} from '../../core/objects/park-props.js';
import {createDragonflyModel} from '../../core/objects/pond-wildlife.js';
import {buildMeadowTree,meadowTreeTrunkRadius} from '../../core/objects/trees.js';
import { addGroup } from '../../core/geometry.js';
import { createPondAnimalGeometries,createDuckModel,createFrogModel } from '../../core/objects/pond-animals.js';

// Scene-specific inventory composition. Models are assembled first for export
// and the intro, then the existing queue hides unplaced items in play.
export function addDuckPondObjects(THREE,{scene,mesh,matte,round,box,treeGeo,batchParts,placementSurface,surfacePlacement,water,ripples,playCue,reducedMotion}){
  const common={scene,mesh,matte,round,box,treeGeo,batchParts},actorsGeo=createPondAnimalGeometries(THREE);
  const animalOptions={parent:scene,mesh,matte,batchParts,...actorsGeo};
  const targets=[],records=[];
  function add(id,object,allowed,footprint,x,z,{margin,arenaMargin,positionOffset=0,yaw=0,onPlaced}={}){
    object.rotation.y=yaw;
    const target=surfacePlacement.createTarget({id,sceneId:'duck-pond',object,surface:placementSurface,
      allowed,footprint,margin,arenaMargin,positionOffset,onPlaced});
    if(!target.place(new THREE.Vector3(allowed==='shore'?x*POND_WIDTH_SCALE:x,0,z+(allowed==='water'||allowed==='shore'?POND_Z_OFFSET:0))))throw new Error('No valid Duck Pond home for '+id);
    targets.push(target);records.push({target,home:object.position.clone(),yaw:object.rotation.y});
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
    const lily=createWaterLilyModel(THREE,{...common,parent:lilyGroup,geometries:lilyGeo,name:'Water lily '+(i+1),color,innerColor});
    lily.root.position.set(x,0,z);return lily;
  });
  const dragonfly=createDragonflyModel(THREE,{parent:lilyGroup,mesh,matte,round});
  add('pond-lily-1',lilyGroup,'water',.98,-1.8,2.6,{positionOffset:.025});
  const [centerX,centerZ]=pondPoint(0,0);
  for(const [id,x,z] of [['pond-bench',4.7,-3.55],['pond-bench-2',-10,-2.1]]){
    const bench=createParkBenchModel(THREE,{...common,parent:scene});bench.scale.setScalar(1.3);
    const facePond=()=>{bench.rotation.y=Math.atan2(centerX-bench.position.x,centerZ-bench.position.z);bench.updateMatrixWorld(true);};
    const benchTarget=add(id,bench,['land','shore'],1.08,x,z,{onPlaced:facePond});
    benchTarget.onDragMove=facePond;
    benchTarget.onDragState=active=>{if(!active)facePond();};
  }
  const willow=createWillowModel(THREE,{...common,parent:scene});willow.scale.setScalar(.90);
  add('pond-willow',willow,['land','shore'],.49,3.1,-5.25,{arenaMargin:.6,yaw:.12});
  for(const [i,x,z] of [[1,-3.5,-5.25],[2,6.7,-4.6]]){
    const tree=addGroup(THREE,scene,'Movable meadow tree '+i);tree.scale.setScalar(.83);
    buildMeadowTree(tree,{mesh,matte,round,...treeGeo,batchParts});
    add('pond-tree-'+i,tree,['land','shore'],meadowTreeTrunkRadius(.83),x,z,{arenaMargin:.45,yaw:i*.4});
  }
  const sakuraTrees=[];
  const pink=new Map([[0x559b45,0xe69bb7],[0x4b9644,0xd97ba6],[0x65ae4c,0xefabc9],[0x80bf59,0xffd6e5],[0x69b44f,0xf4bbd4],[0x73b950,0xf198bb]]);
  for(const [i,x,z] of [[1,-10,-9],[2,0,-10],[3,10,-9]]){
    const tree=addGroup(THREE,scene,'Pink sakura tree '+i);tree.scale.setScalar(.91);
    buildMeadowTree(tree,{mesh,matte:c=>matte(pink.get(c)??c),round,...treeGeo,batchParts});
    add('pond-sakura-'+i,tree,['land','shore'],meadowTreeTrunkRadius(.91),x,z,{arenaMargin:.5,yaw:i*.9});
    sakuraTrees.push(tree);
  }
  const sakura=createSakuraEffects(THREE,{scene,trees:sakuraTrees,playCue,reducedMotion});
  const extras=addPondExtras(THREE,{...common,add,water,ripples,playCue,reducedMotion});
  for(const [i,x,z] of [[0,-8,-8],[1,8,-8]]){
    const flowers=addGroup(THREE,scene,'Movable flower cluster '+(i+1));
    buildFlowerCluster(flowers,{mesh,matte,box,facet:new THREE.IcosahedronGeometry(1,0),round,index:i});
    batchParts(flowers);
    add('pond-flowers-'+(i+1),flowers,['land','shore'],0,x,z,{margin:.65});
  }
  const dropZone=surfacePlacement.createDropZone({id:'duck-pond-drop',sceneId:'duck-pond',surface:placementSurface,targets});
  return {
    dragTargets:targets,dropZones:[dropZone],order:targets.map(t=>t.id),
    mother,ducklings,frog,lilies,lilyGroup,dragonfly,willow,extras,sakura,
    reset(){for(const {target,home,yaw} of records){target.object.position.copy(home);target.object.rotation.y=yaw;target.object.updateMatrixWorld(true);}},
  };
}
