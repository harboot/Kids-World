import {addGroup,addMesh} from '../../core/geometry.js';
import {seededRandom} from '../../core/random.js';
import {createSceneTemplate} from '../../core/scene-template.js';
import {createInteractiveClouds} from '../../core/interactive-clouds.js';
import {createEnvironmentClock,createInstancedWind} from '../../core/environment-animation.js';
import {createWindBladeGeometry,buildMeadowShrub} from '../../core/objects/vegetation.js';
import {createSoftShadows} from '../../core/soft-shadows.js';
import {addVegetableGardenInventory,cartRoadX} from './vegetable-garden-inventory.js';
import {createVegetableHarvest,addVegetablePlanting} from './vegetable-garden-harvest.js';
import {createVegetableFarmer} from './vegetable-garden-farmer.js';
import {addVegetableGardenActions} from './vegetable-garden-actions.js';
import {vegetableMusic,playVegetableSound} from './vegetable-garden-audio.js';
import {createGardenBatcher} from './garden-batches.js';

export const vegetableGround=(x,z)=>.25+Math.max(0,Math.abs(x)-21)*.035+
  Math.max(0,-z-16)*(.06+.025*Math.cos(x*.4));
export const vegetablePathX=z=>.65*Math.sin(z*.43);
export const vegetableCamera=Object.freeze({position:[0,6.8,10.5],target:[0,.8,-1]});

export function createVegetableGardenScene(THREE,{scene=new THREE.Scene(),reducedMotion,startSceneRide,playCue}={}){
  const sceneId='vegetable-garden';
  scene.name='Vegetable Garden standalone scene';
  scene.background=new THREE.Color(0xbce9ff);
  scene.fog=new THREE.Fog(0xbce9ff,31,70);
  scene.add(new THREE.HemisphereLight(0xfff7e4,0x91a56e,2.2));
  const sun=new THREE.DirectionalLight(0xffe9b9,2.25);
  sun.position.set(-7,12,5);scene.add(sun);
  const random=seededRandom(5105);
  const materials=new Map(),round=new THREE.IcosahedronGeometry(1,1),box=new THREE.BoxGeometry(1,1,1);
  const matte=color=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,flatShading:true}));
    return materials.get(color);
  };
  const mesh=(geo,mat,x,y,z,w,h,d,parent=scene)=>addMesh(THREE,parent,geo,mat,x,y,z,w,h,d);
  const batchParts=createGardenBatcher(THREE);
  const terrain=new THREE.PlaneGeometry(96,72,96,72).rotateX(-Math.PI/2);
  const p=terrain.attributes.position,colors=[],c=new THREE.Color(),light=new THREE.Color(0xb1d377);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)-12;
    p.setZ(i,z);p.setY(i,vegetableGround(x,z));
    c.set(0x78ac53).lerp(light,.47+.18*Math.sin(x*.5+z*.38)+.07*Math.cos(z*.84));
    colors.push(c.r,c.g,c.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  terrain.computeVertexNormals();
  const surface=new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  surface.name='Vegetable Garden placement terrain';scene.add(surface);
  const template=createSceneTemplate({id:sceneId,title:'Vegetable Garden',renderScene:scene,
    ground:vegetableGround,preset:'wide-outdoor',position:vegetableCamera.position,target:vegetableCamera.target,
    framing:{verticalFov:61,minVerticalFov:61,fitNarrow:true,photoMagnification:1.2},
    arena:{minZ:-14,maxZ:5.8,maxHalfWidth:24,perspectiveOriginZ:10.5,taper:1.32}});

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
  batchParts(hills);
  const shrubs=addGroup(THREE,scene,'Vegetable Garden outer greenery');
  for(let i=0;i<24;i++){
    const x=-26+i*2.25,z=-15-random()*4;
    const scale=.65+random()*.55;
    if(Math.abs(x-cartRoadX(z))<2.5)continue;
    buildMeadowShrub(shrubs,{mesh,matte,round,ground:vegetableGround,x,z,scale});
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
    positions:[[-10,4.2,-18],[0,3.8,-22],[10,4.2,-18]],bounds:[-19,19],idPrefix:'move-vegetable-cloud-'});
  const blades=[];
  for(let i=0;i<425;i++){
    const x=-25+random()*50,z=-17+random()*23;
    if(Math.abs(x-vegetablePathX(z))<1.18||Math.abs(z+15.4)<.75||Math.abs(x-cartRoadX(z))<1.7)continue;
    blades.push({x,z,y:vegetableGround(x,z),h:.11+random()*.16,phase:random()*Math.PI*2,lean:(random()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x6f9f48),blades.length);
  grass.name='Vegetable Garden wind grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.12,frequency:1.15});
  function pose(){clouds.pose();poseWind(clock.time,1);}
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const tapTargets=[...actions.tapTargets,...harvest.tapTargets];
  const preview=id=>tapTargets.find(t=>t.id==='tap-vegetable-'+id)?.onTap();
  const ambientKeys=['birds','breeze','irrigation'];
  let ambientWait=8,ambientIndex=0;
  return {...template.complete({music:vegetableMusic,
    intro:{duration:8,cameraOffset:[-.85,.48,.55],cues:[
      // A pre-grown sample shows the result of watering; only the intro uses it.
      {at:0,run:()=>harvest.previewRipe('vegetable-tree-1-0')},
      {at:1.2,run:()=>preview('flowers-2')},
      {at:2.35,run:()=>preview('sparrows')},
      {at:3.2,run:()=>harvest.previewCollect('vegetable-tree-1-0')},
      {at:4.0,run:()=>preview('cart')},

    ]},dragTargets:[...clouds.dragTargets,...inventory.dragTargets,...harvest.dragTargets],dropZones:[...inventory.dropZones,...harvest.dropZones],inventory:{order:inventory.order,surface},tapGuide:true,tapTargets,
    update(dt){if(clock.update(dt))pose();actions.update(dt);harvest.update(dt);planting.update(dt);farmer.update(dt);ambientWait-=dt;if(ambientWait<=0){const key=ambientKeys[ambientIndex++%ambientKeys.length];cue(key,key==='irrigation'?channel:undefined);ambientWait=9;}shadowSystem.update();},
    reset(){ambientWait=8;ambientIndex=0;clock.reset();clouds.reset();actions.reset();inventory.reset();harvest.reset();planting.reset();farmer.reset();pose();shadowSystem.update();},
    captureState(){return {time:clock.time,ambientWait,ambientIndex,clouds:clouds.captureState(),actions:actions.captureState(),harvest:harvest.captureState(),planting:planting.captureState(),farmer:farmer.captureState()};},
    restoreState(state){ambientWait=state?.ambientWait??8;ambientIndex=state?.ambientIndex??0;clock.restore(Number.isFinite(state?.time)?state.time:0);clouds.restoreState(state?.clouds);actions.restoreState(state?.actions);harvest.restoreState(state?.harvest);planting.restoreState(state?.planting);farmer.restoreState(state?.farmer);pose();shadowSystem.update();}
  }),getHarvestOrders:harvest.getOrders};
}
