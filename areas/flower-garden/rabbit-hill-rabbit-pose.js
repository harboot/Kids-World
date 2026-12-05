import { smoothStep as smooth } from '../../core/object-animation.js';

// Scene-specific feeding locomotion and three repeatable tap reactions.
export function poseRabbit(rabbit, i, still, { phase, elapsed, feedingActive, droppedCarrot, getTerrainHeight }) {
  if (rabbit.dragging) return;
  const { progress, yaw, root, head, ears } = rabbit;
  const localFeed = feedingActive && rabbit.participating;
  const x = localFeed ? rabbit.feedStartX : rabbit.x, z = localFeed ? rabbit.feedStartZ : rabbit.z;
  const tx = localFeed ? rabbit.feedTargetX : rabbit.x, tz = localFeed ? rabbit.feedTargetZ : rabbit.z;
  const t = smooth(progress);
  const hopping = progress > 0 && progress < 1;
  let px = x + (tx - x) * t;
  let pz = z + (tz - z) * t;
  if(localFeed && rabbit.feedAngle!==undefined){
    const cx=droppedCarrot.position.x,cz=droppedCarrot.position.z;
    const a0=Math.atan2(x-cx,z-cz),r0=Math.hypot(x-cx,z-cz);
    const a=a0+rabbit.feedAngle*t,dist=r0+(rabbit.feedDistance-r0)*t;
    px=cx+Math.sin(a)*dist;pz=cz+Math.cos(a)*dist;
  }
  const travel=Math.hypot(tx-x,tz-z);
  // Hop only when covering ground. Nearby rabbits eat in place.
  const moving=hopping && travel>.22;
  const hops=Math.max(1,Math.round(travel/ .45));
  let hop=moving&&!still?Math.abs(Math.sin(progress*Math.PI*hops)) * Math.min(.2,travel*.24):0;
  const reacting = (phase === 'idle' || phase === 'waiting' || (feedingActive && !rabbit.participating)) && rabbit.reaction.active && !still;
  const reactionKind = i % 3;
  const running = reacting && reactionKind === 0;
  const reactionProgress = rabbit.reaction.progress;
  const envelope = reacting ? Math.sin(Math.PI*reactionProgress) : 0;
  if (running) {
    const a = (rabbit.reaction.progress) * 2 * Math.PI;
    px += .38 * Math.sin(a);
    pz += .38 * (1 - Math.cos(a));
    hop = Math.abs(Math.sin(a * 2)) * .27;
  }
  root.position.set(px, getTerrainHeight(px, pz) + hop, pz);
  const goingHome = phase === 'return';
  root.rotation.y = running ? Math.PI / 2 - (rabbit.reaction.progress) * 2 * Math.PI : progress === 0 ? yaw : Math.atan2(tx - x, tz - z) + (goingHome ? Math.PI : 0);
  const eating=localFeed&&(phase==='eat'||(phase==='approach'&&progress>=1));
  if (eating) root.rotation.y = Math.atan2(droppedCarrot.position.x - px, droppedCarrot.position.z - pz);
  head.rotation.x = eating ? .33 + (still ? 0 : Math.sin(elapsed * 14 + i) * .11) : 0;
  // Individual repeatable reactions: circle hop, rear up, or groom.
  rabbit.body.rotation.x = reacting && reactionKind===1 ? -.48*envelope : 0;
  rabbit.body.position.y = reacting && reactionKind===1 ? .12*envelope : 0;
  if(reacting && reactionKind===2){head.rotation.x=.48*envelope+.12*Math.sin(reactionProgress*8*Math.PI)*envelope;head.rotation.z=.16*Math.sin(reactionProgress*6*Math.PI)*envelope;}else head.rotation.z=0;
  ears.forEach((ear, e) => {
    const side = 2 * e - 1;
    ear.rotation.z = -side * .16 + (still ? 0 : Math.sin(elapsed * 2.6 + i + side) * .055) + (reacting && reactionKind===2 ? side*.22*envelope*Math.sin(reactionProgress*8*Math.PI) : 0);
  });
}

