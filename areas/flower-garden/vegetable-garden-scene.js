import {addGroup,addMesh} from '../../core/geometry.js';
import {seededRandom} from '../../core/random.js';
import {createSceneTemplate} from '../../core/scene-template.js';
import {createInteractiveClouds} from '../../core/interactive-clouds.js';
import {createEnvironmentClock,createInstancedWind} from '../../core/environment-animation.js';
import {createWindBladeGeometry,buildMeadowShrub} from '../../core/objects/vegetation.js';
import {createSoftShadows} from '../../core/soft-shadows.js';
import {addVegetableGardenInventory} from './vegetable-garden-inventory.js';
import {createVegetableHarvest,addVegetablePlanting} from './vegetable-garden-harvest.js';
import {addVegetableGardenActions} from './vegetable-garden-actions.js';
import {vegetableMusic,playVegetableSound} from './vegetable-garden-audio.js';
import {createGardenBatcher} from './garden-batches.js';

export const vegetableGround=(x,z)=>.25+Math.max(0,Math.abs(x)-21)*.035+
  Math.max(0,-z-16)*(.06+.025*Math.cos(x*.4));
export const vegetablePathX=z=>.65*Math.sin(z*.43);
export const vegetableCamera=Object.freeze({position:[0,6.3,12.5],target:[0,1.05,-2.5]});

// Fixed, open soil beds for the later planting and harvesting phases.
export const vegetableBeds=Object.freeze([
  {id:'left-front',x:-3.8,z:1.15,width:4.2,depth:2.65},
  {id:'right-front',x:3.8,z:1.15,width:4.2,depth:2.65},
  {id:'left-middle',x:-4.9,z:-3.0,width:5.4,depth:2.9},
  {id:'right-middle',x:4.9,z:-3.0,width:5.4,depth:2.9},
  {id:'left-rear',x:-5.6,z:-7.5,width:5.9,depth:3.1},
  {id:'right-rear',x:5.6,z:-7.5,width:5.9,depth:3.1},
].map(Object.freeze));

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
  const terrain=new THREE.PlaneGeometry(72,60,72,60).rotateX(-Math.PI/2);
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
    framing:{verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2},
    arena:{minZ:-12,maxHalfWidth:17.5,perspectiveOriginZ:12.5,taper:.78}});

  // Winding sandy trail, with a lighter center and wider irregular edges.
  const vertices=[],indices=[],trailColors=[];
  for(let i=0;i<=91;i++){
    const z=8-i*.235,x=vegetablePathX(z),half=.82+.1*Math.sin(z*1.2);
    for(const [j,dx] of [-half,0,half].entries()){
      vertices.push(x+dx,vegetableGround(x+dx,z)+.028,z);
      c.set(j===1?0xe8cf9e:0xc9ae7e);trailColors.push(c.r,c.g,c.b);
    }
    if(i<91)for(let j=0;j<2;j++){
      const a=i*3+j;indices.push(a,a+1,a+3,a+1,a+4,a+3);
    }
  }
  const trailGeometry=new THREE.BufferGeometry();
  trailGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  trailGeometry.setAttribute('color',new THREE.Float32BufferAttribute(trailColors,3));
  trailGeometry.setIndex(indices);trailGeometry.computeVertexNormals();
  const trail=new THREE.Mesh(trailGeometry,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  trail.name='Vegetable Garden winding path';scene.add(trail);

  // Soil is a thin surface, not a raised obstacle: future crops use the same ground sampler.
  const beds=addGroup(THREE,scene,'Vegetable Garden planting beds');
  const soilShape=new THREE.Shape();
  soilShape.moveTo(-.42,-.5);soilShape.lineTo(.42,-.5);soilShape.lineTo(.5,-.36);
  soilShape.lineTo(.5,.36);soilShape.lineTo(.42,.5);soilShape.lineTo(-.42,.5);
  soilShape.lineTo(-.5,.36);soilShape.lineTo(-.5,-.36);soilShape.closePath();
  const soilGeo=new THREE.ShapeGeometry(soilShape).rotateX(-Math.PI/2);
  const furrows=addGroup(THREE,scene,'Vegetable Garden soil furrows');
  for(const bed of vegetableBeds){
    const y=vegetableGround(bed.x,bed.z);
    const soil=mesh(soilGeo,matte(0x98623c),bed.x,y+.022,bed.z,bed.width,1,bed.depth,beds);
    soil.name='Planting bed '+bed.id;soil.userData.bedId=bed.id;
    for(let row=-1;row<=1;row++){
      const z=bed.z+row*bed.depth*.26;
      mesh(box,matte(0x80502e),bed.x,y+.026,z,bed.width*.79,.012,.11,furrows);
      mesh(box,matte(0xb97d4d),bed.x,y+.03,z+.14,bed.width*.77,.015,.09,furrows);
    }
  }
  batchParts(furrows);

  // Irrigation gutter sits behind the playable beds, leaving the placement arena dry.
  const channel=addGroup(THREE,scene,'Vegetable Garden irrigation channel',0,vegetableGround(0,-11),-13.25);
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
    mesh(round,matte(i%2?0x8ebc80:0xa1c88d),x,.1,z,7.8,3.5+random()*3,6,hills);
  }
  batchParts(hills);
  const shrubs=addGroup(THREE,scene,'Vegetable Garden outer greenery');
  for(let i=0;i<24;i++){
    const x=-26+i*2.25,z=-15-random()*4;
    buildMeadowShrub(shrubs,{mesh,matte,round,ground:vegetableGround,x,z,scale:.65+random()*.55});
  }
  batchParts(shrubs);
  const stones=addGroup(THREE,scene,'Vegetable Garden edge stones'),shadows=[];
  for(const [i,x,z,s] of [[1,-7.8,3.7,.48],[2,7.8,3.7,.51],[3,-11.5,-4,.62],[4,11.8,-4.6,.52],[5,-12.8,-10.4,.5],[6,12.8,-10.4,.6]]){
    const root=addGroup(THREE,stones,'Garden rock '+i,x,vegetableGround(x,z),z);
    mesh(round,matte(0xadaf9d),0,s*.31,0,s,.45*s,.7*s,root).rotation.y=i*.7;
    shadows.push({object:root,rx:s,rz:s*.65});
  }
  const cue=(key,root)=>playVegetableSound(playCue,key,root);
  const inventory=addVegetableGardenInventory(THREE,{scene,surface,template,ground:vegetableGround,mesh,matte,round,box,batchParts,shadows,stones});
  const harvest=createVegetableHarvest(THREE,{scene,inventory,ground:vegetableGround,template,surface,mesh,matte,round,batchParts,cue});
  const actions=addVegetableGardenActions(THREE,{inventory,mesh,matte,round,ground:vegetableGround,startSceneRide,harvest,cue});
  const planting=addVegetablePlanting(THREE,{scene,inventory,harvest,beds:vegetableBeds,ground:vegetableGround,mesh,matte,round,box,batchParts,cue});
  harvest.finishBuild();
  const shadowSystem=createSoftShadows(THREE,{scene,ground:vegetableGround,objects:shadows,
    name:'Vegetable Garden soft shadows',color:0x384c2d,opacity:.3});

  const clock=createEnvironmentClock(reducedMotion);
  const clouds=createInteractiveClouds(THREE,{scene,sceneId,mesh,matte,round,batchParts,clock,
    positions:[[-10,5.6,-18],[0,6.1,-22],[10,5.7,-18]],bounds:[-19,19],idPrefix:'move-vegetable-cloud-'});
  const blades=[];
  for(let i=0;i<425;i++){
    const x=-17+random()*34,z=-15+random()*21;
    if(Math.abs(x-vegetablePathX(z))<1.18||Math.abs(z+11.25)<.75||
      vegetableBeds.some(b=>Math.abs(x-b.x)<b.width/2+.15&&Math.abs(z-b.z)<b.depth/2+.15))continue;
    blades.push({x,z,y:vegetableGround(x,z),h:.11+random()*.16,phase:random()*Math.PI*2,lean:(random()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x6f9f48),blades.length);
  grass.name='Vegetable Garden wind grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.12,frequency:1.15});
  function pose(){clouds.pose();poseWind(clock.time,1);}
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const tapTargets=[...actions.tapTargets,...harvest.tapTargets,...planting.tapTargets];
  const preview=id=>tapTargets.find(t=>t.id==='tap-vegetable-'+id)?.onTap();
  const previewWater=()=>planting.dropZones.find(z=>z.id==='vegetable-water-left-front').onDrop(planting.dragTargets[0]);
  const ambientKeys=['birds','breeze','irrigation'];
  let ambientWait=8,ambientIndex=0;
  return template.complete({music:vegetableMusic,
    intro:{duration:5,cameraOffset:[-.65,.32,.4],cues:[
      {at:.35,run:()=>preview('plant-left-front')},{at:.65,run:previewWater},
      {at:1,run:()=>preview('tomato-1')},{at:1.55,run:()=>preview('flowers-2')},
      {at:2.1,run:()=>preview('corn-1')},{at:2.7,run:()=>preview('sparrow-1')},
    ]},dragTargets:[...clouds.dragTargets,...inventory.dragTargets,...harvest.dragTargets,...planting.dragTargets],dropZones:[...inventory.dropZones,...harvest.dropZones,...planting.dropZones],inventory:{order:inventory.order,surface},tapGuide:true,tapTargets,
    update(dt){if(clock.update(dt))pose();actions.update(dt);harvest.update(dt);planting.update(dt);ambientWait-=dt;if(ambientWait<=0){const key=ambientKeys[ambientIndex++%ambientKeys.length];cue(key,key==='irrigation'?channel:undefined);ambientWait=9;}shadowSystem.update();},
    reset(){ambientWait=8;ambientIndex=0;clock.reset();clouds.reset();actions.reset();inventory.reset();harvest.reset();planting.reset();pose();shadowSystem.update();},
    captureState(){return {time:clock.time,ambientWait,ambientIndex,clouds:clouds.captureState(),actions:actions.captureState(),harvest:harvest.captureState(),planting:planting.captureState()};},
    restoreState(state){ambientWait=state?.ambientWait??8;ambientIndex=state?.ambientIndex??0;clock.restore(Number.isFinite(state?.time)?state.time:0);clouds.restoreState(state?.clouds);actions.restoreState(state?.actions);harvest.restoreState(state?.harvest);planting.restoreState(state?.planting);pose();shadowSystem.update();}
  });
}
