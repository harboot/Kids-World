import { createServicePerson } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';

export function addMartStaff(THREE,scene,city,lot,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),staff=[];
 const roles=[
   ['Sunset Mart cashier 1',-5.9,3.63,0,['#b47b55','#e8a34d','#344e56','#392923',1.68],true,'cashier'],
   ['Sunset Mart cashier 2',5.9,3.63,0,['#a66e47','#e8a34d','#344e56','#2e2420',1.78],false,'cashier'],
   ['Sunset Mart stock clerk',-6.18,-.9,Math.PI/2,['#d9a580','#e8a34d','#344e56','#5a382b',1.74],false,'stock'],
   ['Sunset Mart produce clerk',3.8,-3.72,Math.PI,['#a66d53','#e8a34d','#344e56','#392827',1.65],true,'produce'],
   ['Sunset Mart floor assistant',6.30,-3.5,0,['#a97555','#e8a34d','#344e56','#352b25',1.72],false,'walk'],
   ['Sunset Mart cleaner',-6.25,1.2,0,['#ddb18d','#e8a34d','#344e56','#65452f',1.67],true,'clean'],
 ];
 for(const [name,u,v,yaw,profile,female,duty] of roles){
   const {root,rig}=createServicePerson(THREE,kit,scene,'mart',name,profile,{female});
   const [x,z]=worldPoint(lot,u,v);
   root.position.set(x,curb,z);root.rotation.y=lot.yaw+yaw;
   const chest=rig.joints.get('chest'),k=profile[4]/1.82;
   kit.part(chest,'box',0x277e78,0,-.048*k,.122*k,.235*k,.23*k,.025);
   kit.part(chest,'box',0xffedc8,.083*k,.075*k,.145*k,.075*k,.039*k,.015);
   const joints=['leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(j=>rig.joints.get(j));
   const moving=duty==='walk';
   if(!moving)city.collide(x,z,.49,.49,profile[4]+curb);
   if(duty==='clean'){
     const hand=rig.joints.get('rightHand');
     if(hand){kit.part(hand,'box',0x9b784e,0,-.46,.04,.035,.90,.035);kit.part(hand,'box',0xc6b174,0,-.91,.04,.28,.12,.13);}
   }
   staff.push({root,joints,duty,moving,startX:x,startZ:z,walk:moving?createNpcWalk(rig):null,gate:createAnimationDistanceGate(),distance:0,poseDt:0});
 }
 let elapsed=0;
 function pose(actor,t){
   const [ls,rs,le,re,head]=actor.joints,s=Math.sin(t*2.1),c=Math.cos(t*1.6);
   if(ls)ls.rotation.x=actor.duty==='cashier'?-.32+.09*s:actor.duty==='produce'?-.65+.24*s:-.48+.14*s;
   if(rs)rs.rotation.x=actor.duty==='cashier'?-.37+.11*c:-.65+.17*c;
   if(le)le.rotation.x=-.60+.10*c;
   if(re)re.rotation.x=-.68+.15*s;
   if(actor.duty==='clean'&&rs){rs.rotation.y=.22*s;rs.rotation.x=-.22+.19*c;}
   if(actor.duty==='produce'&&re)re.rotation.x=-.82+.22*s;
   if(head)head.rotation.y=.13*Math.sin(t*.85);
 }
 function reset(){elapsed=0;staff.forEach((a,i)=>{a.root.position.x=a.startX;a.root.position.z=a.startZ;a.distance=0;a.poseDt=0;a.gate(0,null,null,true);if(a.walk)a.walk.reset();else pose(a,i*.8);});}
 reset();
 return {update(dt,viewer){
   if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
   elapsed+=dt;
   staff.forEach((a,i)=>{
     if(a.moving){
       const t=(elapsed*.50)%8,offset=t<=4?t:8-t;
       const nz=a.startZ+offset;
       a.distance+=Math.abs(nz-a.root.position.z);a.poseDt+=dt;
       a.root.position.z=nz;a.root.rotation.y=t<4?0:Math.PI;
       if(a.gate(dt,viewer,a.root.position)){a.walk.update(a.distance,a.poseDt);a.distance=0;a.poseDt=0;}
     }else if(a.gate(dt,viewer,a.root.position))pose(a,elapsed+i*.8);
   });
 },blocksGround(x,z,radius,feet=0){
   return feet<2&&staff.some(a=>a.moving&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<radius+.25);
 },reset};
}
