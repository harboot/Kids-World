// Scene-owned polygon water surface, reusable for ponds, lakes and pools.
// Boundary is a simple, star-shaped XZ polygon around the supplied center.
export function createWaterSurface(THREE,{parent,boundary,center,height,colors=[0x459bbd,0x97d8d4],radii}){
  const validPair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
  if(!parent?.isObject3D||!Array.isArray(boundary)||boundary.length<3||!boundary.every(validPair)||
     !validPair(center)||!Number.isFinite(height)||!Array.isArray(colors)||colors.length<2)
    throw new TypeError('Invalid water surface');
  radii=radii??colors.map((_,i)=>i/(colors.length-1));
  if(radii.length!==colors.length||radii[0]!==0||radii.at(-1)!==1||
     radii.some((r,i)=>!Number.isFinite(r)||i>0&&r<=radii[i-1]))throw new RangeError('Invalid water gradient');
  const outline=Object.freeze(boundary.map(p=>Object.freeze([...p])));
  const n=outline.length,edges=[];let area=0;
  for(let i=0;i<n;i++){
    const [x,z]=outline[i],[nx,nz]=outline[(i+1)%n],dx=nx-x,dz=nz-z,len2=dx*dx+dz*dz;
    if(!len2)throw new RangeError('Repeated water boundary vertex');
    area+=x*nz-nx*z;edges.push({x,z,dx,dz,len2});
  }
  if(Math.abs(area)<1e-9)throw new RangeError('Degenerate water surface');
  // Signed distance: positive inside, negative outside, zero on the shoreline.
  function signedDistance(x,z){
    let inside=false,min=Infinity;
    for(const e of edges){
      const t=Math.max(0,Math.min(1,((x-e.x)*e.dx+(z-e.z)*e.dz)/e.len2));
      const dx=x-e.x-e.dx*t,dz=z-e.z-e.dz*t;min=Math.min(min,dx*dx+dz*dz);
      if((e.z>z)!==(e.z+e.dz>z)&&x<e.x+(z-e.z)*e.dx/e.dz)inside=!inside;
    }
    return (inside?1:-1)*Math.sqrt(min);
  }
  if(signedDistance(...center)<=0)throw new RangeError('Water center must be inside the polygon');
  const positions=[center[0],height,center[1]],indices=[],vertexColors=[];
  const appendColor=c=>vertexColors.push(c.r,c.g,c.b);
  appendColor(new THREE.Color(colors[0]));
  const tri=(a,b,c)=>area>0?indices.push(a,b,c):indices.push(a,c,b);
  for(let k=1;k<radii.length;k++){
    const radius=radii[k],color=new THREE.Color(colors[k]);
    for(const [x,z] of outline){
      positions.push(center[0]+(x-center[0])*radius,height,center[1]+(z-center[1])*radius);appendColor(color);
    }
    for(let j=0;j<n;j++){
      const a=1+(k-1)*n+j,b=1+(k-1)*n+(j+1)%n;
      if(k===1)tri(0,b,a);
      else {tri(a-n,b-n,a);tri(b-n,b,a);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(vertexColors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true}));
  mesh.name='Water surface';parent.add(mesh);
  return {mesh,height,boundary:outline,signedDistance,contains:(x,z,margin=0)=>signedDistance(x,z)>=margin-1e-8};
}

/** A small, reusable pool of horizontal fading rings. No timers, allocations or
 * geometry creation in the update loop. Ring radius is capped at the nearest
 * shoreline, including for user-triggered effects such as a frog splash. */
export function createWaterRippleEngine(THREE,{parent,water,ambient=[],capacity=12,reducedMotion=()=>false,color=0xdaf9f6}){
  if(!parent?.isObject3D||!water?.mesh||!Number.isSafeInteger(capacity)||capacity<1||
     !Array.isArray(ambient)||ambient.length>capacity)throw new TypeError('Invalid ripple engine');
  const group=new THREE.Group();group.name='Water ripples';parent.add(group);
  const geo=new THREE.RingGeometry(.90,1,40).rotateX(-Math.PI/2);
  const rings=Array.from({length:capacity},(_,i)=>{
    const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:0}));
    mesh.visible=false;mesh.name='Pooled water ripple '+i;group.add(mesh);
    return {mesh,x:0,z:0,maxRadius:0,age:0,duration:1,strength:0};
  });
  let time=0,cursor=ambient.length;
  function configure(r,x,z,radius,duration,strength){
    if(![x,z,radius,duration,strength].every(Number.isFinite)||radius<=0||duration<=0||strength<=0)return false;
    const cap=Math.min(radius,water.signedDistance(x,z)-.025);
    if(cap<.055)return false;
    r.x=x;r.z=z;r.maxRadius=cap;r.duration=duration;r.strength=Math.min(1,strength);r.age=0;
    r.mesh.position.set(x,water.height+.025,z);
    return true;
  }
  ambient.forEach((spec,i)=>{
    const {x,z,radius=.8,duration=3.4,strength=.30,phase=0}=spec;
    if(!Number.isFinite(phase)||!configure(rings[i],x,z,radius,duration,strength))
      throw new RangeError('Ambient ripple must fit the water');
  });
  function pose(r,progress){
    if(progress<0||progress>=1||!r.strength){r.mesh.visible=false;return;}
    const radius=r.maxRadius*(.12+.88*progress);
    r.mesh.scale.set(radius,1,radius);
    r.mesh.material.opacity=r.strength*Math.min(1,progress*7+.12)*(1-progress);
    r.mesh.visible=true;
  }
  function poseAmbient(){
    for(let i=0;i<ambient.length;i++){
      const r=rings[i],phase=ambient[i].phase??0;
      pose(r,((time/r.duration+phase)%1+1)%1);
    }
  }
  function emit(x,z,{radius=1,duration=1.6,strength=.65}={}){
    if(reducedMotion()||ambient.length===capacity)return false;
    const slot=rings[cursor];
    if(!configure(slot,x,z,radius,duration,strength))return false;
    cursor=ambient.length+(cursor-ambient.length+1)%(capacity-ambient.length);
    pose(slot,0);return true;
  }
  function update(dt){
    if(reducedMotion()){for(const r of rings)r.mesh.visible=false;return;}
    if(!Number.isFinite(dt)||dt<=0)return;
    time+=dt;poseAmbient();
    for(let i=ambient.length;i<rings.length;i++){
      const r=rings[i];if(!r.strength)continue;
      r.age+=dt;pose(r,r.age/r.duration);
      if(r.age>=r.duration)r.strength=0;
    }
  }
  function setTime(value){
    time=Number.isFinite(value)&&value>=0?value:0;
    cursor=ambient.length;
    for(let i=ambient.length;i<rings.length;i++){rings[i].strength=0;rings[i].mesh.visible=false;}
    if(reducedMotion())for(const r of rings)r.mesh.visible=false;else poseAmbient();
  }
  setTime(0);
  return {group,emit,update,reset:()=>setTime(0),setTime};
}
