// Local playset footprints allow touching; foliage and other overhangs are not solid.
export function createHillPlacement(THREE, constrain) {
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
      for(const q of e.positions())if(overlap(own,e.shape,p.x-q.x,p.z-q.z))return false;
    }
    return true;
  }
  function resolve(object,point,{radius,margin,ignore=[],maxSearch=2.8}={}){
    const own=radius===undefined?(entries.get(object)?.shape??shape(.3)):shape(radius);
    const m=margin??extent(own)*.65;
    const first=constrain(point.clone(),m);
    if(free(object,first,own,ignore))return first;
    for(let d=.10;d<=maxSearch+.001;d+=.10){
      const n=Math.max(12,Math.ceil(d*24));
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n,p=constrain(new THREE.Vector3(first.x+Math.cos(a)*d,0,first.z+Math.sin(a)*d),m);
        if(free(object,p,own,ignore))return p;
      }
    }
    return null;
  }
  return {register,free,resolve};
}
