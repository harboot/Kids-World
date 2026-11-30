import { createSagittalIK } from './ik.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const TAU=2*Math.PI;

// Distance-driven, in-place locomotion for upright humanoid profiles.
// The area owns actor placement, facing, collision and terrain elevation.
// distance is actual horizontal travel in rig-local meters since last update.
export function createNpcWalk(rig,{strideScale=1,armSwing=1,torsoSway=1,initialPhase=0}={}){
  const {thighLength:upper,shinLength:lower}=rig.spec.dimensions;
  const length=upper+lower;
  const cycleDistance=length*.88*clamp(strideScale,.45,1.4);
  const stance=.60, travel=cycleDistance*stance;
  const hips=rig.joints.get('hips'),chest=rig.joints.get('chest');
  const hipY=hips.position.y, chestRest=chest.rotation.clone();
  const legs=['left','right'].map(side=>{
    const hip=rig.joints.get(side+'Hip'),knee=rig.joints.get(side+'Knee'),ankle=rig.joints.get(side+'Ankle');
    const shoulder=rig.joints.get(side+'Shoulder'),elbow=rig.joints.get(side+'Elbow');
    return {hip,knee,ankle,shoulder,elbow,shoulderRest:shoulder.rotation.clone(),
      elbowRest:elbow.rotation.clone(),angles:[0,0,0],z:0,lift:0};
  });
  const solve=createSagittalIK({upperLength:upper,lowerLength:lower,
    hipLimits:[-1.4,1.0],kneeLimits:[0,1.9],ankleLimits:[-.9,.85]});
  const startPhase=((initialPhase%1)+1)%1;
  let phase=startPhase,weight=0;
  const state={phase,weight,cycleDistance};
  function apply(){
    // Lower the pelvis enough for the farthest stance target to remain
    // reachable, including at maximum strideScale.
    const reach=travel*.5*weight;
    const drop=length-Math.sqrt(length*length-reach*reach)
      +length*(.006+.009*(1-Math.cos(TAU*2*phase))*.5)*weight;
    hips.position.y=hipY-drop;
    for(let i=0;i<2;i++){
      const leg=legs[i],p=(phase+i*.5)%1;
      if(p<stance){
        leg.z=travel*(.5-p/stance)*weight;
        leg.lift=0;
      }else{
        const t=(p-stance)/(1-stance);
        leg.z=travel*(smooth(t)-.5)*weight;
        leg.lift=length*.078*Math.sin(Math.PI*t)**2*weight;
      }
      // Flat stance foot, bent swing knee, no vertical displacement of
      // the actor itself. The rest ankle height is preserved at any floor Y.
      solve(-length+drop+leg.lift,leg.z,leg.angles);
      leg.hip.rotation.x=leg.angles[0];
      leg.knee.rotation.x=leg.angles[1];
      leg.ankle.rotation.x=leg.angles[2];
      const swing=clamp(leg.z/(travel*.5),-1,1);
      leg.shoulder.rotation.set(leg.shoulderRest.x+swing*.28*armSwing,
        leg.shoulderRest.y,leg.shoulderRest.z);
      leg.elbow.rotation.set(leg.elbowRest.x-(.10+.12*Math.max(0,-swing))*weight*armSwing,
        leg.elbowRest.y,leg.elbowRest.z);
    }
    chest.rotation.set(chestRest.x+.025*weight*torsoSway,
      chestRest.y+.065*Math.cos(TAU*phase)*weight*torsoSway,
      chestRest.z+.023*Math.sin(TAU*phase)*weight*torsoSway);
    state.phase=phase;state.weight=weight;
    return state;
  }
  return {
    update(distance,dt,{still=false}={}){
      if(!Number.isFinite(distance)||distance<0||!Number.isFinite(dt)||dt<0)throw new Error('Invalid NPC walk input');
      if(still){weight=0;return apply();}
      const moving=distance>1e-6&&dt>0;
      if(moving)phase=(phase+distance/cycleDistance)%1;
      const target=Number(moving);
      weight=mix(weight,target,1-Math.exp(-dt*(moving?15:20)));
      if(Math.abs(weight-target)<.001)weight=target;
      return apply();
    },
    reset(){phase=startPhase;weight=0;return apply();}
  };
}
