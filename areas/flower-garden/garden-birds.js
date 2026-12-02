import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Closed flight path, taking off and landing exactly on the roof ridge. */
export function roofBirdPose(home, progress, out) {
  const t = clamp(progress, 0, 1);
  const a = t * TAU;
  out.x = home.x + Math.sin(a) * 2.25;
  out.z = home.z + (1 - Math.cos(a)) * 1.7;
  out.y = home.y + 2.25 * Math.pow(Math.sin(Math.PI * t), .7);
  out.yaw = Math.atan2(Math.cos(a) * 2.25, Math.sin(a) * 1.7);
  if (t === 0 || t === 1) { out.x = home.x; out.y = home.y; out.z = home.z; }
  return out;
}

export function skyBirdPose(index, time, out) {
  const a = time * .24 + .65;
  const row = Math.ceil(index / 2);
  const side = index === 0 ? 0 : (index % 2 ? -1 : 1);
  const yaw = Math.atan2(-Math.sin(a) * 16, Math.cos(a) * 12);
  const lateral = side * row * .85, back = row * 1.05;
  out.x = Math.cos(a) * 16 + Math.cos(yaw) * lateral - Math.sin(yaw) * back;
  out.z = 3 + Math.sin(a) * 12 - Math.sin(yaw) * lateral - Math.cos(yaw) * back;
  out.y = 12 + Math.sin(a * 2) * .7 - row * .12;
  out.yaw = yaw;
  return out;
}

/** Combine colored low-poly body parts into one shared geometry per plumage. */
function makeBody(THREE, coat, belly) {
  const facet = new THREE.IcosahedronGeometry(1, 0);
  const source = facet.index ? facet.toNonIndexed() : facet;
  const vertices = [], colors = [];
  const vector = new THREE.Vector3();
  const color = new THREE.Color();
  const attr = source.getAttribute('position');
  function part(hex, x,y,z, sx,sy,sz, pitch=0) {
    color.setHex(hex);
    for (let i=0;i<attr.count;i++) {
      vector.fromBufferAttribute(attr,i);
      vector.set(vector.x*sx,vector.y*sy,vector.z*sz);
      const py=vector.y*Math.cos(pitch)-vector.z*Math.sin(pitch);
      const pz=vector.y*Math.sin(pitch)+vector.z*Math.cos(pitch);
      vertices.push(x+vector.x,y+py,z+pz);
      colors.push(color.r,color.g,color.b);
    }
  }
  part(coat,0,.15,0,.125,.125,.19);
  part(belly,0,.13,.075,.10,.10,.13);
  part(coat,0,.25,.13,.095,.095,.092);
  part(0xe9a747,0,.23,.232,.045,.026,.065);
  part(coat,0,.15,-.20,.075,.035,.125,-.25);
  for (const side of [-1,1]) {
    part(0x302924,side*.067,.269,.175,.018,.019,.018);
    part(0xd99855,side*.044,.025,.01,.026,.035,.051);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  if(source!==facet) source.dispose();
  facet.dispose();
  return geometry;
}

export function addGardenBirds(THREE, { scene, shelters, reducedMotion }) {
  const root = new THREE.Group();
  root.name = 'Flower Garden ambient birds';
  scene.add(root);
  const palette = [[0xa66b42,0xf1d2a2],[0x6d9bb8,0xe0e8dc],[0x9a8b80,0xf1e1ce]];
  const bodyGeometries = palette.map(([coat,belly])=>makeBody(THREE,coat,belly));
  const bodyMaterial = new THREE.MeshLambertMaterial({vertexColors:true});
  const wingMaterials = palette.map(([coat])=>new THREE.MeshLambertMaterial({color:coat}));
  const wingGeometry = new THREE.IcosahedronGeometry(1,0);
  const roof = [], flock = [];
  function bird(name,index,scale) {
    const actor = new THREE.Group();
    actor.name = name;
    actor.scale.setScalar(scale);
    root.add(actor);
    const variant=index%palette.length;
    actor.add(new THREE.Mesh(bodyGeometries[variant],bodyMaterial));
    const wings = [-1,1].map(side=>{
      const pivot = new THREE.Group();
      pivot.position.set(side*.1,.165,-.015);
      const mesh = new THREE.Mesh(wingGeometry,wingMaterials[variant]);
      mesh.position.set(side*.13,0,-.045);
      mesh.scale.set(.17,.035,.105);
      pivot.add(mesh);
      actor.add(pivot);
      return pivot;
    });
    return {actor,wings,pose:{},gate:createAnimationDistanceGate()};
  }
  function apply(b,p,flying,time,peck=0,force=false,dt=0,player=null) {
    // Travel stays continuous; expensive cosmetic pose updates are scheduled.
    b.actor.position.set(p.x,p.y,p.z);
    b.actor.rotation.y=p.yaw;
    if(!b.gate(dt,player,b.actor.position,force)) return;
    b.actor.rotation.x=flying?-.10:peck*.28;
    b.wings.forEach((wing,i)=>{
      const side=i===0?-1:1;
      wing.rotation.z=side*(flying?Math.sin(time*17+i*0.03)*.78:-.9);
    });
  }
  for(const shelter of shelters) {
    for(let i=0;i<3;i++){
      const b=bird(shelter.kind+' roof bird '+(i+1),i,1.22);
      b.home={x:shelter.x,y:shelter.y+.018,z:shelter.z+(i-1)*.65,yaw:i===1?Math.PI:.2+i*.45};
      b.index=i; b.elapsed=0; b.wait=10+i*4+(shelter.kind==='cow'?0:3); b.flight=0; b.near=false;
      roof.push(b);
    }
  }
  for(let i=0;i<5;i++) flock.push(bird('Sky flock bird '+(i+1),i,1.55));
  let time=0, disposed=false;
  function reset(){
    time=0;
    for(const [i,b] of roof.entries()){
      b.elapsed=0; b.flight=0; b.near=false; b.wait=10+b.index*4+(i>=3?3:0);
      apply(b,b.home,false,0,0,true);
    }
    for(const [i,b] of flock.entries()){
      b.actor.visible=!reducedMotion?.();
      apply(b,skyBirdPose(i,0,b.pose),true,0,0,true);
    }
  }
  reset();
  return {
    update(dt,player){
      if(disposed || !Number.isFinite(dt) || dt<=0) return;
      time+=dt;
      const still=Boolean(reducedMotion?.());
      for(const b of roof){
        const distance=player?Math.hypot(player.x-b.home.x,player.z-b.home.z):Infinity;
        const near=distance< (b.near?4.1:2.8);
        const startled=near&&!b.near;
        b.near=near;
        if(still){
          b.flight=0; b.elapsed=0;
          apply(b,b.home,false,time,0,true);
          continue;
        }
        b.elapsed+=dt;
        if(!b.flight&&(startled||b.elapsed>=b.wait)) { b.flight=.00001; b.elapsed=0; }
        if(b.flight){
          b.flight+=dt/5.5;
          if(b.flight>=1){
            b.flight=0; b.elapsed=0; b.wait=14+b.index*3;
            apply(b,b.home,false,time,0,true);
          }else{
            apply(b,roofBirdPose(b.home,b.flight,b.pose),true,time+b.index*.2,0,false,dt,player);
          }
        }else{
          const peck=Math.pow(Math.max(0,Math.sin(time*1.8+b.index*2.2)),9);
          apply(b,b.home,false,time,peck,false,dt,player);
        }
      }
      for(const [i,b] of flock.entries()){
        b.actor.visible=!still;
        if(!still) apply(b,skyBirdPose(i,time,b.pose),true,time+i*.13,0,false,dt,player);
      }
    },
    reset,
    unload(){
      if(disposed)return;
      disposed=true;
      root.removeFromParent();
      for(const geometry of [...bodyGeometries,wingGeometry])geometry.dispose();
      for(const material of [bodyMaterial,...wingMaterials])material.dispose();
    }
  };
}

/** Static nest attached to the apple tree, so shaking it never leaves the nest floating. */
export function addGardenBirdNest(THREE,{tree,mesh,box,facet,matte}){
  const nest=new THREE.Group();
  nest.name='Bird nest with two chicks';
  nest.position.set(.46,2.58,1.23);
  tree.add(nest);
  const bark=matte(0x855336), twigs=matte(0xb58455), dark=matte(0x735039);
  const chick=matte(0xc99562), beak=matte(0xf4ba51), eyes=matte(0x302924);
  mesh(box,bark,-.23,-.12,-.62,.19,.18,1.4,nest).rotation.y=.36;
  mesh(facet,dark,0,-.04,0,.27,.11,.25,nest);
  const rim=new THREE.TorusGeometry(.23,.055,5,14);
  mesh(rim,twigs,0,.035,0,1,1,1,nest).rotation.x=-Math.PI/2;
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    const twig=mesh(box,i%2?twigs:dark,Math.cos(a)*.23,.065,Math.sin(a)*.23,.13,.035,.035,nest);
    twig.rotation.y=-a+Math.PI/2;
  }
  for(const side of [-1,1]){
    const x=side*.095;
    mesh(facet,chick,x,.115,0,.084,.105,.08,nest);
    mesh(facet,beak,x,.15,.08,.037,.026,.045,nest);
    for(const eye of [-1,1])mesh(facet,eyes,x+eye*.029,.16,.061,.012,.014,.011,nest);
  }
  return nest;
}
