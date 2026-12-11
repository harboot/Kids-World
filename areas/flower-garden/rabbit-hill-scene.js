import { buildMeadowFlower, buildMeadowShrub } from '../../core/objects/vegetation.js';
import { createMeadowTreeGeometries, buildMeadowTree, meadowTreeTrunkRadius } from '../../core/objects/trees.js';
import { addGroup } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { addRabbits } from './garden-rabbits.js';
import { createInstanceBatcher } from '../../core/objects/instance-batcher.js';
import { addRabbitHillApples } from './rabbit-hill-apples.js';
import { addRabbitHillLife } from './rabbit-hill-life.js';
import { buildRabbitHillTerrain, addRabbitHillTrail } from './rabbit-hill-terrain.js';
import { createSoftShadows } from '../../core/soft-shadows.js';
import { addRabbitHillHive } from './rabbit-hill-hive.js';
import { addRabbitHillDecor } from './rabbit-hill-decor.js';
import {addRabbitHillPlayProps} from './rabbit-hill-play-props.js';
import { createObjectPlacement } from '../../core/object-placement.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import {setupSceneLighting} from '../../core/scene-lighting.js';
import {createSceneKit} from '../../core/scene-kit.js';
import {createRainbowTaps,createSwayTaps} from './rabbit-hill-tap-fx.js';

// A self-contained landscape composition in its own local coordinates.
// No geometry, terrain, lighting, or camera positions from the legacy map.
export function createRabbitHillScene(THREE, { touch, signal, reducedMotion, playCue, scene = new THREE.Scene() }) {
  scene.name = 'Rabbit Hill standalone scene';
  // Selective terrain-conforming blob shadows avoid real-time shadow maps.
  setupSceneLighting(THREE,scene,{sky:0xb9e5f4,fog:[26,58],hemisphere:[0xfff7e3,0x8da56b,2.25],sun:{color:0xffeac3,position:[-5,12,8]}});
  const {box,facet,round,matte,mesh}=createSceneKit(THREE,scene);
  const { ground, terrainMesh } = buildRabbitHillTerrain(THREE,{scene,mesh,round,matte});
  const rand=seededRandom(1847);
  const batchParts=createInstanceBatcher(THREE);
  const template=createSceneTemplate({id:'rabbit-hill',title:'Rabbit Hill',renderScene:scene,ground,preset:'wide-outdoor',position:[0,5.4,12],target:[0,1.6,-1.7],framing:{verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2},arena:{minZ:-12,maxHalfWidth:17,perspectiveOriginZ:12,taper:.72}});
  const {constrainPosition}=template;
  const placement=createObjectPlacement(THREE,constrainPosition);
  const trees=[],treeTargets=[];
  const treeGeometries=createMeadowTreeGeometries(THREE);
  function tree(x,z,s,movable=false){
    const g=addGroup(THREE,scene,'Meadow tree '+trees.length,x,ground(x,z),z);
    g.scale.setScalar(s);
    buildMeadowTree(g,{mesh,matte,round,...treeGeometries,batchParts});
    trees.push({g,home:g.position.clone()});
    if(movable){
      treeTargets.push({id:'hill-tree-'+treeTargets.length,sceneId:'rabbit-hill',object:g,dragSurface:terrainMesh,constrainPosition:p=>constrainPosition(p,.7)});
      placement.register(g,meadowTreeTrunkRadius(s));
    }
  }
  tree(-7.7,-5.0,1.35,true);tree(7.8,-5.0,1.35,true);
  tree(8.5,-15,.85);tree(-3.6,-14,.82);tree(-16,-7.5,1.2);tree(16,-7.5,1.14);tree(2.8,-15,.94);
  // Outer gardens remain fixed, filling the side-camera vistas without taking play space.
  for(const [x,z,s] of [[-12,3,1.2],[-13,-1,1.1],[-17,-8,1.35],[-16,-5,1.45],[-15,5,1.0],[12,3,1.2],[13,-1,1.1],[17,-8,1.25],[16,-5,1.45],[15,5,1.0],[-9,-16,1.1],[9,-17,1.0]])tree(x,z,s);
  const outer=addGroup(THREE,scene,'Outer meadow decoration');
  const outerRand=seededRandom(7814);
  for(const side of [-1,1])for(let i=0;i<22;i++){
    const z=-12+outerRand()*18,x=side*(template.horizontalLimit(z)+1.6+outerRand()*5),y=ground(x,z);
    if(i%5===0){const s=.35+outerRand()*.45;mesh(facet,matte(0xa9b1a2),x,y+s*.25,z,s,s*.6,s*.8,outer);}
    else if(i%4===0)buildMeadowShrub(outer,{mesh,matte,round,ground,x,z,scale:.55+outerRand()*.45});
    else buildMeadowFlower(outer,{mesh,matte,box,facet,round,x,y,z,h:.24+outerRand()*.35,color:[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4][i%4]});
  }
  batchParts(outer);
  const apples=addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion,placement,constrainPosition});
  addRabbitHillTrail(THREE,{scene,ground});
  // Background fence and grass tufts.
  const fence=addGroup(THREE,scene,'Wooden meadow fence');
  for(let i=0;i<25;i++){
    const x=-18+i*1.5,z=-13.5,y=ground(x,z);
    mesh(box,matte(0xd6ad79),x,y+.55,z,.16,1.1,.17,fence);
    if(i<24) for(const h of [.35,.76]) mesh(box,matte(0xe5c291),x+.75,ground(x+.75,z)+h,z,1.48,.13,.12,fence);
  }
  batchParts(fence);
  const life=addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion,terrainMesh,placement,constrainPosition});
  const trayX=3.5,trayZ=2.85;
  // Three separate soil circles, flush to the rendered terrain.
  for(const dx of [-.78,0,.78]){
    const x=trayX+dx,z=trayZ;
    const geo=new THREE.CircleGeometry(.32,24).rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    // Sample the existing terrain triangles, rather than the analytic hill,
    // to avoid soil sinking or floating above the low-poly terrain.
    const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
    terrainMesh.updateWorldMatrix(true,false);
    for(let i=0;i<pos.count;i++){
      const wx=x+pos.getX(i),wz=z+pos.getZ(i);
      ray.ray.origin.set(wx,10,wz);
      const y=ray.intersectObject(terrainMesh,false)[0]?.point.y??ground(wx,wz);
      pos.setXYZ(i,wx-x,y-ground(x,z)+.022,wz-z);
    }
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const patch=addGroup(THREE,scene,'Carrot soil circle',x,ground(x,z),z);
    mesh(geo,matte(0x986b45),0,0,0,1,1,1,patch);
    placement.register(patch,.30);
  }
  // Keep actors and props inside the visible foreground, including on 16:9 displays.
  const decor=addRabbitHillDecor(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,batchParts,constrainPosition,placement,playCue,reducedMotion});
  const hive=addRabbitHillHive(THREE,{tree:treeTargets[0].object,mesh,round,matte,playCue,reducedMotion});
  const layout={
    homes:[[-3.6,1.25,0xe6daca,.25],[.4,-2.6,0xf7efe2,-.1],[3.6,.85,0xa38472,-.4]],
    rabbitScale:1.7,feedingRadius:1.12,attractionRadius:3.2,supplyX:trayX,supplyZ:trayZ,
    dropSurface:terrainMesh,constrainPosition,placement,regrowSeconds:8,
  };
  const rabbits=addRabbits(THREE,{scene,mesh,facet,matte,
    getTerrainHeight:ground,signal,reducedMotion,playCue,batchParts,layout});
  const extra=addRabbitHillPlayProps(THREE,{scene,mesh,matte,round,facet,box,batchParts,ground,terrainMesh,placement,constrainPosition,reducedMotion});
  const dragTargets=[...rabbits.dragTargets,...apples.dragTargets,...decor.dragTargets,...life.dragTargets,...treeTargets,...extra.dragTargets];
  const byId=id=>dragTargets.find(t=>t.id===id).object;
  const rock=byId('decor-rocks');
  // Tap-only extras: trees and the basket sway, wooden fences turn rainbow-coloured.
  const tapFx=[
    createSwayTaps([...trees.map((t,i)=>({id:'sway-tree-'+i,object:t.g,amp:.04})),{id:'sway-apple-basket',object:byId('hill-apple-basket'),amp:.14}],{reducedMotion}),
    createRainbowTaps(THREE,[{id:'rainbow-meadow-fence',object:fence},{id:'rainbow-fence-1',object:byId('hill-fence-1')},{id:'rainbow-fence-2',object:byId('hill-fence-2')}]),
  ];
  const shadows=createSoftShadows(THREE,{scene,ground,name:'Rabbit Hill soft object shadows',objects:[
    ...trees.map(({g})=>({object:g,rx:1.40*g.scale.x,rz:.94*g.scale.x,dx:.48*g.scale.x,dz:-.25*g.scale.x})),
    {object:byId('move-apple-tree'),rx:1.70,rz:1.15,dx:.55,dz:-.28},
    ...rabbits.tapTargets.map(t=>({object:t.object,rx:.65,rz:.48,dx:.12,dz:-.06})),
    {object:byId('move-squirrel'),rx:.58,rz:.43,dx:.12,dz:-.06},
    {object:rock.getObjectByName('Liftable rock'),rx:.73,rz:.56,dx:.10,dz:-.06},
    {object:rock,rx:.39,rz:.33,dx:.55,dz:.16},
    ...[0,1].map(i=>({object:byId('decor-shrub-'+i),rx:.91,rz:.59,dx:.16,dz:-.08})),
    ...extra.shadows,
  ]});
  const updateShadows=shadows.update;
  rabbits.reset();updateShadows();
  const dropZones=[...extra.dropZones,...rabbits.dropZones,...apples.dropZones,...decor.dropZones,...life.dropZones,{id:'hill-tree-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>treeTargets.includes(t),onDrop(t,hit){const p=placement.resolve(t.object,hit.point,{margin:.8});if(!p)return false;t.object.position.copy(p);return true;}}];
  // Deterministic inventory: large scenery first, then props, then animals.
  // Consumable carrots and fruit are activities, not inventory entries.
  const orderedIds=['move-apple-tree',...treeTargets.map(t=>t.id),...decor.dragTargets.map(t=>t.id),'hill-apple-basket','move-rabbit-0','move-rabbit-1','move-rabbit-2','move-squirrel',...extra.dragTargets.map(t=>t.id)];
  return template.complete({tapGuide:true,tapTargets:[...rabbits.tapTargets,...apples.tapTargets,...life.tapTargets,...decor.tapTargets,...hive.tapTargets,...extra.tapTargets,...tapFx.flatMap(f=>f.tapTargets)],dragTargets,dropZones,
    inventory:{order:orderedIds,surface:terrainMesh},
    intro:{cues:[
      {at:.55,run:()=>rabbits.tapTargets[0].onTap()},
      {at:1.25,run:()=>rabbits.tapTargets[1].onTap()},
      {at:1.9,run:()=>life.tapTargets[0].onTap()},
      {at:2.35,run:()=>rabbits.tapTargets[2].onTap()},
    ]},
    captureState(){return {rabbits:rabbits.captureState(),apples:apples.captureState(),life:life.captureState(),decor:decor.captureState(),hive:hive.captureState(),extra:extra.captureState(),fx:tapFx.map(f=>f.captureState())};},
    restoreState(state){rabbits.restoreState(state.rabbits);apples.restoreState(state.apples);life.restoreState(state.life);decor.restoreState(state.decor);hive.restoreState(state.hive);extra.restoreState(state.extra);tapFx.forEach((f,i)=>f.restoreState(state.fx?.[i]));updateShadows();},
    update(dt){rabbits.update(dt);apples.update(dt);life.update(dt);decor.update(dt);hive.update(dt);extra.update(dt);for(const f of tapFx)f.update(dt);updateShadows();},reset(){rabbits.reset();apples.reset();life.reset();decor.reset();hive.reset();extra.reset();for(const f of tapFx)f.reset();for(const t of trees)t.g.position.copy(t.home);updateShadows();}});
}
