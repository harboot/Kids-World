import {playFarmSound} from './little-farm-audio.js';
import {addGroup} from '../../core/geometry.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {smoothStep} from '../../core/object-animation.js';

export const farmRoadZ=4.55;
export const farmRoadLimit=8;
// Keep a parked tractor inside the tighter game camera; rides still traverse the full road.
export const farmTractorPlacementLimit=5.6;
export function addFarmExtras(THREE,{scene,ground,mesh,matte,round,batchParts,shadows,playCue,startSceneRide,reducedMotion}){
  const box=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,16);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const b=(g,c,x,y,z,w,h,d)=>part(g,box,c,x,y,z,w,h,d);
  const at=(name,x,z)=>addGroup(THREE,scene,name,x,ground(x,z),z);
  const cue=(root,key)=>playFarmSound(playCue,key,root);
  const road=at('Farm tractor straight road',0,farmRoadZ);
  b(road,0xc9aa77,0,.035,0,30,.05,1.36);
  for(const z of [-.45,.45])b(road,0xb99b6b,0,.063,z,30,.012,.07);
  batchParts(road);
  const fences=[[-6.7,-.6],[6.7,-.8],[-9,-.6],[9,-.8]].map(([x,z],i)=>{
    const g=at('Short wooden fence '+(i+1),x,z);
    for(const p of [-.84,0,.84]){
      b(g,0x98663d,p,.45,0,.15,.9,.16);
      b(g,0xc18d55,p,.92,0,.20,.09,.20);
    }
    for(const y of [.30,.64])b(g,0xc49a66,0,y,0,1.92,.14,.10);
    batchParts(g);shadows.push({object:g,rx:1.05,rz:.29});return g;
  });
  const tractor=at('Mini farm tractor',0,farmRoadZ);tractor.rotation.y=Math.PI/2;
  const red=0xc95143,dark=0x42484a,cream=0xf4d493;
  b(tractor,dark,0,.38,0,.66,.17,1.52);
  b(tractor,red,0,.68,.34,.69,.50,.89);
  b(tractor,0xe07156,0,.94,.34,.67,.09,.88);
  b(tractor,dark,0,.68,.81,.54,.38,.075);
  for(let i=0;i<4;i++)b(tractor,0x9da7a1,0,.54+i*.082,.858,.44,.035,.026);
  for(const x of [-.23,.23])part(tractor,round,cream,x,.76,.87,.095,.09,.055);
  b(tractor,dark,0,.61,-.42,.51,.12,.46);
  b(tractor,0x6e533e,0,.77,-.45,.46,.13,.39);
  b(tractor,0x6e533e,0,.94,-.64,.46,.38,.12);
  b(tractor,dark,.13,1.05,.32,.065,.37,.065);
  b(tractor,dark,.13,1.26,.32,.12,.06,.12);
  const steering=addGroup(THREE,tractor,'Tractor steering wheel',0,.93,-.12);
  const ring=new THREE.TorusGeometry(.16,.028,6,16);
  part(steering,ring,dark,0,0,0,1,1,1).rotation.x=-.8;
  const wheels=[];
  for(const side of [-1,1])for(const rear of [false,true]){
    const radius=rear?.43:.28,z=rear?-.49:.58;
    const pivot=addGroup(THREE,tractor,'Tractor wheel',side*(rear?.47:.43),radius,z);
    const tire=part(pivot,cylinder,0x303436,0,0,0,2*radius,rear?.25:.18,2*radius);tire.rotation.z=Math.PI/2;
    part(pivot,cylinder,0xe0b44d,side*.025,0,0,radius*1.17,rear?.27:.20,radius*1.17).rotation.z=Math.PI/2;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      b(pivot,0x474b49,0,Math.cos(a)*radius,Math.sin(a)*radius,rear?.27:.19,.07,.10).rotation.x=a;
    }
    batchParts(pivot);wheels.push({pivot,radius});
  }
  batchParts(tractor);shadows.push({object:tractor,rx:1.04,rz:.66,heightAt:(x,z)=>ground(x,z)+.085});
  const duration=21,transition=.8;
  const ride=createInteractionSequence({duration,available:()=>tractor.visible});
  let home=0,first=-farmRoadLimit,last=farmRoadLimit,motorWait=0;
  const eyeOffset=new THREE.Vector3();
  function poseRide(t){
    if(!t){tractor.position.x=home;tractor.rotation.y=Math.PI/2;wheels.forEach(w=>w.pivot.rotation.x=0);return;}
    // Move to one end, traverse the whole road, then return to the placed point.
    const d1=Math.abs(first-home),d2=Math.abs(last-first),d3=Math.abs(last-home),total=d1+d2+d3;
    const progress=Math.max(0,Math.min(1,(t-transition)/(duration-2*transition)));
    const d=total*progress;
    let x,dir;
    if(d<d1){dir=Math.sign(first-home)||1;x=home+dir*d1*smoothStep(d/d1);}
    else if(d<d1+d2){dir=Math.sign(last-first);x=first+dir*d2*smoothStep((d-d1)/d2);}
    else{dir=Math.sign(home-last)||1;x=last+dir*d3*smoothStep(d3?(d-d1-d2)/d3:1);}
    tractor.position.x=x;
    // Straight lane: reverse at each end rather than swinging the seat around.
    tractor.rotation.y=Math.PI/2;
    for(const w of wheels)w.pivot.rotation.x=(x-home)/w.radius;
  }
  function sampleRide(eye,look){
    if(!tractor.visible||!ride.active)return false;
    // Eye is physically above the seat. Fixed yaw keeps the camera smooth during reversals.
    eyeOffset.set(0,1.25,-.45);tractor.localToWorld(eyeOffset);
    eye.copy(eyeOffset);look.set(0,1.02,-1.3);return true;
  }
  const tapTargets=[{id:'tap-farm-tractor',sceneId:'little-farm',object:tractor,silent:true,enabled:()=>tractor.visible&&!ride.active,onTap(){
    if(!tractor.visible||!ride.start())return false;
    home=tractor.position.x;first=home>=0?farmRoadLimit:-farmRoadLimit;last=-first;
    if(startSceneRide?.({sample:sampleRide,duration,transition})===false){ride.reset();return false;}
    motorWait=1.1;cue(tractor,'tractorStart');return true;
  }}];
  const muds=[[-6.6,-2.5,.75,.48],[6.5,.9,.85,.55]].map(([x,z,rx,rz],i)=>{
    const root=at('Farm mud puddle '+(i+1),x,z);
    // Irregular faceted mud rim and darker wet center, with distinct height layers.
    const verts=[0,0,0],indices=[];
    for(let j=0;j<14;j++){const a=j*Math.PI/7,rad=.88+.12*Math.sin(j*2.5+i);verts.push(Math.cos(a)*rad,0,Math.sin(a)*rad);indices.push(0,(j+1)%14+1,j+1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
    part(root,geo,0x9b7750,0,.025,0,rx*1.2,1,rz*1.2);
    part(root,geo,0x76553b,.02,.04,0,rx,1,rz);
    part(root,geo,0x9d7956,-.12,.052,.05,rx*.43,1,rz*.35);
    const drops=Array.from({length:12},(_,j)=>{
      const drop=part(root,round,j%2?0x876344:0xae8559,0,.06,0,.065,.085,.065);
      drop.visible=false;return drop;
    });
    const seq=createInteractionSequence({duration:1.05});
    function pose(){const p=seq.time/1.05,active=seq.active,amount=reducedMotion?.()?.45:1;
      drops.forEach((o,j)=>{o.visible=active;if(!active)return;const a=j*2.399963,r=p*(.45+(j%4)*.12)*amount;
        o.position.set(Math.cos(a)*r,.065+Math.sin(Math.PI*p)*(.35+(j%3)*.2)*amount,Math.sin(a)*r);o.scale.setScalar(.075*(1-.50*p));});
    }
    tapTargets.push({id:'tap-farm-mud-'+(i+1),sceneId:'little-farm',object:root,silent:true,enabled:()=>root.visible,onTap(){
      if(!root.visible||!seq.start({restart:true}))return false;
      pose();cue(root,'mud');return true;
    }});
    return {root,seq,pose};
  });
  return {fences,muds:muds.map(m=>m.root),tractor,tapTargets,rideActive:()=>ride.active,
    update(dt){if(ride.active){ride.update(dt);poseRide(ride.time);motorWait-=dt;if(ride.active&&motorWait<=0){motorWait=1.3;cue(tractor,'tractorRun');}}for(const m of muds)if(m.seq.active){m.seq.update(dt);m.pose();}},
    reset(){ride.reset();home=tractor.position.x;poseRide(0);for(const m of muds){m.seq.reset();m.pose();}},
    captureState(){return {tractorHome:ride.active?home:tractor.position.x,muds:muds.map(m=>m.seq.captureState())};},
    restoreState(state){ride.reset();home=Number.isFinite(state?.tractorHome)?Math.max(-farmRoadLimit,Math.min(farmRoadLimit,state.tractorHome)):tractor.position.x;poseRide(0);
      muds.forEach((m,i)=>{m.seq.restoreState(state?.muds?.[i]);m.pose();});}
  };
}
