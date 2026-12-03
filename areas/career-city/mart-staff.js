import { createServicePerson } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';

export function addMartStaff(THREE,scene,city,lot,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),staff=[];
 const roles=[
   ['Sunset Mart cashier 1',-5.9,3.08,0,['#b47b55','#e8a34d','#344e56','#392923',1.68],true,'cashier'],
   ['Sunset Mart cashier 2',5.9,3.08,0,['#a66e47','#e8a34d','#344e56','#2e2420',1.78],false,'cashier'],
   ['Sunset Mart stock clerk',-5.65,-.85,-Math.PI/2,['#d9a580','#e8a34d','#344e56','#5a382b',1.74],false,'stock'],
   ['Sunset Mart produce clerk',3.8,-3.80,Math.PI,['#a66d53','#e8a34d','#344e56','#392827',1.65],true,'stock'],
 ];
 for(const [name,u,v,yaw,profile,female,duty] of roles){
   const {root,rig}=createServicePerson(THREE,kit,scene,'mart',name,profile,{female});
   const [x,z]=worldPoint(lot,u,v);
   root.position.set(x,curb,z);root.rotation.y=lot.yaw+yaw;
   const chest=rig.joints.get('chest'),k=profile[4]/1.82;
   kit.part(chest,'box',0x277e78,0,-.048*k,.122*k,.235*k,.23*k,.025);
   kit.part(chest,'box',0xffedc8,.083*k,.075*k,.145*k,.075*k,.039*k,.015);
   const joints=['leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(j=>rig.joints.get(j));
   city.collide(x,z,.49,.49,profile[4]+curb);
   staff.push({root,joints,duty,gate:createAnimationDistanceGate()});
 }
 let elapsed=0;
 function pose(actor,t){
   const [ls,rs,le,re,head]=actor.joints,s=Math.sin(t*2.1),c=Math.cos(t*1.6);
   if(ls)ls.rotation.x=actor.duty==='cashier'?-.32+.09*s:-.48+.14*s;
   if(rs)rs.rotation.x=actor.duty==='cashier'?-.37+.11*c:-.65+.17*c;
   if(le)le.rotation.x=-.60+.10*c;
   if(re)re.rotation.x=-.68+.15*s;
   if(head)head.rotation.y=.13*Math.sin(t*.85);
 }
 function reset(){elapsed=0;staff.forEach((a,i)=>{a.gate(0,null,null,true);pose(a,i*.8);});}
 reset();
 return {update(dt,viewer){
   if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
   elapsed+=dt;staff.forEach((a,i)=>{if(a.gate(dt,viewer,a.root.position))pose(a,elapsed+i*.8);});
 },reset};
}
