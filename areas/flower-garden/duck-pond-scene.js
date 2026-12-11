import {createBenchView} from './duck-pond-bench-view.js';
import {createArchedBridgeModel} from '../../core/objects/park-props.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
import { createInteractiveClouds } from '../../core/interactive-clouds.js';
import { addGroup } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { createWaterRippleEngine } from '../../core/water-surface.js';
import { createSurfacePlacement } from '../../core/surface-placement.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { createEnvironmentClock,createInstancedWind } from '../../core/environment-animation.js';
import { buildMeadowFlower,buildMeadowShrub,createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { createMeadowTreeGeometries,buildMeadowTree,meadowTreeTrunkRadius } from '../../core/objects/trees.js';
import { pondMusic,pondSounds,playPondSound } from './duck-pond-audio.js';
import { addDuckPondGameplay } from './duck-pond-gameplay.js';
import { addPondCharacters } from './duck-pond-characters.js';
import { addDuckPondObjects } from './duck-pond-objects.js';
import { createInstanceBatcher } from '../../core/objects/instance-batcher.js';
import { buildDuckPondTerrain,pondPoint,pondRadius,POND_Z_OFFSET,POND_WIDTH_SCALE } from './duck-pond-terrain.js';
import {createSwayTaps,createRainbowTaps,createGrowTaps,createPulseTaps} from './rabbit-hill-tap-fx.js';
import {setupSceneLighting} from '../../core/scene-lighting.js';
import {createSceneKit} from '../../core/scene-kit.js';

export function createDuckPondScene(THREE,{scene=new THREE.Scene(),reducedMotion,signal,playCue,startSceneRide}={}) {
  scene.name='Duck Pond standalone scene';
  setupSceneLighting(THREE,scene,{sky:0xb8e1f4,fog:[27,56],hemisphere:[0xfff6dc,0x89a876,2.25],sun:{color:0xffedcf,intensity:2.05,position:[-6,12,7]}});
  const {box,round,facet,matte,mesh}=createSceneKit(THREE,scene);
  const batchParts=createInstanceBatcher(THREE),rand=seededRandom(2931);
  const {ground,water,placementSurface}=buildDuckPondTerrain(THREE,{scene,matte});
  const template=createSceneTemplate({id:'duck-pond',title:'Duck Pond',renderScene:scene,ground,preset:'wide-outdoor',position:[0,5.8,12.2],target:[0,1.5,-1.7],framing:{verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2},arena:{minZ:-12,maxHalfWidth:17,perspectiveOriginZ:12.2,taper:.72}});
  const surfacePlacement=createSurfacePlacement(THREE,{constrainArena:template.constrainPosition,ground,water,shoreWidth:.82});
  const ripples=createWaterRippleEngine(THREE,{parent:scene,water,reducedMotion,ambient:[
    {x:-.25,z:-1.35+POND_Z_OFFSET,radius:.90,duration:3.8,phase:.32},
    {x:2.05,z:-.45+POND_Z_OFFSET,radius:.78,duration:3.4,phase:.65},
    {x:.75,z:.65+POND_Z_OFFSET,radius:.62,duration:4.2,phase:.12},
  ]});
  // Distant hills and three-sided vegetation frame all CORE photo angles.
  for(const [x,z,s,h,c] of [[-18,-23,10,7,0x98bb9f],[-6,-26,12,8,0x9bc2a6],[8,-24,11,8,0x8fb8a0],[20,-20,11,7,0x95b99e],[-25,-17,8,4,0x82b77a],[25,-17,8,5,0x81b47a],[-17,25,12,7,0x98bb9f],[0,30,13,8,0x9bc2a6],[18,24,12,7,0x95b99e]])
    mesh(round,matte(c),x,-.8,z,s,h,6);
  const treeGeo=createMeadowTreeGeometries(THREE),shadowSpecs=[],fixedTrees=[];
  function tree(x,z,s){
    const g=addGroup(THREE,scene,'Fixed pond-side tree',x,ground(x,z),z);
    g.scale.setScalar(s);g.rotation.y=rand()*Math.PI*2;fixedTrees.push(g);
    buildMeadowTree(g,{mesh,matte,round,...treeGeo,batchParts});
    surfacePlacement.collision.register(g,meadowTreeTrunkRadius(s));
    shadowSpecs.push({object:g,rx:1.40*s,rz:.94*s,dx:.48*s,dz:-.25*s});
  }
  for(const [x,z,s] of [[-7.4,-15.2,.95],[7.6,-15.2,1.05],[-3.9,-14,.88],[1.4,-16.4,1],[-12,1,.9],[12,1,.95],[-16,-5,1.1],[16,-6,1.2],[-13,3,1.3],[13,3,1.2],[-16,-1,1.45],[16,-2,1.3],[-18,-10,1.2],[19,-11,1.35],[0,-17,.9],[-14,11,1.2],[-9,16,1.3],[-3,18,1.1],[4,17,1.3],[10,15,1.2],[15,10,1.3]])tree(x,z,s);

  // Long narrow bridge at the far left leaves a generous open main basin.
  const bx=-5.25*POND_WIDTH_SCALE,bz=.60+POND_Z_OFFSET,half=4.1;
  const {root:bridge,deckY,footprint}=createArchedBridgeModel(THREE,{parent:scene,mesh,matte,box,batchParts,ground,bx,bz,half});
  // Keep future movable props clear of the bridge's footprint on either surface.
  const bridgeFootprint=new THREE.Vector3(bx,0,bz);
  const reservedBridge=new THREE.Object3D();scene.add(reservedBridge);
  surfacePlacement.collision.register(reservedBridge,footprint,()=>[bridgeFootprint]);

  // Fence protects the background, leaving the foreground and path open.
  const fence=addGroup(THREE,scene,'Pond garden fence');
  function fenceLine(x1,z1,x2,z2,n,includeFirst=false){
    const dx=(x2-x1)/n,dz=(z2-z1)/n;
    for(let i=0;i<=n;i++){
      const x=x1+dx*i,z=z1+dz*i,y=ground(x,z);
      if(i!==0||includeFirst)mesh(box,matte(0xd1a276),x,y+.40,z,.15,.8,.15,fence);
      if(i<n){
        const y2=ground(x+dx,z+dz);
        for(const h of [.25,.57]){
          const rail=mesh(box,matte(0xe5ba89),x+dx/2,(y+y2)/2+h,z+dz/2,.105,.095,Math.hypot(dx,dz),fence);
          rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(dx,y2-y,dz).normalize());
        }
      }
    }
  }
  fenceLine(-18,-13.5,18,-13.5,24,true);batchParts(fence);

  const flowers=addGroup(THREE,scene,'Flower and shrub borders');
  const palette=[0xffd553,0xf48cb1,0xc1a4ee,0xfff3d3];
  // Plant on the outer side of the path, leaving the inner banks available for play.
  for(let i=0;i<26;i++){
    const a=rand()*Math.PI*2,r=1.30+rand()*.18,[x,z]=pondPoint(a,r);
    if(z>4.8||Math.abs(x)>9.5||(x>6.7&&z>0&&z<2.25)||Math.abs(x-bx)<1.05&&Math.abs(z-bz)>1.9)continue;
    const h=.22+rand()*.32;
    buildMeadowFlower(flowers,{mesh,matte,box,facet,round,x,y:ground(x,z),z,h,color:palette[i%4],large:i%7===0});
  }
  for(const side of [-1,1])for(let i=0;i<22;i++){
    const z=-12+rand()*19,x=side*(template.horizontalLimit(z)+1.6+rand()*5);
    if(i%5===0){
      const scale=.6+rand()*.5;
      buildMeadowShrub(flowers,{mesh,matte,round,ground,x,z,scale});
      const anchor=addGroup(THREE,scene,'Pond shrub shadow anchor',x,ground(x,z),z);
      shadowSpecs.push({object:anchor,rx:.91*scale,rz:.59*scale,dx:.16*scale,dz:-.08*scale});
    }
    else buildMeadowFlower(flowers,{mesh,matte,box,facet,round,x,y:ground(x,z),z,h:.25+rand()*.28,color:palette[i%4]});
  }
  // Low reed clusters and pebbles form a natural bank at the sides only.
  for(const a of [2.62,3.22,4.2,5.25]){
    const [x,z]=pondPoint(a,1.065);
    for(let j=0;j<3;j++){
      const px=x+(rand()-.5)*.38,pz=z+(rand()-.5)*.32;
      if(pondRadius(px,pz)<1.01)continue;
      const y=ground(px,pz),h=.38+rand()*.35;
      mesh(box,matte(0x779e45),px,y+h/2,pz,.037,h,.037,flowers);
      mesh(round,matte(0xae895d),px,y+h,pz,.075,.14,.075,flowers);
    }
    const [rx,rz]=pondPoint(a+.09,1.13);
    mesh(facet,matte(0xa6afa5),rx,ground(rx,rz)+.075,rz,.27,.16,.22,flowers);
  }
  batchParts(flowers);

  const clock=createEnvironmentClock(reducedMotion);
  const clouds=createInteractiveClouds(THREE,{scene,sceneId:'duck-pond',mesh,matte,round,batchParts,clock,
    positions:[[-10,5.6,-16],[-1,6,-18],[10,5.7,-16]],idPrefix:'move-pond-cloud-',
    name:()=> 'Drifting pond cloud',bounds:[-24,24],speed:.19,speedStep:.045,
    lobes:[[-1.2,0,.85],[0,.28,1.2],[1.2,-.06,.85],[.35,-.16,.94]],scale:[1.4,.65,.75]});
  const blades=[];
  for(let i=0;i<75;i++){
    const [x,z]=pondPoint(rand()*Math.PI*2,1.32+rand()*.34);
    if(z>5||Math.abs(x-bx)<1.1&&Math.abs(z-bz)>1.8)continue;
    blades.push({x,z,y:ground(x,z),h:.15+rand()*.18,phase:rand()*Math.PI*2,lean:(rand()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x5d9e4e),blades.length);
  grass.name='Gentle pond-side wind';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.16,frequency:1.65});
  function pose(){
    const time=clock.time;
    clouds.pose();
    poseWind(time);
  }
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const {minZ,maxZ}=template.arena;
  const arenaContains=(x,z,r)=>z>=minZ+r-1e-7&&z<=maxZ-r+1e-7&&Math.abs(x)<=template.horizontalLimit(z)-r+1e-7;
  const objects=addDuckPondObjects(THREE,{scene,mesh,matte,round,box,treeGeo,batchParts,placementSurface,surfacePlacement,water,ripples,playCue,reducedMotion});
  const characters=addPondCharacters(THREE,{scene,willow:objects.willow,bridge,bridgePosition:[bx+.18,deckY(2.85+POND_Z_OFFSET)+.08,2.85+POND_Z_OFFSET],mesh,round,box,matte,batchParts,placementSurface,playCue,reducedMotion});
  const fixedZone={id:'pond-fixed-drop',sceneId:'duck-pond',object:placementSurface,accepts:t=>characters.fixedTargets.includes(t),onDrop:t=>t.place()};
  const gameplay=addDuckPondGameplay(THREE,{scene,objects,arenaContains,mesh,box,round,facet,matte,batchParts,ground,water,placementSurface,surfacePlacement,ripples,reducedMotion,signal,playCue});
  const byId=id=>[...objects.dragTargets,...characters.fixedTargets].find(t=>t.id===id).object;
  const spec=(id,rx,rz,dx=0,dz=0)=>({object:byId(id),rx,rz,dx,dz});
  const shadows=createSoftShadows(THREE,{scene,ground,name:'Duck Pond soft object shadows',
    heightAt:(x,z)=>water.contains(x,z)?water.height+.012:ground(x,z)+.075,
    objects:[...shadowSpecs,
      spec('pond-willow',1.85,1.40,.42,-.20),
      ...[1,2].map(i=>spec('pond-tree-'+i,1.16,.78,.40,-.21)),
      spec('pond-mother-duck',.71,.55,.10,-.05),
      ...[1,2].map(i=>spec('pond-duckling-'+i,.43,.34,.07,-.03)),
      spec('pond-frog',.44,.36,.08,-.04),
      ...['pond-turtle','pond-turtle-2'].map(id=>spec(id,.90,.99,.13,-.06)),
      ...['pond-bench','pond-bench-2'].map(id=>spec(id,1.18,.85,.18,-.13)),
      ...[1,2,3].map(i=>spec('pond-sakura-'+i,1.27,.86,.43,-.23)),
      spec('pond-boat',.49,.75,.08,-.04),
      spec('pond-bridge',1.15,4.05,.16,-.03),
      {...spec('pond-fisherman',.31,.42),heightAt:(x,z)=>deckY(z)+.075},
    ]});
  // Tap-only extras: ordinary trees sway, the fence turns rainbow, flower beds and the borders bounce, the bridge shakes like an earthquake.
  const sceneId='duck-pond',quakeCenter=bridge.position;
  const tapFx=[
    createSwayTaps([...fixedTrees.map((g,i)=>({id:'sway-pond-tree-'+i,object:g,amp:.04})),...[1,2].map(i=>({id:'sway-pond-movable-tree-'+i,object:byId('pond-tree-'+i),amp:.04}))],{reducedMotion,sceneId}),
    createRainbowTaps(THREE,[{id:'rainbow-pond-fence',object:fence}],sceneId),
    createGrowTaps([1,2].map(i=>({id:'grow-pond-flowers-'+i,object:byId('pond-flowers-'+i)})),2,sceneId),
    createPulseTaps([{id:'bounce-pond-borders',object:flowers}],{reducedMotion,sceneId}),
  ];
  const bridgeTap={id:'tap-pond-bridge',sceneId,object:bridge,silent:true,onTap(){
    if(!characters.quake())return false;
    gameplay.scare(quakeCenter,11);objects.extras.scare(quakeCenter,11);return true;
  }};
  const previewTap=id=>gameplay.tapTargets.find(t=>t.id===id).onTap();
  const benchTaps=['pond-bench','pond-bench-2'].map(id=>{const bench=byId(id),view=createBenchView(THREE,bench);return {id:'tap-'+id,sceneId:'duck-pond',object:bench,silent:true,onTap(){return bench.visible&&startSceneRide?.(view)===true;}};});
  return template.complete({tapGuide:true,
    music:pondMusic,
    intro:{duration:5,cameraOffset:[-1.15,.85,.6],cues:[
      {at:.45,run:()=>previewTap('tap-pond-mother-duck')},
      {at:1.15,run:()=>previewTap('tap-pond-duckling-1')},
      {at:1.45,run:()=>previewTap('tap-pond-frog')},
      {at:2.65,run:()=>previewTap('tap-pond-lily-1')},
    ]},
    dragTargets:[...objects.dragTargets,...gameplay.dragTargets,...characters.fixedTargets],dropZones:[...objects.dropZones,...gameplay.dropZones,fixedZone],
    inventory:{order:[...objects.order,...characters.fixedTargets.map(t=>t.id)],surface:placementSurface},
    // Tapping the pond shows the same bounded ripple used by future actors.
    tapTargets:[...gameplay.tapTargets,...clouds.tapTargets,...characters.tapTargets,...objects.extras.tapTargets,...objects.sakura.tapTargets,...benchTaps,bridgeTap,...tapFx.flatMap(f=>f.tapTargets),{id:'duck-pond-water',sceneId:'duck-pond',object:water.mesh,silent:true,onTap({hit}={}){
      const p=hit?.point;if(!p||!surfacePlacement.allows(p.x,p.z,'water'))return false;
      const accepted=ripples.emit(p.x,p.z);
      if(accepted)playPondSound(playCue,pondSounds.ripple,p);
      return objects.extras.onWaterTap()||accepted;
    }}],
    update(dt){if(clock.update(dt))pose();gameplay.update(dt);characters.update(dt);objects.extras.update(dt);objects.sakura.update(dt);for(const f of tapFx)f.update(dt);ripples.update(dt);shadows.update();},
    reset(){clock.reset();clouds.reset();pose();ripples.reset();objects.reset();gameplay.reset();characters.reset();objects.extras.reset();objects.sakura.reset();for(const f of tapFx)f.reset();shadows.update();},
    captureState(){return {time:clock.time,clouds:clouds.captureState(),gameplay:gameplay.captureState(),characters:characters.captureState(),extras:objects.extras.captureState(),sakura:objects.sakura.captureState(),fx:tapFx.map(f=>f.captureState())};},
    restoreState(state){clock.restore(state.time);clouds.restoreState(state.clouds);pose();ripples.setTime(state.time);if(state.gameplay)gameplay.restoreState(state.gameplay);characters.restoreState(state.characters);objects.extras.restoreState(state.extras);objects.sakura.restoreState(state.sakura);tapFx.forEach((f,i)=>f.restoreState(state.fx?.[i]));shadows.update();},
  });
}
