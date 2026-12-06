// Shared ambient animation timing and reusable instance transforms.
export function createEnvironmentClock(reducedMotion=()=>false){
  let time=0;
  return {
    get time(){return time;},
    update(dt){if(reducedMotion?.()||!Number.isFinite(dt)||dt<=0)return false;time+=dt;return true;},
    reset(){time=0;},
    restore(value){time=value;},
  };
}
export function wrappedDrift(origin,time,speed,min,max){
  const span=max-min;
  return min+(((origin+time*speed-min)%span)+span)%span;
}
/** Wind bends anchored blades; reuse a single transform and existing instance buffers. */
export function createInstancedWind(THREE,batch,blades,{width=.065,amplitude=.22,frequency=2.1}={}){
  const dummy=new THREE.Object3D();
  return (time,strength=1)=>{
    blades.forEach((b,i)=>{
      const lean=b.lean+amplitude*strength*Math.sin(time*frequency+b.x*.65+b.z*.33+b.phase*.3);
      dummy.position.set(b.x+Math.sin(lean)*b.h*.35,b.y+b.h*.46,b.z);
      dummy.rotation.set(.06*Math.sin(time*1.7+b.phase),0,-lean);
      dummy.scale.set(width,b.h,width);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
    });batch.instanceMatrix.needsUpdate=true;
  };
}

// Normalized repeating phase for water rings, bubbles and other cyclic effects.
export function cyclePhase(time,rate=1,offset=0){
  const phase=(time*rate+offset)%1;
  return phase<0?phase+1:phase;
}
