import { createGroundMesh } from '../../core/terrain.js';
import {createAmbientCue} from '../../core/scene-lifecycle.js';
import {addGroup} from '../../core/geometry.js';
import {seededRandom} from '../../core/random.js';
import {createSceneTemplate} from '../../core/scene-template.js';
import {createSoftShadows} from '../../core/soft-shadows.js';
import {createInteractiveClouds} from '../../core/interactive-clouds.js';
import {createInstancedWind} from '../../core/environment-animation.js';
import {buildMeadowTree,createMeadowTreeGeometries} from '../../core/objects/trees.js';
import {buildMeadowShrub,createWindBladeGeometry} from '../../core/objects/vegetation.js';
import {createInstanceBatcher} from '../../core/objects/instance-batcher.js';
import {createFarmModels} from './little-farm-models.js';
import {addFarmExtras,farmRoadZ} from './little-farm-extras.js';
import {addFarmInventory} from './little-farm-inventory.js';
import {addFarmActivities} from './little-farm-activities.js';
import {addFarmWildlife} from './little-farm-wildlife.js';
import {farmMusic,playFarmSound} from './little-farm-audio.js';
import {setupSceneLighting} from '../../core/scene-lighting.js';
import {createSceneKit} from '../../core/scene-kit.js';
import {createSwayTaps,createPulseTaps,createGrowTaps} from './rabbit-hill-tap-fx.js';

// Flat central yard allows stable barn floors, animal movement and future placement.
export const farmGround=(x,z)=>.3+Math.max(0,Math.abs(x)-20)*.025+
  Math.max(0,-z-15)*(.07+.03*Math.cos(x*.4));
export const farmPathX=z=>.7*Math.sin(z*.48);
export function createLittleFarmScene(THREE,{scene=new THREE.Scene(),reducedMotion,playCue,startSceneRide}={}){
  scene.name='Little Farm standalone scene';
  setupSceneLighting(THREE,scene,{sky:0xbfe7f4,fog:[24,62],hemisphere:[0xfff4dd,0x91a36d,2.15],sun:{color:0xffe5b5,position:[-5,10,5]}});
  const random=seededRandom(4117);
  const {round,matte,mesh}=createSceneKit(THREE,scene,{flatShading:true});
  const batchParts=createInstanceBatcher(THREE);
  const light=new THREE.Color(0xa7c66a);
  const surface=createGroundMesh(THREE,{size:[64,54],segments:[64,54],offsetZ:10,height:farmGround,
    tint:(x,z,c)=>c.set(0x80af58).lerp(light,.45+.23*Math.sin(x*.55+z*.41)),name:'Little Farm placement terrain'});scene.add(surface);
  const template=createSceneTemplate({id:'little-farm',title:'Little Farm',renderScene:scene,ground:farmGround,preset:'wide-outdoor',position:[0,6.3,13],target:[0,.95,-2.5],framing:{verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2},arena:{minZ:-12,maxHalfWidth:17.5,perspectiveOriginZ:13,taper:.78}});
  const path=new THREE.BufferGeometry(),vertices=[],indices=[];
  for(let i=0;i<=90;i++){
    const z=-22+i*.34,x=farmPathX(z);
    for(const dx of [-.78,0,.78])vertices.push(x+dx,farmGround(x+dx,z)+.035,z);
    if(i<90)for(let j=0;j<2;j++){const a=i*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4);}
  }
  path.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));path.setIndex(indices);path.computeVertexNormals();
  const trail=new THREE.Mesh(path,matte(0xdac396));trail.name='Farm winding path';scene.add(trail);
  const shadows=[],treeGeo=createMeadowTreeGeometries(THREE),backTrees=[];
  const rear=addGroup(THREE,scene,'Farm distant hills');
  for(let i=0;i<9;i++)mesh(round,matte(i%2?0x88b579:0x9dc18a),-30+i*7.5,.25,-22-random()*7,7,3+random()*3,5,rear);
  batchParts(rear);
  const shrubs=addGroup(THREE,scene,'Farm background shrubs');
  for(let i=0;i<35;i++){
    const side=i>=25, x=side?(i%2?1:-1)*(20+random()*5):-27+i*2.25,z=side?-4-(i-25)*1.4:-17-random()*7;if(Math.abs(x)<3.8)continue;
    const tree=addGroup(THREE,scene,'Farm background tree',x,farmGround(x,z),z);
    const s=.55+random()*.55;tree.scale.setScalar(s);tree.rotation.y=random()*6.28;
    buildMeadowTree(tree,{mesh,matte,round,...treeGeo,batchParts});
    shadows.push({object:tree,rx:1.3*s,rz:1.1*s});backTrees.push({id:'sway-back-tree-'+i,object:tree,amp:.04});
    buildMeadowShrub(shrubs,{mesh,matte,round,ground:farmGround,x:x+.8,z:z+1,scale:.6});
  }
  batchParts(shrubs);
  const models=createFarmModels(THREE,{mesh,matte,round,batchParts});
  function place(name,x,z,yaw,build,rx,rz){
    const g=addGroup(THREE,scene,name,x,farmGround(x,z),z,yaw);build(g);shadows.push({object:g,rx,rz});return g;
  }
  const shelter=place('Open cow shelter',-5.5,-6.6,.12,models.shelter,2.6,1.8);
  const coop=place('Chicken coop',5.1,-6.1,-.13,models.coop,1.7,1.4);
  place('Cow 1',-4.1,-.7,.65,g=>models.cow(g),.95,1.25);
  place('Cow 2',-2.7,1.5,-.75,g=>models.cow(g,{brown:true}),.95,1.25);
  place('Calf',-5.65,-1.45,.9,g=>models.cow(g,{calf:true}),.65,.9);
  for(const [i,x,z,yaw,color] of [[1,2.9,-.8,-.5,0xd89d57],[2,4.7,-.4,.5,0xf3e7d2]])
    place('Hen '+i,x,z,yaw,g=>models.chicken(g,{color}),.42,.5);
  place('Rooster',5.6,-1.9,-.55,g=>models.chicken(g,{color:0xaa5838,rooster:true}),.5,.6);
  place('Chick group',4,.85,0,g=>{for(let i=0;i<3;i++){const chick=addGroup(THREE,g,'Chick '+(i+1),(i-1)*.52,0,0);models.chicken(chick,{color:0xf5d45c,chick:true});}},.85,.35);
  const wildlife=addFarmWildlife(THREE,{scene,surface,template,ground:farmGround,mesh,matte,round,batchParts,playCue,reducedMotion,shadows});
  const activities=addFarmActivities(THREE,{scene,surface,template,ground:farmGround,mesh,matte,round,batchParts,playCue,shadows,wildlife,reducedMotion});
  const extras=addFarmExtras(THREE,{scene,ground:farmGround,mesh,matte,round,batchParts,shadows,playCue,startSceneRide,reducedMotion});
  const inventory=addFarmInventory(THREE,{scene,surface,template,ground:farmGround,mesh,matte,round,batchParts,shadows,wildlife,activities,extras});
  const shadowSystem=createSoftShadows(THREE,{scene,ground:farmGround,objects:shadows,name:'Farm soft shadows',color:0x384c2d,opacity:.35});
  let time=0;
  const ambient=createAmbientCue({cues:['birds','breeze'],play:key=>playFarmSound(playCue,key)});
  const clouds=createInteractiveClouds(THREE,{scene,sceneId:'little-farm',mesh,matte,round,batchParts,clock:{get time(){return time;}},
    positions:[[-9,5.7,-17],[1,6.3,-21],[10,5.7,-17]],bounds:[-18,18],idPrefix:'move-farm-cloud-'});
  const blades=[];
  for(let i=0;i<340;i++){
    const x=-15+random()*30,z=-12+random()*18;
    if(Math.hypot((x+6.6)/.95,(z+2.5)/.65)<1||Math.hypot((x-6.5)/1.05,(z-.9)/.75)<1||Math.abs(z-farmRoadZ)<.8||Math.abs(x-farmPathX(z))<1.3)continue;
    blades.push({x,z,y:farmGround(x,z),h:.12+random()*.15,phase:random()*6.28,lean:(random()-.5)*.2});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x729e48),blades.length);
  grass.name='Farm gentle wind grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.13,frequency:1.2});
  function pose(){clouds.pose();poseWind(time,1);}
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  // Tap-only extras for scenery that had no interaction: trees/fences/wheelbarrow sway, flowers grow, barn parts and hills bounce.
  const sceneryId='little-farm',byName=n=>scene.getObjectByName(n);
  const tapFx=[
    createSwayTaps([...backTrees,{id:'sway-wheelbarrow',object:byName('Farm wheelbarrow'),amp:.1},
      ...extras.fences.map((object,i)=>({id:'sway-fence-'+(i+1),object,amp:.05}))],{reducedMotion,sceneId:sceneryId}),
    createGrowTaps([1,2].map(i=>({id:'grow-flowers-'+i,object:byName('Farm wildflower cluster '+i)})),1.9,sceneryId),
    createPulseTaps([{id:'pulse-shelter',object:shelter},{id:'pulse-coop',object:coop}],{reducedMotion,sceneId:sceneryId,amp:.05,duration:1.2}),
    createPulseTaps([{id:'pulse-shrubs',object:shrubs},{id:'pulse-hills',object:rear}],{reducedMotion,sceneId:sceneryId,amp:.08}),
  ];
  const tapTargets=[...wildlife.tapTargets,...tapFx.flatMap(f=>f.tapTargets),...activities.tapTargets,...extras.tapTargets,...clouds.tapTargets];
  const preview=id=>tapTargets.find(t=>t.id==='tap-farm-'+id)?.onTap();
  return template.complete({music:farmMusic,tapGuide:true,tapTargets,
    intro:{duration:5,cameraOffset:[-.65,.28,.35],cues:[{at:.35,run:()=>preview('cow-1')},{at:1,run:()=>preview('hen-1')},{at:1.45,run:()=>preview('rooster')},{at:2.1,run:()=>preview('mud-2')},{at:2.65,run:()=>preview('pump')}]},dragTargets:[...clouds.dragTargets,...wildlife.dragTargets,...activities.dragTargets,...inventory.dragTargets],dropZones:[...wildlife.dropZones,...activities.dropZones,...inventory.dropZones],inventory:{order:inventory.order,surface},
    update(dt){if(!reducedMotion?.()){time+=dt;pose();}wildlife.update(dt);activities.update(dt);extras.update(dt);for(const f of tapFx)f.update(dt);ambient.update(dt);shadowSystem.update();},
    reset(){time=0;ambient.reset();clouds.reset();activities.reset();wildlife.reset();inventory.reset();extras.reset();for(const f of tapFx)f.reset();pose();shadowSystem.update();},
    captureState(){return {time,...ambient.captureState(),clouds:clouds.captureState(),wildlife:wildlife.captureState(),activities:activities.captureState(),extras:extras.captureState(),fx:tapFx.map(f=>f.captureState())};},
    restoreState(state){ambient.restoreState(state);time=Number.isFinite(state?.time)?state.time:0;clouds.restoreState(state?.clouds);activities.reset();wildlife.restoreState(state?.wildlife);activities.restoreState(state?.activities);extras.restoreState(state?.extras);tapFx.forEach((f,i)=>f.restoreState(state?.fx?.[i]));pose();shadowSystem.update();}
  });
}
