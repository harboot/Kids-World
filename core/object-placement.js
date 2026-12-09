// Scene-scoped playset footprints allow touching; foliage and other overhangs are not solid.
export function createObjectPlacement(THREE, constrain) {
  const entries=new Map();
  const shape=s=>typeof s==='number'?{radius:s}:s;
  const extent=s=>s.radius??Math.max(s.halfX,s.halfZ);
  function register(object,footprint,positions=()=>[object.position]){entries.set(object,{shape:shape(footprint),positions});}
  function overlap(a,b,dx,dz){
    dx=Math.abs(dx);dz=Math.abs(dz);
    // Small numerical tolerance permits exact edge-to-edge contact.
    const eps=1e-6;
    if(a.radius!==undefined&&b.radius!==undefined)return Math.hypot(dx,dz)<a.radius+b.radius-eps;
    if(a.radius===undefined&&b.radius===undefined)return dx<a.halfX+b.halfX-eps&&dz<a.halfZ+b.halfZ-eps;
    const c=a.radius!==undefined?a:b,r=a.radius===undefined?a:b;
    return Math.hypot(Math.max(0,dx-r.halfX),Math.max(0,dz-r.halfZ))<c.radius-eps;
  }
  function free(object,p,footprint=entries.get(object)?.shape??.3,ignore=[]){
    const own=shape(footprint);
    for(const [other,e] of entries){
      if(other===object||ignore.includes(other)||!other.visible)continue;
      for(const q of e.positions(object))if(overlap(own,e.shape,p.x-q.x,p.z-q.z))return false;
    }
    return true;
  }
  function blockers(object,p,footprint=entries.get(object)?.shape??.3,ignore=[]){
    const own=shape(footprint), result=[];
    for(const [other,e] of entries){
      if(other===object||ignore.includes(other)||!other.visible)continue;
      if(e.positions(object).some(q=>overlap(own,e.shape,p.x-q.x,p.z-q.z)))result.push(other);
    }
    return result;
  }
  function resolve(object,point,{radius,margin,ignore=[],maxSearch=2.8,constrainPosition=constrain}={}){
    const own=radius===undefined?(entries.get(object)?.shape??shape(.3)):shape(radius);
    const m=margin??extent(own)*.65;
    const first=constrainPosition(point.clone(),m);
    if(!first)return null;
    if(free(object,first,own,ignore))return first;
    for(let d=.10;d<=maxSearch+.001;d+=.10){
      const n=Math.max(12,Math.ceil(d*24));
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n,p=constrainPosition(new THREE.Vector3(first.x+Math.cos(a)*d,0,first.z+Math.sin(a)*d),m);
        if(p&&free(object,p,own,ignore))return p;
      }
    }
    return null;
  }
  return {register,free,resolve,blockers,unregister:object=>entries.delete(object),clear:()=>entries.clear()};
}

/** Ground constraint with scene-specific horizontal bounds and sampled height. */
export function createGroundPlacement({ ground, minZ, maxZ, horizontalLimit }) {
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  return (point, margin=0)=>{
    const m=Math.max(0,Math.min(margin,(maxZ-minZ)/2));
    point.z=clamp(point.z,minZ+m,maxZ-m);
    const side=Math.max(0,horizontalLimit(point.z)-m);
    point.x=clamp(point.x,-side,side);
    point.y=ground(point.x,point.z);
    return point;
  };
}

/** Register a compound root as a single movable object. */
export function createPlacedDragTarget({id,sceneId,object,surface,placement,constrain,footprint,margin}){
  placement.register(object,footprint);
  return {id,sceneId,object,dragSurface:surface,constrainPosition:p=>constrain(p,margin)};
}

// Snap a short fence to a visible neighbor without parenting or merging either root.
export function snapShortFence(object,point,fences,constrain,placement){
  const candidate=constrain(point.clone());
  const snaps=fences.filter(g=>g!==object&&g.visible).flatMap(g=>[-1,1].map(side=>{
    const p=g.position.clone();p.x+=side*1.92;return p;
  })).sort((a,b)=>a.distanceTo(candidate)-b.distanceTo(candidate));
  for(const snap of snaps){
    if(snap.distanceTo(candidate)>.65)break;
    const bounded=constrain(snap.clone());
    if(bounded.distanceTo(snap)<.05&&placement.free(object,bounded))return bounded;
  }
  return null;
}
