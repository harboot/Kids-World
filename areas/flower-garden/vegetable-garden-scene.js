import { createGroundMesh } from '../../core/terrain.js';
import {createAmbientCue,composeLifecycle} from '../../core/scene-lifecycle.js';
import {addGroup} from '../../core/geometry.js';
import {seededRandom} from '../../core/random.js';
import {createSceneTemplate} from '../../core/scene-template.js';
import {createInteractiveClouds} from '../../core/interactive-clouds.js';
import {createEnvironmentClock,createInstancedWind} from '../../core/environment-animation.js';
import {createWindBladeGeometry,buildMeadowShrub} from '../../core/objects/vegetation.js';
import {createSoftShadows} from '../../core/soft-shadows.js';
import {addVegetableGardenInventory,cartRoadX,gardenLeftShift} from './vegetable-garden-inventory.js';
import {createVegetableHarvest,addVegetablePlanting} from './vegetable-garden-harvest.js';
import {createVegetableFarmer} from './vegetable-garden-farmer.js';
import {addVegetableGardenActions} from './vegetable-garden-actions.js';
import {vegetableMusic,playVegetableSound} from './vegetable-garden-audio.js';
import {createInstanceBatcher} from '../../core/objects/instance-batcher.js';
import {setupSceneLighting} from '../../core/scene-lighting.js';
import {createSceneKit} from '../../core/scene-kit.js';
import {createHopTaps,createPulseTaps,createWaveTaps} from './rabbit-hill-tap-fx.js';

export const vegetableGround=(x,z)=>.25+Math.max(0,Math.abs(x)-21)*.035+
  Math.max(0,-z-16)*(.06+.025*Math.cos(x*.4));
export const vegetablePathX=z=>.65*Math.sin(z*.43);
export const vegetableCamera=Object.freeze({position:[-gardenLeftShift,6.8,10.5],target:[-gardenLeftShift,.8,-1]});

export function createVegetableGardenScene(THREE,{scene=new THREE.Scene(),reducedMotion,startSceneRide,playCue}={}){
  const sceneId='vegetable-garden';
  scene.name='Vegetable Garden standalone scene';
  setupSceneLighting(THREE,scene,{sky:0xbce9ff,fog:[31,70],hemisphere:[0xfff7e4,0x91a56e,2.2],sun:{color:0xffe9b9,intensity:2.25,position:[-7,12,5]}});
  const random=seededRandom(5105);
  const {round,box,matte,mesh}=createSceneKit(THREE,scene,{flatShading:true});
  const batchParts=createInstanceBatcher(THREE);
  const light=new THREE.Color(0xb1d377),c=new THREE.Color();
  const surface=createGroundMesh(THREE,{size:[96,72],segments:[96,72],offsetZ:12,height:vegetableGround,
    tint:(x,z,c)=>c.set(0x78ac53).lerp(light,.47+.18*Math.sin(x*.5+z*.38)+.07*Math.cos(z*.84)),name:'Vegetable Garden placement terrain'});scene.add(surface);
  const template=createSceneTemplate({id:sceneId,title:'Vegetable Garden',renderScene:scene,
    ground:vegetableGround,preset:'wide-outdoor',position:vegetableCamera.position,target:vegetableCamera.target,
    framing:{verticalFov:55.9,minVerticalFov:55.9,fitNarrow:true,photoMagnification:1.2},
    arena:{minZ:-14,maxZ:5.8,maxHalfWidth:26,perspectiveOriginZ:10.5,taper:1.32}});

  // Winding sandy trail, with a lighter center and wider irregular edges.
  const vertices=[],indices=[],trailColors=[];
  for(let i=0;i<=100;i++){
    const z=8-i*.235,x=vegetablePathX(z),half=.82+.1*Math.sin(z*1.2);
    for(const [j,dx] of [-half,0,half].entries()){
      vertices.push(x+dx,vegetableGround(x+dx,z)+.028,z);
      c.set(j===1?0xe8cf9e:0xc9ae7e);trailColors.push(c.r,c.g,c.b);
    }
    if(i<100)for(let j=0;j<2;j++){
      const a=i*3+j;indices.push(a,a+1,a+3,a+1,a+4,a+3);
    }
  }
  const trailGeometry=new THREE.BufferGeometry();
  trailGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  trailGeometry.setAttribute('color',new THREE.Float32BufferAttribute(trailColors,3));
  trailGeometry.setIndex(indices);trailGeometry.computeVertexNormals();
  const trail=new THREE.Mesh(trailGeometry,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  trail.name='Vegetable Garden winding path';scene.add(trail);

  const roadVertices=[],roadIndices=[];
  for(let i=0;i<=100;i++){
    const z=-36+i*.54,x=cartRoadX(z);
    for(const dx of [-1.6,1.6])roadVertices.push(x+dx,vegetableGround(x+dx,z)+.036,z);
    if(i){const a=(i-1)*2;roadIndices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const roadGeometry=new THREE.BufferGeometry();
  roadGeometry.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3));
  roadGeometry.setIndex(roadIndices);roadGeometry.computeVertexNormals();
  const road=new THREE.Mesh(roadGeometry,matte(0xcdb688));road.name='Harvest cart road';scene.add(road);

  // Irrigation gutter sits behind the playable beds, leaving the placement arena dry.
  const channel=addGroup(THREE,scene,'Vegetable Garden irrigation channel',0,vegetableGround(0,-15.4),-15.4);
  const water=mesh(box,matte(0x4abac3),0,.036,0,21,.072,.72,channel);
  water.name='Irrigation water surface';
  const banks=addGroup(THREE,channel,'Irrigation stone banks');
  for(const side of [-1,1])for(let i=0;i<30;i++){
    const x=-10.5+(i+.5)*.7;
    mesh(box,matte(i%3===0?0xa9aa91:0xc0bba2),x,.095,side*.46,.68,.19,.23,banks);
  }
  for(const x of [-10.55,10.55])mesh(box,matte(0xa9aa91),x,.095,0,.15,.19,1.15,banks);
  batchParts(banks);
  const glints=addGroup(THREE,channel,'Irrigation water highlights');
  for(let i=0;i<14;i++)mesh(box,matte(0x83d8d8),-9.7+i*1.43,.078,(i%2?-.14:.14),.43,.008,.035,glints);
  batchParts(glints);

  const hills=addGroup(THREE,scene,'Vegetable Garden distant rolling hills');
  for(let i=0;i<10;i++){
    const x=-34+i*7.6,z=-24-random()*8;
    const height=3.5+random()*3;
    if(Math.abs(x-cartRoadX(z))<13)continue;
    mesh(round,matte(i%2?0x8ebc80:0xa1c88d),x,.1,z,7.8,height,6,hills);
  }
  // Extra scenery for the widened left side, drawn from its own random stream so existing layout is unchanged.
  const leftRandom=seededRandom(5106);
  for(let i=0;i<2;i++)mesh(round,matte(i%2?0x8ebc80:0xa1c88d),-38-i*7.6,.1,-26-leftRandom()*6,7.8,3.5+leftRandom()*3,6,hills);
  batchParts(hills);
  const shrubs=addGroup(THREE,scene,'Vegetable Garden outer greenery');
  for(let i=0;i<24;i++){
    const x=-26+i*2.25,z=-15-random()*4;
    const scale=.65+random()*.55;
    if(Math.abs(x-cartRoadX(z))<2.5)continue;
    buildMeadowShrub(shrubs,{mesh,matte,round,ground:vegetableGround,x,z,scale});
  }
  for(let i=0;i<5;i++){
    const x=-28.5-i*2.25,z=-15-leftRandom()*4;
    buildMeadowShrub(shrubs,{mesh,matte,round,ground:vegetableGround,x,z,scale:.65+leftRandom()*.55});
  }
  batchParts(shrubs);
  const stones=addGroup(THREE,scene,'Vegetable Garden edge stones'),shadows=[];
  for(const [i,x,z,s] of [[1,-11.0,5.1,.48],[2,7.8,3.7,.51],[3,-11.5,-4,.62],[4,10.2,-4.6,.52],[5,-12.8,-10.4,.5],[6,12.8,-10.4,.6]]){
    const root=addGroup(THREE,stones,'Garden rock '+i,x,vegetableGround(x,z),z);
    mesh(round,matte(0xadaf9d),0,s*.31,0,s,.45*s,.7*s,root).rotation.y=i*.7;
    shadows.push({object:root,rx:s,rz:s*.65});
  }
  const cue=(key,root)=>playVegetableSound(playCue,key,root);
  const inventory=addVegetableGardenInventory(THREE,{scene,surface,template,ground:vegetableGround,mesh,matte,round,box,batchParts,shadows,stones});
  const harvest=createVegetableHarvest(THREE,{scene,inventory,ground:vegetableGround,template,surface,mesh,matte,round,batchParts,cue});
  const actions=addVegetableGardenActions(THREE,{inventory,mesh,matte,round,ground:vegetableGround,startSceneRide,harvest,reducedMotion,cue});
  const planting=addVegetablePlanting(THREE,{scene,inventory,harvest,ground:vegetableGround,mesh,matte,round,box,batchParts,cue});
  const farmer=createVegetableFarmer(THREE,{scene,inventory,harvest,planting,template,ground:vegetableGround,mesh,matte,round,cue});
  harvest.finishBuild();
  const shadowSystem=createSoftShadows(THREE,{scene,ground:vegetableGround,objects:shadows,
    name:'Vegetable Garden soft shadows',color:0x384c2d,opacity:.3});

  const clock=createEnvironmentClock(reducedMotion);
  const clouds=createInteractiveClouds(THREE,{scene,sceneId,mesh,matte,round,batchParts,clock,
    positions:[[-10,4.2,-18],[0,3.8,-22],[10,4.2,-18]],bounds:[-22,19],idPrefix:'move-vegetable-cloud-'});
  const blades=[];
  for(let i=0;i<470;i++){
    const x=-28+random()*53,z=-17+random()*23;
    if(Math.abs(x-vegetablePathX(z))<1.18||Math.abs(z+15.4)<.75||Math.abs(x-cartRoadX(z))<1.7)continue;
    blades.push({x,z,y:vegetableGround(x,z),h:.11+random()*.16,phase:random()*Math.PI*2,lean:(random()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x6f9f48),blades.length);
  grass.name='Vegetable Garden wind grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.12,frequency:1.15});
  function pose(){clouds.pose();poseWind(clock.time,1);}
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  // Tap-only extras for scenery that had no interaction: rocks hop, irrigation water ripples, hills and greenery bounce.
  const tapFx=[
    createHopTaps(stones.children.map((object,i)=>({id:'hop-rock-'+(i+1),object})),{reducedMotion,sceneId}),
    createWaveTaps([{id:'wave-irrigation',object:channel,water,glints}],{reducedMotion,sceneId}),
    createPulseTaps([{id:'pulse-greenery',object:shrubs},{id:'pulse-hills',object:hills}],{reducedMotion,sceneId,amp:.08}),
  ];
  const tapTargets=[...actions.tapTargets,...tapFx.flatMap(f=>f.tapTargets),...harvest.tapTargets,...clouds.tapTargets];
  const preview=id=>tapTargets.find(t=>t.id==='tap-vegetable-'+id)?.onTap();
  const modules=composeLifecycle({clouds,actions,harvest,planting,farmer,fx:{update:dt=>{for(const f of tapFx)f.update(dt);},reset:()=>{for(const f of tapFx)f.reset();},captureState:()=>tapFx.map(f=>f.captureState()),restoreState:s=>tapFx.forEach((f,i)=>f.restoreState(s?.[i]))}});
  const ambient=createAmbientCue({cues:['birds','breeze','irrigation'],play:key=>cue(key,key==='irrigation'?channel:undefined)});
  return {...template.complete({music:vegetableMusic,
    intro:{duration:5,cameraOffset:[-.85,.48,.55],cues:[
      // A pre-grown sample shows the result of watering; only the intro uses it.
      {at:0,run:()=>harvest.previewRipe('vegetable-tree-1-0')},
      {at:.6,run:()=>preview('flowers-2')},
      {at:1.1,run:()=>preview('sparrows')},
      {at:1.6,run:()=>harvest.previewCollect('vegetable-tree-1-0')},
      {at:2.2,run:()=>preview('cart')},
    ]},dragTargets:[...inventory.dragTargets,...harvest.dragTargets],dropZones:[...inventory.dropZones,...harvest.dropZones],inventory:{order:inventory.order,surface},tapGuide:true,tapTargets,
    update(dt){if(clock.update(dt))pose();actions.update(dt);harvest.update(dt);planting.update(dt);farmer.update(dt);for(const f of tapFx)f.update(dt);ambient.update(dt);shadowSystem.update();},
    reset(){ambient.reset();clock.reset();clouds.reset();actions.reset();inventory.reset();harvest.reset();planting.reset();farmer.reset();for(const f of tapFx)f.reset();pose();shadowSystem.update();},
    captureState(){return {time:clock.time,...ambient.captureState(),...modules.captureState()};},
    restoreState(state){ambient.restoreState(state);clock.restore(Number.isFinite(state?.time)?state.time:0);modules.restoreState(state);pose();shadowSystem.update();}
  }),getHarvestOrders:harvest.getOrders};
}
