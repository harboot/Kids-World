import { createServicePerson, seatActor } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { schoolDeck } from './school-campus.js';
import { curb } from './streets.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { sites,siteFootprint,worldPoint,schoolCampus } from './layout.js';
import { schoolClassroomBounds,schoolDeskColumns,schoolDeskRows,schoolChildSeat } from './school-furnishings.js';
export function schoolPeopleSpecs(){
 const {left,back,front}=siteFootprint(sites.school),L=left+.24;
 const people=[],skins=['#d4a17e','#ad7958','#e1b798','#936147','#bd8a67','#c58b69'];
 const hair=['#372924','#574032','#2a2524','#482f26','#634936','#302625'];
 for(const [c,[z0,z1]] of schoolClassroomBounds(back+.24,front-.24).entries()){
   const letter=c?'B':'A',zs=schoolDeskColumns(z0,z1);
   for(let j=0;j<6;j++){
     const row=Math.floor(j/2),col=(j%2+row+c)%3;
     people.push({name:'School Classroom '+letter+' student '+(j+1),x:schoolDeskRows[row]+schoolChildSeat.offset,z:zs[col],yaw:-Math.PI/2,
       role:'student',pose:['write','read','listen','raise','write','listen'][j],
       profile:[skins[(j+c)%6],'#e9e9da',c?'#496b86':'#497b79',hair[(j+c)%6],1.29+.025*(j%4)]});
   }
   people.push({name:'School Classroom '+letter+' teacher',x:L+1.60,z:(z0+z1)/2+1.68,yaw:Math.PI/2,role:'teacher',pose:'teach',female:!!c,
     profile:[skins[c+2],c?'#b18bb6':'#668fa5','#3e5669',hair[c+1],c?1.68:1.79]});
 }
 return people;
}
export function seatSchoolChild(rig,height){
 const hips=rig.joints.get('hips'),k=height/1.82;
 hips.position.y=schoolChildSeat.top+.13*k;
 for(const side of ['left','right']){
   const hip=rig.joints.get(side+'Hip'),knee=rig.joints.get(side+'Knee'),ankle=rig.joints.get(side+'Ankle');
   const thigh=Math.abs(knee.position.y),shin=Math.abs(ankle.position.y);
   const drop=hips.position.y+hip.position.y-shin-rig.footClearance;
   const bend=Math.acos(Math.max(-.15,Math.min(.35,drop/thigh)));
   hip.rotation.x=-bend;knee.rotation.x=bend;ankle.rotation.x=0;
 }
}
export function schoolOtherPeopleSpecs(){
 const adult=(name,x,z,yaw,pose,extra={})=>({name:'School '+name,x,z,yaw,pose,role:'staff',base:curb,
   profile:['#c28f6a','#688ca0','#465b67','#48332b',1.74],...extra});
 const pupil=(name,x,z,yaw,pose,extra={})=>({name:'School '+name,x,z,yaw,pose,role:'pupil',base:curb,
   profile:['#d2a181','#eee9d7','#4c7784','#3c2e28',1.48],...extra});
 return [
   adult('science teacher',-10.05,-10.35,-Math.PI/2,'experiment',{female:true}),
   pupil('science pupil',-6.56,-8.45,-Math.PI/2,'experiment',{seat:.49}),
   pupil('library reader',-1.73,-10.50,0,'read',{seat:.4925}),
   pupil('library reader two',-.47,-10.50,0,'read',{seat:.4925,female:true}),
   adult('librarian',1.20,-7.95,Math.PI,'book'),
   adult('staff room teacher',3.28,.90,0,'type',{seat:.4925,female:true}),
   adult('staff room teacher two',7,.90,0,'write',{seat:.4925,profile:['#ab795a','#b18d75','#40596c','#372a26',1.78]}),
   adult('canteen attendant',-12.85,3.03,0,'serve',{female:true}),
   pupil('canteen diner',-12.65,1.56,Math.PI,'eat',{seat:.4875}),
   pupil('canteen diner two',-5.05,1.56,Math.PI,'eat',{seat:.4875}),
   pupil('art pupil',4.5,1.28,0,'draw',{base:schoolDeck,seat:.49,female:true}),
   pupil('music pupil',6.48,.35,Math.PI/2,'type',{base:schoolDeck,seat:.49}),
   adult('security guard',-69.0,-81.35,Math.PI/2,'watch',{world:true,base:.08,profile:['#ad7d5f','#586e8e','#334d5e','#342b26',1.82]}),
   adult('garden keeper',-66.77,-59.5,Math.PI,'water',{world:true,base:.08,profile:['#ba8963','#6d936b','#52634d','#4a3529',1.76]}),
   pupil('basketball pupil',schoolCampus.courtX-3.5,schoolCampus.courtZ+.85,Math.PI/2,'dribble',{world:true,base:.095}),
   pupil('basketball pupil two',schoolCampus.courtX+3.3,schoolCampus.courtZ-.9,-Math.PI/2,'cheer',{world:true,base:.095,female:true}),
   adult('campus supervisor',-58.1,-82.3,Math.PI/2,'walk',{world:true,base:.08,range:2.2}),
   pupil('playground pupil',-46.3,-63.55,Math.PI,'cheer',{world:true,base:.08}),
 ];
}
export function addSchoolPeople(THREE,scene,lot,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),actors=[];
 for(const p of [...schoolPeopleSpecs(),...schoolOtherPeopleSpecs()]){
   const {root,rig}=createServicePerson(THREE,kit,scene,'school-'+p.role,p.name,p.profile,{female:!!p.female});
   const [x,z]=p.world?[p.x,p.z]:worldPoint(lot,p.x,p.z),k=p.profile[4]/1.82;
   root.position.set(x,p.base??schoolDeck,z);root.rotation.y=(p.world?0:lot.yaw)+p.yaw;
   if(p.role==='student')seatSchoolChild(rig,p.profile[4]);
   else if(p.seat)seatActor(rig,p.profile[4],p.seat,true);
   const chest=rig.joints.get('chest'),hand=rig.joints.get('leftElbow');
   if(p.role==='student'){
     kit.part(chest,'box',0x487989,0,.105*k,.169*k,.065*k,.16*k,.023*k);
     kit.part(chest,'box',0x427e83,.10*k,.116*k,.17*k,.055*k,.055*k,.025*k);
   }else if(p.role==='teacher'){
     kit.part(chest,'box',0xe9dbb0,.10*k,.107*k,.18*k,.09*k,.045*k,.024*k);
     kit.part(hand,'box',0x587b8b,0,-.23*k,.075*k,.20*k,.25*k,.04*k);
     kit.part(hand,'box',0xf0e8d5,0,-.23*k,.10*k,.17*k,.22*k,.016*k);
   }
   if(p.pose==='book'){
     kit.part(hand,'box',0x548e8b,0,-.23*k,.08*k,.21*k,.25*k,.05*k);
     kit.part(hand,'box',0xf1e8d2,0,-.23*k,.111*k,.18*k,.22*k,.017*k);
   }
   if(p.pose==='water'){
     const grip=rig.joints.get('rightElbow');
     kit.part(grip,'box',0x6795a3,0,-.27,.10,.26,.21,.16);
     kit.part(grip,'box',0x6795a3,0,-.22,.25,.08,.07,.22);
     kit.part(grip,'box',0x405f6e,0,-.11,.10,.065,.10,.18);
     kit.batchParts(grip);
   }
   let ball=null;
   if(p.pose==='dribble'){
     ball=new THREE.Mesh(new THREE.SphereGeometry(.115,12,8),new THREE.MeshLambertMaterial({color:0xc78548,flatShading:true}));
     ball.position.set(.25,.32,.27);root.add(ball);
   }
   kit.batchParts(chest);kit.batchParts(hand);
   const joints=['leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(n=>rig.joints.get(n));
   actors.push({p,root,joints,ball,origin:root.position.clone(),yaw:root.rotation.y,walk:p.pose==='walk'?createNpcWalk(rig,{strideScale:.70}):null,travel:0,poseDt:0,rest:joints.map(j=>j.rotation.clone()),gate:createAnimationDistanceGate()});
 }
 let time=0;
 function pose(a,t){
   const [ls,rs,le,re,head]=a.joints;
   a.joints.forEach((j,k)=>j.rotation.copy(a.rest[k]));
   const s=Math.sin(t*2.3),c=Math.cos(t*1.7);
   switch(a.p.pose){
     case 'write':
       ls.rotation.x=-1.14;le.rotation.x=-.62;rs.rotation.x=-1.17+.06*s;re.rotation.x=-.62+.10*c;head.rotation.x=.20+.04*s;break;
     case 'read':
       ls.rotation.x=-1.09;rs.rotation.x=-1.09;le.rotation.x=-.66+.05*c;re.rotation.x=-.66;head.rotation.x=.17+.04*c;break;
     case 'raise':{
       const raised=Math.max(0,Math.min(1,(Math.sin(t*.63)+.3)*2));
       rs.rotation.x=-.35-1.95*raised;re.rotation.x=-.65+.47*raised;
       ls.rotation.x=-1.10;le.rotation.x=-.62;head.rotation.y=.07*s;break;
     }
     case 'listen':
       ls.rotation.x=-1.04;rs.rotation.x=-1.04;le.rotation.x=-.65;re.rotation.x=-.65;head.rotation.x=.035*s;head.rotation.y=.12*Math.sin(t*.58);break;
     case 'experiment':
       ls.rotation.x=-.85;le.rotation.x=-.83;rs.rotation.x=-.87+.12*s;re.rotation.x=-.72+.18*c;head.rotation.x=.22;break;
     case 'type':case 'draw':
       ls.rotation.x=-1.01;rs.rotation.x=-1.04;le.rotation.x=-.69+.08*s;re.rotation.x=-.72+.11*c;head.rotation.x=.13;break;
     case 'book':
       ls.rotation.x=-.45;le.rotation.x=-1.31;rs.rotation.x=-.50;re.rotation.x=-1.10+.15*s;head.rotation.x=.14;break;
     case 'serve':
       ls.rotation.x=-.78;le.rotation.x=-.65;rs.rotation.x=-.85+.30*s;re.rotation.x=-.62+.23*c;head.rotation.y=.18*s;break;
     case 'eat':
       ls.rotation.x=-1.05;le.rotation.x=-.63;rs.rotation.x=-.72-.23*c;re.rotation.x=-1.15-.45*s;head.rotation.x=.10;break;
     case 'watch':
       ls.rotation.x=-.15;le.rotation.x=-.55;rs.rotation.x=-.16;re.rotation.x=-.46;head.rotation.y=.42*Math.sin(t*.65);break;
     case 'water':
       rs.rotation.x=-.72+.14*s;re.rotation.x=-.48;ls.rotation.x=-.42;le.rotation.x=-.60;head.rotation.x=.23;break;
     case 'dribble':{
       const bounce=Math.abs(Math.sin(t*4.2));
       rs.rotation.x=-.38-.19*bounce;re.rotation.x=-.55-.24*bounce;
       if(a.ball)a.ball.position.y=.13+.60*bounce;head.rotation.x=.13;break;
     }
     case 'cheer':
       ls.rotation.x=-.75-.47*s;rs.rotation.x=-.85+.35*s;le.rotation.x=-.95;re.rotation.x=-.85;head.rotation.y=.12*c;break;
     case 'teach':
       ls.rotation.x=-.43;le.rotation.x=-1.04;rs.rotation.x=-.56-.35*c;rs.rotation.z=.22+.14*s;re.rotation.x=-.43-.21*s;
       head.rotation.y=.24*Math.sin(t*.55);head.rotation.x=.035*c;break;
   }
 }
 function reset(){time=0;actors.forEach((a,j)=>{a.gate(0,null,null,true);a.root.position.copy(a.origin);a.root.rotation.y=a.yaw;a.travel=0;a.poseDt=0;if(a.walk)a.walk.reset();else pose(a,j*.79);});}
 reset();
 return {
   reset,
   update(dt,viewer){
     if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
     time+=dt;actors.forEach((a,j)=>{
       if(a.walk){
         const phase=(time*.48)%(2*a.p.range),offset=phase<a.p.range?phase:2*a.p.range-phase;
         const x=a.origin.x+offset;
         a.travel+=Math.abs(x-a.root.position.x);a.poseDt+=dt;
         a.root.position.x=x;a.root.rotation.y=phase<a.p.range?Math.PI/2:-Math.PI/2;
         if(a.gate(dt,viewer,a.root.position)){a.walk.update(a.travel,a.poseDt);a.travel=0;a.poseDt=0;}
       }else if(a.gate(dt,viewer,a.root.position))pose(a,time+j*.79);
     });
   },
   blocksGround(x,z,radius,feet=0){
     return actors.some(a=>a.p.role!=='student'&&!a.p.seat&&Math.abs(feet-a.root.position.y)<.55&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<radius+.26);
   }
 };
}
