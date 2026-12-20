import { createSceneKit } from '../../core/scene-kit.js';
import { cityStageLayout } from './city-night-stage.js';

export const finaleDuration=5.5;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// A visible star on the apron is an optional encore, not a win condition.
// The normal scene ride restores the exact gameplay view; reduced motion
// keeps the camera still and uses the same short celebratory pose.
export function createCityNightFinale(context,stage,{performance,audience,play,cue}){
  const {THREE,scene}=context;
  const kit=createSceneKit(THREE,scene,{material:'standard',flatShading:true});
  const star=new THREE.Group();star.name='Outdoor encore star';
  star.position.set(0,.155,cityStageLayout.z+cityStageLayout.depth/2+.055);
  stage.add(star);
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.085:.19;
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const emblem=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false}),
    new THREE.MeshStandardMaterial({color:0xffdc85,emissive:0xa47628,emissiveIntensity:.35,roughness:.55}));
  emblem.name='Golden encore emblem';star.add(emblem);
  const backing=kit.mesh(kit.box,kit.matte(0x514064),0,0,-.02,.46,.29,.055,star);
  backing.name='Encore star backing';
  // Keep the lower tip above the pavement.
  star.position.y=.20;
  let time=null,ride=false;
  const finish=()=>{time=null;ride=false;performance.setFinale(0);};
  function start(){
    if(time!==null)return true;
    const still=!!context.reducedMotion?.();
    if(!still&&typeof context.startSceneRide==='function'){
      ride=context.startSceneRide({
        duration:finaleDuration,transition:1.15,
        sample(eye,look,{time:t}){
          const k=smooth(t/finaleDuration);
          eye.set(-.55+1.1*k,2.5,8.15);look.set(0,1.57,-.45);
        },
      })===true;
      if(!ride)return false;
    }
    time=0;
    audience.cheer();cue('encoreBoard');
    play.targets.find(t=>t.id==='city-confetti')?.onTap();
    return true;
  }
  return {
    target:{id:'city-encore',object:star,guide:false,onTap:start},
    update(dt){
      if(time===null)return;
      if(ride&&typeof context.isSceneRide==='function'&&!context.isSceneRide()){finish();return;}
      time+=dt;
      if(time>=finaleDuration){finish();return;}
      const weight=smooth((time-.5)/.8)*smooth((finaleDuration-time)/.75);
      performance.setFinale(context.reducedMotion?.()?Number(time>=.5):weight);
    },
    dispose:finish,
  };
}
