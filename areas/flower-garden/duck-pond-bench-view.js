// Seated eye height and forward direction follow the movable bench's local axes.
export function createBenchView(THREE,bench){
  const localEye=new THREE.Vector3(0,1.12,.12),localLook=new THREE.Vector3();
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  return {duration:8,transition:1.15,sample(eye,look,{time=0}={}){
    if(!bench.visible)return false;
    const yaw=time<2.6?.55*smooth((time-1.15)/1.45):
      time<5.4?.55-1.1*smooth((time-2.6)/2.8):
      -.55+.55*smooth((time-5.4)/1.45);
    bench.updateWorldMatrix(true,false);
    eye.copy(localEye);bench.localToWorld(eye);
    localLook.set(Math.sin(yaw)*5,1.02,.12+Math.cos(yaw)*5);
    look.copy(localLook);bench.localToWorld(look);
    return true;
  }};
}
