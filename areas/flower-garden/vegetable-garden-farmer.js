import {addGroup} from '../../core/geometry.js';
import {createNpcWalk} from '../../core/humanoid/walk.js';
import {createAnimalNavigator} from '../../core/animal-navigation.js';
import {distanceXZ} from '../../core/object-attraction.js';
import {gardenSideLimit,gardenRightLimit} from './vegetable-garden-inventory.js';

// A single autonomous gardener: visit a visible dry plant, walk around props,
// pour water, then start that plant's growth. No player-operated watering can.
export function createVegetableFarmer(THREE,{scene,inventory,harvest,planting,template,ground,mesh,matte,round,cue=()=>{}}){
  const {farmer:root,rig,models,placement,records}=inventory;
  const actor={root,radius:.32};
  const navigator=createAnimalNavigator(THREE,{boundary:[[-24,-14],[24,-14],[24,5.8],[-24,5.8]],
    contains:(x,z,r)=>z>=-14+r&&z<=5.8-r&&x>=-gardenSideLimit(template,z,r)&&x<=gardenRightLimit(template,z,r),
    heightAt:ground,collision:placement,actors:[actor],step:.42});
  const walk=createNpcWalk(rig),arm=rig.joints.get('rightShoulder'),elbow=rig.joints.get('rightElbow');
  const armRest=arm.rotation.clone(),elbowRest=elbow.rotation.clone();
  const can=addGroup(THREE,rig.sockets.get('rightHand'),'Farmer watering can',.08,-.16,.04);
  models.wateringCan(can);can.scale.setScalar(.40);can.rotation.y=-Math.PI/2;
  const droplets=Array.from({length:9},()=>{const d=mesh(round,matte(0x79d4ee),0,0,0,.045,.07,.045,scene);d.name='Farmer water droplet';d.visible=false;return d;});
  const scratch=new THREE.Vector3(),spout=new THREE.Vector3(),aim=new THREE.Vector3();
  let target=null,route=[],timer=0,retry=0,mode='idle',targetOrigin=new THREE.Vector3(),flowerDone=new Set();
  const dry=r=>r.object.visible&&(harvest.needsWater(r.object)||planting.needsWater(r.object)||r.kind==='flowers'&&!flowerDone.has(r.target.id));
  function clearPose(){walk.reset();arm.rotation.copy(armRest);elbow.rotation.copy(elbowRest);can.visible=false;for(const d of droplets)d.visible=false;}
  function stop(){target=null;route=[];timer=0;mode='idle';retry=.15;clearPose();}
  function plan(rec){
    const center=rec.object.position,shape=rec.shape;
    const reach=(typeof shape==='number'?shape:Math.max(shape?.halfX??.55,shape?.halfZ??.55))+.65;
    const angle=Math.atan2(root.position.x-center.x,root.position.z-center.z);
    const goals=[];
    for(let i=0;i<16;i++){
      const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;
      const p={x:center.x+Math.sin(a)*reach,z:center.z+Math.cos(a)*reach};
      if(navigator.clear(actor,p.x,p.z,true))goals.push(p);
    }
    goals.sort((a,b)=>distanceXZ(root.position,a)-distanceXZ(root.position,b));
    for(const p of goals)if(navigator.line(actor,root.position,p,true))return [p];
    // Grid route only when the close approach is obstructed. Try the closest
    // alternatives instead of planning every candidate on every frame.
    for(const p of goals.slice(0,5)){
      const path=navigator.route(actor,p,{exact:true,dynamic:true});
      if(path.length&&distanceXZ(path.at(-1),p)<.16)return path;
    }
    return null;
  }
  function choose(){
    const candidates=records.filter(dry).sort((a,b)=>distanceXZ(root.position,a.object.position)-distanceXZ(root.position,b.object.position));
    for(const rec of candidates){
      const path=plan(rec);if(!path)continue;
      target=rec;targetOrigin.copy(rec.object.position);route=path;mode='walk';timer=0;
      return;
    }
    retry=.65;
  }
  function pourPose(){
    const center=target.object.position;
    root.rotation.y=Math.atan2(center.x-root.position.x,center.z-root.position.z);
    walk.update(0,0,{still:true});arm.rotation.x=armRest.x-.72;arm.rotation.z=armRest.z-.32;
    elbow.rotation.x=elbowRest.x-.68;can.rotation.z=-.55;can.visible=true;
    can.updateWorldMatrix(true,false);spout.set(.62,.56,0);can.localToWorld(spout);
    aim.copy(center);aim.y+=target.kind==='plot'?.28:.55;
    for(let i=0;i<droplets.length;i++){const d=droplets[i],k=(timer*2.4+i/droplets.length)%1;
      d.position.lerpVectors(spout,aim,k);d.position.y-=.25*k*(1-k);d.visible=true;}
  }
  function update(dt){
    if(target&&(!dry(target)||distanceXZ(targetOrigin,target.object.position)>.35)){stop();}
    if(mode==='idle'){
      retry-=dt;if(retry<=0)choose();return;
    }
    if(mode==='walk'){
      let budget=dt*3.2,travel=0;
      while(route.length&&budget>1e-8){
        const p=route[0],dist=distanceXZ(root.position,p),step=Math.min(dist,budget);
        if(dist<.001){route.shift();continue;}
        scratch.set(root.position.x+(p.x-root.position.x)*step/dist,0,root.position.z+(p.z-root.position.z)*step/dist);
        scratch.y=ground(scratch.x,scratch.z);
        if(!navigator.line(actor,root.position,scratch,true)){stop();return;}
        root.rotation.y=Math.atan2(scratch.x-root.position.x,scratch.z-root.position.z);
        root.position.copy(scratch);travel+=step;budget-=step;
        if(step>=dist-.001)route.shift();
      }
      walk.update(travel/root.scale.x,dt);
      if(!route.length){mode='pour';timer=0;cue('water',target.object);pourPose();}
    }else if(mode==='pour'){
      timer+=dt;pourPose();
      if(timer>=1.25){
        const o=target.object;
        if(target.kind==='flowers')flowerDone.add(target.target.id);
        else if(!planting.water(o))harvest.water(o);
        stop();
      }
    }
  }
  clearPose();
  return {update,reset(){stop();flowerDone.clear();retry=0;},captureState(){
    return {target:target?.target.id??null,route:route.map(p=>({...p})),timer,retry,mode,targetOrigin:targetOrigin.toArray(),
      position:root.position.toArray(),yaw:root.rotation.y,flowers:[...flowerDone]};
  },restoreState(state){
    stop();flowerDone=new Set(state?.flowers??[]);if(!state)return;
    root.position.fromArray(state.position);root.rotation.y=state.yaw;target=records.find(r=>r.target.id===state.target)??null;
    route=state.route??[];timer=state.timer??0;retry=state.retry??0;mode=target?state.mode:'idle';targetOrigin.fromArray(state.targetOrigin);
    if(mode==='pour')pourPose();
  }};
}
