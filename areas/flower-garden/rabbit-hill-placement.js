// Local playset ground footprints, not player collision.
export function createHillPlacement(THREE, constrain) {
  const entries=new Map();
  function register(object,radius,positions=()=>[object.position]){entries.set(object,{radius,positions});}
  function free(object,p,radius=entries.get(object)?.radius??.3,ignore=[]){
    for(const [other,e] of entries){
      if(other===object||ignore.includes(other)||!other.visible)continue;
      for(const q of e.positions())if(Math.hypot(p.x-q.x,p.z-q.z)<radius+e.radius+.06)return false;
    }
    return true;
  }
  function resolve(object,point,{radius=entries.get(object)?.radius??.3,margin=radius*.65,ignore=[],maxSearch=2.8}={}){
    const first=constrain(point.clone(),margin);
    if(free(object,first,radius,ignore))return first;
    for(let d=.35;d<=maxSearch+.001;d+=.35){
      const n=Math.max(12,Math.ceil(d*18));
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n;
        const p=constrain(new THREE.Vector3(first.x+Math.cos(a)*d,0,first.z+Math.sin(a)*d),margin);
        if(free(object,p,radius,ignore))return p;
      }
    }
    return null;
  }
  return {register,free,resolve};
}
