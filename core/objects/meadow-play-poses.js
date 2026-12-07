import {smoothStep,actionEnvelope} from '../object-animation.js';
export function poseMeadowSheep(a,t=0,eating=0,motion=1){
    const {rig,head,legs}=a;
    const rise=t?smoothStep(actionEnvelope(t,5,.65,.65)):0;
    const sway=Math.sin(t*5.8)*rise*motion;
    rig.rotation.set(-Math.PI*.5*rise,0,.16*sway);
    head.rotation.set(Math.PI*.5*rise+.40*eating,0,-.12*sway);
    for(const leg of legs){
      const front=leg.position.z>0,side=Math.sign(leg.position.x);
      const walk=a.moving?Math.sin(a.phase*8+((front?1:-1)*side>0?0:Math.PI))*.34:0;
      leg.rotation.set(front?rise*(.35+.28*Math.sin(t*5.8+side*1.5))+walk:Math.PI*.5*rise+walk,0,
        front?rise*side*(.62+.30*Math.sin(t*5.8+side*1.6)):side*.18*sway);
    }
  }

export function poseMeadowMushrooms(caps,t){
  caps.forEach((cap,i)=>{
    const p=Math.max(0,Math.min(1,(t-i*1.1)/1.1));
    cap.scale.setScalar(1+.85*Math.sin(Math.PI*p));
  });
}
