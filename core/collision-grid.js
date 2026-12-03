// Broad phase only. Static bounds must be immutable; dynamic bounds are refreshed
// before each query when explicitly synchronized by the area via refreshDynamic().
export function createCollisionGrid(obstacles,{cellSize=8,radius=.34}={}){
  if(!Number.isFinite(cellSize)||cellSize<=0||!Number.isFinite(radius)||radius<0)throw new RangeError('Invalid collision grid dimensions');
  const cells=new Map(), movingCells=new Map(), fallback=new Set(), dynamic=[];
  const length=obstacles.length;
  let indexed=0, movingIndexed=0;
  function span(o){
    if(![o.left,o.right,o.front,o.back].every(Number.isFinite)||o.left>o.right||o.front>o.back)return null;
    const x0=Math.floor((o.left-radius)/cellSize),x1=Math.floor((o.right+radius)/cellSize);
    const z0=Math.floor((o.front-radius)/cellSize),z1=Math.floor((o.back+radius)/cellSize);
    if(![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>256)return null;
    return [x0,x1,z0,z1];
  }
  function each(s,fn){for(let x=s[0];x<=s[1];x++)for(let z=s[2];z<=s[3];z++)fn(x+':'+z);}
  function insert(map,s,i){each(s,key=>{if(!map.has(key))map.set(key,new Set());map.get(key).add(i);});}
  function remove(map,s,i){each(s,key=>{const bucket=map.get(key);bucket.delete(i);if(!bucket.size)map.delete(key);});}
  for(let i=0;i<length;i++){
    const o=obstacles[i],s=span(o);
    if(o.dynamicCollision){dynamic.push({i,span:null});fallback.add(i);}
    else if(o.staticCollision&&s){insert(cells,s,i);indexed++;}
    else fallback.add(i);
  }
  function refreshDynamic(){
    for(const entry of dynamic){
      const next=span(obstacles[entry.i]),prev=entry.span;
      if((!next&&!prev)||(next&&prev&&next.every((n,i)=>n===prev[i])))continue;
      if(prev){remove(movingCells,prev,entry.i);movingIndexed--;}
      if(next){insert(movingCells,next,entry.i);movingIndexed++;fallback.delete(entry.i);}
      else fallback.add(entry.i);
      entry.span=next;
    }
  }
  refreshDynamic();
  return {
    get indexed(){return indexed+movingIndexed;},
    get staticIndexed(){return indexed;},
    get dynamicIndexed(){return movingIndexed;},
    get fallback(){return fallback.size;},
    refreshDynamic,
    query(x,z){
      // Area must keep obstacle identity/order stable and synchronize dynamic
      // bounds after every movement/reset, before the next player query.
      if(obstacles.length!==length||!Number.isFinite(x)||!Number.isFinite(z))return obstacles;
      const key=Math.floor(x/cellSize)+':'+Math.floor(z/cellSize);
      const ids=[...(cells.get(key)??[]),...(movingCells.get(key)??[]),...fallback];
      ids.sort((a,b)=>a-b);
      return ids.map(i=>obstacles[i]);
    },
    queryBounds(left, front, right, back) {
      const bounds = span({ left, front, right, back });
      if (!bounds || obstacles.length !== length) return obstacles;
      const ids = new Set(fallback);
      each(bounds, key => {
        for (const id of cells.get(key) ?? []) ids.add(id);
        for (const id of movingCells.get(key) ?? []) ids.add(id);
      });
      return [...ids].map(id => obstacles[id]);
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
    collisionStatic:world.collisionGrid?.staticIndexed??0,collisionDynamic:world.collisionGrid?.dynamicIndexed??0,
    collisionQueries:stats.queries,collisionCandidates:stats.candidates,
    collisionBaseline:stats.baseline,collisionChecks:stats.checks};
}
