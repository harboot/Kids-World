import {addGroup} from '../../core/geometry.js';
import {createAnimalNavigator} from '../../core/animal-navigation.js';
import {createNpcWalk} from '../../core/humanoid/walk.js';
import {distanceXZ} from '../../core/object-attraction.js';
import {gardenLeftLimit,gardenRightLimit} from './vegetable-garden-inventory.js';

// A single autonomous gardener: visit a visible dry plant, navigate around props,
// pour water, then start that plant's growth. No player-operated watering can.
export function createVegetableFarmer(THREE,{scene,inventory,harvest,planting,template,ground,mesh,matte,round,cue=()=>{}}){
  const {farmer:root,rig,models,records,placement}=inventory;
  const actor={root,radius:.32};
  const navigator=createAnimalNavigator(THREE,{boundary:[[-24,-14],[24,-14],[24,5.8],[-24,5.8]],
    contains:(x,z,r)=>z>=-14+r&&z<=5.8-r&&x>=-gardenLeftLimit(template,z,r)&&x<=gardenRightLimit(template,z,r),
    heightAt:ground,collision:placement,actors:[actor],step:.42});
  const walk=createNpcWalk(rig),arm=rig.joints.get('rightShoulder'),elbow=rig.joints.get('rightElbow');
  const armRest=arm.rotation.clone(),elbowRest=elbow.rotation.clone(),head=rig.joints.get('head'),headRest=head.rotation.y,headPitch=head.rotation.x,chest=rig.joints.get('chest'),chestRest=chest.rotation.clone();
  const can=addGroup(THREE,rig.sockets.get('rightHand'),'Farmer watering can',.08,-.16,.04);
  models.wateringCan(can);can.scale.setScalar(.40);can.rotation.y=-Math.PI/2;
  const droplets=Array.from({length:24},()=>{const d=mesh(round,matte(0x79d4ee),0,0,0,.022,.055,.022,scene);d.name='Farmer water droplet';d.visible=false;return d;});
  const scratch=new THREE.Vector3(),spout=new THREE.Vector3(),aim=new THREE.Vector3(),direction=new THREE.Vector3(),parentQ=new THREE.Quaternion(),canQ=new THREE.Quaternion(),tiltQ=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),axisZ=new THREE.Vector3(0,0,1);
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  const pourDuration=4.2;
  const patrolKinds=new Set(['plot','tree','tomato','corn','eggplant','pumpkin','flowers']);
  const patrolStops=[[-4,2],[4,1],[5,-5],[0,-9],[-6,-6]];
  let idleTime=0,patrolIndex=0,target=null,route=[],timer=0,retry=0,mode='idle',targetOrigin=new THREE.Vector3(),flowerDone=new Set(),fallback=false,fallbackCheck=0,fallbackInside=false,fallbackLayout="";
  const dry=r=>r.object.visible&&(harvest.needsWater(r.object)||planting.needsWater(r.object)||r.kind==='flowers'&&!flowerDone.has(r.target.id));
  function clearPose(){walk.reset();arm.rotation.copy(armRest);elbow.rotation.copy(elbowRest);can.visible=false;for(const d of droplets)d.visible=false;}
  function stop(){idleTime=0;target=null;route=[];timer=0;mode='idle';retry=.15;fallback=false;fallbackCheck=0;fallbackInside=false;fallbackLayout="";clearPose();}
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
    // Prefer a direct collision-free path, then test detours around all props.
    for(const p of goals)if(navigator.line(actor,root.position,p,true))return {route:[p],fallback:false};
    if(navigator.clear(actor,root.position.x,root.position.z,true)){
      for(const p of goals){
        const path=navigator.route(actor,p,{exact:true,dynamic:true});
        if(path.length&&distanceXZ(path.at(-1),p)<.16)return {route:path,fallback:false};
      }
    }
    // All reachable approaches failed (or the gardener is trapped inside an
    // object). Temporarily ignore footprints, using the nearest free approach
    // if one exists so collision can resume immediately on arrival.
    const z=Math.max(-13.68,Math.min(5.48,center.z+Math.cos(angle)*reach));
    const x=Math.max(-gardenLeftLimit(template,z,.32),Math.min(gardenRightLimit(template,z,.32),center.x+Math.sin(angle)*reach));
    return {route:[goals[0]??{x,z}],fallback:true};
  }
  const layoutKey=()=>records.map(r=>r.object.visible?[r.object.position.x,r.object.position.z].join(","):"hidden").join("|");
  function replan(rec){
    const result=plan(rec);
    route=result.route;fallback=result.fallback;fallbackCheck=.5;
    fallbackInside=fallback&&!navigator.clear(actor,root.position.x,root.position.z,true);
    fallbackLayout=fallback?layoutKey():"";
    targetOrigin.copy(rec.object.position);
  }
  function chooseDry(){
    const candidates=records.filter(dry).sort((a,b)=>distanceXZ(root.position,a.object.position)-distanceXZ(root.position,b.object.position));
    for(const rec of candidates){
      target=rec;replan(rec);mode='walk';timer=0;
      return true;
    }
    return false;
  }
  function choose(){
    if(chooseDry())return;
    const plants=records.filter(r=>r.object.visible&&patrolKinds.has(r.kind));
    for(let i=0;i<plants.length;i++){
      const rec=plants[patrolIndex++%plants.length],result=plan(rec);
      if(result.fallback||!result.route.length||distanceXZ(root.position,result.route.at(-1))<.35)continue;
      target=rec;route=result.route;targetOrigin.copy(rec.object.position);mode='patrol';timer=0;retry=.35;return;
    }
    // If no planted target is reachable, stroll between open garden waypoints.
    for(let i=0;i<patrolStops.length;i++){
      const [x,z]=patrolStops[patrolIndex++%patrolStops.length],p={x,z};
      if(distanceXZ(root.position,p)<.5||!navigator.clear(actor,x,z,true))continue;
      const path=navigator.route(actor,p,{exact:true,dynamic:true});
      if(path.length&&distanceXZ(path.at(-1),p)<.16){
        target=null;route=path;mode='patrol';timer=0;retry=.35;return;
      }
    }
    retry=.65;
  }
  // Turn along the shortest angular arc at a bounded rate instead of
  // snapping the entire character and its third-person camera.
  function face(yaw,dt){
    const delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));
    const limit=3.2*dt;
    root.rotation.y+=Math.max(-limit,Math.min(limit,delta));
    const goal=headRest+Math.max(-.4,Math.min(.4,delta*.45));
    head.rotation.y+=(goal-head.rotation.y)*(1-Math.exp(-5*dt));
  }
  function pourPose(dt=0){
    const center=target.object.position;
    face(Math.atan2(center.x-root.position.x,center.z-root.position.z),dt);
    const lift=smooth(timer/.38)*smooth((pourDuration-timer)/.32);
    const tilt=smooth((timer-.30)/.30)*smooth((pourDuration-.12-timer)/.32);
    const sweep=Math.sin((timer-.30)*Math.PI*2/2.0)*tilt;
    walk.update(0,0,{still:true});
    arm.rotation.x=armRest.x-.92*lift;arm.rotation.z=armRest.z-.22*lift+.20*sweep;arm.rotation.y=armRest.y+.28*sweep;
    elbow.rotation.x=elbowRest.x-.52*lift;
    chest.rotation.x=chestRest.x+.10*tilt;chest.rotation.y=chestRest.y+.10*sweep;
    head.rotation.x+=(headPitch+.20*tilt-head.rotation.x)*(1-Math.exp(-6*dt));
    can.visible=true;
    // Keep the handle attached to the hand and aim the nozzle at the plant.
    aim.copy(center);aim.y=ground(center.x,center.z)+.12;
    direction.copy(center).sub(root.position);direction.y=0;
    if(direction.lengthSq()<1e-6)direction.set(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
    direction.normalize();
    const width=.55*sweep;aim.x+=direction.z*width;aim.z-=direction.x*width;
    direction.copy(aim).sub(root.position);direction.y=0;direction.normalize();
    canQ.setFromAxisAngle(up,Math.atan2(-direction.z,direction.x));
    tiltQ.setFromAxisAngle(axisZ,-.95*tilt);canQ.multiply(tiltQ);
    can.parent.getWorldQuaternion(parentQ);can.quaternion.copy(parentQ.invert().multiply(canQ));
    can.updateWorldMatrix(true,false);spout.set(.65,.60,0);can.localToWorld(spout);
    // Three narrow streams of drops fall in a curved arc from the actual rose.
    for(let i=0;i<droplets.length;i++){
      const d=droplets[i],stream=i%3-1,k=(timer*2.6+Math.floor(i/3)/8)%1;
      d.position.lerpVectors(spout,aim,k);
      d.position.y+=.16*4*k*(1-k);
      const spread=stream*(.025+.17*k);
      d.position.x+=direction.z*spread;d.position.z-=direction.x*spread;
      d.scale.set(.022,.045+.05*k,.022);
      d.visible=tilt>.55;
    }
  }
  function update(dt){
    const patrolling=mode==='patrol'||mode==='inspect';
    if(target&&((patrolling?!target.object.visible:!dry(target))||distanceXZ(targetOrigin,target.object.position)>.35))stop();
    if(mode==='patrol'||mode==='inspect'){
      retry-=dt;
      if(retry<=0){retry=.35;if(records.some(dry)){stop();chooseDry();}}
    }
    if(mode==='idle'){
      idleTime+=dt;
      const scan=Math.sin(idleTime*.85)*.60+Math.sin(idleTime*.37)*.14;
      head.rotation.y+=(headRest+scan-head.rotation.y)*(1-Math.exp(-3*dt));
      head.rotation.x+=(headPitch+.065*Math.sin(idleTime*1.15)-head.rotation.x)*(1-Math.exp(-3*dt));
      chest.rotation.y=chestRest.y+.045*Math.sin(idleTime*.85);
      chest.rotation.z=chestRest.z+.018*Math.sin(idleTime*1.4);
      retry-=dt;if(retry<=0)choose();return;
    }
    if(mode==='inspect'){
      timer+=dt;
      if(target)face(Math.atan2(target.object.position.x-root.position.x,target.object.position.z-root.position.z),dt);
      head.rotation.x+=(headPitch+.18+.05*Math.sin(timer*4)-head.rotation.x)*(1-Math.exp(-4*dt));
      if(timer>=1.0){stop();retry=0;}
      return;
    }
    if(mode==='walk'||mode==='patrol'){
      // Re-enable ordinary collision as soon as the remaining direct path
      // opens; a moved obstacle may also invalidate an existing normal route.
      if(fallback&&route.length){
        const inside=!navigator.clear(actor,root.position.x,root.position.z,true);
        const escaped=fallbackInside&&!inside;fallbackInside=inside;
        fallbackCheck-=dt;
        if(escaped||fallbackCheck<=0){
          fallbackCheck=.5;
          const layout=layoutKey();
          if(!inside&&navigator.line(actor,root.position,route[0],true)){fallback=false;fallbackLayout="";}
          else if(!inside&&(escaped||layout!==fallbackLayout))replan(target);
          else fallbackLayout=layout;
        }
      }
      const speed=mode==='patrol'?1.15:1.6;
      let budget=dt*speed,travel=0;
      while(route.length&&budget>1e-8){
        const p=route[0],dist=distanceXZ(root.position,p),step=Math.min(dist,budget);
        if(dist<.001){route.shift();continue;}
        scratch.set(root.position.x+(p.x-root.position.x)*step/dist,0,root.position.z+(p.z-root.position.z)*step/dist);
        scratch.y=ground(scratch.x,scratch.z);
        if(!fallback&&!navigator.line(actor,root.position,scratch,true)){if(mode==='patrol')stop();else replan(target);break;}
        face(Math.atan2(scratch.x-root.position.x,scratch.z-root.position.z),step/speed);
        root.position.copy(scratch);travel+=step;budget-=step;
        if(step>=dist-.001)route.shift();
      }
      walk.update(travel/root.scale.x,dt);
      head.rotation.x+=(headPitch-head.rotation.x)*(1-Math.exp(-5*dt));
      if(mode==='idle')return;
      if(!route.length&&mode==='patrol'){walk.reset();mode='inspect';timer=0;return;}
      if(!route.length){fallback=false;fallbackCheck=0;fallbackInside=false;fallbackLayout="";mode='pour';timer=0;cue('water',root);pourPose();}
    }else if(mode==='pour'){
      const before=timer;timer+=dt;pourPose(dt);
      // Renew the gentle spray only while the can is pouring; no long queued audio tail.
      if(Math.floor(before/1.05)<Math.floor(timer/1.05)&&timer<pourDuration-.35)cue('water',root);
      if(timer>=pourDuration){
        const o=target.object;
        if(target.kind==='flowers')flowerDone.add(target.target.id);
        else if(!planting.water(o))harvest.water(o);
        stop();
      }
    }
  }
  clearPose();
  return {update,reset(){stop();head.rotation.y=headRest;head.rotation.x=headPitch;flowerDone.clear();patrolIndex=0;retry=0;},captureState(){
    return {target:target?.target.id??null,route:route.map(p=>({...p})),timer,retry,mode,targetOrigin:targetOrigin.toArray(),
      position:root.position.toArray(),yaw:root.rotation.y,headYaw:head.rotation.y,headPitch:head.rotation.x,idleTime,patrolIndex,flowers:[...flowerDone],fallback,fallbackCheck,fallbackInside,fallbackLayout};
  },restoreState(state){
    stop();flowerDone=new Set(state?.flowers??[]);if(!state)return;
    root.position.fromArray(state.position);root.rotation.y=state.yaw;head.rotation.y=state.headYaw??headRest;head.rotation.x=state.headPitch??headPitch;idleTime=state.idleTime??0;patrolIndex=state.patrolIndex??0;target=records.find(r=>r.target.id===state.target)??null;
    route=state.route??[];fallback=!!state.fallback;fallbackCheck=state.fallbackCheck??0;fallbackInside=!!state.fallbackInside;fallbackLayout=state.fallbackLayout??"";timer=state.timer??0;retry=state.retry??0;mode=target||['patrol','inspect'].includes(state.mode)?state.mode:'idle';targetOrigin.fromArray(state.targetOrigin);
    if(mode==='pour')pourPose();
  }};
}
