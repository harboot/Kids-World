import { EYE_HEIGHT } from '../../core/player.js';

// Shared closed-door elevator transition: lock input, fade to black, relocate,
// then fade back in. Both HARBOOT and Hospital use the same timing and effect.
export function createElevatorTransition({x,z,yaw,lower,upper,upLabel,downLabel,stops,hud,reducedMotion=()=>false,onArrive=()=>{}}){
  let fade;
  function clearFade(){
    if(!fade)return;
    fade.overlay.remove();
    fade=undefined;
  }
  function interaction(label,base,target){
    return {label,x,z,anchorY:base+1.28,radius:1.15,
      reachable:p=>!fade&&Math.abs(p.y-base-EYE_HEIGHT)<.45,
      act({relocate,guideCamera}){
        if(fade)return;
        const destination={x,z,elevation:target,yaw,pitch:0};
        const doc=hud?.ownerDocument;
        // Headless callers can still use the same relocation contract.
        if(!doc||!guideCamera){
          relocate(destination);onArrive(target===upper);return;
        }
        const release=guideCamera(()=>{});
        if(!release)return;
        const overlay=doc.createElement('div');
        Object.assign(overlay.style,{position:'absolute',inset:'0',background:'#000',
          opacity:'0',zIndex:'9999',pointerEvents:'none'});
        overlay.setAttribute('aria-hidden','true');
        hud.appendChild(overlay);
        fade={overlay,release,guideCamera,destination,time:0,moved:false,
          out:reducedMotion()?.12:.32,hold:.16,in:reducedMotion()?.12:.42};
      }};
  }
  return {
    interactions:stops ? stops.map((stop,j)=>interaction(stop.label,stop.elevation,stops[(j+1)%stops.length].elevation)) : [interaction(upLabel,lower,upper),interaction(downLabel,upper,lower)],
    update(dt){
      if(!fade)return;
      const f=fade;
      f.time+=dt;
      if(f.time<f.out){
        f.overlay.style.opacity=String(Math.min(1,f.time/f.out));return;
      }
      if(!f.moved){
        f.overlay.style.opacity='1';
        // Release the old camera and relocate while the screen is black,
        // then lock again until the fade-in finishes.
        f.release(f.destination);
        f.release=f.guideCamera(()=>{});
        f.moved=true;
        f.time=f.out;
        onArrive(f.destination.elevation===upper);
        return;
      }
      const progress=Math.max(0,(f.time-f.out-f.hold)/f.in);
      f.overlay.style.opacity=String(Math.max(0,1-progress));
      if(progress>=1){f.release?.();clearFade();}
    },
    reset(){clearFade();},
  };
}
