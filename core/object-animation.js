// Small scene-local action clocks, advanced only by the scene update loop.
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
