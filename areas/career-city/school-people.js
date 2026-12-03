import { createServicePerson, seatActor } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { schoolDeck } from './school-campus.js';
import { sites,siteFootprint,worldPoint } from './layout.js';
import { schoolClassroomBounds,schoolDeskColumns,schoolDeskRows } from './school-furnishings.js';
export function schoolPeopleSpecs(){
 const {left,back,front}=siteFootprint(sites.school),L=left+.24;
 const people=[],skins=['#d4a17e','#ad7958','#e1b798','#936147','#bd8a67','#c58b69'];
 const hair=['#372924','#574032','#2a2524','#482f26','#634936','#302625'];
 for(const [c,[z0,z1]] of schoolClassroomBounds(back+.24,front-.24).entries()){
   const letter=c?'B':'A',zs=schoolDeskColumns(z0,z1);
   for(let j=0;j<6;j++){
     const row=Math.floor(j/2),col=(j%2+row+c)%3;
     people.push({name:'School Classroom '+letter+' student '+(j+1),x:schoolDeskRows[row]+.79,z:zs[col],yaw:-Math.PI/2,
       role:'student',pose:['write','read','listen','raise','write','listen'][j],
       profile:[skins[(j+c)%6],'#e9e9da',c?'#496b86':'#497b79',hair[(j+c)%6],1.29+.025*(j%4)]});
   }
   people.push({name:'School Classroom '+letter+' teacher',x:L+1.60,z:(z0+z1)/2+1.68,yaw:Math.PI/2,role:'teacher',pose:'teach',female:!!c,
     profile:[skins[c+2],c?'#b18bb6':'#668fa5','#3e5669',hair[c+1],c?1.68:1.79]});
 }
 return people;
}
export function addSchoolPeople(THREE,scene,lot,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),actors=[];
 for(const p of schoolPeopleSpecs()){
   const {root,rig}=createServicePerson(THREE,kit,scene,'school-'+p.role,p.name,p.profile,{female:!!p.female});
   const [x,z]=worldPoint(lot,p.x,p.z),k=p.profile[4]/1.82;
   root.position.set(x,schoolDeck,z);root.rotation.y=lot.yaw+p.yaw;
   if(p.role==='student')seatActor(rig,p.profile[4],.4825,true);
   const chest=rig.joints.get('chest'),hand=rig.joints.get('leftElbow');
   if(p.role==='student'){
     kit.part(chest,'box',0x487989,0,.105*k,.169*k,.065*k,.16*k,.023*k);
     kit.part(chest,'box',0x427e83,.10*k,.116*k,.17*k,.055*k,.055*k,.025*k);
   }else{
     kit.part(chest,'box',0xe9dbb0,.10*k,.107*k,.18*k,.09*k,.045*k,.024*k);
     kit.part(hand,'box',0x587b8b,0,-.23*k,.075*k,.20*k,.25*k,.04*k);
     kit.part(hand,'box',0xf0e8d5,0,-.23*k,.10*k,.17*k,.22*k,.016*k);
   }
   kit.batchParts(chest);kit.batchParts(hand);
   const joints=['leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(n=>rig.joints.get(n));
   actors.push({p,root,joints,rest:joints.map(j=>j.rotation.clone()),gate:createAnimationDistanceGate()});
 }
 let time=0;
 function pose(a,t){
   const [ls,rs,le,re,head]=a.joints;
   a.joints.forEach((j,k)=>j.rotation.copy(a.rest[k]));
   const s=Math.sin(t*2.3),c=Math.cos(t*1.7);
   switch(a.p.pose){
     case 'write':
       ls.rotation.x=-.39;le.rotation.x=-.75;rs.rotation.x=-.46+.06*s;re.rotation.x=-.85+.13*c;head.rotation.x=.20+.04*s;break;
     case 'read':
       ls.rotation.x=-.46;rs.rotation.x=-.40;le.rotation.x=-.88+.05*c;re.rotation.x=-.90;head.rotation.x=.17+.04*c;break;
     case 'raise':{
       const raised=Math.max(0,Math.min(1,(Math.sin(t*.63)+.3)*2));
       rs.rotation.x=-.35-1.95*raised;re.rotation.x=-.65+.47*raised;
       ls.rotation.x=-.35;le.rotation.x=-.67;head.rotation.y=.07*s;break;
     }
     case 'listen':
       ls.rotation.x=-.33;rs.rotation.x=-.33;le.rotation.x=-.66;re.rotation.x=-.66;head.rotation.x=.035*s;head.rotation.y=.12*Math.sin(t*.58);break;
     case 'teach':
       ls.rotation.x=-.43;le.rotation.x=-1.04;rs.rotation.x=-.56-.35*c;rs.rotation.z=.22+.14*s;re.rotation.x=-.43-.21*s;
       head.rotation.y=.24*Math.sin(t*.55);head.rotation.x=.035*c;break;
   }
 }
 function reset(){time=0;actors.forEach((a,j)=>{a.gate(0,null,null,true);pose(a,j*.79);});}
 reset();
 return {
   reset,
   update(dt,viewer){
     if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
     time+=dt;actors.forEach((a,j)=>{if(a.gate(dt,viewer,a.root.position))pose(a,time+j*.79);});
   },
   blocksGround(x,z,radius,feet=0){
     return Math.abs(feet-schoolDeck)<.55&&actors.some(a=>a.p.role==='teacher'&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<radius+.26);
   }
 };
}
