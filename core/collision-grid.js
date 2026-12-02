// Broad phase only: preserve narrow-phase tests and original obstacle ordering.
// Explicitly marked immutable XZ bounds are indexed; all other colliders remain live.
export function createCollisionGrid(obstacles, {cellSize=8, radius=.34}={}) {
  if(!Number.isFinite(cellSize)||cellSize<=0||!Number.isFinite(radius)||radius<0)throw new RangeError('Invalid collision grid dimensions');
  const cells=new Map(), fallback=[];
  const length=obstacles.length;
  let indexed=0;
  for(let i=0;i<length;i++){
    const o=obstacles[i];
    const bounds=[o.left,o.right,o.front,o.back];
    if(!o.staticCollision||!bounds.every(Number.isFinite)||o.left>o.right||o.front>o.back){
      fallback.push(i);continue;
    }
    const x0=Math.floor((o.left-radius)/cellSize),x1=Math.floor((o.right+radius)/cellSize);
    const z0=Math.floor((o.front-radius)/cellSize),z1=Math.floor((o.back+radius)/cellSize);
    if((x1-x0+1)*(z1-z0+1)>256){fallback.push(i);continue;}
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      const key=x+':'+z;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(i);
    }
    indexed++;
  }
  return {
    indexed,
    fallback: fallback.length,
    query(x,z){
      // Unexpected list growth/shrinkage fails open. Opt-in areas must not
      // replace or reorder indexed entries during a visit.
      if(obstacles.length!==length||!Number.isFinite(x)||!Number.isFinite(z))return obstacles;
      const local=cells.get(Math.floor(x/cellSize)+':'+Math.floor(z/cellSize))??[];
      const result=[];
      let i=0,j=0;
      while(i<local.length||j<fallback.length){
        const n=j>=fallback.length||(i<local.length&&local[i]<fallback[j])?local[i++]:fallback[j++];
        result.push(obstacles[n]);
      }
      return result;
    },
  };
}
// Debug counters are opt-in and scoped to the active area object.
const counters=new WeakMap();
export function beginCollisionFrame(world,enabled){
  if(!enabled){counters.delete(world);return;}
  let stats=counters.get(world);
  if(!stats){stats={};counters.set(world,stats);}
  Object.assign(stats,{queries:0,candidates:0,baseline:0,checks:0});
}
export function collisionCandidates(world,x,z){
  const list=world.collisionGrid?.query(x,z)??world.obstacles;
  const stats=counters.get(world);
  if(stats){stats.queries++;stats.candidates+=list.length;stats.baseline+=world.obstacles.length;}
  return list;
}
export function countCollisionCheck(world){
  const stats=counters.get(world);if(stats)stats.checks++;
}
export function readCollisionMetrics(world){
  const stats=counters.get(world);
  if(!stats)return {};
  return {collisionTotal:world.obstacles?.length??0,collisionIndexed:world.collisionGrid?.indexed??0,
    collisionQueries:stats.queries,collisionCandidates:stats.candidates,
    collisionBaseline:stats.baseline,collisionChecks:stats.checks};
}
