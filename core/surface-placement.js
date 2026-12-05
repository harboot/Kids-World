import { createObjectPlacement } from './object-placement.js';

// Surface-aware extension of the existing arena constraint and footprint solver.
// A signed distance measured in world units keeps objects off the shoreline
// even for irregular, non-circular ponds. Land/shore are dry; water is wet.
export function createSurfacePlacement(THREE,{constrainArena,ground,water,shoreWidth=.75}){
  if(typeof constrainArena!=='function'||typeof ground!=='function'||typeof water?.signedDistance!=='function'||
     !Array.isArray(water.boundary)||!Number.isFinite(water.height)||!Number.isFinite(shoreWidth)||shoreWidth<=0)
    throw new TypeError('Invalid surface placement');
  const boundary=water.boundary,edges=[];let area=0;
  for(let i=0;i<boundary.length;i++){
    const [x,z]=boundary[i],[nx,nz]=boundary[(i+1)%boundary.length],dx=nx-x,dz=nz-z,len=Math.hypot(dx,dz);
    area+=x*nz-nx*z;edges.push({x,z,dx,dz,len});
  }
  for(const e of edges){e.ox=Math.sign(area)*e.dz/e.len;e.oz=-Math.sign(area)*e.dx/e.len;}
  const collision=createObjectPlacement(THREE,constrainArena);
  function classify(x,z){
    const d=water.signedDistance(x,z);
    return d>=0?'water':d>=-shoreWidth?'shore':'land';
  }
  function ranges(allowed,margin){
    const types=Array.isArray(allowed)?allowed:[allowed];
    if(!types.length||types.some(v=>!['land','water','shore'].includes(v))||!Number.isFinite(margin)||margin<0)
      throw new TypeError('Invalid allowed placement surface');
    // Land + shore is one contiguous zone, so their internal border need not
    // reject footprints that span both permitted surfaces.
    const out=[];
    if(types.includes('land')&&types.includes('shore'))out.push([-Infinity,-margin]);
    else {
      if(types.includes('land'))out.push([-Infinity,-shoreWidth-margin]);
      if(types.includes('shore')&&margin*2<=shoreWidth)out.push([-shoreWidth+margin,-margin]);
    }
    if(types.includes('water'))out.push([margin,Infinity]);
    return out;
  }
  const inside=(d,interval)=>d>=interval[0]-1e-7&&d<=interval[1]+1e-7;
  function constraint(allowed,margin=0){
    const intervals=ranges(allowed,margin);
    return function constrain(point,arenaMargin=margin){
      if(![point.x,point.z,arenaMargin].every(Number.isFinite)||!intervals.length)return null;
      const start=constrainArena(point.clone(),arenaMargin),d=water.signedDistance(start.x,start.z);
      function finish(p){p.y=water.signedDistance(p.x,p.z)>=0?water.height:ground(p.x,p.z);return point.copy(p);}
      if(intervals.some(r=>inside(d,r)))return finish(start);
      let best=null,bestDistance=Infinity;
      // Search analytic offset edges, testing the true polygon distance and
      // arena after each candidate. Projected points give the nearest snap;
      // vertices and midpoints cover corners or arena-clipped edges.
      const p=new THREE.Vector3();
      for(const interval of intervals){
        const target=Math.max(interval[0],Math.min(interval[1],d));
        const direction=d<interval[0]?1:-1;
        for(const e of edges){
          const t=Math.max(0,Math.min(1,((start.x-e.x)*e.dx+(start.z-e.z)*e.dz)/(e.len*e.len)));
          for(const padding of [.002,.035,.12]){
            const offset=Math.max(interval[0],Math.min(interval[1],target+direction*padding));
            const shift=Math.abs(offset)/e.len;
            // Include tangent offsets for sharp convex corners (e.g. square pools).
            for(const u of [t,0,.5,1,Math.max(0,t-shift),Math.min(1,t+shift)]){
              p.set(e.x+e.dx*u-e.ox*offset,0,e.z+e.dz*u-e.oz*offset);
              constrainArena(p,arenaMargin);
              const distance=(p.x-start.x)**2+(p.z-start.z)**2;
              if(distance>=bestDistance||!inside(water.signedDistance(p.x,p.z),interval))continue;
              best=p.clone();bestDistance=distance;
            }
          }
        }
      }
      return best?finish(best):null;
    };
  }
  function createTarget({id,sceneId,object,surface,allowed,footprint,margin,arenaMargin,positionOffset=0,onPlaced}){
    const clearance=margin??(typeof footprint==='number'?footprint:Math.hypot(footprint.halfX,footprint.halfZ));
    const clamp=constraint(allowed,clearance),arena=arenaMargin??clearance;
    collision.register(object,footprint);
    const constrainPosition=p=>{
      const next=clamp(p,arena);
      if(next)next.y+=positionOffset;
      return next;
    };
    const target={id,sceneId,object,dragSurface:surface,constrainPosition,
      place(point){
        const result=collision.resolve(object,point,{margin:arena,constrainPosition});
        if(!result)return false;
        object.position.copy(object.parent.worldToLocal(result));
        onPlaced?.(object);return true;
      }};
    return target;
  }
  function createDropZone({id,sceneId,surface,targets}){
    return {id,sceneId,object:surface,accepts:t=>targets.includes(t),onDrop:(t,hit)=>t.place(hit.point)};
  }
  return {classify,constraint,createTarget,createDropZone,collision,
    allows:(x,z,allowed,margin=0)=>ranges(allowed,margin).some(r=>inside(water.signedDistance(x,z),r))};
}
