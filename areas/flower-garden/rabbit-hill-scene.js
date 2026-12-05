import { buildMeadowFlower, buildMeadowShrub, buildMeadowSunflower } from '../../core/objects/vegetation.js';
import { createMeadowTreeGeometries, buildMeadowTree, meadowTreeTrunkRadius } from '../../core/objects/trees.js';
import { addGroup, addMesh } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { addRabbits } from './garden-rabbits.js';
import { createGardenBatcher } from './garden-batches.js';
import { addRabbitHillApples } from './rabbit-hill-apples.js';
import { addRabbitHillLife } from './rabbit-hill-life.js';
import { buildRabbitHillTerrain, addRabbitHillTrail } from './rabbit-hill-terrain.js';
import { addRabbitHillDecor } from './rabbit-hill-decor.js';
import { createObjectPlacement } from '../../core/object-placement.js';
import { createSceneTemplate } from '../../core/scene-template.js';

// A self-contained landscape composition in its own local coordinates.
// No geometry, terrain, lighting, or camera positions from the legacy map.
export function createRabbitHillScene(THREE, { touch, signal, reducedMotion, playCue, scene = new THREE.Scene() }) {
  scene.name = 'Rabbit Hill standalone scene';
  scene.background = new THREE.Color(0xb9e5f4);
  scene.fog = new THREE.Fog(0xb9e5f4, 26, 58);
  scene.add(new THREE.HemisphereLight(0xfff7e3, 0x8da56b, 2.25));
  const sun = new THREE.DirectionalLight(0xffeac3, 2.1);
  sun.position.set(-5, 12, 8);
  // The renderer caches shadow maps; static contact shadows are cheaper here.
  scene.add(sun);
  const box = new THREE.BoxGeometry(), facet = new THREE.IcosahedronGeometry(1,0);
  const round = new THREE.IcosahedronGeometry(1,1);
  const circle = new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2);
  const materials = new Map();
  const matte = color => {
    if (!materials.has(color)) materials.set(color,new THREE.MeshLambertMaterial({color}));
    return materials.get(color);
  };
  const mesh = (geo, mat, x,y,z,sx,sy,sz,parent=scene) => addMesh(THREE,parent,geo,mat,x,y,z,sx,sy,sz);
  const { ground, terrainMesh } = buildRabbitHillTerrain(THREE,{scene,mesh,round,matte});
  const rand=seededRandom(1847);
  const batchParts=createGardenBatcher(THREE);
  const { config, constrainPosition } = createSceneTemplate({id:'rabbit-hill',title:'Rabbit Hill',renderScene:scene,ground});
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
  tree(6.8,-3.25,1.15,true);tree(-7.2,-4.0,.92,true);
  tree(-7.7,.25,1.35,true);tree(7.8,-.45,1.35,true);tree(.8,-4.1,.92,true);
  tree(8.5,-8,.85);tree(-3.6,-8,.82);tree(-10,-5.5,1.2);tree(10.5,-5.5,1.14);tree(2.8,-10,.94);
  // Outer gardens remain fixed, filling the side-camera vistas without taking play space.
  for(const [x,z,s] of [[-12,3,1.2],[-13,-1,1.1],[-11,-7,1.35],[-16,-5,1.45],[-15,5,1.0],[12,3,1.2],[13,-1,1.1],[12,-7,1.25],[16,-5,1.45],[15,5,1.0],[-8,-11,1.1],[9,-12,1.0]])tree(x,z,s);
  const outer=addGroup(THREE,scene,'Outer meadow decoration');
  const outerRand=seededRandom(7814);
  for(const side of [-1,1])for(let i=0;i<22;i++){
    const x=side*(10.3+outerRand()*6),z=-8+outerRand()*14,y=ground(x,z);
    if(i%5===0){const s=.35+outerRand()*.45;mesh(facet,matte(0xa9b1a2),x,y+s*.25,z,s,s*.6,s*.8,outer);}
    else if(i%4===0)buildMeadowShrub(outer,{mesh,matte,round,ground,x,z,scale:.55+outerRand()*.45});
    else buildMeadowFlower(outer,{mesh,matte,box,facet,round,x,y,z,h:.24+outerRand()*.35,color:[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4][i%4]});
  }
  batchParts(outer);
  const apples=addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion,placement,constrainPosition});
  addRabbitHillTrail(THREE,{scene,ground});
  const flowers=addGroup(THREE,scene,'Flower borders');
  const flowerColors=[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4];
  for(const side of [-1,1]) for(let i=0;i<22;i++){
    const x=side*(4.2+rand()*4.0),z=-5.8+rand()*11.0,y=ground(x,z),h=.18+rand()*.24;
    buildMeadowFlower(flowers,{mesh,matte,box,facet,round,x,y,z,h,color:flowerColors[i%4]});
  }
  // Taller, larger foreground flowers provide a near layer at both frame edges.
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side*(4.4+rand()*2.2),z=3.5+rand()*2.0,y=ground(x,z),h=.36+rand()*.34;
    buildMeadowFlower(flowers,{mesh,matte,box,facet,round,x,y,z,h,color:flowerColors[i%4],large:true});
  }
  batchParts(flowers);
  // Small decorative rocks and mushrooms frame the play space.
  for(const [x,z,s] of [[-8.7,2.8,.48],[8.7,2.4,.4],[5.2,-5.4,.32]]) mesh(facet,matte(0xa9b1a2),x,ground(x,z)+s*.28,z,s,s*.62,s*.8);
  for(const [x,z,s] of [[-8.4,3.1,.24],[-8.7,3.5,.19],[8.6,3.3,.27]]) {
    mesh(box,matte(0xffedce),x,ground(x,z)+s*.5,z,s*.44,s,s*.44);
    mesh(round,matte(0xf17c69),x,ground(x,z)+s,z,s,s*.45,s);
  }
  // Background fence, grass tufts, shrubs and a small rabbit burrow.
  const fence=addGroup(THREE,scene,'Wooden meadow fence');
  for(let i=0;i<12;i++){
    const x=-8.25+i*1.5,z=-6.2,y=ground(x,z);
    mesh(box,matte(0xd6ad79),x,y+.55,z,.16,1.1,.17,fence);
    if(i<11) for(const h of [.35,.76]) mesh(box,matte(0xe5c291),x+.75,ground(x+.75,z)+h,z,1.48,.13,.12,fence);
  }
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side*9.35,z=-6.2+i*1.55,y=ground(x,z);
    mesh(box,matte(0xd6ad79),x,y+.36,z,.15,.72,.15,fence);
    if(i<5)mesh(box,matte(0xe5c291),x,ground(x,z+.775)+.43,z+.775,.12,.13,1.50,fence);
  }
  batchParts(fence);
  const life=addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion,terrainMesh,placement,constrainPosition});
  for(const [x,z,s] of [[-6.8,-4.6,.75],[6.4,-4.9,1],[8.8,1.7,.65],[-8.9,1.8,.65]])
    buildMeadowShrub(scene,{mesh,matte,round,ground,x,z,scale:s});
  const burrow=addGroup(THREE,scene,'Rabbit burrow',4.5,ground(4.5,-4.5),-4.5);
  placement.register(burrow,.95);
  mesh(round,matte(0x8eb864),0,.48,0,1.05,.76,.8,burrow);
  mesh(round,matte(0x79583e),0,.34,.55,.48,.50,.18,burrow);
  mesh(round,matte(0x493a2d),0,.32,.68,.36,.38,.12,burrow);
  // A few extra colorful wildflower clumps around the edges.
  for(const [x,z] of [[-6.8,3.2],[6.6,-.6]]){
    const g=addGroup(THREE,scene,'Sunflower clump',x,ground(x,z),z);
    for(let i=0;i<3;i++){
      const dx=(i-1)*.38,h=.63+i*.13;
      buildMeadowSunflower(g,{mesh,matte,box,round,x:dx,h});
    }batchParts(g);
  }
  const trayX=3.5,trayZ=3.65;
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
  const decor=addRabbitHillDecor(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,batchParts,constrainPosition,placement});
  const layout={
    homes:[[-3.6,1.25,0xe6daca,.25],[.4,-2.6,0xf7efe2,-.1],[3.6,.85,0xa38472,-.4]],
    rabbitScale:1.7,feedingRadius:1.12,attractionRadius:3.2,supplyX:trayX,supplyZ:trayZ,
    dropSurface:terrainMesh,constrainPosition,placement,regrowSeconds:8,
  };
  const rabbits=addRabbits(THREE,{scene,mesh,facet,matte,
    getTerrainHeight:ground,signal,reducedMotion,playCue,batchParts,layout});
  // Soft, opaque contact discs follow actors without real-time shadows.
  const shadowMat=new THREE.MeshLambertMaterial({color:0x76ad5a});
  const shadows=rabbits.tapTargets.map(()=>mesh(circle,shadowMat,0,0,0,.48,1,.34));
  function updateShadows(){
    rabbits.tapTargets.forEach((t,i)=>{
      const p=t.object.position;
      shadows[i].visible=t.object.visible;
      shadows[i].position.set(p.x,ground(p.x,p.z)+.028,p.z);
    });
  }
  rabbits.reset();updateShadows();
  const dragTargets=[...rabbits.dragTargets,...apples.dragTargets,...decor.dragTargets,...life.dragTargets,...treeTargets];
  const dropZones=[...rabbits.dropZones,...apples.dropZones,...decor.dropZones,...life.dropZones,{id:'hill-tree-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>treeTargets.includes(t),onDrop(t,hit){const p=placement.resolve(t.object,hit.point,{margin:.8});if(!p)return false;t.object.position.copy(p);return true;}}];
  // Deterministic inventory: large scenery first, then props, then animals.
  // Consumable carrots and fruit are activities, not inventory entries.
  const orderedIds=['move-apple-tree',...treeTargets.map(t=>t.id),...decor.dragTargets.map(t=>t.id),'hill-apple-basket','move-rabbit-0','move-rabbit-1','move-rabbit-2','move-squirrel'];
  const objectQueue=orderedIds.map(id=>{
    const target=dragTargets.find(t=>t.id===id);
    return {id,object:target.object,surface:terrainMesh,place(point,hit){
      const bounded=constrainPosition(point.clone());
      if(Math.hypot(bounded.x-point.x,bounded.z-point.z)>.65)return false;
      const zone=dropZones.find(z=>z.accepts(target));
      return zone ? zone.onDrop(target,{...hit,point:bounded}) : false;
    }};
  });
  return {scene,config,tapTargets:[...rabbits.tapTargets,...apples.tapTargets,...life.tapTargets],dragTargets,dropZones,objectQueue,
    intro(time,before){
      // Familiar animal actions in the assembled scene, staggered during the opening.
      const actions=[[.55,rabbits.tapTargets[0]],[1.25,rabbits.tapTargets[1]],[1.9,life.tapTargets[0]],[2.35,rabbits.tapTargets[2]]];
      for(const [at,target] of actions)if(before<at&&time>=at)target.onTap();
    },
    update(dt){rabbits.update(dt);apples.update(dt);life.update(dt);updateShadows();},reset(){rabbits.reset();apples.reset();life.reset();decor.reset();for(const t of trees)t.g.position.copy(t.home);updateShadows();}};
}
