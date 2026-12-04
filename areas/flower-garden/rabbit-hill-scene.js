import { addGroup, addMesh } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { addRabbits } from './garden-rabbits.js';
import { createGardenBatcher } from './garden-batches.js';
import { addRabbitHillApples } from './rabbit-hill-apples.js';
import { addRabbitHillLife } from './rabbit-hill-life.js';
import { addRabbitHillDecor } from './rabbit-hill-decor.js';
import { createHillPlacement } from './rabbit-hill-placement.js';

// A self-contained landscape composition in its own local coordinates.
// No geometry, terrain, lighting, or camera positions from the legacy map.
export function createRabbitHillScene(THREE, { touch, signal, reducedMotion, playCue }) {
  const scene = new THREE.Scene();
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
  // Low, gentle hill behind a clear foreground play space.
  const ground = (x,z) => .95 * Math.exp(-((x/4.7)**2 + ((z+2.8)/3.9)**2)) +
    .18 * Math.exp(-(((x+5)/3)**2 + ((z-1)/4)**2)) +
    .22 * Math.exp(-(((x-8)/3)**2+((z+1)/3)**2));
  const terrain = new THREE.PlaneGeometry(46,38,46,38).rotateX(-Math.PI/2);
  const v=terrain.attributes.position, colors=[], color=new THREE.Color();
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i);
    v.setY(i,ground(x,z));
    color.set(0x8bc765).lerp(new THREE.Color(0xb5db78),.25+.18*Math.sin(x*.65+z*.58));
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true}));
  scene.add(terrainMesh);
  // Background layers are deliberately unobtrusive, no adjacent scene objects.
  for(const [x,z,s,h,c] of [[-17,-24,11,8,0x9ab5a0],[-5,-26,11,9,0xa2bdab],[9,-25,12,10,0x91b39c],[20,-24,10,8,0xa1bda2],[-13,-13,10,4.1,0x85b773],[-4,-17,10,4.5,0x91be77],[8,-16,12,5.0,0x8fb875],[17,-11,9,3.7,0x88b56d]])
    mesh(round,matte(c),x,-.8,z,s,h,6);
  const rand=seededRandom(1847);
  const batchParts=createGardenBatcher(THREE);
  const placement=createHillPlacement(THREE,constrainPosition);
  const trees=[],treeTargets=[];
  const trunkGeo=new THREE.CylinderGeometry(.18,.35,2.5,9);
  const branchGeo=new THREE.CylinderGeometry(.10,.17,1.35,7);
  function tree(x,z,s,movable=false){
    const g=addGroup(THREE,scene,'Meadow tree '+trees.length,x,ground(x,z),z);
    g.scale.setScalar(s);
    mesh(trunkGeo,matte(0xa4774f),0,1.25,0,1,1,1,g).rotation.z=.055;
    for(const side of [-1,1]){
      mesh(branchGeo,matte(0x946844),side*.36,1.9,0,1,1,1,g).rotation.z=-side*.60;
      mesh(round,matte(0xa4774f),side*.19,.13,.13,.32,.17,.29,g);
    }
    for(const [dx,dy,dz,sx,sy,sz,c] of [
      [0,2.65,0,1.05,1.07,.95,0x559b45],[-.82,2.55,.02,.86,.83,.80,0x4b9644],
      [.80,2.75,.08,.89,.91,.84,0x65ae4c],[.18,3.47,-.18,.79,.82,.73,0x80bf59],
      [-.48,3.13,-.52,.77,.77,.72,0x69b44f],[.25,2.62,.69,.80,.67,.63,0x73b950]])
      mesh(round,matte(c),dx,dy,dz,sx,sy,sz,g);
    batchParts(g);
    trees.push({g,home:g.position.clone()});
    if(movable){
      treeTargets.push({id:'hill-tree-'+treeTargets.length,sceneId:'rabbit-hill',object:g,dragSurface:terrainMesh,constrainPosition:p=>constrainPosition(p,.7)});
      placement.register(g,.35*s);
    }
  }
  tree(6.8,-3.25,1.15,true);tree(-7.2,-4.0,.92,true);
  tree(-7.7,.25,1.35,true);tree(7.8,-.45,1.35,true);
  tree(8.5,-8,.85);tree(-3.6,-8,.82);tree(-10,-5.5,1.2);tree(10.5,-5.5,1.14);tree(2.8,-10,.94);
  const apples=addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion,placement,constrainPosition});
  // Broad curved meadow trail creates depth, rather than a stage in empty grass.
  const trailPos=[],trailIdx=[];
  const segments=44;
  for(let i=0;i<=segments;i++){
    const t=i/segments,z=6-t*16,x=-.8+2.1*Math.sin(t*3.6)-2.7*Math.exp(-(((z-2.95)/2.1)**2)),w=.72+.20*Math.sin(t*3);
    for(const dx of [-w,w])trailPos.push(x+dx,ground(x+dx,z)+.045,z);
    if(i<segments){const j=2*i;trailIdx.push(j,j+2,j+1,j+1,j+2,j+3);}
  }
  const trailGeo=new THREE.BufferGeometry();trailGeo.setAttribute('position',new THREE.Float32BufferAttribute(trailPos,3));trailGeo.setIndex(trailIdx);trailGeo.computeVertexNormals();
  const trail=new THREE.Mesh(trailGeo,new THREE.MeshLambertMaterial({color:0xe7d4a0,side:THREE.DoubleSide}));trail.name='Meadow winding path';scene.add(trail);
  const flowers=addGroup(THREE,scene,'Flower borders');
  const flowerColors=[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4];
  for(const side of [-1,1]) for(let i=0;i<56;i++){
    const x=side*(4.2+rand()*4.0),z=-5.8+rand()*11.0,y=ground(x,z),h=.18+rand()*.24;
    mesh(box,matte(0x549b47),x,y+h/2,z,.04,h,.04,flowers);
    mesh(facet,matte(flowerColors[i%4]),x,y+h,z,.15,.10,.15,flowers);
    mesh(facet,matte(0xf6b942),x,y+h+.065,z,.068,.055,.068,flowers);
  }
  // Taller, larger foreground flowers provide a near layer at both frame edges.
  for(const side of [-1,1])for(let i=0;i<15;i++){
    const x=side*(4.4+rand()*2.2),z=3.5+rand()*2.0,y=ground(x,z),h=.36+rand()*.34;
    mesh(box,matte(0x549b47),x,y+h/2,z,.06,h,.06,flowers);
    for(let k=0;k<5;k++)mesh(round,matte(flowerColors[i%4]),x+Math.cos(k*1.257)*.16,y+h,z+Math.sin(k*1.257)*.16,.13,.055,.13,flowers);
    mesh(round,matte(0xffd247),x,y+h+.055,z,.10,.065,.10,flowers);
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
  const life=addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion});
  for(const [x,z,s] of [[-6.8,-4.6,.75],[6.4,-4.9,1],[8.8,1.7,.65],[-8.9,1.8,.65]])
    for(const dx of [-.4,0,.45]) mesh(round,matte(0x72af57),x+dx*s,ground(x+dx*s,z)+s*.3,z,s*.7,s*.65,s*.63);
  const burrow=addGroup(THREE,scene,'Rabbit burrow',4.5,ground(4.5,-4.5),-4.5);
  placement.register(burrow,.95);
  mesh(round,matte(0x8eb864),0,.48,0,1.05,.76,.8,burrow);
  mesh(round,matte(0x79583e),0,.34,.55,.48,.50,.18,burrow);
  mesh(round,matte(0x493a2d),0,.32,.68,.36,.38,.12,burrow);
  // A few extra colorful wildflower clumps around the edges.
  for(const [x,z] of [[-6.8,3.2],[7.2,4.2],[6.6,-.6],[-3.7,-5.2]]){
    const g=addGroup(THREE,scene,'Sunflower clump',x,ground(x,z),z);
    for(let i=0;i<3;i++){
      const dx=(i-1)*.38,h=.63+i*.13;
      mesh(box,matte(0x4e9145),dx,h/2,0,.055,h,.055,g);
      for(let j=0;j<8;j++)mesh(round,matte(0xffcf40),dx+Math.cos(j*Math.PI/4)*.18,h+Math.sin(j*Math.PI/4)*.18,.02,.12,.12,.07,g);
      mesh(round,matte(0x8c5836),dx,h,.08,.13,.13,.075,g);
    }batchParts(g);
  }
  const trayX=0,trayZ=2.95;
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
  function constrainPosition(point, margin=0) {
    point.z=THREE.MathUtils.clamp(point.z,-4.5+margin,4.5-margin);
    const side=Math.min(8.5,(9.5-point.z)*.99)-margin;
    point.x=THREE.MathUtils.clamp(point.x,-side,side);
    point.y=ground(point.x,point.z);
    return point;
  }
  const decor=addRabbitHillDecor(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,batchParts,constrainPosition,placement});
  const layout={
    patch:{x:-20,z:-15},tray:{x:20,z:-15},
    homes:[[-3.6,1.25,0xe6daca,.25],[-2.05,-2.15,0xc49c79,.2],[.4,-2.6,0xf7efe2,-.1],[3.45,-1.35,0xa38472,-.35],[3.6,.85,0xd1baa5,-.4]],
    rabbitScale:1.7,feedingRadius:1.12,attractionRadius:3.2,supplyX:0,supplyZ:trayZ,
    dropSurface:terrainMesh,constrainPosition,placement,planted:true,regrowSeconds:8,
  };
  const rabbits=addRabbits(THREE,{scene,mesh,box,facet,matte,obstacles:[],collision:()=>({}),
    getTerrainHeight:ground,playerRadius:0,signal,reducedMotion,playCue,feedRabbits:()=>{},batchParts,layout});
  // Soft, opaque contact discs follow actors without real-time shadows.
  const shadowMat=new THREE.MeshLambertMaterial({color:0x76ad5a});
  const shadows=rabbits.tapTargets.map(()=>mesh(circle,shadowMat,0,0,0,.48,1,.34));
  function updateShadows(){
    rabbits.tapTargets.forEach((t,i)=>{
      const p=t.object.position;
      shadows[i].position.set(p.x,ground(p.x,p.z)+.028,p.z);
    });
  }
  const config={id:'rabbit-hill',title:'Rabbit Hill',position:[0,4.1,9.5],target:[0,.95,-1.7],framing:{referenceAspect:16/9,verticalFov:62,minVerticalFov:48},renderScene:scene};
  rabbits.reset();updateShadows();
  return {scene,config,tapTargets:[...rabbits.tapTargets,...apples.tapTargets],dragTargets:[...rabbits.dragTargets,...apples.dragTargets,...decor.dragTargets,...treeTargets],dropZones:[...rabbits.dropZones,...apples.dropZones,...decor.dropZones,{id:'hill-tree-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>treeTargets.includes(t),onDrop(t,hit){const p=placement.resolve(t.object,hit.point,{margin:.8});if(!p)return false;t.object.position.copy(p);return true;}}],
    update(dt){rabbits.update(dt,null);apples.update(dt);life.update(dt);updateShadows();},reset(){rabbits.reset();apples.reset();life.reset();decor.reset();for(const t of trees)t.g.position.copy(t.home);updateShadows();}};
}
