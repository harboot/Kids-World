// Surface-independent scene routing. Build a small grid only when an action needs a
// route. Per-frame movement still checks the exact surface policy and footprints.
const diagonal=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function createAnimalNavigator(THREE,{boundary,contains,heightAt,collision,actors=[],arenaContains=()=>true,nonBlocking=[],step=.34}){
  if(!Array.isArray(boundary)||boundary.length<3||!boundary.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||
     !Number.isFinite(step)||step<=0||typeof contains!=='function'||typeof heightAt!=='function'||typeof collision?.free!=='function')
    throw new TypeError('Invalid navigation surface');
  const STEP=step;
  const ignore=[...actors.map(a=>a.root),...nonBlocking],scratch=new THREE.Vector3();
  const xs=boundary.map(p=>p[0]),zs=boundary.map(p=>p[1]);
  const minX=Math.min(...xs),minZ=Math.min(...zs),cols=Math.ceil((Math.max(...xs)-minX)/STEP)+1,
    rows=Math.ceil((Math.max(...zs)-minZ)/STEP)+1;
  if(cols*rows>100000)throw new RangeError('Navigation grid exceeds capacity');
  const nodes=Array.from({length:cols*rows},(_,i)=>({x:minX+(i%cols)*STEP,z:minZ+Math.floor(i/cols)*STEP}));
  function clear(actor,x,z,dynamic=false){
    if(!arenaContains(x,z,actor.radius)||!contains(x,z,actor.radius))return false;
    scratch.set(x,heightAt(x,z),z);
    return collision.free(actor.root,scratch,actor.radius,dynamic?nonBlocking:ignore);
  }
  // Inside the playable area only (ignores objects): the last-resort pass-through walk stays within it.
  const inside=(actor,x,z)=>arenaContains(x,z,actor.radius)&&contains(x,z,actor.radius);
  function line(actor,a,b,dynamic=false){
    const length=dist(a,b),n=Math.max(1,Math.ceil(length/(STEP*.48)));
    for(let i=1;i<=n;i++){const t=i/n;if(!clear(actor,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,dynamic))return false;}
    return true;
  }
  function graph(actor,origin,dynamic=false){
    const pass=nodes.map(p=>clear(actor,p.x,p.z,dynamic));
    let start=-1,best=Infinity;
    for(let i=0;i<nodes.length;i++)if(pass[i]){
      const d=dist(origin,nodes[i]);
      if(d<best&&line(actor,origin,nodes[i],dynamic)){start=i;best=d;}
    }
    if(start<0)return null;
    // Cache adjacency within this planning snapshot; a cruise searches the
    // same graph repeatedly, and the larger pond must not multiply ray checks.
    const adjacency=new Map();
    function neighbors(i){
      if(adjacency.has(i))return adjacency.get(i);
      const x=i%cols,z=Math.floor(i/cols),list=[];
      for(const [dx,dz] of diagonal){
        const nx=x+dx,nz=z+dz;
        if(nx<0||nx>=cols||nz<0||nz>=rows)continue;
        const j=nz*cols+nx;
        if(!pass[j])continue;
        if(dx&&dz&&(!pass[z*cols+nx]||!pass[nz*cols+x]))continue;
        if(line(actor,nodes[i],nodes[j],dynamic))list.push(j);
      }
      adjacency.set(i,list);return list;
    }
    function search(source){
      const prev=new Int32Array(nodes.length).fill(-1),queue=[source];prev[source]=source;
      for(let k=0;k<queue.length;k++){
        const i=queue[k];
        for(const j of neighbors(i)){
          if(prev[j]>=0)continue;
          prev[j]=i;queue.push(j);
        }
      }
      return {prev,queue};
    }
    function trace(prev,source,target){
      const path=[];if(prev[target]<0)return path;
      for(let i=target;i!==source;i=prev[i])path.push(nodes[i]);
      return path.reverse();
    }
    return {start,search,trace};
  }
  function simplify(actor,origin,points,dynamic=false){
    const out=[];let from=origin,i=0;
    while(i<points.length){
      let j=points.length-1;
      while(j>i&&!line(actor,from,points[j],dynamic))j--;
      out.push({x:points[j].x,z:points[j].z});from=points[j];i=j+1;
    }
    return out;
  }
  function route(actor,goal,{exact=false,dynamic=false}={}){
    const origin=actor.root.position;
    if(line(actor,origin,goal,dynamic))return [{x:goal.x,z:goal.z}];
    const g=graph(actor,origin,dynamic);if(!g)return [];
    const {prev,queue}=g.search(g.start);let end=-1,best=Infinity;
    for(const i of queue){
      const d=dist(nodes[i],goal);
      if(d<best&&(!exact||line(actor,nodes[i],goal,dynamic))){end=i;best=d;}
    }
    if(end<0)return [];
    const points=[nodes[g.start],...g.trace(prev,g.start,end)];
    if(line(actor,nodes[end],goal,dynamic))points.push(goal);
    return simplify(actor,origin,points,dynamic);
  }
  function cruise(actor){
    const origin=actor.root.position,g=graph(actor,origin);if(!g)return [];
    const first=g.search(g.start),component=first.queue;
    if(component.length<4)return [];
    const cx=component.reduce((s,i)=>s+nodes[i].x,0)/component.length,
      cz=component.reduce((s,i)=>s+nodes[i].z,0)/component.length;
    const initial=Math.atan2(origin.z-cz,origin.x-cx),waypoints=[];
    // Choose the outside of the connected playable region at eight angles.
    for(let k=1;k<=8;k++){
      const angle=initial+k*Math.PI/4,ux=Math.cos(angle),uz=Math.sin(angle);
      let best=-Infinity,chosen=-1;
      for(const i of component){
        const p=nodes[i],dx=p.x-cx,dz=p.z-cz,r=Math.hypot(dx,dz);
        if(r<.12)continue;
        const along=dx*ux+dz*uz,side=Math.abs(dx*uz-dz*ux);
        const score=along-side*1.35;
        if(along>0&&score>best){best=score;chosen=i;}
      }
      if(chosen>=0&&!waypoints.includes(chosen))waypoints.push(chosen);
    }
    const result=[nodes[g.start]];let source=g.start;
    for(const goal of waypoints){
      const {prev}=g.search(source);result.push(...g.trace(prev,source,goal));source=goal;
    }
    const {prev}=g.search(source);result.push(...g.trace(prev,source,g.start),{x:origin.x,z:origin.z});
    // Simplify each consecutive section, not the whole closed loop (the
    // beginning and end coincide and must not shortcut the circuit).
    const path=[];let from=origin;
    for(let i=0;i<result.length;){
      let j=i;
      while(j+1<result.length&&j-i<4&&line(actor,from,result[j+1]))j++;
      if(dist(from,result[j])>.05){path.push({x:result[j].x,z:result[j].z});from=result[j];}
      i=j+1;
    }
    return path;
  }
  return {clear,inside,line,route,cruise};
}
