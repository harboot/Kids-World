import {meadowMusic,playMeadowSound} from './windmill-meadow-audio.js';
import { addGroup, addMesh } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { createInstancedWind } from '../../core/environment-animation.js';
import { createInteractiveClouds } from '../../core/interactive-clouds.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
import { buildMeadowShrub, createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { buildMeadowTree, createMeadowTreeGeometries } from '../../core/objects/trees.js';
import {createWindResponse} from '../../core/mechanical-animation.js';
import {addMeadowMechanics} from './windmill-meadow-mechanics.js';
import {addMeadowWildlife} from './windmill-meadow-wildlife.js';
import {addMeadowInventory} from './windmill-meadow-inventory.js';
import { createGardenBatcher } from './garden-batches.js';

export const meadowGround = (x,z) =>
  .22 + .19*Math.sin(x*.36+z*.19) + .13*Math.cos(z*.57-x*.16) +
  .85*Math.exp(-(((x+7)/4.8)**2+((z+5)/4.5)**2)) +
  1.05*Math.exp(-(((x-7)/5)**2+((z+7)/5)**2));
export const meadowPathX = z => -.9+2.1*Math.sin((z+1)*.32);

export function createWindmillMeadowScene(THREE,{scene=new THREE.Scene(),reducedMotion,startSceneRide,playCue}={}){
  scene.name='Windmill Meadow standalone scene';
  scene.background=new THREE.Color(0xf6ad79);
  scene.fog=new THREE.Fog(0xf4b38b,29,65);
  const ambient=new THREE.HemisphereLight(0xffdab0,0x8c9562,2.1);scene.add(ambient);
  const sunlight=new THREE.DirectionalLight(0xffb66b,2.3);
  sunlight.position.set(-3,7,-24);scene.add(sunlight);
  const random=seededRandom(3819),round=new THREE.IcosahedronGeometry(1,1);
  const facet=new THREE.IcosahedronGeometry(1,0),materials=new Map();
  const matte=color=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color,flatShading:true}));
    return materials.get(color);
  };
  const mesh=(geo,mat,x,y,z,sx,sy,sz,parent=scene)=>addMesh(THREE,parent,geo,mat,x,y,z,sx,sy,sz);
  const batchParts=createGardenBatcher(THREE);
  // A broad terrain ribbon with enough tessellation to support placement and shadows.
  const terrain=new THREE.PlaneGeometry(72,62,144,124).rotateX(-Math.PI/2);
  const positions=terrain.attributes.position,colors=[],color=new THREE.Color(),gold=new THREE.Color(0xc2cd72);
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i)-10;
    positions.setZ(i,z);positions.setY(i,meadowGround(x,z));
    color.set(0x83ad59).lerp(gold,.38+.22*Math.sin(x*.32+z*.27));
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const surface=new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  surface.name='Windmill Meadow placement terrain';scene.add(surface);

  const template=createSceneTemplate({id:'windmill-meadow',title:'Windmill Meadow',renderScene:scene,
    ground:meadowGround,preset:'wide-outdoor',position:[0,4.7,10.8],target:[0,1.8,-1.7],
    framing:{verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2},
    arena:{minZ:-6.2,maxHalfWidth:9.5,perspectiveOriginZ:10.8,taper:.72}});
  // Curved trail follows the same sampled surface, with small clearance to avoid z-fighting.
  const vertices=[],indices=[];
  for(let i=0;i<=100;i++){
    const z=-26+i*.35,x=meadowPathX(z),w=.72+.12*Math.cos(z*.3);
    for(const dx of [-w,0,w])vertices.push(x+dx,meadowGround(x+dx,z)+.055,z);
    if(i<100)for(let j=0;j<2;j++){
      const a=i*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4);
    }
  }
  const pathGeo=new THREE.BufferGeometry();
  pathGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));pathGeo.setIndex(indices);pathGeo.computeVertexNormals();
  const trail=new THREE.Mesh(pathGeo,matte(0xdcc08a));trail.name='Curving meadow trail';scene.add(trail);

  // Unlit solar disc sits behind the mountain silhouettes.
  const sun=mesh(round,new THREE.MeshBasicMaterial({color:0xffe6a1,fog:false}),-3,10,-43,4.4,4.4,4.4);
  sun.name='Setting sun';
  const mountains=addGroup(THREE,scene,'Layered sunset mountains');
  for(const [x,z,w,h,c] of [[-29,-37,13,12,0xb38c91],[-15,-37,13,13,0xb78f94],[-3,-36,12,10,0xbe9290],[12,-38,16,14,0xb28a91],[29,-36,14,12,0xba8c89],
    [-24,-25,13,7,0x929779],[-12,-26,11,7,0x9e9b78],[2,-28,12,6,0xada17b],[15,-26,12,8,0x929776],[29,-24,12,8,0x969975]]){
    const peak=mesh(facet,matte(c),x,0,z,w,h,6,mountains);peak.rotation.y=random()*.8;
  }
  batchParts(mountains);
  const treeGeo=createMeadowTreeGeometries(THREE),shadowSpecs=[];
  const borders=addGroup(THREE,scene,'Meadow background shrubs');
  for(let i=0;i<22;i++){
    const x=-22+i*2.15,z=-9.2-random()*5,s=.52+random()*.55;
    if(Math.abs(x-meadowPathX(z))<1.8)continue;
    const tree=addGroup(THREE,scene,'Fixed meadow tree',x,meadowGround(x,z),z);
    tree.scale.setScalar(s);tree.rotation.y=random()*6.28;
    buildMeadowTree(tree,{mesh,matte,round,...treeGeo,batchParts});
    shadowSpecs.push({object:tree,rx:1.1*s,rz:3.2*s,dx:.35*s,dz:2.25*s});
  }
  for(let i=0;i<38;i++){
    const x=-23+random()*46,z=-7.8-random()*9;
    if(Math.abs(x-meadowPathX(z))<2)continue;
    buildMeadowShrub(borders,{mesh,matte,round,ground:meadowGround,x,z,scale:.45+random()*.55});
  }
  batchParts(borders);
  const inventory=addMeadowInventory(THREE,{scene,surface,template,ground:meadowGround,mesh,matte,round,facet,batchParts,treeGeo});
  const wildlife=addMeadowWildlife(THREE,{scene,surface,template,ground:meadowGround,inventory,mesh,matte,round,facet,batchParts,reducedMotion,playCue});
  shadowSpecs.push(...inventory.shadows);
  const shadows=createSoftShadows(THREE,{scene,ground:meadowGround,objects:shadowSpecs,
    name:'Sunset shadows toward camera',color:0x584630,opacity:.46});

  const wind=createWindResponse({reducedMotion});
  const clock={get time(){return wind.travel;}};
  const mechanics=addMeadowMechanics(THREE,{inventory,wind,startSceneRide,playCue});
  const clouds=createInteractiveClouds(THREE,{scene,sceneId:'windmill-meadow',mesh,matte,round,batchParts,clock,
    positions:[[-10,5.9,-17],[1,6.8,-21],[11,6,-17]],bounds:[-17,17],
    idPrefix:'move-meadow-cloud-',color:0xffd8bd,speed:.16,speedStep:.035});
  const blades=[];
  for(let i=0;i<480;i++){
    const x=-16+random()*32,z=-13+random()*19;
    if(Math.abs(x-meadowPathX(z))<1.12)continue;
    blades.push({x,z,y:meadowGround(x,z),h:.13+random()*.24,phase:random()*6.28,lean:(random()-.5)*.24});
  }
  const grass=new THREE.InstancedMesh(createWindBladeGeometry(THREE),matte(0x839f45),blades.length);
  grass.name='Meadow gentle wind grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades,{amplitude:.18,frequency:1.35});
  const pose=()=>{clouds.pose();poseWind(wind.time,wind.strength);};
  pose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  // Reversible sunset/night transition, independent of the reduced-motion wind clock.
  const moon=mesh(round,new THREE.MeshBasicMaterial({color:0xf3edcf,fog:false}),2,13,-43,2.0,2.0,2.0);
  moon.name='Meadow moon';
  const starPoints=[],starRandom=seededRandom(117);
  for(let i=0;i<80;i++)starPoints.push((starRandom()-.5)*100,10+starRandom()*23,-48-starRandom()*5);
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPoints,3));
  const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xfff2ce,size:.22,transparent:true,opacity:0,depthWrite:false,fog:false}));
  stars.name='Meadow night stars';scene.add(stars);
  const daySky=new THREE.Color(0xf6ad79),nightSky=new THREE.Color(0x17254b),
    dayFog=new THREE.Color(0xf4b38b),nightFog=new THREE.Color(0x25385a),
    dayLight=new THREE.Color(0xffb66b),nightLight=new THREE.Color(0x99b6ff),
    dayAmbient=new THREE.Color(0xffdab0),nightAmbient=new THREE.Color(0x9ab4dc);
  const shadowMaterial=scene.getObjectByName('Sunset shadows toward camera').material;
  let night=0,nightTarget=0;
  function poseSky(){
    const k=night*night*(3-2*night);
    scene.background.copy(daySky).lerp(nightSky,k);scene.fog.color.copy(dayFog).lerp(nightFog,k);
    ambient.color.copy(dayAmbient).lerp(nightAmbient,k);ambient.intensity=2.1-1.0*k;
    sunlight.color.copy(dayLight).lerp(nightLight,k);sunlight.intensity=2.3-1.95*k;
    sun.position.y=10-17*k;sun.visible=night<.98;
    moon.position.y=3+8.5*k;moon.visible=night>.35;
    stars.visible=night>.25;stars.material.opacity=Math.max(0,(k-.25)/.75);
    shadowMaterial.opacity=.46-.38*k;
  }
  poseSky();
  let ambience=5;
  const toggleSky=()=>{nightTarget=1-nightTarget;playMeadowSound(playCue,nightTarget?'sunset':'sunrise');return true;};
  const tapTargets=[...wildlife.tapTargets,...mechanics.tapTargets,
    {id:'tap-meadow-sun',sceneId:'windmill-meadow',object:sun,silent:true,onTap:()=>sun.visible&&toggleSky()},
    {id:'tap-meadow-moon',sceneId:'windmill-meadow',object:moon,silent:true,onTap:()=>moon.visible&&toggleSky()}];
  const previewTap=id=>tapTargets.find(t=>t.id==='tap-meadow-'+id).onTap();
  return template.complete({
    music:meadowMusic,tapGuide:true,
    intro:{duration:5,cameraOffset:[-.85,.35,.45],cues:[
      {at:.35,run:()=>previewTap('windmill')},
      {at:.55,run:()=>previewTap('sheep')},
      {at:.9,run:()=>previewTap('tree-1')},
      {at:1.2,run:()=>previewTap('sunflowers-1')},
      {at:1.5,run:()=>previewTap('flowers-butterfly')},
      {at:1.8,run:()=>previewTap('mushrooms')},
      {at:2.1,run:()=>previewTap('kite-child')},
    ]},
    tapTargets,dragTargets:[...inventory.dragTargets,...clouds.dragTargets,...wildlife.dragTargets],dropZones:[...inventory.dropZones,...wildlife.dropZones],
    inventory:{order:inventory.order,surface},
    update(dt){ambience-=dt;if(ambience<=0){playMeadowSound(playCue,night>.65?'crickets':'breeze');ambience=night>.65?5:7;}if(night!==nightTarget){night=nightTarget>night?Math.min(nightTarget,night+dt/4):Math.max(nightTarget,night-dt/4);poseSky();}if(wind.update(dt))pose();mechanics.update(dt);wildlife.update(dt);shadows.update();},
    reset(){ambience=5;night=nightTarget=0;poseSky();wind.reset();clouds.reset();inventory.reset();wildlife.reset();mechanics.reset();pose();shadows.update();},
    captureState(){return {night,nightTarget,time:wind.time,wind:wind.captureState(),clouds:clouds.captureState(),wildlife:wildlife.captureState(),mechanics:mechanics.captureState()};},
    restoreState(state){night=Math.max(0,Math.min(1,state.night??0));nightTarget=state.nightTarget===1?1:0;poseSky();wind.restoreState(state.wind??{time:state.time,travel:state.time});clouds.restoreState(state.clouds);wildlife.restoreState(state.wildlife);mechanics.restoreState(state.mechanics);pose();shadows.update();},
  });
}
