// Long, narrow closed strolls selected once at load time. This navigation
// belongs to the village; the gait itself comes from core/humanoid/walk.js.
const TAU=2*Math.PI;
export function planVillageStroll(site,ground,blocksGround,obstacles,sites=[]){
  const radius=.48;
  const nearby=obstacles.filter(o=>!(o.right<site.x-14||o.left>site.x+14||o.back<site.z-14||o.front>site.z+14));
  function blocked(x,z,previous){
    if(blocksGround(x,z,radius))return true;
    const y=ground(x,z);
    if(previous&&Math.abs(y-previous.y)>.06)return true;
    if(sites.some(other=>other!==site&&Math.hypot(other.x-x,other.z-z)<.9))return true;
    return nearby.some(o=>{
      if(o.height<=y+.12)return false;
      const dx=Math.max(0,o.left-x,x-o.right),dz=Math.max(0,o.front-z,z-o.back);
      return dx*dx+dz*dz<radius*radius;
    });
  }
  for(const span of [10,8,6,4]){
    for(const angle of [0,Math.PI,-Math.PI/2,Math.PI/2,.35,-.35,.70,-.70]){
      const h=(site.heading??site.yaw)+angle,fx=Math.sin(h),fz=Math.cos(h);
      for(const side of [-1,1]){
        const width=1.2,count=Math.ceil(TAU*(span+width)/.18);
        const points=[];let length=0,previous=null,valid=true;
        for(let i=0;i<=count;i++){
          const t=i/count*TAU,f=span*(1-Math.cos(t))*.5,r=side*width*Math.sin(t);
          const dx=fx*f+fz*r,dz=fz*f-fx*r,x=site.x+dx,z=site.z+dz;
          if(blocked(x,z,previous)){valid=false;break;}
          if(previous)length+=Math.hypot(dx-previous.x,dz-previous.z);
          const df=span*Math.sin(t)*.5,dr=side*width*Math.cos(t);
          previous={x:dx,z:dz,y:ground(x,z),yaw:Math.atan2(fx*df+fz*dr,fz*df-fx*dr),distance:length};
          points.push(previous);
        }
        if(valid)return {points,length,span,speed:site.basket?.50:.62};
      }
    }
  }
  return null;
}
export function sampleVillageStroll(route,distance,out){
  const d=((distance%route.length)+route.length)%route.length;
  let lo=0,hi=route.points.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(route.points[mid].distance<=d)lo=mid;else hi=mid;}
  const a=route.points[lo],b=route.points[hi],t=(d-a.distance)/(b.distance-a.distance);
  out.x=a.x+(b.x-a.x)*t;out.z=a.z+(b.z-a.z)*t;
  out.yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*t;
  return out;
}
