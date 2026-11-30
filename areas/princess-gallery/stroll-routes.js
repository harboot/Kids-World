import { PLAYER_RADIUS } from '../../core/movement.js';

// Candidate loops are long and narrow, following the local public corridor.
// Sample at load time, never pathfind per frame. Try several corridor headings
// and both sides of the starting position before falling back to a shorter loop.
const TAU=2*Math.PI;
export function planStroll(route,blocked){
  let best=null;
  for(const length of [12,10,8,6,4]){
    for(const width of [2.8,1.9,1.25]){
      for(const angle of [0,.35,-.35,.70,-.70,1.05,-1.05,Math.PI/2,-Math.PI/2,Math.PI]){
        const heading=route.heading+angle,fx=Math.sin(heading),fz=Math.cos(heading);
        for(const side of [1,-1]){
          // Start along the side of the ellipse, or at its narrow end.
          for(const mode of [0,1]){
            const count=Math.ceil(TAU*(length+width)*.5/.20);
            const points=[];let total=0,valid=true;
            for(let i=0;i<=count;i++){
              const t=i/count*TAU;
              const f=mode?length*(1-Math.cos(t))*.5:length*Math.sin(t)*.5;
              const r=side*width*(mode?Math.sin(t):1-Math.cos(t));
              const df=mode?length*Math.sin(t)*.5:length*Math.cos(t)*.5;
              const dr=side*width*(mode?Math.cos(t):Math.sin(t));
              const x=fx*f+fz*r,z=fz*f-fx*r;
              const yaw=Math.atan2(fx*df+fz*dr,fz*df-fx*dr);
              if(i){const prev=points[i-1];total+=Math.hypot(x-prev.x,z-prev.z);}
              if(blocked(x,z,yaw,total)){valid=false;break;}
              points.push({x,z,yaw,distance:total});
            }
            if(valid&&(!best||total>best.length))best={points,length:total,span:length};
            // Prefer an unobstructed long corridor over exhaustive optimization.
            if(valid&&length>=8)return best;
          }
        }
      }
    }
    if(best)return best;
  }
  return null;
}

export function sampleStroll(path,distance,out){
  const d=((distance%path.length)+path.length)%path.length;
  let lo=0,hi=path.points.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(path.points[mid].distance<=d)lo=mid;else hi=mid;}
  const a=path.points[lo],b=path.points[hi],t=(d-a.distance)/(b.distance-a.distance);
  out.x=a.x+(b.x-a.x)*t;out.z=a.z+(b.z-a.z)*t;
  out.yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*t;
  return out;
}

// Check both the body and stroller using a margin around the player-sized
// collision primitive. Bounds reject the vast majority of distant obstacles.
export function strollObstacle(obstacles,x,z,radius){
  for(const o of obstacles){
    if(o.height<=.08||x<o.left-radius||x>o.right+radius||z<o.front-radius||z>o.back+radius)continue;
    if(o.touches){
      if(o.touches(x,z))return true;
      const extra=Math.max(0,radius-PLAYER_RADIUS);
      for(let i=0;i<8;i++){
        const a=i*TAU/8;
        if(o.touches(x+Math.cos(a)*extra,z+Math.sin(a)*extra))return true;
      }
    }else{
      const dx=Math.max(0,o.left-x,x-o.right),dz=Math.max(0,o.front-z,z-o.back);
      if(dx*dx+dz*dz<radius*radius)return true;
    }
  }
  return false;
}
