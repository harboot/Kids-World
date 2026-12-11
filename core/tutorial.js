// Screen-space, hand-only tutorial. It never dispatches an input event or moves
// scene objects. The caller decides when a real interaction has succeeded.
export const STANDARD_TUTORIAL=Object.freeze({gesture:'drag',repetitions:3,gestureMs:1800,restMs:5000});

export function normalizeTutorial(options={}){
  const config={...STANDARD_TUTORIAL,...options};
  if(!['drag','tap'].includes(config.gesture)||!Number.isInteger(config.repetitions)||config.repetitions<1||
    !Number.isFinite(config.gestureMs)||config.gestureMs<=0||!Number.isFinite(config.restMs)||config.restMs<0)
    throw new TypeError('Invalid tutorial configuration');
  return config;
}

export function sampleTutorial(config,elapsed,from,to=from){
  const burst=config.gestureMs*config.repetitions;
  // `persistent`: the hand loops its gesture forever and never blinks or rests; the caller hides it.
  const cycle=config.persistent?Math.max(0,elapsed)%config.gestureMs:Math.max(0,elapsed)%(burst+config.restMs),step=(cycle%config.gestureMs)/config.gestureMs;
  const visible=config.persistent||(cycle<burst&&step<5/6);
  const t=Math.max(0,Math.min(1,(step-1/6)/(5/9))),ease=t*t*(3-2*t);
  return {visible,x:config.gesture==='drag'?from.x+(to.x-from.x)*ease:from.x,
    y:config.gesture==='drag'?from.y+(to.y-from.y)*ease:from.y,
    scale:config.gesture==='tap'?1-.18*Math.sin(Math.PI*ease):1};
}

export function rectCenter(rect){return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};}

export function createTutorialEngine({hand,requestFrame=fn=>globalThis.requestAnimationFrame?.(fn),
  cancelFrame=id=>globalThis.cancelAnimationFrame?.(id),
  reducedMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false}){
  let frame=null,run=null;
  function cancel(){
    if(frame!==null)cancelFrame(frame);
    frame=null;run=null;hand.hidden=true;hand.style.scale='';
  }
  function start({from,to,resolvePoints,enabled=()=>true,completed=()=>false,...options}){
    if(run||!enabled()||completed()||reducedMotion())return false;
    const config=normalizeTutorial(options);
    const valid=points=>points?.from&&[points.from.x,points.from.y].every(Number.isFinite)&&(config.gesture!=='drag'||(points.to&&[points.to.x,points.to.y].every(Number.isFinite)));
    const points=()=>resolvePoints?resolvePoints():{from,to};
    if(!valid(points()))return false;
    const current={start:null};run=current;
    function tick(time){
      if(run!==current)return;
      if(!enabled()||completed()){cancel();return;}
      current.start??=time;
      const live=points();
      if(!valid(live)){cancel();return;}
      const pose=sampleTutorial(config,time-current.start,live.from,live.to);
      hand.hidden=!pose.visible;
      if(pose.visible){
        hand.style.left=pose.x+'px';hand.style.top=pose.y+'px';hand.style.scale=String(pose.scale);
      }
      frame=requestFrame(tick);
    }
    frame=requestFrame(tick);
    if(frame==null){cancel();return false;}
    return true;
  }
  return {start,cancel,dispose:cancel,get running(){return run!==null;}};
}
