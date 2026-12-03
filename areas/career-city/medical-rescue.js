import { createServicePerson } from './emergency-people.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
function offset(p,yaw,u,v){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:p.x+c*u+s*v,z:p.z-s*u+c*v};
}

// Accident scenery and a two-person, non-interactive rescue cinematic.
// All geometry and actors are allocated once per area visit.
export function createMedicalRescue(THREE,scene,kit,patient,stretcher,reducedMotion){
 const wreck=new THREE.Group();wreck.name='Paramedic crashed car';scene.add(wreck);
 const debris=new THREE.Group();debris.name='Paramedic crash debris';scene.add(debris);
 const box=(parent,c,x,y,z,w,h,d)=>kit.part(parent,'box',c,x,y,z,w,h,d);
 const red=0xc45a45,trim=0x39464c,glass=0x587b8b;
 box(wreck,red,0,.61,-.25,1.76,.62,3.25);
 box(wreck,red,0,.81,-1.49,1.68,.22,.58);
 box(wreck,glass,0,1.18,-.30,1.47,.63,1.85);
 box(wreck,red,0,1.52,-.35,1.30,.13,1.42);
 for(const side of [-1,1]){
   for(const z of [-1.25,1.20]){
     const w=kit.part(wreck,'wheel',trim,side*.87,.31,z,.23,.62,.62);
     if(side===1&&z>0)w.rotation.y=.38;
     const hub=kit.part(wreck,'wheel',0xb8c3c4,side*.998,.31,z,.034,.33,.33);
     if(side===1&&z>0)hub.rotation.y=.38;
   }
   box(wreck,trim,side*.745,1.18,-.31,.045,.60,.12);
   box(wreck,0xc03a3d,side*.57,.72,-1.90,.31,.15,.075);
   box(wreck,0xf3dfb9,side*.60,.73,1.70,.30,.16,.075);
 }
 const hood=box(wreck,red,-.04,.93,1.16,1.64,.14,1.04);
 hood.rotation.x=-.44;hood.rotation.z=.12;
 box(wreck,trim,0,.80,1.20,1.25,.17,.67);
 const bumper=box(wreck,trim,.10,.42,1.79,1.71,.18,.16);bumper.rotation.y=-.22;bumper.rotation.z=.15;
 box(wreck,trim,0,.43,-1.95,1.65,.15,.14);
 for(let i=0;i<4;i++){
   const piece=box(debris,i%2?red:trim,(i%2?1:-1)*(.55+i*.12),.045,-.4+i*.39,.22,.07,.33);
   piece.rotation.y=i*.71;
 }
 for(const [x,z] of [[-1.5,-.8],[-1.6,1.25]]){
   box(debris,0xe4b66e,x,.035,z,.37,.07,.37);
   const cone=new THREE.Mesh(new THREE.ConeGeometry(.15,.46,8),new THREE.MeshLambertMaterial({color:0xe89048,flatShading:true}));
   cone.position.set(x,.30,z);debris.add(cone);
   const stripe=kit.part(debris,'disc',0xf9ebcc,x,.23,z,.24,.06,.24);
 }
 kit.batchParts(wreck);kit.batchParts(debris);
 const smoke=new THREE.Group();smoke.name='Paramedic crash smoke';wreck.add(smoke);
 const geo=new THREE.IcosahedronGeometry(1,1),clouds=[];
 for(let i=0;i<14;i++){
   const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x747f84,transparent:true,opacity:.0,depthWrite:false}));
   smoke.add(mesh);clouds.push(mesh);
 }
 const profiles=[['#b67e59','#52a895','#394f5d','#392923',1.77],['#d7a989','#52a895','#394f5d','#60432e',1.68]];
 const crew=profiles.map((p,i)=>{
   const actor=createServicePerson(THREE,kit,scene,'paramedic','Rescue paramedic '+(i+1),p,{female:i===1});
   const joints=['hips','chest','leftHip','rightHip','leftKnee','rightKnee','leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(n=>actor.rig.joints.get(n));
   return {...actor,joints,rot:joints.map(j=>j.rotation.clone()),hipY:joints[0].position.y};
 });
 let point,elapsed=0,stage='idle',load;
 function clear(){
   wreck.visible=debris.visible=patient.visible=stretcher.visible=false;
   crew.forEach(a=>a.root.visible=false);
   stage='idle';elapsed=0;point=null;load=null;
 }
 function placePatient(p,yaw,y){
   patient.position.set(p.x,y,p.z);patient.rotation.set(-Math.PI/2,yaw,0,'YXZ');
 }
 function placeStretcher(p,yaw,y){
   stretcher.position.set(p.x,y,p.z);stretcher.rotation.y=yaw;
 }
 function crewPose(a,p,yaw,bend,reach,base=.03){
   a.root.position.set(p.x,base,p.z);a.root.rotation.y=yaw;a.root.visible=true;
   a.joints.forEach((j,i)=>j.rotation.copy(a.rot[i]));
   const [hips,chest,lh,rh,lk,rk,ls,rs,le,re,head]=a.joints;
   hips.position.y=a.hipY-.27*bend;
   chest.rotation.x=.29*bend;lh.rotation.x=-.68*bend;rh.rotation.x=-.68*bend;
   lk.rotation.x=1.02*bend;rk.rotation.x=1.02*bend;
   ls.rotation.x=-.76*reach;rs.rotation.x=-.76*reach;
   le.rotation.x=-.58*reach;re.rotation.x=-.58*reach;
   head.rotation.x=.15*bend;
 }
 function updateSmoke(time,far=false){
   if(!wreck.visible||far)return;
   for(let i=0;i<clouds.length;i++){
     const m=clouds[i],t=((reducedMotion()?0:time*.27)+i/clouds.length)%1;
     const size=.22+t*.94;
     m.position.set(Math.sin(i*2.4+t*1.8)*(.12+t*.50)+t*.45,.95+t*4.1,1.18+Math.cos(i*2.4)*t*.40);
     m.scale.set(size,size*.84,size);
     m.material.opacity=Math.min(1,t*10)*(1-t)*.45;
   }
 }
 function begin(p){
   clear();point=p;
   wreck.position.set(p.crash.x,.02,p.crash.z);wreck.rotation.y=p.crash.yaw;wreck.visible=true;
   const d=offset(p,p.yaw,-1.6,-1.2);debris.position.set(d.x,.02,d.z);debris.rotation.y=p.yaw;debris.visible=true;
   placePatient(p,p.yaw,.34);patient.visible=true;
   updateSmoke(0);
 }
 function startLift(){
   stage='lift';elapsed=0;stretcher.visible=true;
   const target=offset(point,point.yaw,1.12,0);
   placeStretcher(target,point.yaw,.02);
   crew.forEach((a,i)=>{
     const side=i===0?-1:1,p=offset(point,point.yaw,.50,side*.94);
     crewPose(a,p,point.yaw+(side<0?0:Math.PI),.05,.3);
   });
 }
 function startLoad(rear,yaw){
   stage='load';elapsed=0;load={rear:{...rear},yaw};
   // Cut to the ambulance rear, with the stretcher aligned to its doors.
   placeStretcher(rear,yaw,.12);placePatient(rear,yaw,.12+.93);
 }
 function update(dt){
   elapsed+=dt;
   if(stage==='lift'){
     const t=clamp(elapsed/(reducedMotion()?.65:4.4)),lift=ease((t-.26)/.45),slide=ease((t-.42)/.45);
     const p=offset(point,point.yaw,1.12*slide,0);
     placePatient(p,point.yaw,.34+.68*lift-.07*ease((t-.85)/.15));
     const bend=ease(t/.23)*(1-ease((t-.30)/.45));
     crew.forEach((a,i)=>{
       const side=i===0?-1:1,q=offset(point,point.yaw,.50+slide*.60,side*.94);
       crewPose(a,q,point.yaw+(side<0?0:Math.PI),bend,.82+.16*lift);
     });
     return t>=1;
   }
   if(stage==='load'){
     const t=clamp(elapsed/(reducedMotion()?.55:2.4)),p=offset(load.rear,load.yaw,0,2.15*ease(t));
     const y=.12+.42*ease(t);
     placeStretcher(p,load.yaw,y);placePatient(p,load.yaw,y+.93);
     crew.forEach((a,i)=>{
       const side=i===0?-1:1,q=offset(load.rear,load.yaw,side*.92,-.72+Math.min(1.1,2.15*ease(t)));
       crewPose(a,q,load.yaw,.10,.90,Math.max(0,load.rear.y??0));
       if(t>.92)a.root.visible=false;
     });
     return t>=1;
   }
   return false;
 }
 clear();
 return {wreck,begin,clear,startLift,startLoad,update,updateSmoke,get stage(){return stage;}};
}
