import { addGroup, addMesh } from '../../core/geometry.js';
import { seededRandom } from '../../core/random.js';
import { addRabbits } from './garden-rabbits.js';
import { createGardenBatcher } from './garden-batches.js';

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
    .18 * Math.exp(-(((x+5)/3)**2 + ((z-1)/4)**2));
  const terrain = new THREE.PlaneGeometry(46,38,46,38).rotateX(-Math.PI/2);
  const v=terrain.attributes.position, colors=[], color=new THREE.Color();
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i);
    v.setY(i,ground(x,z));
    color.set(0x8bc765).lerp(new THREE.Color(0xb5db78),.25+.18*Math.sin(x*.65+z*.58));
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  scene.add(new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true})));
  // Background layers are deliberately unobtrusive, no adjacent scene objects.
  for(const [x,z,s,h] of [[-13,-13,10,3.8],[-4,-17,10,4],[8,-16,12,4.8],[17,-11,9,3.4]])
    mesh(round,matte(0x91be77),x,-.8,z,s,h,6);
  function tree(x,z,s) {
    const y=ground(x,z), g=addGroup(THREE,scene,'Meadow tree',x,y,z);
    mesh(box,matte(0xa47a50),0,1.15*s,0,.36*s,2.3*s,.36*s,g);
    for(const [dx,dy,dz,k] of [[0,2.65,0,1],[-.65,2.3,.05,.72],[.6,2.38,.15,.78],[0,3.22,-.18,.67]])
      mesh(round,matte(dy>2.6?0x6aac53:0x4d9747),dx*s,dy*s,dz*s,1.28*s*k,1.02*s*k,1.08*s*k,g);
  }
  tree(-5.8,-2.7,1.12);tree(5.9,-3.6,1.2);tree(-8,-7,.92);tree(8.5,-8,.85);
  const rand=seededRandom(1847);
  const batchParts=createGardenBatcher(THREE);
  const flowers=addGroup(THREE,scene,'Flower borders');
  const flowerColors=[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4];
  for(const side of [-1,1]) for(let i=0;i<23;i++){
    const x=side*(3.7+rand()*1.6),z=-3.8+rand()*6.9,y=ground(x,z),h=.18+rand()*.24;
    mesh(box,matte(0x549b47),x,y+h/2,z,.04,h,.04,flowers);
    mesh(facet,matte(flowerColors[i%4]),x,y+h,z,.15,.10,.15,flowers);
    mesh(facet,matte(0xf6b942),x,y+h+.065,z,.068,.055,.068,flowers);
  }
  batchParts(flowers);
  // Small decorative rocks and mushrooms frame the play space.
  for(const [x,z,s] of [[-4.8,2.8,.48],[4.7,2.4,.4],[4.5,-1.9,.32]]) mesh(facet,matte(0xa9b1a2),x,ground(x,z)+s*.28,z,s,s*.62,s*.8);
  for(const [x,z,s] of [[-4.1,-.8,.24],[-4.5,-1.1,.19],[4.4,.4,.27]]) {
    mesh(box,matte(0xffedce),x,ground(x,z)+s*.5,z,s*.44,s,s*.44);
    mesh(round,matte(0xf17c69),x,ground(x,z)+s,z,s,s*.45,s);
  }
  // A shallow wooden carrot tray, separated from the feeding ground.
  const trayX=0,trayZ=3.55,trayY=ground(trayX,trayZ);
  mesh(box,matte(0xc99255),trayX,trayY+.08,trayZ,3.05,.16,.92);
  mesh(box,matte(0xe0b47a),trayX,trayY+.18,trayZ-.47,3.12,.20,.10);
  mesh(box,matte(0xe0b47a),trayX,trayY+.18,trayZ+.47,3.12,.20,.10);
  for(const side of [-1,1]) mesh(box,matte(0xe0b47a),trayX+side*1.53,trayY+.18,trayZ,.10,.20,.92);
  const layout={
    patch:{x:-20,z:-15},tray:{x:20,z:-15},
    homes:[[-2.55,.7,0xe6daca,.25],[-1.45,-2.0,0xc49c79,.2],[.3,-2.6,0xf7efe2,-.1],[2.35,-1.35,0xa38472,-.35],[2.6,1.05,0xd1baa5,-.4]],
    rabbitScale:1.55,feedingRadius:1.12,supplyX:0,supplyZ:trayZ,
    dropX:-2.65,dropZ:-2.15,dropWidth:5.3,dropDepth:4.5,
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
  const config={id:'rabbit-hill',title:'Rabbit Hill',position:[0,5.6,10.6],target:[0,.85,-.45],renderScene:scene};
  rabbits.reset();updateShadows();
  return {scene,config,tapTargets:rabbits.tapTargets,dragTargets:rabbits.dragTargets,dropZones:rabbits.dropZones,
    update(dt){rabbits.update(dt,null);updateShadows();},reset(){rabbits.reset();updateShadows();}};
}
