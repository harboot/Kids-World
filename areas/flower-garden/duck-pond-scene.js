import { createRabbitHillShadows } from './rabbit-hill-shadows.js';
import { addGroup,addMesh } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { createWaterRippleEngine } from '../../core/water-surface.js';
import { createSurfacePlacement } from '../../core/surface-placement.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { createEnvironmentClock,wrappedDrift,createInstancedWind } from '../../core/environment-animation.js';
import { buildMeadowFlower,buildMeadowShrub,createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { createMeadowTreeGeometries,buildMeadowTree,meadowTreeTrunkRadius } from '../../core/objects/trees.js';
import { pondMusic,pondSounds,playPondSound } from './duck-pond-audio.js';
import { addDuckPondGameplay } from './duck-pond-gameplay.js';
import { addPondCharacters } from './duck-pond-characters.js';
import { addDuckPondObjects } from './duck-pond-objects.js';
import { createGardenBatcher } from './garden-batches.js';
import { buildDuckPondTerrain,pondPoint,pondRadius } from './duck-pond-terrain.js';

export function createDuckPondScene(THREE,{scene=new THREE.Scene(),reducedMotion,signal,playCue}={}) {
  scene.name='Duck Pond standalone scene';
  scene.background=new THREE.Color(0xb8e1f4);
  scene.fog=new THREE.Fog(0xb8e1f4,27,56);
  scene.add(new THREE.HemisphereLight(0xfff6dc,0x89a876,2.25));
  const sun=new THREE.DirectionalLight(0xffedcf,2.05);sun.position.set(-6,12,7);scene.add(sun);
  const box=new THREE.BoxGeometry(),round=new THREE.IcosahedronGeometry(1,1),facet=new THREE.IcosahedronGeometry(1,0);
  const materials=new Map();
  const matte=c=>{if(!materials.has(c))materials.set(c,new THREE.MeshLambertMaterial({color:c}));return materials.get(c);};
  const mesh=(geo,mat,x,y,z,sx,sy,sz,parent=scene)=>addMesh(THREE,parent,geo,mat,x,y,z,sx,sy,sz);
  const batchParts=createGardenBatcher(THREE),rand=seededRandom(2931);
  const {ground,water,placementSurface}=buildDuckPondTerrain(THREE,{scene,matte});
  const template=createSceneTemplate({id:'duck-pond',title:'Duck Pond',renderScene:scene,ground,framing:{verticalFov:68},arena:{minZ:-6.2,maxHalfWidth:9.5,taper:1.12}});
  const surfacePlacement=createSurfacePlacement(THREE,{constrainArena:template.constrainPosition,ground,water,shoreWidth:.82});
  const ripples=createWaterRippleEngine(THREE,{parent:scene,water,reducedMotion,ambient:[
    {x:-.25,z:-1.35,radius:.90,duration:3.8,phase:.32},
    {x:2.05,z:-.45,radius:.78,duration:3.4,phase:.65},
    {x:.75,z:.65,radius:.62,duration:4.2,phase:.12},
  ]});
  // Distant hills and three-sided vegetation frame all CORE photo angles.
  for(const [x,z,s,h,c] of [[-18,-23,10,7,0x98bb9f],[-6,-26,12,8,0x9bc2a6],[8,-24,11,8,0x8fb8a0],[20,-20,11,7,0x95b99e],[-19,-11,8,4,0x82b77a],[19,-11,8,5,0x81b47a]])
    mesh(round,matte(c),x,-.8,z,s,h,6);
  const treeGeo=createMeadowTreeGeometries(THREE),shadowSpecs=[];
  function tree(x,z,s){
    const g=addGroup(THREE,scene,'Fixed pond-side tree',x,ground(x,z),z);
    g.scale.setScalar(s);g.rotation.y=rand()*Math.PI*2;
    buildMeadowTree(g,{mesh,matte,round,...treeGeo,batchParts});
    surfacePlacement.collision.register(g,meadowTreeTrunkRadius(s));
    shadowSpecs.push({object:g,rx:1.40*s,rz:.94*s,dx:.48*s,dz:-.25*s});
  }
  for(const [x,z,s] of [[-7.4,-7.2,.95],[7.6,-7.2,1.05],[-3.9,-7,.88],[1.4,-8.4,1],[-10,1,.9],[10,1,.95],[-12,-5,1.1],[12,-6,1.2],[-13,3,1.3],[13,3,1.2],[-16,-1,1.45],[16,-2,1.3],[-10,-10,1.2],[10,-11,1.35],[0,-12,.9]])tree(x,z,s);

  // Long narrow bridge at the far left leaves a generous open main basin.
  const bridge=addGroup(THREE,scene,'Arched wooden bridge');
  const bx=-5.25,bz=.85,half=3.85,n=28;
  const ends=[ground(bx,bz-half),ground(bx,bz+half)];
  const deckY=z=>ends[0]+(ends[1]-ends[0])*(z-bz+half)/(2*half)+.035+.63*Math.max(0,1-((z-bz)/half)**2);
  const beam=(x,y1,z1,y2,z2,width,depth,mat)=>{
    const b=mesh(box,mat,x,(y1+y2)/2,(z1+z2)/2,width,depth,Math.hypot(y2-y1,z2-z1),bridge);
    b.rotation.x=-Math.atan2(y2-y1,z2-z1);
  };
  for(let i=0;i<n;i++){
    const a=bz-half+i*2*half/n,b=a+2*half/n;
    beam(bx,deckY(a),a,deckY(b),b,1.32,.13,matte(i%3===0?0xb98452:0xd6a36b));
  }
  for(const side of [-1,1]){
    const x=bx+side*.63;
    for(let i=0;i<4;i++){
      const z=bz-half+2*half*i/3,y=deckY(z);
      mesh(box,matte(0x9b6a42),x,y+.36,z,.13,.82,.14,bridge);
      if(i<3){const next=bz-half+2*half*(i+1)/3,mid=(z+next)/2;
        for(const h of [.30,.68]){beam(x,y+h,z,deckY(mid)+h,mid,.09,.095,matte(0xbe8b58));beam(x,deckY(mid)+h,mid,deckY(next)+h,next,.09,.095,matte(0xbe8b58));}
      }
      if(i===1||i===2)mesh(box,matte(0x936644),x,(y+ground(x,z))/2,z,.17,y-ground(x,z),.18,bridge);
    }
  }
  for(const child of bridge.children){child.position.x-=bx;child.position.z-=bz;}
  bridge.position.set(bx,0,bz);batchParts(bridge);
  // Keep future movable props clear of the bridge's footprint on either surface.
  const bridgeFootprint=new THREE.Vector3(bx,0,bz);
  const reservedBridge=new THREE.Object3D();scene.add(reservedBridge);
  surfacePlacement.collision.register(reservedBridge,{halfX:.76,halfZ:half},()=>[bridgeFootprint]);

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
  fenceLine(-9,-6.8,9,-6.8,12,true);batchParts(fence);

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
    const x=side*(9.8+rand()*6),z=-8+rand()*15;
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

  const clouds=[[-12,7,-14],[-1,7.8,-18],[12,7.2,-14]].map(([x,y,z],i)=>{
    const g=addGroup(THREE,scene,'Drifting pond cloud',x,y,z);
    for(const [dx,dy,s] of [[-1.2,0,.85],[0,.28,1.2],[1.2,-.06,.85],[.35,-.16,.94]])
      mesh(round,matte(0xf8fcff),dx,dy,0,s*1.4,s*.65,s*.75,g);
    batchParts(g);return {g,x,initialX:x,y,z,dragging:false,speed:.19+.045*i};
  });
  const blades=[];
  for(let i=0;i<75;i++){
    const [x,z]=pondPoint(rand()*Math.PI*2,1.32+rand()*.34);
    if(z>5||Math.abs(x-bx)<1.1&&Math.abs(z-bz)>1.8)continue;
    blades.push({x,z,y:ground(x,z),h:.15+rand()*.18,phase:rand()*Math.PI*2,lean:(rand()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x5d9e4e),blades.length);
  grass.name='Gentle pond-side wind';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.16,frequency:1.65});
  const clock=createEnvironmentClock(reducedMotion);
  function pose(){
    const time=clock.time;
    for(const c of clouds)if(!c.dragging)c.g.position.x=wrappedDrift(c.x,time,c.speed,-24,24);
    poseWind(time);
  }
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const cloudTargets=clouds.map((c,i)=>({id:'move-pond-cloud-'+i,sceneId:'duck-pond',object:c.g,
    constrainPosition(p){p.x=Math.max(-24,Math.min(24,p.x));p.y=c.y;p.z=c.z;return p;},
    onDragState(active){c.dragging=active;},
    onDropPosition(p){c.x=p.x-clock.time*c.speed;c.g.position.x=p.x;return true;}}));
  const {minZ,maxZ}=template.arena;
  const arenaContains=(x,z,r)=>z>=minZ+r-1e-7&&z<=maxZ-r+1e-7&&Math.abs(x)<=template.horizontalLimit(z)-r+1e-7;
  const objects=addDuckPondObjects(THREE,{scene,mesh,matte,round,box,treeGeo,batchParts,placementSurface,surfacePlacement,water,ripples,playCue,reducedMotion});
  const characters=addPondCharacters(THREE,{scene,willow:objects.willow,bridge,bridgePosition:[bx+.18,deckY(2.85)+.08,2.85],mesh,round,box,matte,batchParts,placementSurface,playCue,reducedMotion});
  const fixedZone={id:'pond-fixed-drop',sceneId:'duck-pond',object:placementSurface,accepts:t=>characters.fixedTargets.includes(t),onDrop:t=>t.place()};
  const gameplay=addDuckPondGameplay(THREE,{scene,objects,arenaContains,mesh,box,round,facet,matte,batchParts,ground,water,placementSurface,surfacePlacement,ripples,reducedMotion,signal,playCue});
  const byId=id=>[...objects.dragTargets,...characters.fixedTargets].find(t=>t.id===id).object;
  const spec=(id,rx,rz,dx=0,dz=0)=>({object:byId(id),rx,rz,dx,dz});
  const shadows=createRabbitHillShadows(THREE,{scene,ground,name:'Duck Pond soft object shadows',
    heightAt:(x,z)=>water.contains(x,z)?water.height+.012:ground(x,z)+.075,
    objects:[...shadowSpecs,
      spec('pond-willow',1.85,1.40,.42,-.20),
      ...[1,2].map(i=>spec('pond-tree-'+i,1.16,.78,.40,-.21)),
      spec('pond-mother-duck',.71,.55,.10,-.05),
      ...[1,2].map(i=>spec('pond-duckling-'+i,.43,.34,.07,-.03)),
      spec('pond-frog',.44,.36,.08,-.04),
      spec('pond-turtle',.90,.99,.13,-.06),
      spec('pond-bench',.91,.65,.14,-.10),
      spec('pond-boat',.49,.75,.08,-.04),
      spec('pond-bridge',1.15,4.05,.16,-.03),
      {...spec('pond-fisherman',.31,.42),heightAt:(x,z)=>deckY(z)+.075},
    ]});
  const previewTap=id=>gameplay.tapTargets.find(t=>t.id===id).onTap();
  return template.complete({
    music:pondMusic,
    intro:{duration:5,cameraOffset:[-1.15,.85,.6],cues:[
      {at:.45,run:()=>previewTap('tap-pond-mother-duck')},
      {at:1.15,run:()=>previewTap('tap-pond-duckling-1')},
      {at:1.45,run:()=>previewTap('tap-pond-frog')},
      {at:2.65,run:()=>previewTap('tap-pond-lily-1')},
    ]},
    dragTargets:[...objects.dragTargets,...gameplay.dragTargets,...characters.fixedTargets,...cloudTargets],dropZones:[...objects.dropZones,...gameplay.dropZones,fixedZone],
    inventory:{order:[...objects.order,...characters.fixedTargets.map(t=>t.id)],surface:placementSurface},
    // Tapping the pond shows the same bounded ripple used by future actors.
    tapTargets:[...gameplay.tapTargets,...characters.tapTargets,...objects.extras.tapTargets,{id:'duck-pond-water',sceneId:'duck-pond',object:water.mesh,silent:true,onTap({hit}={}){
      const p=hit?.point;if(!p||!surfacePlacement.allows(p.x,p.z,'water'))return false;
      const accepted=ripples.emit(p.x,p.z);
      if(accepted)playPondSound(playCue,pondSounds.ripple,p);
      return objects.extras.onWaterTap()||accepted;
    }}],
    update(dt){if(clock.update(dt))pose();gameplay.update(dt);characters.update(dt);objects.extras.update(dt);ripples.update(dt);shadows.update();},
    reset(){clock.reset();clouds.forEach(c=>{c.x=c.initialX;c.dragging=false;});pose();ripples.reset();objects.reset();gameplay.reset();characters.reset();objects.extras.reset();shadows.update();},
    captureState(){return {time:clock.time,clouds:clouds.map(c=>c.x),gameplay:gameplay.captureState(),characters:characters.captureState(),extras:objects.extras.captureState()};},
    restoreState(state){clock.restore(state.time);clouds.forEach((c,i)=>{c.x=state.clouds?.[i]??c.initialX;c.dragging=false;});pose();ripples.setTime(state.time);if(state.gameplay)gameplay.restoreState(state.gameplay);characters.restoreState(state.characters);objects.extras.restoreState(state.extras);shadows.update();},
  });
}
