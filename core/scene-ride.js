// Temporary moving viewpoint, using the normal camera and frame loop.
// No timers or persistent camera state; cancel restores the exact previous pose.
export function createSceneRide(THREE,{camera,setActive=()=>{},invalidate=()=>{},onStart=()=>{},reducedMotion=()=>false}){
  const startPosition=new THREE.Vector3(),startRotation=new THREE.Quaternion();
  const eye=new THREE.Vector3(),look=new THREE.Vector3(),desired=new THREE.Quaternion(),helper=new THREE.PerspectiveCamera();
  let run=null;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  function finish(){
    if(!run)return;
    run=null;camera.position.copy(startPosition);camera.quaternion.copy(startRotation);camera.updateMatrixWorld();
    setActive(false);invalidate();
  }
  return {
    get active(){return !!run;},
    start({sample,duration=8,transition=.6}={}){
      if(run||typeof sample!=='function'||!Number.isFinite(duration)||duration<=0||
        !Number.isFinite(transition)||transition<=0||duration<=2*transition)return false;
      onStart();startPosition.copy(camera.position);startRotation.copy(camera.quaternion);
      run={sample,duration,transition,time:0};setActive(true);invalidate();return true;
    },
    update(dt){
      if(!run||!Number.isFinite(dt)||dt<=0)return;
      const r=run;r.time=Math.min(r.duration,r.time+dt);
      if(r.time>=r.duration){finish();return;}
      if(r.sample(eye,look,{time:r.time,duration:r.duration,transition:r.transition})===false){finish();return;}
      helper.position.copy(eye);helper.lookAt(look);desired.copy(helper.quaternion);
      const k=reducedMotion()?1:smooth(Math.min(r.time/r.transition,(r.duration-r.time)/r.transition));
      camera.position.lerpVectors(startPosition,eye,k);camera.quaternion.slerpQuaternions(startRotation,desired,k);
      camera.updateMatrixWorld();invalidate();
    },
    cancel:finish,
  };
}
