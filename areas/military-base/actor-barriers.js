import { EYE_HEIGHT } from '../../core/player.js';
import { PLAYER_RADIUS } from '../../core/movement.js';

const bodyHeight=1.82;
function distanceToSegmentSquared(px,pz,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az;
  const length=dx*dx+dz*dz;
  const t=length?Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/length)):0;
  return (px-ax-dx*t)**2+(pz-az-dz*t)**2;
}

// Shared swept-disc check. Allow a player/actor already overlapping to retreat.
export function playerBlocksMotion(player, ax,az,bx,bz, radius, bottom=0, height=1.7, playerRadius=PLAYER_RADIUS){
  if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.z))return false;
  const feet=Number.isFinite(player.y)?player.y-EYE_HEIGHT:0;
  if(feet>=bottom+height||feet+bodyHeight<=bottom)return false;
  const range=radius+playerRadius;
  const before=(player.x-ax)**2+(player.z-az)**2;
  const after=(player.x-bx)**2+(player.z-bz)**2;
  if(before<range*range&&after>before&&((player.x-ax)*(bx-ax)+(player.z-az)*(bz-az))<=0)return false;
  return distanceToSegmentSquared(player.x,player.z,ax,az,bx,bz)<range*range;
}

export function createActorBarriers(THREE){
  const actors=[];
  function add(node,radius,height,active=()=>true){
    const center=new THREE.Vector3();
    const actor={node,radius,height,active,center};
    actors.push(actor);
    node.getWorldPosition(center);
  }
  function sync(){for(const actor of actors)actor.node.getWorldPosition(actor.center);}
  function blocks(x,z,radius,feet,from){
    for(const actor of actors){
      if(!actor.active())continue;
      const {center:c}=actor;
      if(feet>=c.y+actor.height||feet+bodyHeight<=c.y)continue;
      const range=radius+actor.radius;
      const after=(x-c.x)**2+(z-c.z)**2;
      const before=from?(from.x-c.x)**2+(from.z-c.z)**2:Infinity;
      if(before<range*range&&after>before&&((c.x-from.x)*(x-from.x)+(c.z-from.z)*(z-from.z))<=0)continue;
      if(from?distanceToSegmentSquared(c.x,c.z,from.x,from.z,x,z)<range*range:after<range*range)return true;
    }
    return false;
  }
  return {add,sync,blocks};
}
