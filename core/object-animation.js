// Small scene-local action clocks, advanced only by the scene update loop.
import {lerp} from './math.js';
export const smoothStep=t=>t*t*(3-2*t);
export function createObjectAction(duration){
  if(!Number.isFinite(duration)||duration<=0)throw new RangeError('Invalid action duration');
  let remaining=0;
  return {
    get active(){return remaining>0;},
    get remaining(){return remaining;},
    get progress(){return 1-remaining/duration;},
    start({restart=false}={}){if(remaining>0&&!restart)return false;remaining=duration;return true;},
    update(dt){if(Number.isFinite(dt)&&dt>0)remaining=Math.max(0,remaining-dt);},
    reset(){remaining=0;},
    restore(value){remaining=Math.max(0,Math.min(duration,value));},
  };
}
export function advanceProgress(progress,dt,duration,direction=1){
  return Math.max(0,Math.min(1,progress+direction*dt/duration));
}

// Stateless pose primitives. Callers own model pivots, amplitudes and clocks.
export const clamp01=t=>Math.max(0,Math.min(1,t));
export {lerp};
export const wave=(time,frequency=1,amplitude=1,phase=0)=>Math.sin(time*frequency+phase)*amplitude;
export const arc=progress=>Math.sin(Math.PI*clamp01(progress));
export const jumpHeight=(progress,height=1,hops=1)=>Math.abs(Math.sin(clamp01(progress)*Math.PI*hops))*height;
export const easedHop=(progress,height=1)=>arc(progress)*height;
export function actionEnvelope(time,duration,attack,release=attack){
  return Math.max(0,Math.min(1,time/attack,(duration-time)/release));
}
export const shakeAngle=(time,frequency,amplitude,envelope=1)=>wave(time,frequency,amplitude)*envelope;
export const rockingAngle=shakeAngle;
export const wingFlap=shakeAngle;
export const shortestAngle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const interpolateYaw=(from,to,t)=>from+shortestAngle(from,to)*clamp01(t);
export const faceTargetYaw=(from,target)=>Math.atan2(target.x-from.x,target.z-from.z);
export const smoothTurn=(from,to,dt,rate=9)=>interpolateYaw(from,to,dt*rate);
export const blendPose=(closed,open,progress)=>lerp(closed,open,smoothStep(clamp01(progress)));
export function orbitPoint(angle,rx,rz=rx,cx=0,cz=0){
  return {x:cx+Math.sin(angle)*rx,z:cz+Math.cos(angle)*rz};
}
