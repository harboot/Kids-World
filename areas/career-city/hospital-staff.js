import { createServicePerson, seatActor } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { worldPoint } from './layout.js';
import { hospitalDeck } from './hospital.js';
import { curb } from './streets.js';

// Authored against the actual chair, bench and bed coordinates in hospital.js.
// The first treatment bed is reserved for the paramedic mission patient.
export const hospitalPeople=Object.freeze([
 {name:'Hospital receptionist',role:'reception',x:3.65,z:-.55,base:curb,yaw:0,pose:'typing',seat:.50,female:true,profile:['#b67b56','#477f91','#344d5e','#392922',1.67]},
 {name:'Hospital waiting patient one',role:'patient',x:6.49,z:-2.73,base:curb,yaw:0,pose:'wait',seat:.52,profile:['#b58965','#c78f5e','#4c6576','#533c2d',1.75]},
 {name:'Hospital waiting patient two',role:'patient',x:10.76,z:-2.73,base:curb,yaw:0,pose:'read',seat:.52,female:true,profile:['#e0b18e','#b591bb','#597080','#805439',1.64]},
 {name:'Hospital emergency doctor',role:'doctor',x:-6.65,z:-8.75,base:curb,yaw:Math.PI/2,pose:'examine',profile:['#a67455','#f3eee1','#446577','#3c2a28',1.80]},
 {name:'Hospital ER resting patient',role:'patient',x:-5.30,z:-8.75,base:curb,yaw:0,pose:'rest',female:true,profile:['#c38d6a','#b2d6cc','#9dc6bd','#3a2b27',1.63]},
 {name:'Hospital ward one patient',role:'patient',x:-9.20,z:-8.85,base:hospitalDeck,yaw:0,pose:'rest',profile:['#d4a481','#c2dce5','#a5c4d2','#684b37',1.72]},
 {name:'Hospital ward three patient',role:'patient',x:8.60,z:-8.85,base:hospitalDeck,yaw:0,pose:'rest',female:true,profile:['#9f6e54','#b8ded2','#a1c9bf','#302626',1.60]},
 {name:'Hospital nurse',role:'nurse',x:-6.4,z:-.70,base:hospitalDeck,yaw:0,pose:'typing',seat:.50,female:true,profile:['#ae795b','#67ad9e','#4f8884','#4c322b',1.69]},
 {name:'Hospital consultation doctor',role:'doctor',x:7.6,z:-.70,base:hospitalDeck,yaw:0,pose:'notes',seat:.50,profile:['#e0b18d','#f3eee1','#527481','#705038',1.79]},
 {name:'Hospital administration assistant',role:'reception',x:4.65,z:-.55,base:curb,yaw:0,pose:'typing',seat:.50,profile:['#94664d','#477f91','#344d5e','#282524',1.72]},
 {name:'Hospital waiting patient three',role:'patient',x:7.20,z:-2.73,base:curb,yaw:0,pose:'read',seat:.52,profile:['#deb392','#c99169','#536d76','#5c4439',1.69]},
 {name:'Hospital waiting patient four',role:'patient',x:9.34,z:-2.73,base:curb,yaw:0,pose:'wait',seat:.52,female:true,profile:['#aa7757','#a69ec3','#4e6779','#302726',1.65]},
 {name:'Hospital outpatient doctor',role:'doctor',x:9.05,z:-7.85,base:curb,yaw:0,pose:'notes',seat:.50,female:true,profile:['#cf9f7b','#f3eee1','#557788','#5a3d30',1.70]},
 {name:'Hospital ward nurse',role:'nurse',x:-10.45,z:-8.02,base:hospitalDeck,yaw:Math.PI/2,pose:'examine',female:true,profile:['#b68664','#67ad9e','#4f8884','#473027',1.68]},
 {name:'Hospital visiting patient',role:'patient',x:7.15,z:.0,base:curb,yaw:0,pose:'walk',range:1.75,profile:['#b67f5e','#c5a56e','#536b81','#372b28',1.75]},
 {name:'Hospital cleaning staff',role:'cleaner',x:2.65,z:-3.5,base:hospitalDeck,yaw:Math.PI,pose:'clean',profile:['#c58f6c','#607d99','#445b69','#493629',1.73]},
]);

export function addHospitalStaff(THREE,scene,lot,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),actors=[];
 for(const p of hospitalPeople){
   // Distinct ID keeps resting patients articulated, unlike the mission's
   // rigid carried patient. No emergency mission state is shared.
   const {root,rig}=createServicePerson(THREE,kit,scene,'hospital-'+p.role,p.name,p.profile,{female:!!p.female});
   const [x,z]=worldPoint(lot,p.x,p.z),k=p.profile[4]/1.82;
   const resting=p.pose==='rest';
   root.position.set(x,p.base+(resting?.94:0),z+(resting?p.profile[4]*.48:0));
   root.rotation.set(resting?-Math.PI/2:0,lot.yaw+p.yaw,0,'YXZ');
   if(p.seat)seatActor(rig,p.profile[4],p.seat,true);
   const joint=name=>rig.joints.get(name),chest=joint('chest'),hand=joint('leftElbow');
   if(p.role!=='patient'){
     // Medical badge, coat lapels and pockets are attached to the animated chest.
     const badgeZ=(p.female?.185:.152)*k;
     kit.part(chest,'box',0x356b73,.10*k,.105*k,badgeZ,.074*k,.045*k,.018*k);
     kit.part(chest,'box',0xf5eddb,.10*k,.107*k,badgeZ+.012*k,.056*k,.027*k,.008*k);
     if(p.role==='doctor'){
       const a=kit.part(chest,'box',0xd0dfdb,-.055*k,.144*k,.151*k,.050*k,.137*k,.025*k);
       a.rotation.z=-.42;
       const b=kit.part(chest,'box',0xd0dfdb,.055*k,.144*k,.151*k,.050*k,.137*k,.025*k);
       b.rotation.z=.42;
       kit.part(chest,'box',0x7aa5a6,0,.105*k,.163*k,.034*k,.096*k,.018*k);
       for(const side of [-1,1])kit.part(chest,'box',0xdce5dc,side*.105*k,-.060*k,.144*k,.076*k,.080*k,.020*k);
     }
   }
   if(['read','notes','examine'].includes(p.pose)){
     const pad=kit.part(hand,'box',0x657d88,0,-.24*k,.060*k,.18*k,.24*k,.032*k);
     pad.rotation.x=-.12;
     const paper=kit.part(hand,'box',0xfff1d2,0,-.24*k,.081*k,.15*k,.21*k,.010*k);
     paper.rotation.x=-.12;
     for(let i=0;i<3;i++)kit.part(hand,'box',0x77928d,0,(-.19-i*.047)*k,.089*k,.11*k,.009*k,.006*k);
   }
   if(p.pose==='clean'){
     const grip=joint('rightElbow');
     kit.part(grip,'box',0x977b57,.04,-.56,.085,.035,.95,.035);
     kit.part(grip,'box',0x657d82,.04,-1.05,.085,.31,.13,.15);
     kit.batchParts(grip);
   }
   // Keep the props batched per articulated joint, not as extra per-frame work.
   kit.batchParts(chest);kit.batchParts(hand);
   const names=['leftShoulder','rightShoulder','leftElbow','rightElbow','head','chest'];
   const joints=names.map(joint);
   actors.push({p,root,rig,joints,rest:joints.map(j=>j.rotation.clone()),gate:createAnimationDistanceGate(),origin:root.position.clone(),walk:p.pose==='walk'?createNpcWalk(rig,{strideScale:.72}):null,travel:0,poseDt:0});
 }
 let elapsed=0;
 function pose(a,t){
   const [ls,rs,le,re,head,chest]=a.joints;
   a.joints.forEach((j,i)=>j.rotation.copy(a.rest[i]));
   const s=Math.sin(t*2.4),c=Math.cos(t*1.85);
   switch(a.p.pose){
     case 'typing':
       ls.rotation.x=-.38+.065*s;rs.rotation.x=-.38+.08*c;
       le.rotation.x=-.83+.12*c;re.rotation.x=-.83+.11*s;
       head.rotation.x=.13+.045*Math.sin(t*.8);break;
     case 'notes':
     case 'read':
       ls.rotation.x=-.40+.035*s;le.rotation.x=-1.07+.05*c;
       rs.rotation.x=-.43+.09*c;re.rotation.x=-.93+.12*s;
       head.rotation.x=.18+.035*c;break;
     case 'examine':
       ls.rotation.x=-.32+.04*s;le.rotation.x=-.92+.06*c;
       rs.rotation.x=-.56+.12*c;re.rotation.x=-.56+.14*s;
       head.rotation.x=.14+.05*s;head.rotation.y=.12*Math.sin(t*.65);break;
     case 'wait':
       ls.rotation.x=-.13;rs.rotation.x=-.13;
       le.rotation.x=-.45+.055*s;re.rotation.x=-.45+.055*c;
       head.rotation.y=.18*Math.sin(t*.65);break;
     case 'clean':
       ls.rotation.x=-.36;le.rotation.x=-.67;rs.rotation.x=-.19+.12*c;rs.rotation.y=.24*s;re.rotation.x=-.34;head.rotation.x=.12;break;
     case 'rest':
       // Hands stay by the body, with gentle chest breathing and head motion.
       ls.rotation.x=.025*s;rs.rotation.x=.025*c;
       le.rotation.x=-.06;re.rotation.x=-.06;
       chest.rotation.x+=.012*Math.sin(t*1.7);
       head.rotation.y+=.035*Math.sin(t*.75);break;
   }
 }
 function reset(){
   elapsed=0;
   actors.forEach((a,i)=>{a.gate(0,null,null,true);a.root.position.copy(a.origin);a.root.rotation.y=lot.yaw+a.p.yaw;a.travel=0;a.poseDt=0;if(a.walk)a.walk.reset();else pose(a,i*.67);});
 }
 reset();
 return {
   update(dt,viewer){
     if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
     elapsed+=dt;
     actors.forEach((a,i)=>{
       if(a.walk){
         const phase=(elapsed*.48)%(2*a.p.range),offset=phase<a.p.range?phase:2*a.p.range-phase;
         const [x,z]=worldPoint(lot,a.p.x,a.p.z+offset);
         a.travel+=Math.hypot(x-a.root.position.x,z-a.root.position.z);a.poseDt+=dt;
         a.root.position.x=x;a.root.position.z=z;a.root.rotation.y=lot.yaw+(phase<a.p.range?0:Math.PI);
         if(a.gate(dt,viewer,a.root.position)){a.walk.update(a.travel,a.poseDt);a.travel=0;a.poseDt=0;}
       }else if(a.gate(dt,viewer,a.root.position))pose(a,elapsed+i*.67);
     });
   },
   // Seated/resting people already have furniture collision. Only the
   // bedside standing doctor needs his own footprint; height-gate it.
   blocksGround(x,z,radius,feet=0){
     return actors.some(a=>['examine','walk','clean'].includes(a.p.pose)&&Math.abs(feet-a.p.base)<.55&&
       Math.hypot(x-a.root.position.x,z-a.root.position.z)<radius+.26);
   },reset
 };
}
